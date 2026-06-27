import type { IRoleItem, IUserItem, IUserOption, IUserCreateInput } from 'src/types/user';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Dependency-free axios hooks (no SWR in this kit). Mirrors src/actions/student.ts.
// ----------------------------------------------------------------------

type Paginated<T> = { data: T[]; meta: { total: number; page: number; limit: number } };

const withId = (doc: any): IUserItem => ({ ...doc, id: doc._id, branchIds: doc.branchIds ?? [] });

// ----------------------------------------------------------------------

export function useGetUsers() {
  const [users, setUsers] = useState<IUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<Paginated<any>>(endpoints.users, { params: { limit: 100000 } });
      setUsers(res.data.data.map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { users, loading, error, refetch: fetchUsers };
}

// ----------------------------------------------------------------------

export function useGetUser(id?: string) {
  const [user, setUser] = useState<IUserItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any>(`${endpoints.users}/${id}`);
      setUser(withId(res.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  return { user, loading, error, refetch: fetchUser };
}

// ----------------------------------------------------------------------

/** All roles (with permissions populated) — drives the role dropdown + filter. */
export function useGetRoles() {
  const [roles, setRoles] = useState<IRoleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await axios.get<IRoleItem[]>(endpoints.roles);
        if (active) setRoles(res.data ?? []);
      } catch {
        if (active) setRoles([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { roles, loading };
}

/** A single role with its permissions — drives the Permissions tab. */
export function useGetRole(id?: string) {
  const [role, setRole] = useState<IRoleItem | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) {
      setRole(null);
      return undefined;
    }
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await axios.get<IRoleItem>(`${endpoints.roles}/${id}`);
        if (active) setRole(res.data);
      } catch {
        if (active) setRole(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  return { role, loading };
}

// ----------------------------------------------------------------------

export type UserFormOptions = {
  roles: IUserOption[];
  branches: IUserOption[];
  loading: boolean;
};

export function useUserFormOptions(enabled = true): UserFormOptions {
  const [roles, setRoles] = useState<IUserOption[]>([]);
  const [branches, setBranches] = useState<IUserOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [rolesRes, branchesRes] = await Promise.all([
          axios.get<IRoleItem[]>(endpoints.roles),
          axios.get<Paginated<any>>(endpoints.branches, { params: { limit: 100 } }),
        ]);
        if (!active) return;
        setRoles((rolesRes.data ?? []).map((r) => ({ value: r._id, label: r.name })));
        setBranches(branchesRes.data.data.map((b: any) => ({ value: b._id, label: b.name })));
      } catch {
        // Dropdowns render empty; the form still validates.
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled]);

  return { roles, branches, loading };
}

// ----------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------

function cleanPayload(payload: IUserCreateInput) {
  const body: Record<string, unknown> = {};
  Object.entries(payload).forEach(([key, value]) => {
    if (key === 'branchIds' || key === 'isActive') {
      body[key] = value;
    } else if (value !== '' && value !== null && value !== undefined) {
      body[key] = value;
    }
  });
  return body;
}

export async function createUser(payload: IUserCreateInput) {
  const res = await axios.post(endpoints.users, cleanPayload(payload));
  return res.data;
}

export async function updateUser(id: string, payload: IUserCreateInput) {
  const res = await axios.patch(`${endpoints.users}/${id}`, cleanPayload(payload));
  return res.data;
}

export async function deleteUser(id: string) {
  await axios.delete(`${endpoints.users}/${id}`);
}

// ----------------------------------------------------------------------
// Owner approval of users (Admin-created/edited users await approval).
// ----------------------------------------------------------------------

export function useGetPendingUsers() {
  const [users, setUsers] = useState<IUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<any[]>(`${endpoints.users}/pending`);
      setUsers((res.data ?? []).map(withId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pending users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  return { users, loading, error, refetch: fetchPending };
}

export async function acceptUser(id: string) {
  const res = await axios.post(`${endpoints.users}/${id}/accept`);
  return res.data;
}

export async function rejectUser(id: string, reason?: string) {
  const res = await axios.post(`${endpoints.users}/${id}/reject`, reason ? { reason } : {});
  return res.data;
}
