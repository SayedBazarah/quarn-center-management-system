import type { AxiosRequestConfig } from 'axios';

import axios from 'axios';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/global-config';

import { JWT_STORAGE_KEY } from 'src/auth/context/jwt/constant';

// ----------------------------------------------------------------------

const axiosInstance = axios.create({
  baseURL: CONFIG.serverUrl,
  // Send/receive the httpOnly refresh-token cookie issued by the API.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ----------------------------------------------------------------------

export const endpoints = {
  chat: '/api/chat',
  kanban: '/api/kanban',
  calendar: '/api/calendar',
  auth: {
    me: '/api/auth/me',
    signIn: '/api/auth/login',
    signOut: '/api/auth/logout',
    refresh: '/api/auth/refresh',
  },
  // Quran System domain resources
  students: '/api/students',
  branches: '/api/branches',
  courses: '/api/courses',
  users: '/api/users',
  roles: '/api/roles',
  enrollments: '/api/enrollments',
  payments: '/api/payments',
  attendance: '/api/attendance',
  reports: '/api/reports',
  backup: '/api/backup',
  mail: {
    list: '/api/mail/list',
    details: '/api/mail/details',
    labels: '/api/mail/labels',
  },
  post: {
    list: '/api/post/list',
    details: '/api/post/details',
    latest: '/api/post/latest',
    search: '/api/post/search',
  },
  product: {
    list: '/api/product/list',
    details: '/api/product/details',
    search: '/api/product/search',
  },
} as const;

// ----------------------------------------------------------------------
// Silent token refresh. The access token is short-lived (~15m); when a request
// comes back 401 we transparently exchange the httpOnly refresh cookie for a new
// access token and replay the original request, so the user is never bounced to
// the sign-in screen mid-session. Refreshes are single-flight (concurrent 401s
// share one in-flight refresh). The user only has to sign in again if the
// refresh itself fails — e.g. the 7-day refresh token has expired or was revoked.
// ----------------------------------------------------------------------

function applyAccessToken(token: string) {
  sessionStorage.setItem(JWT_STORAGE_KEY, token);
  axiosInstance.defaults.headers.common.Authorization = `Bearer ${token}`;
}

function clearAccessToken() {
  sessionStorage.removeItem(JWT_STORAGE_KEY);
  delete axiosInstance.defaults.headers.common.Authorization;
}

let refreshPromise: Promise<string> | null = null;

/** Exchange the refresh cookie for a fresh access token (deduplicated). */
function requestNewAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = axiosInstance
      .post(endpoints.auth.refresh, {})
      .then((res) => {
        const token = res.data?.accessToken;
        if (!token) throw new Error('No access token returned from refresh');
        return token as string;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * Try to silently restore the session from the refresh cookie. Returns the new
 * access token (and applies it) on success, or null on failure (clearing the
 * stale token). Used by the auth provider on load and the proactive refresh timer.
 */
export async function refreshSession(): Promise<string | null> {
  try {
    const token = await requestNewAccessToken();
    applyAccessToken(token);
    return token;
  } catch {
    clearAccessToken();
    return null;
  }
}

const isAuthRoute = (url = '') =>
  [endpoints.auth.signIn, endpoints.auth.refresh, endpoints.auth.signOut].some((path) =>
    url.includes(path)
  );

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config as
      | (AxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const status = error?.response?.status;

    // Access token expired/invalid → refresh once, then replay the request.
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthRoute(originalRequest.url)
    ) {
      originalRequest._retry = true;

      const token = await refreshSession();
      if (token) {
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${token}`,
        };
        return axiosInstance(originalRequest);
      }

      // Refresh failed — the session is unrecoverable; send the user to sign-in.
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith(paths.auth.jwt.signIn)
      ) {
        window.location.href = paths.auth.jwt.signIn;
      }
      return Promise.reject(new Error('Your session has expired. Please sign in again.'));
    }

    // The API's exception filter returns `{ error: { code, message } }`.
    const data = error?.response?.data;
    const message =
      data?.error?.message || data?.message || error?.message || 'Something went wrong!';
    console.error('Axios error:', message);
    return Promise.reject(new Error(message));
  }
);

export default axiosInstance;

// ----------------------------------------------------------------------

export const fetcher = async <T = unknown>(
  args: string | [string, AxiosRequestConfig]
): Promise<T> => {
  try {
    const [url, config] = Array.isArray(args) ? args : [args, {}];

    const res = await axiosInstance.get<T>(url, config);

    return res.data;
  } catch (error) {
    console.error('Fetcher failed:', error);
    throw error;
  }
};
