import assert from 'node:assert/strict';
import test from 'node:test';
import { createWatchLog, groupSessions } from '../src/lib/watchLog.js';

const setUp = (send) => {
  const sent = [];
  const waits = [];
  const log = createWatchLog({
    videoId: 'wfYbgdo8e-8',
    send: async (path, body) => {
      sent.push({ path, body });
      await send?.(sent.length);
    },
    wait: async (ms) => { waits.push(ms); },
    now: () => new Date('2026-12-26T10:00:00Z'),
  });
  return { log, sent, waits };
};
const score = (videoTime) => ({ videoTime, score: 0.8, intervalSeconds: 2, durationMs: 12.4 });

test('scores are sent in the form the server reads', async () => {
  const { log, sent } = setUp();
  log.add(score(4.5));
  await log.flush(6);
  assert.deepEqual(sent, [{
    path: '/watch/log_watch_batch',
    body: {
      youtube_id: 'wfYbgdo8e-8',
      batch_current_time_video: 6,
      model_name: 'DNN_v4_ONNX_Client',
      items: [{
        item_current_time_video: 4.5,
        model_result: 0.8,
        extraction_type: 'mediapipe_client',
        interval_seconds: 2,
        fps_at_extraction: 30,
        payload_details: { extracted_time_utc: '2026-12-26T10:00:00.000Z', client_processing_duration_ms: 12 },
      }],
    },
  }]);
});

test('without scores the position is still sent, and nothing is sent twice', async () => {
  const { log, sent } = setUp();
  await log.flush(30);
  assert.equal(sent[0].body.batch_current_time_video, 30);
  assert.equal(sent[0].body.items.length, 1);
  assert.equal('model_result' in sent[0].body.items[0], false);
  log.add(score(31));
  await log.flush(32);
  assert.equal(sent[1].body.items.length, 1);
});

test('a pause starts a new part, but only once there is something to put in it', async () => {
  const { log, sent } = setUp();
  log.add(score(1));
  log.flush(2);
  log.breakOff();
  log.breakOff();
  assert.equal(sent.length, 0); // sending waits its turn
  log.add(score(3));
  await log.flush(4);
  assert.deepEqual(sent.map((s) => s.path), ['/watch/log_watch_batch', '/ticket/next_sub', '/watch/log_watch_batch']);
});

test('a full batch goes out by itself', async () => {
  const { log, sent } = setUp();
  for (let i = 0; i < 50; i += 1) log.add(score(i));
  await log.startNewSession();
  assert.deepEqual(sent.map((s) => s.path), ['/watch/log_watch_batch', '/ticket/next']);
  assert.equal(sent[0].body.items.length, 50);
});

test('a dropped connection is tried again, a refusal is not', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const shaky = setUp((n) => { if (n < 3) throw Object.assign(new Error('offline'), { status: 0 }); });
  await shaky.log.flush(1);
  assert.equal(shaky.sent.length, 3);
  assert.deepEqual(shaky.waits, [1000, 1000]);

  const refused = setUp(() => { throw Object.assign(new Error('signed out'), { status: 401 }); });
  await refused.log.flush(1);
  assert.equal(refused.sent.length, 1);
});

test('results are grouped into viewings, oldest first', () => {
  const result = (ticket, time, value) => ({ ticket, video_time: time, result: value });
  assert.deepEqual(
    groupSessions([result(2, 5, 0.5), result(1, 9, 0.9), result(2, 1, 0.1), result(1, 3, null)]),
    [{ id: 1, points: [[9, 0.9]] }, { id: 2, points: [[1, 0.1], [5, 0.5]] }],
  );
});
