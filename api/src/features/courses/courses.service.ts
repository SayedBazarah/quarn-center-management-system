import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Course } from '../../models/course.schema';
import { ConflictException, NotFoundException } from '../../core/errors/app.exception';
import { paginate } from '../../shared/dto/pagination.dto';
import { CreateCourseDto, UpdateCourseDto, CourseQuery } from './courses.dto';

@Injectable()
export class CoursesService {
  constructor(@InjectModel(Course.name) private readonly courseModel: Model<Course>) {}

  async findAll(query: CourseQuery) {
    const filter: FilterQuery<Course> = {};
    if (query.search) filter.name = { $regex: query.search, $options: 'i' };
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.isLevel !== undefined) filter.isLevel = query.isLevel;

    const [data, total] = await Promise.all([
      this.courseModel
        .find(filter)
        .sort({ order: 1, name: 1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      this.courseModel.countDocuments(filter),
    ]);
    return paginate(data, total, query);
  }

  async findOne(id: string) {
    const course = await this.courseModel.findById(id).lean();
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async create(dto: CreateCourseDto) {
    const exists = await this.courseModel.exists({ name: dto.name });
    if (exists) throw new ConflictException('A course with this name already exists');
    return this.courseModel.create(dto);
  }

  async update(id: string, dto: UpdateCourseDto) {
    if (dto.name) {
      const clash = await this.courseModel.exists({ name: dto.name, _id: { $ne: id } });
      if (clash) throw new ConflictException('A course with this name already exists');
    }
    const course = await this.courseModel.findByIdAndUpdate(id, dto, { new: true }).lean();
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async remove(id: string) {
    const res = await this.courseModel.findByIdAndDelete(id).lean();
    if (!res) throw new NotFoundException('Course not found');
    return { message: 'Course deleted successfully' };
  }
}
