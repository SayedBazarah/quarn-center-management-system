import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReportsService } from './reports.service';
import { reportRangeQuerySchema, ReportRangeQuery } from './reports.dto';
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

  @Get('staff')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Staff list with last login / last active + per-staff and per-day action counts (from the audit log)' })
  staff(@Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery) {
    return this.reportsService.staffReport(query);
  }

  @Get('finance')
  @RequirePermissions('READ.REPORTS')
  @ApiOperation({ summary: 'Money collected today / in range / all-time + current month expected-vs-collected + recent payments' })
  finance(@Query(new ZodQueryPipe(reportRangeQuerySchema)) query: ReportRangeQuery) {
    return this.reportsService.financeReport(query);
  }
}
