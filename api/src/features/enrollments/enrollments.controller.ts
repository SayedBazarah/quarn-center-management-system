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
import { EnrollmentsService } from './enrollments.service';
import {
  createEnrollmentSchema,
  enrollmentQuerySchema,
  updateEnrollmentSchema,
  addNoteSchema,
  reasonSchema,
  CreateEnrollmentDto,
  EnrollmentQuery,
  UpdateEnrollmentDto,
  AddNoteDto,
  ReasonDto,
} from './enrollments.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Enrollments')
@ApiBearerAuth()
@Controller('api/enrollments')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get()
  @RequirePermissions('READ.ENROLLMENT')
  @ApiOperation({ summary: 'List enrollments (filter by studentId/courseId/status)' })
  findAll(@Query(new ZodQueryPipe(enrollmentQuerySchema)) query: EnrollmentQuery) {
    return this.enrollmentsService.findAll(query);
  }

  // Declared before `:id` so "pending" isn't captured as an enrollment id.
  @Get('pending')
  @RequirePermissions('ACCEPT.ENROLLMENT')
  @ApiOperation({ summary: 'List enrollments awaiting approval (branch-scoped)' })
  findPending(@CurrentUser() actor: AuthUser) {
    return this.enrollmentsService.findPending(actor);
  }

  @Get(':id')
  @RequirePermissions('READ.ENROLLMENT')
  @ApiOperation({ summary: 'Get an enrollment by id' })
  findOne(@Param(new ZodParamPipe(idParamSchema)) params: { id: string }) {
    return this.enrollmentsService.findOne(params.id);
  }

  @Post()
  @RequirePermissions('CREATE.ENROLLMENT')
  @ApiOperation({ summary: 'Enroll a student in a course' })
  create(
    @Body(new ZodValidationPipe(createEnrollmentSchema)) body: CreateEnrollmentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.create(body, actor);
  }

  @Patch(':id')
  @RequirePermissions('UPDATE.ENROLLMENT')
  @ApiOperation({ summary: 'Update an enrollment (status / assigned admin / teacher)' })
  update(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(updateEnrollmentSchema)) body: UpdateEnrollmentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.update(params.id, body, actor);
  }

  @Delete(':id')
  @RequirePermissions('DELETE.ENROLLMENT')
  @ApiOperation({ summary: 'Remove an enrollment' })
  remove(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.remove(params.id, actor);
  }

  // --- Approval --------------------------------------------------------------
  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.ENROLLMENT')
  @ApiOperation({ summary: 'Approve a pending enrollment or a staged admin/teacher change' })
  accept(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.accept(params.id, actor);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('ACCEPT.ENROLLMENT')
  @ApiOperation({ summary: 'Reject a pending enrollment or discard a staged change' })
  reject(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.reject(params.id, actor, body.reason);
  }

  // --- Notes -----------------------------------------------------------------
  // Gated by READ.ENROLLMENT so teachers (read-only otherwise) can still leave
  // notes on a student's enrolled course, alongside admins.
  @Post(':id/notes')
  @RequirePermissions('READ.ENROLLMENT')
  @ApiOperation({ summary: 'Add a note to an enrollment' })
  addNote(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @Body(new ZodValidationPipe(addNoteSchema)) body: AddNoteDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.enrollmentsService.addNote(params.id, body, actor.id);
  }
}
