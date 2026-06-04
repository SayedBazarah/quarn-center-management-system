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
import { UserStatus } from '../../shared/enums';
import { AuthUser } from '../../shared/types';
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

  async create(dto: CreateUserDto, actor: AuthUser) {
    await this.assertRoleExists(dto.roleId);
    await this.assertUnique({ username: dto.username, email: dto.email, nationalId: dto.nationalId });

    // An Admin's new user waits for Owner approval (PENDING, can't log in);
    // the Owner (approver) creates directly as ACTIVE.
    const created = await this.userModel.create({
      ...dto,
      password: await this.hashService.hash(dto.password),
      status: this.isApprover(actor) ? UserStatus.ACTIVE : UserStatus.PENDING,
    });
    return this.findOne(String(created._id));
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    if (dto.roleId) await this.assertRoleExists(dto.roleId);
    await this.assertUnique(
      { username: dto.username, email: dto.email, nationalId: dto.nationalId },
      id,
    );

    // A non-approver (Admin) stages the change for the Owner to approve; the
    // live user is untouched until then. Password is hashed at stage time.
    if (!this.isApprover(actor)) {
      const changes: Record<string, unknown> = { ...dto };
      if (dto.password) changes.password = await this.hashService.hash(dto.password);
      user.pendingChange = {
        changes,
        requestedBy: actor.id as any,
        requestedAt: new Date(),
      };
      await user.save();
      return this.findOne(id);
    }

    // Approver path: apply directly and discard any staged change.
    const { password, ...rest } = dto;
    Object.assign(user, rest);
    if (dto.email === null) user.email = undefined;
    if (dto.nationalId === null) user.nationalId = undefined;
    if (password) {
      user.password = await this.hashService.hash(password);
      user.tokenVersion = (user.tokenVersion ?? 1) + 1; // force re-login
    }
    if (user.pendingChange) user.pendingChange = null;
    await user.save();
    return this.findOne(id);
  }

  /** Users awaiting Owner approval — new PENDING accounts or staged edits. */
  async findPending() {
    return this.userModel
      .find({ $or: [{ status: UserStatus.PENDING }, { pendingChange: { $ne: null } }] })
      .populate('roleId', 'name isSuperAdmin')
      .populate('branchIds', 'name')
      .populate('pendingChange.requestedBy', 'name username')
      .sort({ updatedAt: -1 })
      .lean();
  }

  /** Owner approves: apply any staged change and/or activate a pending account. */
  async accept(id: string, actor: AuthUser) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    const hasPendingChange = !!user.pendingChange;
    if (user.status !== UserStatus.PENDING && !hasPendingChange) {
      throw new BadRequestException('Nothing to accept on this user');
    }

    if (hasPendingChange) {
      const changes = user.pendingChange!.changes as Record<string, any>;
      if (changes.roleId) await this.assertRoleExists(String(changes.roleId));
      this.applyStagedChanges(user, changes);
      user.pendingChange = null;
    }

    if (user.status === UserStatus.PENDING) {
      user.status = UserStatus.ACTIVE;
      user.acceptedBy = actor.id as any;
      user.acceptedAt = new Date();
      user.rejectedBy = null;
      user.rejectedAt = null;
      user.rejectionReason = undefined;
    }

    await user.save();
    return this.findOne(id);
  }

  /** Owner rejects: discard a staged edit, or deactivate a new pending user. */
  async reject(id: string, actor: AuthUser, reason?: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    const hasPendingChange = !!user.pendingChange;
    if (user.status !== UserStatus.PENDING && !hasPendingChange) {
      throw new BadRequestException('Nothing to reject on this user');
    }

    // Edit-pending on a live user → simply drop the staged change.
    if (hasPendingChange && user.status !== UserStatus.PENDING) {
      user.pendingChange = null;
      await user.save();
      return this.findOne(id);
    }

    // New pending user → deactivate it (keep the record).
    user.status = UserStatus.ACTIVE;
    user.isActive = false;
    user.pendingChange = null;
    user.rejectedBy = actor.id as any;
    user.rejectedAt = new Date();
    user.rejectionReason = reason;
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

  /** Only the Owner (or anyone explicitly holding ACCEPT.USER) approves users. */
  private isApprover(actor: AuthUser): boolean {
    return actor.isSuperAdmin || actor.permissions.includes('ACCEPT.USER');
  }

  /** Apply a staged `pendingChange.changes` onto the user. The staged password
   *  is already hashed, so it's set directly (and invalidates old sessions). */
  private applyStagedChanges(user: any, changes: Record<string, any>) {
    const { password, email, nationalId, ...rest } = changes;
    Object.assign(user, rest);
    if (email === null) user.email = undefined;
    else if (email !== undefined) user.email = email;
    if (nationalId === null) user.nationalId = undefined;
    else if (nationalId !== undefined) user.nationalId = nationalId;
    if (password) {
      user.password = password;
      user.tokenVersion = (user.tokenVersion ?? 1) + 1;
    }
  }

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
