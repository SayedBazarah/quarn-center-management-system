import { z } from 'zod';

/** Matches a 24-char hex Mongo ObjectId. */
export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

/** Standard `:id` route param schema. */
export const idParamSchema = z.object({ id: objectId });
export type IdParam = z.infer<typeof idParamSchema>;
