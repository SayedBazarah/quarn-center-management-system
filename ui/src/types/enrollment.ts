// ----------------------------------------------------------------------
// Enrollment domain types — a student's enrollment in a course, with a
// per-enrollment admin + teacher and notes. Mirrors the populated shape from
// `GET /api/enrollments`.
// ----------------------------------------------------------------------

export type EnrollmentStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'REJECTED';

export type INoteAuthor = { _id: string; name: string };

export type IEnrollmentNote = {
  _id: string;
  text: string;
  authorId?: INoteAuthor | null;
  /** True for auto-generated audit notes (assignment changes). */
  system?: boolean;
  createdAt: string;
};

export type IEnrollmentCourse = {
  _id: string;
  name: string;
  duration?: number;
  durationUnit?: string;
  price?: number;
  /** True when this course is actually a complete level. */
  isLevel?: boolean;
};

export type IEnrollmentStaff = { _id: string; name: string; username?: string };

export type IEnrollmentStudentRef = {
  _id: string;
  name: string;
  phone?: string;
  status?: string;
  avatar?: string;
  branchId?: { _id: string; name: string } | null;
  shiftId?: { _id: string; name: string } | null;
};

/**
 * A change awaiting approval — either a requested status change (`status` set,
 * e.g. COMPLETED) OR an admin/teacher reassignment.
 */
export type IEnrollmentPendingChange = {
  status?: EnrollmentStatus | null;
  adminId?: IEnrollmentStaff | null;
  teacherId?: IEnrollmentStaff | null;
  requestedBy?: IEnrollmentStaff | null;
  requestedAt?: string;
};

export type IEnrollmentItem = {
  id: string;
  _id: string;
  studentId: IEnrollmentStudentRef | string;
  courseId?: IEnrollmentCourse | null;
  status: EnrollmentStatus;
  startDate: string;
  enrolledAt: string;
  completedAt?: string | null;
  adminId?: IEnrollmentStaff | null;
  teacherId?: IEnrollmentStaff | null;
  notes: IEnrollmentNote[];
  /** Set when an admin/teacher change is awaiting approval. */
  pendingChange?: IEnrollmentPendingChange | null;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

/** Payload for creating an enrollment. */
export type IEnrollmentCreateInput = {
  studentId: string;
  courseId: string;
  startDate?: string;
  adminId?: string;
  teacherId?: string;
};

/** Patchable fields. `null` clears an assignment. */
export type IEnrollmentUpdateInput = {
  status?: EnrollmentStatus;
  adminId?: string | null;
  teacherId?: string | null;
};
