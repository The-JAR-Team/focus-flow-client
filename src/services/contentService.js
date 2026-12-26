// Quizzes and summaries. The server makes them the first time somebody asks.
import { extractQuestions, extractSummary, normalizeQuestions } from '../lib/content';
import { subscribe } from './changes';
import { ApiError, request } from './http';

const POLL_MS = { questions: 5000, summary: 10000 };
const GIVE_UP_AFTER_MS = 4 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 60000;

const READ = {
  questions: (data, language) => normalizeQuestions(extractQuestions(data), language),
  summary: extractSummary,
};

const loaded = new Map();
subscribe((topic) => { if (topic === 'session') loaded.clear(); });

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => {
    clearTimeout(timer);
    reject(signal.reason);
  }, { once: true });
});

/**
 * The questions (a list) or the summary (an object) of a video. While the server
 * is still making them, `onPending` is called and this keeps asking.
 */
export const loadContent = async (type, videoId, language, { signal, onPending } = {}) => {
  const key = `${type} ${videoId} ${language}`;
  if (loaded.has(key)) return loaded.get(key);
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
  for (;;) {
    let data;
    try {
      data = await request('GET', `/videos/${encodeURIComponent(videoId)}/${type}`, {
        query: { lang: language }, signal, timeoutMs: REQUEST_TIMEOUT_MS,
      });
    } catch (error) {
      if (/transcript/i.test(error.message)) {
        throw new ApiError('YouTube has no subtitles for this video, and they are needed to make this.', error.status);
      }
      if (!error.isTimeout) throw error; // the first request waits until it is made
    }
    if (data && data.status !== 'pending') {
      const content = READ[type](data, language);
      if (!content) throw new ApiError('The FocusFlow server sent something unexpected.', 0);
      loaded.set(key, content);
      return content;
    }
    if (Date.now() > giveUpAt) {
      throw new ApiError('This is taking longer than usual. Try again in a few minutes.', 0);
    }
    onPending?.();
    await wait(POLL_MS[type], signal);
  }
};
