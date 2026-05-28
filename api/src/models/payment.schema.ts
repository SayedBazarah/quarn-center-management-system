import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { PaymentMethod, PaymentType, enumValues } from '../shared/enums';

/**
 * A fee the accountant manually collected from a student. The recurring monthly
 * subscription is the primary case: exactly one `SUBSCRIPTION` record per student
 * per `period` ("YYYY-MM"), so a student is "paid" for a month iff such a record
 * exists. The amount is copied from the student's shift `subscriptionFee` at
 * collection time (and may be overridden for a partial/discounted payment).
 * `collectedBy` records which accountant took the money.
 */
@Schema({ collection: 'payments', timestamps: true })
export class Payment extends Document {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId!: Types.ObjectId;

  /** Denormalized from the student at collection time — drives branch reporting. */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true, index: true })
  branchId!: Types.ObjectId;

  /** The shift whose fee this payment settles (the student's shift). */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Shift', default: null })
  shiftId?: Types.ObjectId | null;

  @Prop({ enum: enumValues(PaymentType), default: PaymentType.SUBSCRIPTION, index: true })
  type!: PaymentType;

  /** The month being paid for, "YYYY-MM". Set for subscriptions; null otherwise. */
  @Prop({ type: String, default: null, index: true })
  period?: string | null;

  @Prop({ required: true, min: 0 })
  amount!: number;

  @Prop({ enum: enumValues(PaymentMethod), default: PaymentMethod.CASH })
  method!: PaymentMethod;

  @Prop({ trim: true, maxlength: 300 })
  note?: string;

  /** The accountant (a User) who collected the money. */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  collectedBy!: Types.ObjectId;

  @Prop({ type: Date, default: Date.now })
  collectedAt!: Date;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  createdBy?: Types.ObjectId | null;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);

// One payment of a given type per student per period — blocks double-collecting
// the same month's subscription (and at most one registration: period null).
PaymentSchema.index({ studentId: 1, type: 1, period: 1 }, { unique: true });
