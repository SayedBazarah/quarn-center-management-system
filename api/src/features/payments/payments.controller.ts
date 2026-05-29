import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import {
  collectSubscriptionSchema,
  collectRegistrationSchema,
  paymentQuerySchema,
  registrationStatusQuerySchema,
  studentBillsQuerySchema,
  subscriptionStatusQuerySchema,
  CollectSubscriptionDto,
  CollectRegistrationDto,
  PaymentQuery,
  RegistrationStatusQuery,
  StudentBillsQuery,
  SubscriptionStatusQuery,
} from './payments.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { ZodQueryPipe } from '../../core/pipes/zod-query.pipe';
import { ZodParamPipe } from '../../core/pipes/zod-param.pipe';
import { RequirePermissions } from '../../core/decorators/require-permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { idParamSchema } from '../../shared/dto/object-id.dto';
import { AuthUser } from '../../shared/types';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('api/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @RequirePermissions('READ.PAYMENT')
  @ApiOperation({ summary: 'List payment records (filter by studentId/branchId/period/type)' })
  findAll(@Query(new ZodQueryPipe(paymentQuerySchema)) query: PaymentQuery) {
    return this.paymentsService.findAll(query);
  }

  @Get('subscriptions/status')
  @RequirePermissions('READ.PAYMENT')
  @ApiOperation({ summary: 'Subscription collection status for a month (paid / unpaid + totals)' })
  subscriptionStatus(
    @Query(new ZodQueryPipe(subscriptionStatusQuerySchema)) query: SubscriptionStatusQuery,
  ) {
    return this.paymentsService.subscriptionStatus(query);
  }

  @Get('registration/status')
  @RequirePermissions('READ.PAYMENT')
  @ApiOperation({ summary: 'Registration-fee collection status (paid / unpaid + totals)' })
  registrationStatus(
    @Query(new ZodQueryPipe(registrationStatusQuerySchema)) query: RegistrationStatusQuery,
  ) {
    return this.paymentsService.registrationStatus(query);
  }

  @Get('bills')
  @RequirePermissions('READ.PAYMENT')
  @ApiOperation({ summary: "Student's subscription bills (one per month from acceptedAt → current; paid/unpaid + first-month proration)" })
  studentBills(
    @Query(new ZodQueryPipe(studentBillsQuerySchema)) query: StudentBillsQuery,
  ) {
    return this.paymentsService.getStudentBills(query);
  }

  @Post()
  @RequirePermissions('COLLECT.SUBSCRIPTION')
  @ApiOperation({ summary: "Collect a student's monthly subscription" })
  collect(
    @Body(new ZodValidationPipe(collectSubscriptionSchema)) body: CollectSubscriptionDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.collect(body, actor);
  }

  @Post('registration')
  @RequirePermissions('COLLECT.REGISTRATION')
  @ApiOperation({ summary: "Collect a student's one-time registration fee" })
  collectRegistration(
    @Body(new ZodValidationPipe(collectRegistrationSchema)) body: CollectRegistrationDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.collectRegistration(body, actor);
  }

  @Delete(':id')
  @RequirePermissions('COLLECT.SUBSCRIPTION')
  @ApiOperation({ summary: 'Remove a payment record (undo a wrongly-collected payment, Owner only)' })
  remove(
    @Param(new ZodParamPipe(idParamSchema)) params: { id: string },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.paymentsService.remove(params.id, actor);
  }
}
