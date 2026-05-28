import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({
  // Optional: web clients send it via the httpOnly cookie instead.
  refreshToken: z.string().min(1).optional(),
});
export type RefreshDto = z.infer<typeof refreshSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .refine((p) => /[a-z]/.test(p), 'Must contain a lowercase letter')
    .refine((p) => /[A-Z]/.test(p), 'Must contain an uppercase letter')
    .refine((p) => /\d/.test(p), 'Must contain a number'),
});
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
