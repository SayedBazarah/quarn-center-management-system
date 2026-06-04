/**
 * Cross-cutting enums shared by schemas, DTOs and services. Kept as `as const`
 * objects + value-union types so they work both as Mongoose `enum` arrays and
 * as TypeScript types / Zod `z.nativeEnum`.
 */

export const Gender = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const StudentStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  LATE: 'LATE',
  DROPOUT: 'DROPOUT',
  GRADUATED: 'GRADUATED',
  REJECTED: 'REJECTED',
} as const;
export type StudentStatus = (typeof StudentStatus)[keyof typeof StudentStatus];

/** Staff account approval state. New users created by a non-Owner stay PENDING
 *  (cannot log in) until the Owner approves them. */
export const UserStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const DurationUnit = {
  DAY: 'DAY',
  WEEK: 'WEEK',
  MONTH: 'MONTH',
} as const;
export type DurationUnit = (typeof DurationUnit)[keyof typeof DurationUnit];

export const EnrollmentStatus = {
  // Created by a non-approver (e.g. a Supervisor) — awaits admin/owner approval.
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  DROPPED: 'DROPPED',
  // A pending enrollment that an approver rejected.
  REJECTED: 'REJECTED',
} as const;
export type EnrollmentStatus = (typeof EnrollmentStatus)[keyof typeof EnrollmentStatus];

/** How a manually-collected payment was tendered (the accountant records this). */
export const PaymentMethod = {
  CASH: 'CASH',
  CARD: 'CARD',
  TRANSFER: 'TRANSFER',
  OTHER: 'OTHER',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

/**
 * What a payment is for. `SUBSCRIPTION` is the recurring monthly fee (one record
 * per student per month); `REGISTRATION` is the one-time joining fee. Only the
 * subscription flow is wired today; the type keeps the collection extensible.
 */
export const PaymentType = {
  SUBSCRIPTION: 'SUBSCRIPTION',
  REGISTRATION: 'REGISTRATION',
} as const;
export type PaymentType = (typeof PaymentType)[keyof typeof PaymentType];

export const enumValues = <T extends Record<string, string>>(e: T): string[] => Object.values(e);
