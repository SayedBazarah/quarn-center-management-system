import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { Gender, UserStatus, enumValues } from '../shared/enums';

/**
 * A system user — covers every staff role (Owner / Admin / Supervisor /
 * Teacher / Accountant). The actual capabilities come from the linked `Role`
 * and its permissions, not from a fixed role field.
 */
@Schema({
  collection: 'users',
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      delete (ret as any).password;
      delete (ret as any).__v;
      return ret;
    },
  },
})
export class User extends Document {
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 100 })
  name!: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 30 })
  username!: string;

  @Prop({ trim: true, lowercase: true, unique: true, sparse: true })
  email?: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true, unique: true, sparse: true })
  nationalId?: string;

  @Prop({ enum: enumValues(Gender) })
  gender?: Gender;

  /** argon2 hash. `select: false` keeps it out of every query by default. */
  @Prop({ required: true, select: false })
  password!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Role', required: true, index: true })
  roleId!: Types.ObjectId;

  /** Branches this user is scoped to (empty = all branches). */
  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'Branch', default: [] })
  branchIds!: Types.ObjectId[];

  @Prop({ default: true })
  isActive!: boolean;

  /**
   * Approval state. Defaults to ACTIVE so existing/seeded/Owner-created users are
   * unaffected; a user an Admin creates is set to PENDING (can't log in) until
   * the Owner approves. See [[quran-approvals]] pattern.
   */
  @Prop({ enum: enumValues(UserStatus), default: UserStatus.ACTIVE, index: true })
  status!: UserStatus;

  /**
   * An Admin's staged create/update awaiting Owner approval. `changes` is a
   * partial of the user fields (password pre-hashed if present). Cleared on
   * accept/reject.
   */
  @Prop({
    type: {
      changes: { type: MongooseSchema.Types.Mixed, required: true },
      requestedBy: { type: MongooseSchema.Types.ObjectId, ref: 'User', required: true },
      requestedAt: { type: Date, required: true },
    },
    default: null,
    _id: false,
  })
  pendingChange?: {
    changes: Record<string, unknown>;
    requestedBy: Types.ObjectId;
    requestedAt: Date;
  } | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  acceptedBy?: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  acceptedAt?: Date | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  rejectedBy?: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  rejectedAt?: Date | null;

  @Prop({ trim: true, maxlength: 200 })
  rejectionReason?: string;

  /** Bumped to invalidate all outstanding tokens (logout-all / password change). */
  @Prop({ default: 1 })
  tokenVersion!: number;

  @Prop({ type: Date, default: null })
  lastLoginAt?: Date | null;

  /** Bumped by the audit interceptor on every authenticated API request so
   * the Staff report can show "last active" beyond just last login. */
  @Prop({ type: Date, default: null })
  lastActiveAt?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
