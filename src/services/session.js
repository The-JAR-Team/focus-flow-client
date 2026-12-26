// Who is signed in. The session itself is a cookie only the server can read.
import { GUEST } from '../config/server';
import { announce } from './changes';
import { ApiError, onSignedOut, request } from './http';

const SIGNED_OUT = { status: 'signed-out', user: null, message: null };

/** status: "checking", "signed-out" or "signed-in". `message` says why, if there is a reason. */
let session = { ...SIGNED_OUT, status: 'checking' };
const listeners = new Set();

export const subscribeToSession = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSession = () => session;

const setSession = (next) => {
  session = next;
  announce('session'); // whatever was loaded belongs to somebody else
  listeners.forEach((listener) => listener());
};

export const getCurrentUser = () => session.user;
export const isGuest = () => session.user?.permission === 0;

const loadUser = async (options) => {
  const { user } = await request('GET', '/user_info', options);
  setSession({ status: 'signed-in', user, message: null });
};

/** Is there a session from an earlier visit? */
export const checkSession = async () => {
  try {
    await loadUser({ isSignIn: true });
  } catch (error) {
    setSession({ ...SIGNED_OUT, message: error.status === 401 ? null : error.message });
  }
};

export const signIn = async (email, password) => {
  await request('POST', '/login', { body: { email, password }, isSignIn: true });
  try {
    await loadUser({ isSignIn: true });
  } catch (error) {
    if (error.status !== 401) throw error;
    throw new ApiError('Your browser blocked the sign-in cookie. Allow cookies for this site and try again.', 401);
  }
};

export const signInAsGuest = () => signIn(GUEST.email, GUEST.password);

export const signOut = async () => {
  try {
    await request('POST', '/logout', { isSignIn: true });
  } catch (error) {
    // Without this the next person at this computer could still be signed in.
    if (error.status !== 401 && error.status !== 404) throw error;
  }
  setSession(SIGNED_OUT);
};

onSignedOut(() => {
  if (session.status !== 'signed-in') return;
  setSession({ ...SIGNED_OUT, message: 'Your session has ended. Please sign in again.' });
});

export const register = async ({ email, password, firstName, lastName, age }) => {
  const { message } = await request('POST', '/register', {
    body: {
      email, password, 'first name': firstName, 'last name': lastName, age,
    },
    isSignIn: true,
  });
  return message;
};

export const confirmEmail = async (passcode) => {
  try {
    await request('GET', '/confirm_email', { query: { passcode }, isSignIn: true });
  } catch (error) {
    if (error.status === 0) throw error;
    // The server answers this one with a web page instead of a reason.
    throw new ApiError('This code is not valid, or it has expired. Sign in to get a new one.', error.status);
  }
};

export const changePassword = (oldPassword, newPassword) => request('POST', '/change_password', {
  body: { old_password: oldPassword, new_password: newPassword }, isSignIn: true,
});
