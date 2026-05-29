import { z } from 'zod';
import { PaymentMethod, PaymentType, enumValues } from '../../shared/enums';
import { objectId } from '../../shared/dto/object-id.dto';

/** A subscription month, "YYYY-MM" (e.g. "2026-05"). */
export const periodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Period must be in YYYY-MM format');

/**
 * Collect a student's monthly subscription. `amount` defaults to the student's
 * shift `subscriptionFee` when omitted (override for a partial/discounted month).
 */
export const collectSubscriptionSchema = z.object({
  studentId: objectId,
  period: periodSchema,
  amount: z.coerce.number().min(0).optional(),
  method: z.enum(enumValues(PaymentMethod) as [string, ...string[]]).optional(),
  note: z.string().trim().max(300).optional(),
});
export type CollectSubscriptionDto = z.infer<typeof collectSubscriptionSchema>;

/** Filters for the raw payment list (e.g. a student's payment history). */
export const paymentQuerySchema = z.object({
  studentId: objectId.optional(),
  branchId: objectId.optional(),
  period: periodSchema.optional(),
  type: z.enum(enumValues(PaymentType) as [string, ...string[]]).optional(),
});
export type PaymentQuery = z.infer<typeof paymentQuerySchema>;

/**
 * Drives the accountant dashboard: for a month + (optional) branch/shift, who
 * has paid and who hasn't. Period defaults to the current month in the service.
 */
export const subscriptionStatusQuerySchema = z.object({
  period: periodSchema.optional(),
  branchId: objectId.optional(),
  shiftId: objectId.optional(),
});
export type SubscriptionStatusQuery = z.infer<typeof subscriptionStatusQuerySchema>;

/**
 * One-time registration fee — paid once per student. No `period`, since it's
 * not month-bound. `amount` defaults to the shift's `registrationFee`.
 */
export const collectRegistrationSchema = z.object({
  studentId: objectId,
  amount: z.coerce.number().min(0).optional(),
  method: z.enum(enumValues(PaymentMethod) as [string, ...string[]]).optional(),
  note: z.string().trim().max(300).optional(),
});
export type CollectRegistrationDto = z.infer<typeof collectRegistrationSchema>;

/** Drives the registration-fee dashboard tab. Branch/shift filters mirror the
 * subscription status query — registration has no period dimension. */
export const registrationStatusQuerySchema = z.object({
  branchId: objectId.optional(),
  shiftId: objectId.optional(),
});
export type RegistrationStatusQuery = z.infer<typeof registrationStatusQuerySchema>;

/** Query for `GET /api/payments/bills?studentId=` — derived bill list. */
export const studentBillsQuerySchema = z.object({
  studentId: objectId,
});
export type StudentBillsQuery = z.infer<typeof studentBillsQuerySchema>;
