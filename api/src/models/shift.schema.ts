import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

/**
 * A time-band within a branch that students are assigned to. Fees live here:
 * a one-time `registrationFee` and a recurring monthly `subscriptionFee`.
 */
@Schema({ collection: 'shifts', timestamps: true })
export class Shift extends Document {
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 100 })
  name!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Branch', required: true, index: true })
  branchId!: Types.ObjectId;

  /** Free-form "HH:mm" labels; kept as strings for display flexibility. */
  @Prop({ trim: true })
  startTime?: string;

  @Prop({ trim: true })
  endTime?: string;

  @Prop({ required: true, min: 0, default: 0 })
  registrationFee!: number;

  @Prop({ required: true, min: 0, default: 0 })
  subscriptionFee!: number;

  @Prop({ default: true })
  isActive!: boolean;
}

export const ShiftSchema = SchemaFactory.createForClass(Shift);

// A shift name is unique within its branch (not globally).
ShiftSchema.index({ branchId: 1, name: 1 }, { unique: true });
