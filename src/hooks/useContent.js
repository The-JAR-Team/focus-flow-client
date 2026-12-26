import { useCallback, useEffect, useState } from 'react';
import { loadContent } from '../services/contentService';
import { getSettings, saveSettings } from '../services/localSettings';

const LOADING = { status: 'loading', content: null, message: null };

/**
 * The questions or summary of a video in one language.
 * status: "loading", "pending" (the server is making it), "ready" or "error".
 */
export default function useContent(type, videoId, language, enabled = true) {
  const [state, setState] = useState(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    setState(LOADING);
    loadContent(type, videoId, language, {
      signal, onPending: () => setState({ ...LOADING, status: 'pending' }),
    }).then((content) => {
      if (!signal.aborted) setState({ status: 'ready', content, message: null });
    }, (error) => {
      if (!signal.aborted) setState({ status: 'error', content: null, message: error.message });
    });
    return () => controller.abort();
  }, [type, videoId, language, enabled, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

/** The language of quizzes and summaries. The last choice is remembered. */
export function useContentLanguage() {
  const [language, setLanguage] = useState(() => getSettings().language || 'English');
  const change = (next) => {
    setLanguage(next);
    saveSettings({ language: next });
  };
  return [language, change];
}
