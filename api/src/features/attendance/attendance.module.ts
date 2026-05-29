import { Module } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { StudentsModule } from '../students/students.module';

/**
 * Imports StudentsModule for visibility scoping — AttendanceService delegates
 * `can this actor see this student?` to StudentsService.findOneForActor.
 */
@Module({
  imports: [StudentsModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
