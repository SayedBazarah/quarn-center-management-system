import { z } from 'zod';
import { DurationUnit, enumValues } from '../../shared/enums';
import { paginationSchema } from '../../shared/dto/pagination.dto';

export const createCourseSchema = z.object({
  name: z.string().trim().min(2).max(100),
  duration: z.coerce.number().int().min(1).optional(),
  durationUnit: z.enum(enumValues(DurationUnit) as [string, ...string[]]).default(DurationUnit.MONTH),
  price: z.coerce.number().min(0).default(0),
  order: z.coerce.number().int().default(0),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
  isLevel: z.boolean().default(false),
});
export type CreateCourseDto = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = createCourseSchema.partial();
export type UpdateCourseDto = z.infer<typeof updateCourseSchema>;

export const courseQuerySchema = paginationSchema.extend({
  isActive: z.coerce.boolean().optional(),
  isLevel: z.coerce.boolean().optional(),
});
export type CourseQuery = z.infer<typeof courseQuerySchema>;
