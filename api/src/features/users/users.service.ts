import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { User } from '../../models/user.schema';
import { Role } from '../../models/role.schema';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { HashService } from '../../shared/services/hash.service';
import { paginate } from '../../shared/dto/pagination.dto';
import { CreateUserDto, UpdateUserDto, UserQuery } from './users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    private readonly hashService: HashService,
  ) {}

  async findAll(query: UserQuery) {
    const filter: FilterQuery<User> = {};
    if (query.roleId) filter.roleId = query.roleId;
    if (query.branchId) filter.branchIds = query.branchId;
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { username: { $regex: query.search, $options: 'i' } },
        { email: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .populate('roleId', 'name isSuperAdmin')
        .populate('branchIds', 'name')
        .sort({ createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);
    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const user = await this.userModel
      .findById(id)
      .populate('roleId', 'name isSuperAdmin')
      .populate('branchIds', 'name')
      .lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto) {
    await this.assertRoleExists(dto.roleId);
    await this.assertUnique({ username: dto.username, email: dto.email, nationalId: dto.nationalId });

    const created = await this.userModel.create({
      ...dto,
      password: await this.hashService.hash(dto.password),
    });
    return this.findOne(String(created._id));
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    if (dto.roleId) await this.assertRoleExists(dto.roleId);
    await this.assertUnique(
      { username: dto.username, email: dto.email, nationalId: dto.nationalId },
      id,
    );

    const { password, ...rest } = dto;
    Object.assign(user, rest);
    if (dto.email === null) user.email = undefined;
    if (dto.nationalId === null) user.nationalId = undefined;
    if (password) {
      user.password = await this.hashService.hash(password);
      user.tokenVersion = (user.tokenVersion ?? 1) + 1; // force re-login
    }
    await user.save();
    return this.findOne(id);
  }

  async remove(id: string, actorId: string) {
    if (id === actorId) throw new BadRequestException('You cannot delete your own account');

    const user = await this.userModel.findById(id).populate('roleId', 'isSuperAdmin');
    if (!user) throw new NotFoundException('User not found');

    if ((user.roleId as any)?.isSuperAdmin) {
      const owners = await this.userModel.countDocuments({ roleId: user.roleId });
      if (owners <= 1) throw new BadRequestException('Cannot delete the last Owner account');
    }

    await user.deleteOne();
    return { message: 'User deleted successfully' };
  }

  // ---------------------------------------------------------------------------

  private async assertRoleExists(roleId: string) {
    const exists = await this.roleModel.exists({ _id: roleId });
    if (!exists) throw new BadRequestException('Role does not exist');
  }

  private async assertUnique(
    fields: { username?: string; email?: string | null; nationalId?: string | null },
    excludeId?: string,
  ) {
    const checks: { field: string; value: string }[] = [];
    if (fields.username) checks.push({ field: 'username', value: fields.username });
    if (fields.email) checks.push({ field: 'email', value: fields.email });
    if (fields.nationalId) checks.push({ field: 'nationalId', value: fields.nationalId });

    for (const { field, value } of checks) {
      const clash = await this.userModel.exists({
        [field]: value,
        ...(excludeId ? { _id: { $ne: excludeId } } : {}),
      });
      if (clash) throw new ConflictException(`A user with this ${field} already exists`);
    }
  }
}
