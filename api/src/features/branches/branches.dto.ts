import { z } from 'zod';
import { objectId } from '../../shared/dto/object-id.dto';
import { paginationSchema } from '../../shared/dto/pagination.dto';

// --- Branches ----------------------------------------------------------------
export const createBranchSchema = z.object({
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().max(200).optional(),
  phone: z.string().trim().optional(),
  isActive: z.boolean().default(true),
});
export type CreateBranchDto = z.infer<typeof createBranchSchema>;

export const updateBranchSchema = createBranchSchema.partial();
export type UpdateBranchDto = z.infer<typeof updateBranchSchema>;

export const branchQuerySchema = paginationSchema.extend({
  isActive: z.coerce.boolean().optional(),
});
export type BranchQuery = z.infer<typeof branchQuerySchema>;

// --- Shifts ------------------------------------------------------------------
const timeField = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:mm')
  .optional();

export const createShiftSchema = z.object({
  name: z.string().trim().min(2).max(100),
  startTime: timeField,
  endTime: timeField,
  registrationFee: z.coerce.number().min(0).default(0),
  subscriptionFee: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});
export type CreateShiftDto = z.infer<typeof createShiftSchema>;

export const updateShiftSchema = createShiftSchema.partial();
export type UpdateShiftDto = z.infer<typeof updateShiftSchema>;

// --- Params ------------------------------------------------------------------
export const branchIdParamSchema = z.object({ branchId: objectId });
export const shiftParamsSchema = z.object({ branchId: objectId, shiftId: objectId });
