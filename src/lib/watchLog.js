// Collects focus scores while somebody watches and sends them in batches. The
// server also takes the place to resume from out of these batches.

const MAX_ITEMS = 50;
const MAX_ATTEMPTS = 3;
const RETRY_MS = 1000;
const MODEL_NAME = 'DNN_v4_ONNX_Client'; // the name the server's statistics know

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * `send(path, body)` makes the request. Sessions ("tickets") live on the server:
 * a new one starts on request, a new part of it after a pause or a jump.
 */
export const createWatchLog = ({ videoId, send, wait = sleep, now = () => new Date() }) => {
  let items = [];
  let queue = Promise.resolve();
  let needsNewPart = false;

  /** One request at a time, so a batch never ends up in the wrong part. */
  const post = (path, body) => {
    queue = queue.then(async () => {
      for (let attempt = 1; ; attempt += 1) {
        try {
          await send(path, { youtube_id: videoId, ...body });
          return;
        } catch (error) {
          const isRefused = error.status >= 400 && error.status < 500;
          if (isRefused || attempt === MAX_ATTEMPTS) {
            console.warn('Watching was not recorded:', error.message);
            return;
          }
          await wait(RETRY_MS);
        }
      }
    });
    return queue;
  };

  const startPart = () => {
    if (needsNewPart) post('/ticket/next_sub');
    needsNewPart = false;
  };

  /** Resolves when everything so far has been sent (or given up on). */
  const flush = (videoTime) => {
    if (!items.length) {
      // Without scores (camera off) there is still a place to remember.
      items.push({
        item_current_time_video: videoTime, extraction_type: 'none', interval_seconds: 0, fps_at_extraction: 0,
      });
    }
    startPart();
    const batch = { batch_current_time_video: videoTime, model_name: MODEL_NAME, items };
    items = [];
    return post('/watch/log_watch_batch', batch);
  };

  return {
    flush,
    add: ({ videoTime, score, intervalSeconds, durationMs }) => {
      items.push({
        item_current_time_video: videoTime,
        model_result: score,
        extraction_type: 'mediapipe_client',
        interval_seconds: intervalSeconds,
        fps_at_extraction: 30,
        payload_details: {
          extracted_time_utc: now().toISOString(),
          client_processing_duration_ms: Math.round(durationMs),
        },
      });
      if (items.length >= MAX_ITEMS) flush(videoTime);
    },
    /** What comes next is not continuous with what was sent so far. */
    breakOff: () => { needsNewPart = true; },
    startNewSession: () => {
      items = [];
      needsNewPart = false;
      return post('/ticket/next');
    },
  };
};

/** The server's list of single results -> viewings as [videoTime, score] points, oldest first. */
export const groupSessions = (results) => {
  const sessions = new Map();
  results.forEach(({ ticket, video_time: time, result }) => {
    if (typeof result !== 'number' || typeof time !== 'number') return;
    if (!sessions.has(ticket)) sessions.set(ticket, []);
    sessions.get(ticket).push([time, result]);
  });
  return [...sessions]
    .sort(([a], [b]) => a - b)
    .map(([id, points]) => ({ id, points: points.sort((a, b) => a[0] - b[0]) }));
};
