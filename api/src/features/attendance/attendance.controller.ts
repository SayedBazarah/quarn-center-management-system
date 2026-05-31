import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import {
  markAttendanceSchema,
  attendanceQuerySchema,
  attendanceSummaryQuerySchema,
  MarkAttendanceDto,
  AttendanceQuery,
  AttendanceSummaryQuery,
} from './attendance.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { AuthUser } from '../../shared/types';

@ApiTags('Attendance')
@ApiBearerAuth()
@Controller('api/attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get()
  @RequirePermissions('READ.STUDENT')
  @ApiOperation({ summary: 'List absences for a student (optionally bounded by date range)' })
  findByStudent(
    @Query(new ZodQueryPipe(attendanceQuerySchema)) query: AttendanceQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.attendanceService.findByStudent(query, actor);
  }

  @Get('absent-today')
  @RequirePermissions('READ.STUDENT')
  @ApiOperation({ summary: 'Student ids absent today (visibility-scoped)' })
  absentToday(@CurrentUser() actor: AuthUser) {
    return this.attendanceService.absentToday(actor);
  }

  @Get('summary')
  @RequirePermissions('READ.STUDENT')
  @ApiOperation({ summary: 'Absent / scheduled-day counts for a year (or year+month)' })
  summary(
    @Query(new ZodQueryPipe(attendanceSummaryQuerySchema)) query: AttendanceSummaryQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.attendanceService.summary(query, actor);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('MARK.ATTENDANCE')
  @ApiOperation({ summary: 'Mark a student absent on a specific day (idempotent)' })
  mark(
    @Body(new ZodValidationPipe(markAttendanceSchema)) body: MarkAttendanceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.attendanceService.mark(body, actor);
  }

  @Delete()
  @RequirePermissions('MARK.ATTENDANCE')
  @ApiOperation({ summary: 'Undo an absence record (revert to assumed present)' })
  unmark(
    @Body(new ZodValidationPipe(markAttendanceSchema)) body: MarkAttendanceDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.attendanceService.unmark(body, actor);
  }
}
