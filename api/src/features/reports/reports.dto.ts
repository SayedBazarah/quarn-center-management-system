import { z } from 'zod';

// All three report endpoints share a simple optional date-range query —
// inclusive bounds, YYYY-MM-DD strings (consistent with attendance.dto). Both
// optional; if both are omitted, the service falls back to a sensible default
// (e.g. last 30 days for staff activity).
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const reportRangeQuerySchema = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
  // Optional branch / shift filters. 24-hex ObjectId. Consumed by Students
  // (branchId only) and Branches (both); other endpoints ignore them.
  branchId: z
    .string()
    .regex(/^[a-f0-9]{24}$/i, 'Expected a 24-character hex ObjectId')
    .optional(),
  shiftId: z
    .string()
    .regex(/^[a-f0-9]{24}$/i, 'Expected a 24-character hex ObjectId')
    .optional(),
});
export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>;
