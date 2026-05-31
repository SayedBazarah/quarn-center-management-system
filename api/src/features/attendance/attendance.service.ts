import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Attendance } from '../../models/attendance.schema';
import { StudentsService } from '../students/students.service';
import { BadRequestException } from '../../core/errors/app.exception';
import { AuthUser } from '../../shared/types';
import {
  MarkAttendanceDto,
  AttendanceQuery,
  AttendanceSummaryQuery,
} from './attendance.dto';

/**
 * Manually-marked absences. The presence of a record = absent that day.
 * Visibility piggy-backs on StudentsService.findOneForActor: an actor may only
 * see/mark attendance for a student they may see in their student list.
 */
@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name) private readonly attendanceModel: Model<Attendance>,
    private readonly studentsService: StudentsService,
  ) {}

  /** Mark a single day as absent. Idempotent — re-marking the same day is a no-op. */
  async mark(dto: MarkAttendanceDto, actor: AuthUser) {
    this.assertToday(dto.date);
    await this.studentsService.findOneForActor(dto.studentId, actor);
    const res = await this.attendanceModel
      .findOneAndUpdate(
        { studentId: dto.studentId, date: dto.date },
        {
          $setOnInsert: { studentId: dto.studentId, date: dto.date },
          $set: { markedBy: actor.id, reason: dto.reason },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .populate('markedBy', 'name username')
      .lean();
    return res;
  }

  /** Remove the absence record (the day reverts to "assumed present"). */
  async unmark(dto: MarkAttendanceDto, actor: AuthUser) {
    this.assertToday(dto.date);
    await this.studentsService.findOneForActor(dto.studentId, actor);
    await this.attendanceModel.deleteOne({ studentId: dto.studentId, date: dto.date });
    return { message: 'Attendance removed' };
  }

  /**
   * Attendance can ONLY be marked / unmarked for the current day. Past days
   * become read-only history; future days can't be pre-marked. Comparison is
   * against server local date — if the user's clock is in a slightly different
   * timezone near midnight, the request will be rejected and the user can
   * retry once the date rolls over.
   */
  private assertToday(date: string) {
    if (date !== todayLocal()) {
      throw new BadRequestException('Attendance can only be marked for today');
    }
  }

  /** Absent days in [from, to] (or all-time if both omitted). Sorted asc. */
  async findByStudent(query: AttendanceQuery, actor: AuthUser) {
    await this.studentsService.findOneForActor(query.studentId, actor);
    const filter: FilterQuery<Attendance> = { studentId: query.studentId };
    if (query.from || query.to) {
      filter.date = {};
      if (query.from) (filter.date as Record<string, string>).$gte = query.from;
      if (query.to) (filter.date as Record<string, string>).$lte = query.to;
    }
    return this.attendanceModel
      .find(filter)
      .populate('markedBy', 'name username')
      .sort({ date: 1 })
      .lean();
  }

  /**
   * Student ids marked absent today, scoped to the students the actor may see.
   * Powers the students-list "Absent today" filter/count.
   */
  async absentToday(actor: AuthUser): Promise<string[]> {
    const today = todayLocal();
    const records = await this.attendanceModel.find({ date: today }).select('studentId').lean();
    const ids = [...new Set(records.map((r) => String(r.studentId)))];
    return this.studentsService.filterVisibleStudentIds(ids, actor);
  }

  /**
   * Total absent days for `year`, optionally restricted to a single `month`.
   * Class days (Sat–Thu) are hardcoded — Friday is the only off day.
   */
  async summary(query: AttendanceSummaryQuery, actor: AuthUser) {
    await this.studentsService.findOneForActor(query.studentId, actor);
    const { year, month } = query;
    const monthOrYear = month
      ? { from: ymd(year, month, 1), to: ymd(year, month, daysInMonth(year, month)) }
      : { from: `${year}-01-01`, to: `${year}-12-31` };

    const absent = await this.attendanceModel.countDocuments({
      studentId: query.studentId,
      date: { $gte: monthOrYear.from, $lte: monthOrYear.to },
    });

    return {
      year,
      month: month ?? null,
      absent,
      scheduledDays: countClassDays(monthOrYear.from, monthOrYear.to),
    };
  }
}

// ---------------------------------------------------------------------------
// Helpers

function ymd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Server's local date as YYYY-MM-DD. */
function todayLocal(): string {
  const n = new Date();
  return ymd(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Count class days (Sat=6, Sun=0, Mon=1, Tue=2, Wed=3, Thu=4) in [from, to].
 * Friday (5) is excluded — matches the frontend Calendar tab convention.
 */
function countClassDays(from: string, to: string): number {
  const start = new Date(from + 'T00:00:00Z');
  const end = new Date(to + 'T00:00:00Z');
  let count = 0;
  for (let t = start.getTime(); t <= end.getTime(); t += 24 * 60 * 60 * 1000) {
    const day = new Date(t).getUTCDay();
    if (day !== 5) count += 1; // not Friday
  }
  return count;
}
