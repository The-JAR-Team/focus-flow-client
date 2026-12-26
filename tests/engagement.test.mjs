import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CENTER, FRAME_INTERVAL_MS, REQUIRED_FRAMES, createEngagementTracker, createGazeMonitor, estimateGaze,
} from '../src/lib/engagement.js';
import { NO_FACE, NUM_LANDMARKS, landmarksToTensor } from '../src/lib/landmarks.js';

const face = (shift = 0) => Array.from({ length: NUM_LANDMARKS }, (_, i) =>
  ({ x: 0.5 + 0.1 * Math.cos(i) + shift, y: 0.5 + 0.1 * Math.sin(i * 1.7), z: 0.01 * Math.sin(i) }));
const landmark = (tensor, frame, index) => [...tensor.slice((frame * NUM_LANDMARKS + index) * 3).slice(0, 3)];

test('short sequences are padded with "no face", long ones keep the latest frames', () => {
  const short = landmarksToTensor([face()], 100, false);
  assert.equal(short.length, 100 * NUM_LANDMARKS * 3);
  assert.ok(Math.abs(short[0] - face()[0].x) < 1e-6);
  assert.deepEqual(landmark(short, 1, 0), [-1, -1, -1]);
  const long = landmarksToTensor([face(0), face(0.1), face(0.2)], 2, false);
  assert.ok(Math.abs(landmark(long, 1, 5)[0] - face(0.2)[5].x) < 1e-6);
});

test('normalising centres on the nose, ignores position and leaves missing faces alone', () => {
  const tensor = landmarksToTensor([face(0), face(0.2), NO_FACE], 3, true);
  assert.deepEqual(landmark(tensor, 0, 1), [0, 0, 0]);
  landmark(tensor, 0, 50).forEach((value, axis) => assert.ok(Math.abs(value - landmark(tensor, 1, 50)[axis]) < 1e-4));
  assert.deepEqual(landmark(tensor, 2, 1), [-1, -1, -1]);
});

test('gaze follows the iris and can be switched off', () => {
  const eyes = (position) => {
    const points = Array.from({ length: NUM_LANDMARKS }, () => ({ x: 0, y: 0, z: 0 }));
    points[133].x = 1;
    points[263].x = 1;
    points[468].x = position;
    points[473].x = position;
    return points;
  };
  assert.equal(estimateGaze(eyes(0.5), 7), CENTER);
  assert.equal(estimateGaze(eyes(0.2), 7), 'Looking left');
  assert.equal(estimateGaze(eyes(0.8), 7), 'Looking right');
  assert.equal(estimateGaze(eyes(0.8), 0), CENTER);
});

test('a glance does not count as looking away, nor does the quiet time after a reset', () => {
  let time = 0;
  const monitor = createGazeMonitor({ now: () => time });
  const at = (ms, gaze) => { time = ms; return monitor.isAway(gaze); };
  assert.equal(at(0, 'Looking left'), false);
  assert.equal(at(2900, 'Looking left'), false); // quiet period
  assert.equal(at(3100, 'Looking left'), true);
  assert.equal(at(3200, CENTER), false);
  assert.equal(at(3300, 'Looking left'), false);
  assert.equal(at(3900, 'Looking left'), false); // only 600 ms so far
  assert.equal(at(4000, 'Looking left'), true);
  monitor.reset();
  assert.equal(at(5000, 'Looking left'), false);
});

const flush = async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); };

test('the tracker scores only full 10 second windows', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const results = [];
  const tracker = createEngagementTracker({
    predict: async (frames) => ({ score: frames.length }), onResult: (r) => results.push(r.score),
  });
  tracker.start();
  const run = async (frames) => {
    for (let i = 0; i < frames; i += 1) {
      tracker.setFace(face());
      t.mock.timers.tick(FRAME_INTERVAL_MS);
      await flush();
    }
  };
  await run(REQUIRED_FRAMES - 1);
  assert.deepEqual(results, []);
  await run(21);
  assert.ok(results.length >= 1);
  assert.ok(results.every((frames) => frames === REQUIRED_FRAMES));
  tracker.stop();
});

test('a camera that stops delivering adds no frames, and late scores are dropped after a reset', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  let buffered = 0;
  let finish;
  const results = [];
  const tracker = createEngagementTracker({
    predict: () => new Promise((resolve) => { finish = resolve; }),
    onResult: (r) => results.push(r),
    onBuffer: (count) => { buffered = count; },
  });
  tracker.start();
  tracker.setFace(null);
  for (let i = 0; i < 50; i += 1) t.mock.timers.tick(FRAME_INTERVAL_MS); // one big tick would skip the clock ahead
  assert.equal(buffered, 10); // one second's worth, then silence

  for (let i = 0; i < REQUIRED_FRAMES + 21; i += 1) {
    tracker.setFace(face());
    t.mock.timers.tick(FRAME_INTERVAL_MS);
  }
  tracker.reset();
  finish({ score: 1 });
  await flush();
  assert.deepEqual(results, []);
  tracker.stop();
});
