// Pure calculations over what somebody watched.
import { formatClock } from './content.js';

/** The one that comes back most often, or null. */
const mostCommon = (values) => {
  const counts = new Map();
  values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
};

export const mostActiveWeekday = (watchedVideos) => mostCommon(watchedVideos.map((video) =>
  new Date(video.watch_item.last_updated).toLocaleDateString('en-US', { weekday: 'long' })));

/** The subject of most of the videos somebody watched. */
export const favoriteSubject = (watchedVideos) =>
  mostCommon(watchedVideos.map((video) => video.subject).filter(Boolean));

const FINISHED = 0.97; // end screens and credits do not need watching

/** How far into the video the viewer got, 0 to 1. */
export const watchedFraction = (watchItem) =>
  (watchItem?.duration ? Math.min(1, watchItem.current_time / watchItem.duration) : 0);

export const isFinished = (watchItem) => watchedFraction(watchItem) >= FINISHED;

/** Started, and not at the end. */
export const isInProgress = (watchItem) =>
  Boolean(watchItem) && watchItem.current_time >= 5 && !isFinished(watchItem);

/**
 * Average the focus samples of each session into at most `maxBins` slices of
 * the video. Slices nobody watched stay null rather than looking like 0% focus.
 */
export const binSessions = (sessions, durationSeconds, maxBins = 90) => {
  const lastSample = Math.max(0, ...sessions.flatMap((s) => s.points.map(([time]) => time)));
  const duration = Math.max(1, durationSeconds || 0, lastSample + 1);
  const binSize = Math.max(1, Math.ceil(duration / maxBins));
  const binCount = Math.ceil(duration / binSize);

  return {
    labels: Array.from({ length: binCount }, (_, i) => formatClock(i * binSize)),
    series: sessions.map((session) => {
      const bins = Array.from({ length: binCount }, () => ({ sum: 0, count: 0 }));
      session.points.forEach(([time, score]) => {
        const bin = bins[Math.min(binCount - 1, Math.floor(time / binSize))];
        bin.sum += score;
        bin.count += 1;
      });
      return bins.map((bin) => (bin.count ? Math.round((bin.sum / bin.count) * 100) : null));
    }),
  };
};
