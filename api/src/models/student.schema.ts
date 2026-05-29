import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { Gender, StudentStatus, enumValues } from '../shared/enums';

/**
 * A student enrolled in the system. Assigned to a branch + shift (which carry
 * the fees), plus an admin and a teacher (both system `User`s). `registrationFeePaid`
 * enforces the "registration fee collected once per student" rule (the pass-2
 * payments module flips it).
 */
@Schema({ collection: 'students', timestamps: true })
export class Student extends Document {
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 100 })
  name!: string;

  @Prop({ trim: true, lowercase: true })
  email?: string;

  @Prop({ required: true, trim: true })
  phone!: string;

  @Prop({ trim: true, unique: true, sparse: true })
  nationalId?: string;

  @Prop({ trim: true })
  avatar?: string;

  @Prop({ type: Date })
  birthDate?: Date;

  @Prop({ enum: enumValues(Gender) })
  gender?: Gender;

  @Prop({ trim: true, maxlength: 200 })
  address?: string;

  @Prop({ enum: enumValues(StudentStatus), default: StudentStatus.PENDING, index: true })
  status!: StudentStatus;

  // --- Assignments -----------------------------------------------------------
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true, index: true })
  branchId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Shift', required: true, index: true })
  shiftId!: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Course', default: null })
  courseId?: Types.ObjectId | null;

  // NOTE: admin & teacher are assigned per ENROLLMENT (see enrollment.schema),
  // not directly on the student.

  // --- Guardian (lightweight; full parent module is out of pass-1 scope) -----
  @Prop({ trim: true })
  parentName?: string;

  @Prop({ trim: true })
  parentPhone?: string;

  // --- Billing flag ----------------------------------------------------------
  /** One-time registration fee collected? Enforced once per student. */
  @Prop({ default: false })
  registrationFeePaid!: boolean;

  // --- Lifecycle tracking ----------------------------------------------------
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

  @Prop({ default: false })
  fired!: boolean;

  @Prop({ type: Date, default: null })
  firedAt?: Date | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  firedBy?: Types.ObjectId | null;

  @Prop({ trim: true, maxlength: 200 })
  fireReason?: string;

  @Prop({ type: Date, default: null })
  graduatedAt?: Date | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  createdBy?: Types.ObjectId | null;

  // Non-approver edits (Teacher / Supervisor) stage here instead of mutating the
  // student directly; an approver applies or discards via accept/reject. Stored
  // as a free-form subset of the CreateStudentDto fields (whatever the requester
  // wanted to change). Mirrors the enrollment.pendingChange pattern.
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
}

export const StudentSchema = SchemaFactory.createForClass(Student);

StudentSchema.index({ branchId: 1, status: 1 });
StudentSchema.index({ name: 'text', phone: 'text' });
