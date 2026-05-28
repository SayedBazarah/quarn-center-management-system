// ----------------------------------------------------------------------
// Branch + Shift domain types — mirror the API shapes. `GET /api/branches/:id`
// returns the branch with its `shifts` array populated.
// ----------------------------------------------------------------------

export type IShiftItem = {
  _id: string;
  branchId: string;
  name: string;
  startTime?: string;
  endTime?: string;
  registrationFee: number;
  subscriptionFee: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type IBranchItem = {
  id: string;
  _id: string;
  name: string;
  address?: string;
  phone?: string;
  isActive: boolean;
  shifts?: IShiftItem[];
  createdAt: string;
  updatedAt: string;
};

export type IBranchTableFilters = {
  name: string;
  status: string;
};

export type IBranchCreateInput = {
  name: string;
  address?: string;
  phone?: string;
  isActive: boolean;
};

export type IShiftCreateInput = {
  name: string;
  startTime?: string;
  endTime?: string;
  registrationFee: number;
  subscriptionFee: number;
  isActive: boolean;
};
