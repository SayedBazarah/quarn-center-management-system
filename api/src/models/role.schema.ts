import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ collection: 'roles', timestamps: true })
export class Role extends Document {
  @Prop({ required: true, unique: true, trim: true, minlength: 2, maxlength: 50 })
  name!: string;

  @Prop({ trim: true, maxlength: 200 })
  description?: string;

  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'Permission', default: [] })
  permissions!: Types.ObjectId[];

  /** Bypasses all permission checks. Reserved for the Owner role. */
  @Prop({ default: false })
  isSuperAdmin!: boolean;

  /** System roles are protected from deletion/rename. */
  @Prop({ default: false })
  isSystem!: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
