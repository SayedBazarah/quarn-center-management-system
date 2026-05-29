import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Branch } from '../../models/branch.schema';
import { Shift } from '../../models/shift.schema';
import { Student } from '../../models/student.schema';
import {
  ConflictException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import { paginate } from '../../shared/dto/pagination.dto';
import {
  CreateBranchDto,
  UpdateBranchDto,
  BranchQuery,
  CreateShiftDto,
  UpdateShiftDto,
} from './branches.dto';

// Roles whose branch view is restricted to their assigned `branchIds`. Owner
// bypasses every scope. Other roles (Accountant, custom) are intentionally
// unscoped — they work cross-branch.
const SCOPED_ROLES = new Set(['Admin', 'Supervisor', 'Teacher']);

@Injectable()
export class BranchesService {
  constructor(
    @InjectModel(Branch.name) private readonly branchModel: Model<Branch>,
    @InjectModel(Shift.name) private readonly shiftModel: Model<Shift>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
  ) {}

  // --- Branches --------------------------------------------------------------
  async findAll(query: BranchQuery, actor: AuthUser) {
    const filter: FilterQuery<Branch> = {};
    if (query.search) filter.name = { $regex: query.search, $options: 'i' };
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    // Narrow to the actor's assigned branches for the scoped roles. Was
    // returning all branches, which made a Teacher's student-create form
    // show branches outside their own.
    if (!actor.isSuperAdmin && SCOPED_ROLES.has(actor.roleName)) {
      filter._id = { $in: actor.branchIds };
    }

    const [data, total] = await Promise.all([
      this.branchModel
        .find(filter)
        .sort({ name: 1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.branchModel.countDocuments(filter),
    ]);
    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const branch = await this.branchModel.findById(id).populate('shifts').lean();
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  async create(dto: CreateBranchDto) {
    const exists = await this.branchModel.exists({ name: dto.name });
    if (exists) throw new ConflictException('A branch with this name already exists');
    return this.branchModel.create(dto);
  }

  async update(id: string, dto: UpdateBranchDto) {
    if (dto.name) {
      const clash = await this.branchModel.exists({ name: dto.name, _id: { $ne: id } });
      if (clash) throw new ConflictException('A branch with this name already exists');
    }
    const branch = await this.branchModel.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  async remove(id: string) {
    const branch = await this.branchModel.findById(id);
    if (!branch) throw new NotFoundException('Branch not found');

    const students = await this.studentModel.exists({ branchId: id });
    if (students) throw new ConflictException('Cannot delete a branch that has students');

    await this.shiftModel.deleteMany({ branchId: id });
    await branch.deleteOne();
    return { message: 'Branch deleted successfully' };
  }

  // --- Shifts ----------------------------------------------------------------
  async listShifts(branchId: string) {
    await this.assertBranch(branchId);
    return this.shiftModel.find({ branchId }).sort({ name: 1 }).lean();
  }

  async createShift(branchId: string, dto: CreateShiftDto) {
    await this.assertBranch(branchId);
    const clash = await this.shiftModel.exists({ branchId, name: dto.name });
    if (clash) throw new ConflictException('A shift with this name already exists in this branch');
    return this.shiftModel.create({ ...dto, branchId });
  }

  async updateShift(branchId: string, shiftId: string, dto: UpdateShiftDto) {
    if (dto.name) {
      const clash = await this.shiftModel.exists({
        branchId,
        name: dto.name,
        _id: { $ne: shiftId },
      });
      if (clash) throw new ConflictException('A shift with this name already exists in this branch');
    }
    const shift = await this.shiftModel
      .findOneAndUpdate({ _id: shiftId, branchId }, dto, { new: true })
      .lean();
    if (!shift) throw new NotFoundException('Shift not found in this branch');
    return shift;
  }

  async removeShift(branchId: string, shiftId: string) {
    const assigned = await this.studentModel.exists({ shiftId });
    if (assigned) throw new ConflictException('Cannot delete a shift that has students assigned');

    const res = await this.shiftModel.findOneAndDelete({ _id: shiftId, branchId }).lean();
    if (!res) throw new NotFoundException('Shift not found in this branch');
    return { message: 'Shift deleted successfully' };
  }

  private async assertBranch(branchId: string) {
    const exists = await this.branchModel.exists({ _id: branchId });
    if (!exists) throw new NotFoundException('Branch not found');
  }
}
