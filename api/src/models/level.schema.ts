import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

/**
 * A Level is a named group of students ("a group of students under a title").
 * Students are registered into a level individually (each paired with a teacher
 * — see level-membership.schema). A level may optionally reference one or more
 * courses. Levels are global (not tied to a branch).
 */
@Schema({ collection: 'levels', timestamps: true })
export class Level extends Document {
  @Prop({ required: true, unique: true, trim: true, minlength: 2, maxlength: 100 })
  name!: string;

  @Prop({ trim: true, maxlength: 500 })
  description?: string;

  /** Optional courses associated with this level. */
  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Course' }], default: [] })
  courseIds!: Types.ObjectId[];

  @Prop({ default: 0 })
  order!: number;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  createdBy?: Types.ObjectId | null;
}

export const LevelSchema = SchemaFactory.createForClass(Level);
