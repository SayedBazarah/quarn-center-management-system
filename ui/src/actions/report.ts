import type {
  IStaffReport,
  IFinanceReport,
  IStudentsReport,
  IReportOverview,
  IBranchesReport,
} from 'src/types/report';

import { useState, useEffect, useCallback } from 'react';

import axios, { endpoints } from 'src/lib/axios';

// ----------------------------------------------------------------------
// Shared range params — both optional; backend defaults to the last 30 days.
// ----------------------------------------------------------------------

export type IReportRangeParams = {
  from?: string;
  to?: string;
  branchId?: string;
  shiftId?: string;
};

function buildParams(p: IReportRangeParams): Record<string, string> {
  const out: Record<string, string> = {};
  if (p.from) out.from = p.from;
  if (p.to) out.to = p.to;
  if (p.branchId) out.branchId = p.branchId;
  if (p.shiftId) out.shiftId = p.shiftId;
  return out;
}

// ----------------------------------------------------------------------

export function useGetStudentsReport(params: IReportRangeParams) {
  const [data, setData] = useState<IStudentsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to, branchId } = params;
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IStudentsReport>(`${endpoints.reports}/students`, {
        params: buildParams({ from, to, branchId }),
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [from, to, branchId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// ----------------------------------------------------------------------

export function useGetStaffReport(params: IReportRangeParams) {
  const [data, setData] = useState<IStaffReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to } = params;
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IStaffReport>(`${endpoints.reports}/staff`, {
        params: buildParams({ from, to }),
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// ----------------------------------------------------------------------

export function useGetBranchesReport(params: IReportRangeParams) {
  const [data, setData] = useState<IBranchesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to, branchId, shiftId } = params;
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IBranchesReport>(`${endpoints.reports}/branches`, {
        params: buildParams({ from, to, branchId, shiftId }),
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [from, to, branchId, shiftId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// ----------------------------------------------------------------------

export function useGetReportOverview(params: IReportRangeParams) {
  const [data, setData] = useState<IReportOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to } = params;
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IReportOverview>(`${endpoints.reports}/overview`, {
        params: buildParams({ from, to }),
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

// ----------------------------------------------------------------------

export function useGetFinanceReport(params: IReportRangeParams) {
  const [data, setData] = useState<IFinanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to } = params;
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get<IFinanceReport>(`${endpoints.reports}/finance`, {
        params: buildParams({ from, to }),
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
