import { z } from 'zod';
import { Gender, StudentStatus, enumValues } from '../../shared/enums';
import { objectId } from '../../shared/dto/object-id.dto';
import { paginationSchema } from '../../shared/dto/pagination.dto';

export const createStudentSchema = z.object({
  name: z.string().trim().min(3).max(100),
  phone: z.string().trim().min(1),
  email: z.string().email().toLowerCase().optional(),
  nationalId: z.string().trim().optional(),
  avatar: z.string().trim().url().optional(),
  birthDate: z.coerce.date().optional(),
  gender: z.enum(enumValues(Gender) as [string, ...string[]]).optional(),
  address: z.string().trim().max(200).optional(),
  branchId: objectId,
  shiftId: objectId,
  courseId: objectId.optional(),
  parentName: z.string().trim().max(100).optional(),
  parentPhone: z.string().trim().optional(),
});
export type CreateStudentDto = z.infer<typeof createStudentSchema>;

// Lifecycle/status fields are managed via dedicated endpoints, not here.
export const updateStudentSchema = createStudentSchema.partial();
export type UpdateStudentDto = z.infer<typeof updateStudentSchema>;

export const studentQuerySchema = paginationSchema.extend({
  status: z.enum(enumValues(StudentStatus) as [string, ...string[]]).optional(),
  branchId: objectId.optional(),
  shiftId: objectId.optional(),
  courseId: objectId.optional(),
});
export type StudentQuery = z.infer<typeof studentQuerySchema>;

export const reasonSchema = z.object({
  reason: z.string().trim().min(1, 'A reason is required').max(200),
});
export type ReasonDto = z.infer<typeof reasonSchema>;
