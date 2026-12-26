// How far somebody got in a video, and how focused they were.
import { isInProgress } from '../lib/stats';
import { createWatchLog, groupSessions } from '../lib/watchLog';
import { request } from './http';
import { getCurrentUser, isGuest } from './session';

/** Where to start playing, in seconds: the saved spot, or the start once it was finished. */
export const fetchResumeTime = async (videoId, duration) => {
  if (isGuest()) return 0;
  try {
    const { watch_item: item } = await request('POST', '/watch/get', { body: { youtube_id: videoId } });
    return isInProgress({ ...item, duration }) ? item.current_time : 0;
  } catch (error) {
    console.warn('The saved position is not available:', error.message);
    return 0; // watching matters more than resuming
  }
};

/** Guests share one account, so nothing is recorded for them. */
export const startWatchLog = (videoId) => (isGuest() ? null : createWatchLog({
  videoId,
  // keepalive: the last batch is sent while the page is closing.
  send: (path, body) => request('POST', path, { body, keepalive: true }),
}));

/** Every viewing of this video by this user, oldest first. */
export const fetchMySessions = async (videoId) => {
  const { results_by_user: results } = await request('GET', '/watch/get_results', {
    query: { youtube_id: videoId, option: 'alone' },
  });
  return groupSessions(results[getCurrentUser().user_id] || []);
};

/** The latest viewing of every other user. Who they are is left out on purpose. */
export const fetchOthersSessions = async (videoId) => {
  const { results_by_user: results } = await request('GET', '/watch/get_results', {
    query: { youtube_id: videoId, option: 'all' },
  });
  const me = String(getCurrentUser().user_id);
  return Object.entries(results)
    .filter(([userId]) => userId !== me)
    .map(([, list]) => groupSessions(list).at(-1))
    .filter(Boolean);
};
