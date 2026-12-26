import { useSyncExternalStore } from 'react';
import { getSession, subscribeToSession } from '../services/session';

/** { status, user, isGuest, message } of whoever is signed in. */
export default function useSession() {
  const session = useSyncExternalStore(subscribeToSession, getSession);
  return { ...session, isGuest: session.user?.permission === 0 };
}
