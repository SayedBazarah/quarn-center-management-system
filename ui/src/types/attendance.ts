// ----------------------------------------------------------------------
// Attendance — manually-marked absences (presence of a record = absent).
// Mirrors `GET /api/attendance` and `GET /api/attendance/summary`.
// ----------------------------------------------------------------------

export type IAttendanceMarker = { _id: string; name: string; username?: string };

export type IAttendanceItem = {
  _id: string;
  studentId: string;
  /** YYYY-MM-DD */
  date: string;
  markedBy?: IAttendanceMarker | null;
  reason?: string;
  createdAt: string;
  updatedAt: string;
};

export type IAttendanceSummary = {
  year: number;
  month: number | null;
  /** Total absent days in the period. */
  absent: number;
  /** Total scheduled class days in the period (Sat–Thu; Fri excluded). */
  scheduledDays: number;
};
