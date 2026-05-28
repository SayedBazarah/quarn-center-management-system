import { z } from 'zod';
import { PERMISSION_CODES } from '../../shared/permissions';

const permissionCodes = z
  .array(z.enum(PERMISSION_CODES as [string, ...string[]]))
  .default([])
  .describe('Permission codes (VERB.RESOURCE)');

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(200).optional(),
  permissions: permissionCodes,
});
export type CreateRoleDto = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(200).nullable(),
    permissions: z.array(z.enum(PERMISSION_CODES as [string, ...string[]])),
  })
  .partial();
export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;
