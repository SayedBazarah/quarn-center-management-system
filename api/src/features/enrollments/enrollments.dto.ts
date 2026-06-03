import { z } from 'zod';
import { EnrollmentStatus, enumValues } from '../../shared/enums';
import { objectId } from '../../shared/dto/object-id.dto';

export const createEnrollmentSchema = z.object({
  studentId: objectId,
  courseId: objectId,
  startDate: z.coerce.date().optional(),
  // Every enrollment must have an admin/supervisor and a teacher.
  adminId: objectId,
  teacherId: objectId,
});
export type CreateEnrollmentDto = z.infer<typeof createEnrollmentSchema>;

export const enrollmentQuerySchema = z.object({
  studentId: objectId.optional(),
  courseId: objectId.optional(),
  adminId: objectId.optional(),
  teacherId: objectId.optional(),
  status: z.enum(enumValues(EnrollmentStatus) as [string, ...string[]]).optional(),
});
export type EnrollmentQuery = z.infer<typeof enrollmentQuerySchema>;

// `null` clears an assignment; omitting a field leaves it unchanged.
export const updateEnrollmentSchema = z
  .object({
    status: z.enum(enumValues(EnrollmentStatus) as [string, ...string[]]),
    adminId: objectId.nullable(),
    teacherId: objectId.nullable(),
  })
  .partial();
export type UpdateEnrollmentDto = z.infer<typeof updateEnrollmentSchema>;

export const addNoteSchema = z.object({
  text: z.string().trim().min(1, 'A note cannot be empty').max(1000),
});
export type AddNoteDto = z.infer<typeof addNoteSchema>;

export const reasonSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required').max(200),
});
export type ReasonDto = z.infer<typeof reasonSchema>;
