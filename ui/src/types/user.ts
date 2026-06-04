// ----------------------------------------------------------------------
// System user (staff) domain types — mirror the populated shape from the API
// (`GET /api/users`). `roleId` and `branchIds` come back populated.
// ----------------------------------------------------------------------

export type UserGender = 'MALE' | 'FEMALE';

export type IRoleRef = { _id: string; name: string; isSuperAdmin?: boolean };

export type IBranchRef = { _id: string; name: string };

export type IUserItem = {
  id: string;
  _id: string;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  gender?: UserGender;
  roleId?: IRoleRef | null;
  branchIds: IBranchRef[];
  isActive: boolean;
  /** Approval state — PENDING users (Admin-created, not yet Owner-approved) can't log in. */
  status?: 'PENDING' | 'ACTIVE';
  /** An Admin's staged edit awaiting Owner approval. */
  pendingChange?: {
    changes: Record<string, unknown>;
    requestedBy?: { _id: string; name: string; username?: string } | string | null;
    requestedAt?: string;
  } | null;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type IUserTableFilters = {
  name: string;
  role: string;
  status: string;
};

/** Payload posted/patched to the users API. */
export type IUserCreateInput = {
  name: string;
  username: string;
  password?: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  gender?: UserGender | '';
  roleId: string;
  branchIds: string[];
  isActive: boolean;
};

// --- Roles & permissions (for the role dropdown + Permissions tab) -----------

export type IPermission = { code: string; name: string; group: string };

export type IRoleItem = {
  _id: string;
  name: string;
  description?: string;
  isSuperAdmin: boolean;
  isSystem: boolean;
  permissions: IPermission[];
};

export type IUserOption = { value: string; label: string };
