import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import {
  createStudentSchema,
  updateStudentSchema,
  studentQuerySchema,
  reasonSchema,
  CreateStudentDto,
  UpdateStudentDto,
  StudentQuery,
  ReasonDto,
} from './students.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Students')
@ApiBearerAuth()
@Controller('api/students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @RequirePermissions('READ.STUDENT')
  @ApiOperation({ summary: 'List students' })
  findAll(
    @Query(new ZodQueryPipe(studentQuerySchema)) query: StudentQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.findAll(query, actor);
  }

  // Declared before `:id` so "pending" isn't captured as a student id.
  @Get('pending')
  @RequirePermissions('ACCEPT.STUDENT')
  @ApiOperation({ summary: 'List pending students awaiting approval (branch-scoped)' })
  findPending(@CurrentUser() actor: AuthUser) {
    return this.studentsService.findPending(actor);
  }

  @Get(':id')
  @RequirePermissions('READ.STUDENT')
  @ApiOperation({ summary: 'Get a student by id' })
  findOne(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.findOneForActor(params.id, actor);
  }

  @Post()
  @RequirePermissions('CREATE.STUDENT')
  @ApiOperation({ summary: 'Create a student' })
  create(
    @Body(new ZodValidationPipe(createStudentSchema)) body: CreateStudentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.create(body, actor.id);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.STUDENT')
  @ApiOperation({ summary: 'Update a student' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateStudentSchema)) body: UpdateStudentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.update(params.id, body, actor);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.STUDENT')
  @ApiOperation({ summary: 'Delete a student' })
  remove(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.studentsService.remove(params.id);
  }

  // --- Lifecycle -------------------------------------------------------------
  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.STUDENT')
  @ApiOperation({ summary: 'Accept a pending student' })
  accept(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.accept(params.id, actor);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.STUDENT')
  @ApiOperation({ summary: 'Reject a pending student' })
  reject(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.reject(params.id, actor, body.reason);
  }

  @Post(':id/fire')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('FIRE.STUDENT')
  @ApiOperation({ summary: 'Fire (drop out) a student' })
  fire(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.fire(params.id, actor.id, body.reason);
  }

  @Post(':id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('REVIEW.STUDENT')
  @ApiOperation({ summary: 'Send a rejected or dropped-out student back for re-review (→ pending)' })
  review(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.studentsService.review(params.id, actor);
  }

  @Post(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('REACTIVATE.STUDENT')
  @ApiOperation({ summary: 'Reactivate a fired student' })
  reactivate(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.studentsService.reactivate(params.id);
  }

  @Post(':id/graduate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('UPDATE.STUDENT')
  @ApiOperation({ summary: 'Mark a student as graduated' })
  graduate(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.studentsService.graduate(params.id);
  }
}
