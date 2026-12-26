// Every request to the server goes through here.
import { API_URL } from '../config/server';

/** `message` can be shown to the user. `status` is 0 when there was no answer. */
export class ApiError extends Error {
  constructor(message, status, isTimeout = false) {
    super(message);
    this.status = status;
    this.isTimeout = isTimeout;
  }
}

const TIMEOUT_MS = 20000;

let handleSignedOut = () => {};
/** Called when the server no longer accepts the session cookie. */
export const onSignedOut = (handler) => { handleSignedOut = handler; };

/**
 * Resolves to the answer's JSON, or throws an ApiError. Aborting `signal` throws
 * an AbortError. With `isSignIn`, a 401 is about the password and not the session.
 */
export const request = async (method, path, {
  body, query, signal, keepalive = false, isSignIn = false, timeoutMs = TIMEOUT_MS,
} = {}) => {
  const timeout = AbortSignal.timeout(timeoutMs);
  let response;
  let data;
  try {
    response = await fetch(`${API_URL}${path}${query ? `?${new URLSearchParams(query)}` : ''}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      keepalive,
    });
    data = await response.json().catch((error) => {
      if (error instanceof SyntaxError) return null; // not JSON
      throw error;
    });
  } catch (error) {
    signal?.throwIfAborted();
    const isTimeout = error.name === 'TimeoutError';
    throw new ApiError(isTimeout
      ? 'The FocusFlow server is taking too long to answer.'
      : 'The FocusFlow server cannot be reached.', 0, isTimeout);
  }

  if (response.ok && data?.status !== 'failed') return data;
  if (response.status === 401 && !isSignIn) handleSignedOut();
  throw new ApiError(
    data?.reason || data?.message || `The FocusFlow server answered with an error (${response.status}).`,
    response.status,
  );
};
