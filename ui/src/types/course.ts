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
  createdAt: string;
  updatedAt: string;
};

export type ICourseTableFilters = {
  name: string;
  status: string;
};

export type ICourseCreateInput = {
  name: string;
  duration?: number;
  durationUnit: DurationUnit;
  price: number;
  order: number;
  description?: string;
  isActive: boolean;
};
