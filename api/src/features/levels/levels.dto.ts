import { z } from 'zod';
import { objectId } from '../../shared/dto/object-id.dto';
import { paginationSchema } from '../../shared/dto/pagination.dto';

export const createLevelSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  courseIds: z.array(objectId).default([]),
  order: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CreateLevelDto = z.infer<typeof createLevelSchema>;

export const updateLevelSchema = createLevelSchema.partial();
export type UpdateLevelDto = z.infer<typeof updateLevelSchema>;

export const levelQuerySchema = paginationSchema.extend({
  isActive: z.coerce.boolean().optional(),
  // Filter to levels taught by this teacher (via their memberships).
  teacherId: objectId.optional(),
});
export type LevelQuery = z.infer<typeof levelQuerySchema>;

export const registerMemberSchema = z.object({
  studentId: objectId,
  teacherId: objectId,
});
export type RegisterMemberDto = z.infer<typeof registerMemberSchema>;

export const updateMemberSchema = z.object({
  teacherId: objectId,
});
export type UpdateMemberDto = z.infer<typeof updateMemberSchema>;

export const membershipQuerySchema = z.object({
  studentId: objectId.optional(),
  teacherId: objectId.optional(),
});
export type MembershipQuery = z.infer<typeof membershipQuerySchema>;

/** `:id/members/:memberId` route params. */
export const memberParamSchema = z.object({ id: objectId, memberId: objectId });
export type MemberParam = z.infer<typeof memberParamSchema>;
