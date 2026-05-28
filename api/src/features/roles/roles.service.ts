import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from '../../models/role.schema';
import { Permission } from '../../models/permission.schema';
import { User } from '../../models/user.schema';
import { PERMISSIONS } from '../../shared/permissions';
import { ConflictException, NotFoundException, BadRequestException } from '../../core/errors/app.exception';
import { CreateRoleDto, UpdateRoleDto } from './roles.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @InjectModel(Permission.name) private readonly permissionModel: Model<Permission>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  /** The full permission catalog, grouped for role-management UIs. */
  listPermissions() {
    const groups: Record<string, { code: string; name: string }[]> = {};
    for (const p of PERMISSIONS) {
      (groups[p.group] ??= []).push({ code: p.code, name: p.name });
    }
    return Object.entries(groups).map(([group, permissions]) => ({ group, permissions }));
  }

  async findAll() {
    return this.roleModel.find().populate('permissions', 'code name group').sort({ name: 1 }).lean();
  }

  async findOne(id: string) {
    const role = await this.roleModel.findById(id).populate('permissions', 'code name group').lean();
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async create(dto: CreateRoleDto) {
    const exists = await this.roleModel.exists({ name: dto.name });
    if (exists) throw new ConflictException('A role with this name already exists');

    const permissionIds = await this.resolvePermissionIds(dto.permissions);
    const role = await this.roleModel.create({
      name: dto.name,
      description: dto.description,
      permissions: permissionIds,
      isSuperAdmin: false,
      isSystem: false,
    });
    return this.findOne(String(role._id));
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.roleModel.findById(id);
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSuperAdmin && (dto.name || dto.permissions)) {
      throw new BadRequestException('The Owner role cannot be modified');
    }

    if (dto.name && dto.name !== role.name) {
      const clash = await this.roleModel.exists({ name: dto.name, _id: { $ne: id } });
      if (clash) throw new ConflictException('A role with this name already exists');
      role.name = dto.name;
    }
    if (dto.description !== undefined) role.description = dto.description ?? undefined;
    if (dto.permissions) role.permissions = await this.resolvePermissionIds(dto.permissions);

    await role.save();
    return this.findOne(id);
  }

  async remove(id: string) {
    const role = await this.roleModel.findById(id);
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem) throw new BadRequestException('System roles cannot be deleted');

    const inUse = await this.userModel.exists({ roleId: id });
    if (inUse) throw new ConflictException('Cannot delete a role that is assigned to users');

    await role.deleteOne();
    return { message: 'Role deleted successfully' };
  }

  private async resolvePermissionIds(codes: string[]) {
    if (!codes?.length) return [];
    const unique = [...new Set(codes)];
    const docs = await this.permissionModel.find({ code: { $in: unique } }).select('_id code').lean();
    if (docs.length !== unique.length) {
      const found = new Set(docs.map((d: any) => d.code));
      const missing = unique.filter((c) => !found.has(c));
      throw new BadRequestException('Unknown permission codes', { missing });
    }
    return docs.map((d: any) => d._id);
  }
}
