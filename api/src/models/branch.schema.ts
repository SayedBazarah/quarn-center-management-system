import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'branches', timestamps: true, toJSON: { virtuals: true } })
export class Branch extends Document {
  @Prop({ required: true, unique: true, trim: true, minlength: 2, maxlength: 100 })
  name!: string;

  @Prop({ trim: true, maxlength: 200 })
  address?: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ default: true })
  isActive!: boolean;
}

export const BranchSchema = SchemaFactory.createForClass(Branch);

// Expose a branch's shifts without storing them inline.
BranchSchema.virtual('shifts', {
  ref: 'Shift',
  localField: '_id',
  foreignField: 'branchId',
});
