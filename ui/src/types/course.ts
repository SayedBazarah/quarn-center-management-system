// ----------------------------------------------------------------------
// Course domain types — mirror the API course shape.
// ----------------------------------------------------------------------

export type DurationUnit = 'DAY' | 'WEEK' | 'MONTH';

export type ICourseItem = {
  id: string;
  _id: string;
  name: string;
  duration?: number;
  durationUnit: DurationUnit;
  price: number;
  order: number;
  description?: string;
  isActive: boolean;
  /** A course flagged as a complete "level" (levels & courses share this model). */
  isLevel: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ICourseTableFilters = {
  name: string;
  status: string;
  /** 'all' | 'level' | 'course' — narrows by the isLevel flag. */
  type: string;
};

export type ICourseCreateInput = {
  name: string;
  duration?: number;
  durationUnit: DurationUnit;
  price: number;
  order: number;
  description?: string;
  isActive: boolean;
  isLevel: boolean;
};
