import { Module, Global } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Permission, PermissionSchema } from '../../models/permission.schema';
import { Role, RoleSchema } from '../../models/role.schema';
import { User, UserSchema } from '../../models/user.schema';
import { Branch, BranchSchema } from '../../models/branch.schema';
import { Shift, ShiftSchema } from '../../models/shift.schema';
import { Course, CourseSchema } from '../../models/course.schema';
import { Student, StudentSchema } from '../../models/student.schema';
import { Enrollment, EnrollmentSchema } from '../../models/enrollment.schema';
import { Level, LevelSchema } from '../../models/level.schema';
import { LevelMembership, LevelMembershipSchema } from '../../models/level-membership.schema';
import { Payment, PaymentSchema } from '../../models/payment.schema';
import { Attendance, AttendanceSchema } from '../../models/attendance.schema';
import { ActivityLog, ActivityLogSchema } from '../../models/activity-log.schema';

/**
 * Registers every shared Mongoose model once, globally, so feature modules can
 * `@InjectModel(...)` without re-registering. Marked `@Global()` to keep
 * feature module imports lean.
 */
@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Permission.name, schema: PermissionSchema },
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Shift.name, schema: ShiftSchema },
      { name: Course.name, schema: CourseSchema },
      { name: Student.name, schema: StudentSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Level.name, schema: LevelSchema },
      { name: LevelMembership.name, schema: LevelMembershipSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Attendance.name, schema: AttendanceSchema },
      { name: ActivityLog.name, schema: ActivityLogSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class ModelsModule {}
