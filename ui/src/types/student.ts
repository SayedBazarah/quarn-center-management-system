// ----------------------------------------------------------------------
// Student domain types — mirror the populated shape returned by the NestJS API
// (`GET /api/students`). Populated refs come back as `{ _id, name, ... }`.
// ----------------------------------------------------------------------

export type StudentStatus = 'PENDING' | 'ACTIVE' | 'LATE' | 'DROPOUT' | 'GRADUATED' | 'REJECTED';

export type StudentGender = 'MALE' | 'FEMALE';

export type INamedRef = { _id: string; name: string };

export type IShiftRef = {
  _id: string;
  name: string;
  startTime?: string;
  endTime?: string;
  registrationFee: number;
  subscriptionFee: number;
};

export type IStaffRef = { _id: string; name: string; username?: string };

export type IStudentItem = {
  id: string;
  _id: string;
  name: string;
  email?: string;
  phone: string;
  nationalId?: string;
  avatar?: string;
  birthDate?: string | null;
  gender?: StudentGender;
  address?: string;
  status: StudentStatus;
  branchId?: INamedRef | null;
  shiftId?: IShiftRef | null;
  parentName?: string;
  parentPhone?: string;
  registrationFeePaid: boolean;
  // Lifecycle tracking (drives the Logs tab)
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string;
  fired?: boolean;
  firedAt?: string | null;
  fireReason?: string;
  graduatedAt?: string | null;
  /** User id who registered the student (raw ObjectId string; not populated). */
  createdBy?: string | null;
  /**
   * A non-approver's (Teacher/Supervisor) staged edit awaiting approval.
   * The `changes` are a partial of CreateStudentDto — fields the requester
   * proposed to change. Cleared when an approver accepts or rejects.
   */
  pendingChange?: {
    changes: Partial<IStudentCreateInput> & { courseId?: string | null };
    requestedBy?: { _id: string; name: string; username?: string } | string | null;
    requestedAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  // UI-only: the student's current level + its teacher/admin (derived from the
  // active level enrollment in the list view — not part of the API student payload).
  levelId?: string;
  levelName?: string;
  levelTeacher?: string;
  levelAdmin?: string;
  /** UI-only: true when the student has an active, overdue course/level enrollment. */
  isLate?: boolean;
};

export type IStudentTableFilters = {
  name: string;
  status: string;
  // Multi-select filters — empty array means "no filter" (show all).
  branch: string[];
  shift: string[];
  admin: string[];
  teacher: string[];
  level: string;
};

/** Payload posted to `POST /api/students`. */
export type IStudentCreateInput = {
  name: string;
  phone: string;
  email?: string;
  nationalId?: string;
  birthDate?: string | null;
  gender?: StudentGender | '';
  address?: string;
  branchId: string;
  shiftId: string;
  parentName?: string;
  parentPhone?: string;
};

/**
 * Generic option used by the create-form dropdowns. Staff options (admins /
 * teachers) also carry the branches they work in, so callers can scope the
 * dropdown to a given branch (staff can belong to more than one branch).
 */
export type IStudentOption = { value: string; label: string; branchIds?: string[] };
