// Attention tracking logic, independent of React, the camera and the model.
import { NO_FACE } from './landmarks.js';

export const FRAME_INTERVAL_MS = 100; // the models expect 10 frames per second
export const REQUIRED_FRAMES = 100; // ... over a 10 second window

/**
 * Collects face landmarks at a steady 10 fps and scores the last 10 seconds at
 * a regular interval while running.
 */
export const createEngagementTracker = ({ predict, onResult, onBuffer, now = Date.now }) => {
  let frames = [];
  let latest = null;
  let latestAt = 0;
  let timers = [];
  let intervalSeconds = 2;
  let busy = false;
  let generation = 0; // bumped on reset so late predictions are dropped

  const collect = () => {
    // Nothing recent means the camera is off, which is not the same as "no face".
    if (!latest || now() - latestAt > 1000) return;
    frames = [...frames.slice(-(REQUIRED_FRAMES - 1)), latest];
    onBuffer?.(frames.length);
  };

  const score = async () => {
    if (busy || frames.length < REQUIRED_FRAMES) return;
    busy = true;
    const startedIn = generation;
    try {
      const result = await predict(frames);
      if (result && startedIn === generation) onResult(result);
    } finally {
      busy = false;
    }
  };

  const reset = () => {
    generation += 1;
    frames = [];
    onBuffer?.(0);
  };

  const stop = () => {
    timers.forEach(clearInterval);
    timers = [];
    reset();
  };

  const start = () => {
    if (timers.length) return;
    timers = [setInterval(collect, FRAME_INTERVAL_MS), setInterval(score, intervalSeconds * 1000)];
  };

  return {
    start,
    stop,
    reset,
    setFace: (landmarks) => {
      latest = landmarks || NO_FACE;
      latestAt = now();
    },
    setScoreInterval: (seconds) => {
      intervalSeconds = seconds;
      if (!timers.length) return;
      clearInterval(timers[1]);
      timers[1] = setInterval(score, intervalSeconds * 1000);
    },
  };
};

export const CENTER = 'Looking center';

/** Rough gaze direction from the iris position inside each eye. */
export const estimateGaze = (landmarks, sensitivity) => {
  if (sensitivity === 0) return CENTER;
  const ratio = (outer, inner, iris) =>
    (landmarks[iris].x - landmarks[outer].x) / (landmarks[inner].x - landmarks[outer].x);
  const average = (ratio(33, 133, 468) + ratio(362, 263, 473)) / 2;
  // Higher sensitivity narrows the band that counts as looking at the screen.
  const range = ((10 - sensitivity) / 10) * 0.5;
  if (average < 0.5 - range) return 'Looking left';
  if (average > 0.5 + range) return 'Looking right';
  return CENTER;
};

/**
 * Decides when a viewer has really looked away: the gaze has to settle, stay
 * away for a moment, and not fall in the quiet period after a reset.
 */
export const createGazeMonitor = ({
  smoothingMs = 300, awayMs = 400, cooldownMs = 3000, now = Date.now,
} = {}) => {
  let gaze;
  let since;
  let quietUntil;

  const reset = () => {
    gaze = CENTER;
    since = now();
    quietUntil = now() + cooldownMs;
  };
  reset();

  return {
    reset,
    isAway: (latestGaze) => {
      const time = now();
      if (latestGaze !== gaze) {
        gaze = latestGaze;
        since = time;
      }
      return gaze !== CENTER && time - since >= smoothingMs + awayMs && time >= quietUntil;
    },
  };
};
