import axios, { endpoints } from 'src/lib/axios';

import { setSession } from './utils';

// ----------------------------------------------------------------------

export type SignInParams = {
  username: string;
  password: string;
};

/** **************************************
 * Sign in
 *************************************** */
export const signInWithPassword = async ({ username, password }: SignInParams): Promise<void> => {
  try {
    const params = { username, password };

    const res = await axios.post(endpoints.auth.signIn, params);

    // API returns `{ user, tokens: { accessToken, refreshToken, ... } }`.
    // The refresh token is also set as an httpOnly cookie by the server.
    const accessToken = res.data?.tokens?.accessToken;

    if (!accessToken) {
      throw new Error('Access token not found in response');
    }

    setSession(accessToken);
  } catch (error) {
    console.error('Error during sign in:', error);
    throw error;
  }
};

/** **************************************
 * Sign out
 *************************************** */
export const signOut = async (): Promise<void> => {
  try {
    // Clear the local session first so the UI updates even if the network call fails.
    await setSession(null);
    await axios.post(endpoints.auth.signOut);
  } catch (error) {
    console.error('Error during sign out:', error);
    throw error;
  }
};

/** **************************************
 * Change password (authenticated user, changes their own password)
 *************************************** */
export type ChangePasswordParams = {
  currentPassword: string;
  newPassword: string;
};

export const changePassword = async (params: ChangePasswordParams): Promise<void> => {
  await axios.post('/api/auth/change-password', params);
};
