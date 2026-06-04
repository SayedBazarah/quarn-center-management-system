import { z } from 'zod';
import { Gender, enumValues } from '../../shared/enums';
import { objectId } from '../../shared/dto/object-id.dto';
import { paginationSchema } from '../../shared/dto/pagination.dto';

const passwordField = z
  .string()
  .min(6, 'Password must be at least 6 characters')
  .max(128);

export const createUserSchema = z.object({
  name: z.string().trim().min(3).max(100),
  username: z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_.]+$/, 'Letters, numbers, _ and . only'),
  password: passwordField,
  email: z.string().email().toLowerCase().optional(),
  phone: z.string().trim().optional(),
  nationalId: z.string().trim().optional(),
  gender: z.enum(enumValues(Gender) as [string, ...string[]]).optional(),
  roleId: objectId,
  branchIds: z.array(objectId).default([]),
  isActive: z.boolean().default(true),
});
export type CreateUserDto = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    username: z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_.]+$/),
    password: passwordField,
    email: z.string().email().toLowerCase().nullable(),
    phone: z.string().trim().nullable(),
    nationalId: z.string().trim().nullable(),
    gender: z.enum(enumValues(Gender) as [string, ...string[]]),
    roleId: objectId,
    branchIds: z.array(objectId),
    isActive: z.boolean(),
  })
  .partial();
export type UpdateUserDto = z.infer<typeof updateUserSchema>;

/** Optional reason supplied when the Owner rejects a pending user. */
export const userRejectSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});
export type UserRejectDto = z.infer<typeof userRejectSchema>;

export const userQuerySchema = paginationSchema.extend({
  roleId: objectId.optional(),
  branchId: objectId.optional(),
  isActive: z.coerce.boolean().optional(),
});
export type UserQuery = z.infer<typeof userQuerySchema>;
