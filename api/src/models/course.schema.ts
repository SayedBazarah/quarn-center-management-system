import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { DurationUnit, enumValues } from '../shared/enums';

@Schema({ collection: 'courses', timestamps: true })
export class Course extends Document {
  @Prop({ required: true, unique: true, trim: true, minlength: 2, maxlength: 100 })
  name!: string;

  /** Numeric length, interpreted together with `durationUnit`. */
  @Prop({ min: 1 })
  duration?: number;

  @Prop({ enum: enumValues(DurationUnit), default: DurationUnit.MONTH })
  durationUnit!: DurationUnit;

  @Prop({ min: 0, default: 0 })
  price!: number;

  @Prop({ default: 0 })
  order!: number;

  @Prop({ trim: true, maxlength: 500 })
  description?: string;

  @Prop({ default: true })
  isActive!: boolean;

  /**
   * A course that is actually a complete "level". Levels and courses share this
   * one model — `isLevel` is the only thing that tells them apart.
   */
  @Prop({ default: false })
  isLevel!: boolean;
}

export const CourseSchema = SchemaFactory.createForClass(Course);
