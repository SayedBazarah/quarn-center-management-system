// ----------------------------------------------------------------------
// Report types — mirror the three /api/reports/* endpoint shapes.
// ----------------------------------------------------------------------

export type IReportRange = { from: string; to: string };

// --- Overview (role-aware) ---------------------------------------------

export type IReportFeedEntry = {
  id: string;
  createdAt: string;
  action: string;
  actorName: string;
  actorRole?: string | null;
  resource?: string | null;
  targetName?: string | null;
  status?: number | null;
};

export type IReportOverview = {
  role: string;
  range: IReportRange;
  totals: { totalStudents: number; absentsInRange: number; lateStudents: number };
  feed: IReportFeedEntry[];
};

// --- Students -----------------------------------------------------------

export type IStudentStatusCount = { status: string; count: number };
export type IStudentBranchCount = { branchId: string; name: string; count: number };

export type IStudentsReport = {
  range: IReportRange;
  total: number;
  newInRange: number;
  reviewedInRange: number;
  byStatus: IStudentStatusCount[];
  byBranch: IStudentBranchCount[];
  enrollments: IEnrollmentsSubReport;
  late: ILateSubReport;
};

export type IEnrollmentsSubReport = {
  total: number;
  pending: number;
  newInRange: number;
  updatedInRange: number;
};

export type ILateByShift = {
  shiftId: string;
  shiftName: string;
  branchName: string;
  count: number;
};

export type ILateSubReport = {
  byBranch: IStudentBranchCount[];
  byShift: ILateByShift[];
};

// --- Branches -----------------------------------------------------------

export type IBranchReportRow = {
  branchId: string;
  branchName: string;
  totalStudents: number;
  activeStudents: number;
  pendingStudents: number;
  lateStudents: number;
  firedStudents: number;
  newStudentsInRange: number;
  changesInRange: number;
  todayAbsent: number;
  staffCount: number;
  shiftCount: number;
  thisMonthExpected: number;
  thisMonthCollected: number;
  thisMonthUncollected: number;
};

export type IBranchesReport = {
  range: IReportRange;
  today: string;
  currentMonth: string;
  branches: IBranchReportRow[];
};

// --- Staff --------------------------------------------------------------

export type IStaffEntry = {
  _id: string;
  name: string;
  username: string;
  email: string | null;
  isActive: boolean;
  roleName: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
  actionsInRange: number;
};

export type IStaffPerDay = { date: string; actions: number };
export type IStaffTopAction = { action: string; count: number };

export type IStaffReport = {
  range: IReportRange;
  totals: {
    users: number;
    active: number;
    inactive: number;
    totalActionsInRange: number;
  };
  staff: IStaffEntry[];
  perDay: IStaffPerDay[];
  topActions: IStaffTopAction[];
};

// --- Finance ------------------------------------------------------------

export type IFinanceBucket = { total: number; count: number };

export type IFinanceByType = { type: string; total: number; count: number };

export type IFinanceCurrentMonth = {
  period: string;
  billableStudents: number;
  expected: number;
  collected: number;
  collectedCount: number;
  uncollected: number;
  unpaidStudents: number;
};

export type IFinanceRecentPayment = {
  _id: string;
  studentName: string;
  type: string;
  period: string | null;
  amount: number;
  method: string;
  collectedBy: string | null;
  collectedAt: string;
};

export type IFinanceReport = {
  range: IReportRange;
  today: IFinanceBucket;
  inRange: IFinanceBucket;
  allTime: IFinanceBucket;
  byType: IFinanceByType[];
  currentMonth: IFinanceCurrentMonth;
  recent: IFinanceRecentPayment[];
};
