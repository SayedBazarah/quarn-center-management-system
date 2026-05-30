import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

/**
 * Registers a single student into a level, paired with the teacher who teaches
 * them there. Different students in the same level can have different teachers
 * (so a level can be filtered by teacher). A student can belong to ONE level at
 * a time — enforced by the unique index on `studentId`.
 */
@Schema({ collection: 'level_memberships', timestamps: true })
export class LevelMembership extends Document {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Level', required: true, index: true })
  levelId!: Types.ObjectId;

  /** Unique → a student is in at most one level at a time. */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Student', required: true, unique: true })
  studentId!: Types.ObjectId;

  /** The teacher teaching this student in this level (required at registration). */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  teacherId!: Types.ObjectId;

  @Prop({ type: Date, default: Date.now })
  joinedAt!: Date;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
  createdBy?: Types.ObjectId | null;
}

export const LevelMembershipSchema = SchemaFactory.createForClass(LevelMembership);
