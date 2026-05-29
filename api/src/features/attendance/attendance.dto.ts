import { z } from 'zod';
import { objectId } from '../../shared/dto/object-id.dto';

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const markAttendanceSchema = z.object({
  studentId: objectId,
  date: dateString,
  reason: z.string().trim().max(200).optional(),
});
export type MarkAttendanceDto = z.infer<typeof markAttendanceSchema>;

export const attendanceQuerySchema = z.object({
  studentId: objectId,
  /** Inclusive YYYY-MM-DD bounds; both optional. */
  from: dateString.optional(),
  to: dateString.optional(),
});
export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;

/**
 * `/summary` returns total absent days in the period. `month` is optional —
 * if set (YYYY-MM), the count is for that month; otherwise for the full year.
 */
export const attendanceSummaryQuerySchema = z.object({
  studentId: objectId,
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12).optional(),
});
export type AttendanceSummaryQuery = z.infer<typeof attendanceSummaryQuerySchema>;
