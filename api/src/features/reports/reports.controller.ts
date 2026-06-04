import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReportsService } from './reports.service';
import { reportRangeQuerySchema, ReportRangeQuery } from './reports.dto';
import { AuthUser } from '../../shared/types';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('api/reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('students')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Student totals + per-branch / per-status breakdown + new and re-reviewed in range' })
  students(@Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery) {
    return this.reportsService.studentsReport(query);
  }

  @Get('branches')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Per-branch operational snapshot — totals, today absent, fired, new students, changes, this-month finance' })
  branches(
    @Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.reportsService.branchesReport(query, actor);
  }

  @Get('staff')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Staff list with last login / last active + per-staff and per-day action counts (from the audit log)' })
  staff(@Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery) {
    return this.reportsService.staffReport(query);
  }

  @Get('finance')
  @RequirePermissions('READ.FINANCE')
  @ApiOperation({ summary: 'Money collected today / in range / all-time + current month expected-vs-collected + recent payments' })
  finance(@Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery) {
    return this.reportsService.financeReport(query);
  }

  @Get('overview')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Role-aware overview: scoped totals + an activity feed tailored to the actor role' })
  overview(
    @Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.reportsService.overviewReport(actor, query);
  }
}
