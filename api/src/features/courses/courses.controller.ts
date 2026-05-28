import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import {
  createCourseSchema,
  updateCourseSchema,
  courseQuerySchema,
  CreateCourseDto,
  UpdateCourseDto,
  CourseQuery,
} from './courses.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';

@ApiTags('Courses')
@ApiBearerAuth()
@Controller('api/courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @RequirePermissions('READ.COURSE')
  @ApiOperation({ summary: 'List courses' })
  findAll(@Query(new ZodQueryPipe(courseQuerySchema)) query: CourseQuery) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions('READ.COURSE')
  @ApiOperation({ summary: 'Get a course by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.coursesService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.COURSE')
  @ApiOperation({ summary: 'Create a course' })
  create(@Body(new ZodValidationPipe(createCourseSchema)) body: CreateCourseDto) {
    return this.coursesService.create(body);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.COURSE')
  @ApiOperation({ summary: 'Update a course' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateCourseSchema)) body: UpdateCourseDto,
  ) {
    return this.coursesService.update(params.id, body);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.COURSE')
  @ApiOperation({ summary: 'Delete a course' })
  remove(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.coursesService.remove(params.id);
  }
}
