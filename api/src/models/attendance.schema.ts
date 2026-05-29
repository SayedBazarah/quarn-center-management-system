import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

/**
 * An ABSENCE record. The presence of a record means the student was absent on
 * that date; a scheduled class day with no record is treated as "present" by
 * the frontend. Dates are stored as plain `YYYY-MM-DD` strings (matches the
 * payment.period convention) so we sidestep timezone surprises when grouping
 * by month for the summary.
 */
@Schema({ collection: 'attendance', timestamps: true })
export class Attendance extends Document {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId!: Types.ObjectId;

  /** YYYY-MM-DD; uniqueness is enforced by the compound index below. */
  @Prop({ required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date!: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  markedBy!: Types.ObjectId;

  @Prop({ trim: true, maxlength: 200 })
  reason?: string;
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);

// One record per (student, day). The frontend toggles by DELETE-then-POST so
// re-marking the same day is a no-op for the unique index.
AttendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });
