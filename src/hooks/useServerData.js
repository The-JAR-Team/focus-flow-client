import { useCallback, useEffect, useState } from 'react';
import { subscribe } from '../services/changes';

/**
 * Load something from the server, and load it again whenever one of the
 * `watch`ed topics changes (see services/changes.js). Pass a stable `load` and
 * a space separated `watch` string.
 */
export default function useServerData(load, watch = '') {
  const [state, setState] = useState({ data: null, error: null, isLoading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let latest = 0; // an older answer must not replace a newer one
    const run = async () => {
      latest += 1;
      const mine = latest;
      setState((previous) => ({ ...previous, isLoading: true }));
      try {
        const data = await load();
        if (mine === latest) setState({ data, error: null, isLoading: false });
      } catch (error) {
        if (mine === latest) setState({ data: null, error, isLoading: false });
      }
    };
    run();
    const topics = watch.split(' ').filter(Boolean);
    const unsubscribe = subscribe((topic) => { if (topics.includes(topic)) run(); });
    return () => {
      latest = -1;
      unsubscribe();
    };
  }, [load, watch, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
