// ----------------------------------------------------------------------
// Level domain types — mirror the API level + membership shapes.
// ----------------------------------------------------------------------

export type ILevelCourseRef = { _id: string; name: string };
export type ILevelTeacherRef = { _id: string; name: string };

export type ILevelItem = {
  id: string;
  _id: string;
  name: string;
  description?: string;
  courseIds: ILevelCourseRef[];
  order: number;
  isActive: boolean;
  /** Enriched on read by the API. */
  memberCount: number;
  teachers: ILevelTeacherRef[];
  createdAt: string;
  updatedAt: string;
};

export type ILevelStudentRef = {
  _id: string;
  name: string;
  phone?: string;
  status?: string;
  avatar?: string;
};

export type ILevelMembership = {
  id: string;
  _id: string;
  levelId: string | { _id: string; name: string; isActive?: boolean };
  studentId: ILevelStudentRef;
  teacherId: ILevelTeacherRef & { username?: string };
  joinedAt: string;
};

export type ILevelTableFilters = {
  name: string;
  status: string;
  teacherId: string;
};

export type ILevelCreateInput = {
  name: string;
  description?: string;
  courseIds: string[];
  order: number;
  isActive: boolean;
};
