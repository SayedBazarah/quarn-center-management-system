import axios, { refreshSession } from 'src/lib/axios';

import { JWT_STORAGE_KEY } from './constant';

// ----------------------------------------------------------------------

export function jwtDecode(token: string) {
  try {
    if (!token) return null;

    const parts = token.split('.');
    if (parts.length < 2) {
      throw new Error('Invalid token!');
    }

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64));

    return decoded;
  } catch (error) {
    console.error('Error decoding token:', error);
    throw error;
  }
}

// ----------------------------------------------------------------------

export function isValidToken(accessToken: string) {
  if (!accessToken) {
    return false;
  }

  try {
    const decoded = jwtDecode(accessToken);

    if (!decoded || !('exp' in decoded)) {
      return false;
    }

    const currentTime = Date.now() / 1000;

    return decoded.exp > currentTime;
  } catch (error) {
    console.error('Error during token validation:', error);
    return false;
  }
}

// ----------------------------------------------------------------------

let refreshTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Proactively refresh the access token shortly before it expires so the user
 * stays signed in without interruption. On success the new token is applied and
 * this reschedules itself for the next expiry. (The reactive refresh-on-401 in
 * the axios interceptor is the safety net if this ever misses.)
 */
function scheduleRefresh(exp: number) {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }

  const leadMs = 60 * 1000; // refresh ~1 minute before expiry
  const delay = Math.max(exp * 1000 - Date.now() - leadMs, 0);

  refreshTimer = setTimeout(async () => {
    const token = await refreshSession();
    if (token) {
      setSession(token); // re-arm for the new token's expiry
    }
  }, delay);
}

// ----------------------------------------------------------------------

export async function setSession(accessToken: string | null) {
  try {
    if (accessToken) {
      sessionStorage.setItem(JWT_STORAGE_KEY, accessToken);

      axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

      const decodedToken = jwtDecode(accessToken);

      if (decodedToken && 'exp' in decodedToken) {
        scheduleRefresh(decodedToken.exp);
      } else {
        throw new Error('Invalid access token!');
      }
    } else {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
      }
      sessionStorage.removeItem(JWT_STORAGE_KEY);
      delete axios.defaults.headers.common.Authorization;
    }
  } catch (error) {
    console.error('Error during set session:', error);
    throw error;
  }
}
