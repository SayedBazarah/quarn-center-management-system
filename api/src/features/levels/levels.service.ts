import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Level } from '../../models/level.schema';
import { LevelMembership } from '../../models/level-membership.schema';
import { Student } from '../../models/student.schema';
import { User } from '../../models/user.schema';
import { StudentStatus } from '../../shared/enums';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import { paginate, Paginated } from '../../shared/dto/pagination.dto';
import {
  CreateLevelDto,
  UpdateLevelDto,
  LevelQuery,
  RegisterMemberDto,
  UpdateMemberDto,
  MembershipQuery,
} from './levels.dto';

@Injectable()
export class LevelsService {
  constructor(
    @InjectModel(Level.name) private readonly levelModel: Model<Level>,
    @InjectModel(LevelMembership.name)
    private readonly membershipModel: Model<LevelMembership>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async findAll(query: LevelQuery): Promise<Paginated<any>> {
    const filter: FilterQuery<Level> = {};
    if (query.search) filter.name = { $regex: query.search, $options: 'i' };
    if (query.isActive !== undefined) filter.isActive = query.isActive;

    // Filter to levels this teacher teaches (any of their memberships).
    if (query.teacherId) {
      const levelIds = await this.membershipModel.distinct('levelId', {
        teacherId: query.teacherId,
      });
      filter._id = { $in: levelIds };
    }

    const [data, total] = await Promise.all([
      this.levelModel
        .find(filter)
        .populate('courseIds', 'name')
        .sort({ order: 1, name: 1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.levelModel.countDocuments(filter),
    ]);

    // Enrich each level on this page with its member count + distinct teachers.
    const stats = await this.memberStats(data.map((l) => l._id));
    const enriched = data.map((l) => ({
      ...l,
      memberCount: stats.get(String(l._id))?.count ?? 0,
      teachers: stats.get(String(l._id))?.teachers ?? [],
    }));

    return paginate(enriched, total, query);
  }

  async findOne(id: string): Promise<any> {
    const level = await this.levelModel.findById(id).populate('courseIds', 'name').lean();
    if (!level) throw new NotFoundException('Level not found');
    const stats = await this.memberStats([level._id]);
    return {
      ...level,
      memberCount: stats.get(String(level._id))?.count ?? 0,
      teachers: stats.get(String(level._id))?.teachers ?? [],
    };
  }

  async create(dto: CreateLevelDto, actor: AuthUser): Promise<any> {
    const exists = await this.levelModel.exists({ name: dto.name });
    if (exists) throw new ConflictException('A level with this name already exists');
    const created = await this.levelModel.create({ ...dto, createdBy: actor.id });
    return this.findOne(String(created._id));
  }

  async update(id: string, dto: UpdateLevelDto): Promise<any> {
    if (dto.name) {
      const clash = await this.levelModel.exists({ name: dto.name, _id: { $ne: id } });
      if (clash) throw new ConflictException('A level with this name already exists');
    }
    const level = await this.levelModel.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!level) throw new NotFoundException('Level not found');
    return this.findOne(id);
  }

  async remove(id: string) {
    const level = await this.levelModel.findByIdAndDelete(id).lean();
    if (!level) throw new NotFoundException('Level not found');
    // Cascade: a level's memberships are meaningless once the level is gone.
    await this.membershipModel.deleteMany({ levelId: id });
    return { message: 'Level deleted successfully' };
  }

  // --- Members ---------------------------------------------------------------

  async listMembers(levelId: string) {
    const level = await this.levelModel.exists({ _id: levelId });
    if (!level) throw new NotFoundException('Level not found');
    return this.membershipModel
      .find({ levelId })
      .populate('studentId', 'name phone status avatar')
      .populate('teacherId', 'name username')
      .sort({ joinedAt: -1 })
      .lean();
  }

  /** Flat membership lookup — by student (0/1 result) or teacher. */
  async findMemberships(query: MembershipQuery) {
    const filter: FilterQuery<LevelMembership> = {};
    if (query.studentId) filter.studentId = query.studentId;
    if (query.teacherId) filter.teacherId = query.teacherId;

    return this.membershipModel
      .find(filter)
      .populate('levelId', 'name isActive')
      .populate('studentId', 'name phone status avatar')
      .populate('teacherId', 'name username')
      .sort({ joinedAt: -1 })
      .lean();
  }

  async registerMember(levelId: string, dto: RegisterMemberDto, actor: AuthUser) {
    const [level, student] = await Promise.all([
      this.levelModel.exists({ _id: levelId }),
      this.studentModel.findById(dto.studentId).select('status').lean(),
    ]);
    if (!level) throw new NotFoundException('Level not found');
    if (!student) throw new BadRequestException('Student does not exist');
    if (student.status !== StudentStatus.ACTIVE) {
      throw new BadRequestException(
        'Student must be accepted (active) before they can be registered in a level.',
      );
    }
    await this.assertTeacher(dto.teacherId);

    // One level at a time: the student must not already belong to a level.
    const existing = await this.membershipModel.findOne({ studentId: dto.studentId }).lean();
    if (existing) {
      throw new ConflictException(
        'Student is already registered in a level. Remove them from it before registering in another.',
      );
    }

    const created = await this.membershipModel.create({
      levelId,
      studentId: dto.studentId,
      teacherId: dto.teacherId,
      createdBy: actor.id,
    });
    return this.findMember(String(created._id));
  }

  async updateMember(levelId: string, memberId: string, dto: UpdateMemberDto) {
    await this.assertTeacher(dto.teacherId);
    const member = await this.membershipModel.findOneAndUpdate(
      { _id: memberId, levelId },
      { teacherId: dto.teacherId },
      { new: true },
    );
    if (!member) throw new NotFoundException('Membership not found');
    return this.findMember(memberId);
  }

  async removeMember(levelId: string, memberId: string) {
    const res = await this.membershipModel.findOneAndDelete({ _id: memberId, levelId }).lean();
    if (!res) throw new NotFoundException('Membership not found');
    return { message: 'Student removed from level successfully' };
  }

  // ---------------------------------------------------------------------------

  private async findMember(memberId: string) {
    return this.membershipModel
      .findById(memberId)
      .populate('studentId', 'name phone status avatar')
      .populate('teacherId', 'name username')
      .lean();
  }

  private async assertTeacher(teacherId: string) {
    const teacher = await this.userModel.exists({ _id: teacherId });
    if (!teacher) throw new BadRequestException('Assigned teacher (user) does not exist');
  }

  /** member count + distinct teachers ({_id,name}) keyed by level id. */
  private async memberStats(levelIds: any[]) {
    const map = new Map<string, { count: number; teachers: { _id: any; name: string }[] }>();
    if (!levelIds.length) return map;

    const members = await this.membershipModel
      .find({ levelId: { $in: levelIds } })
      .select('levelId teacherId')
      .populate('teacherId', 'name')
      .lean();

    for (const m of members) {
      const key = String(m.levelId);
      const entry = map.get(key) ?? { count: 0, teachers: [] };
      entry.count += 1;
      const teacher = m.teacherId as any;
      if (teacher?._id && !entry.teachers.some((t) => String(t._id) === String(teacher._id))) {
        entry.teachers.push({ _id: teacher._id, name: teacher.name });
      }
      map.set(key, entry);
    }
    return map;
  }
}
