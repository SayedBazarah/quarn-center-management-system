import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

/**
 * Per-write audit log. The audit interceptor records one entry for every
 * successful (or failed) POST/PATCH/DELETE on `/api/*` by an authenticated
 * actor, so the Reports module can answer "actions per day" / "actions by
 * staff". GETs are intentionally not logged — they'd dwarf the writes.
 *
 * `action` is the route's @RequirePermissions code when available (e.g.
 * `CREATE.STUDENT`, `COLLECT.SUBSCRIPTION`); otherwise it falls back to
 * `${method} ${path}`. The exception filter logs both successful and failed
 * requests so 4xx / 5xx don't go invisible.
 */
@Schema({ collection: 'activity_logs', timestamps: { createdAt: true, updatedAt: false } })
export class ActivityLog extends Document {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  actorId!: Types.ObjectId;

  @Prop({ required: true, trim: true, index: true })
  action!: string;

  /** Resource family — e.g. `student`, `payment`, `branch`. Derived from path. */
  @Prop({ trim: true, index: true })
  resource?: string;

  /** Target resource id when knowable from the URL params, otherwise null. */
  @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
  resourceId?: Types.ObjectId | null;

  @Prop({ trim: true })
  method?: string;

  @Prop({ trim: true })
  path?: string;

  @Prop({ type: Number, index: true })
  status?: number;

  @Prop({ trim: true })
  ip?: string;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);

// Common queries — group by actor or by day for the staff reports.
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ actorId: 1, createdAt: -1 });
