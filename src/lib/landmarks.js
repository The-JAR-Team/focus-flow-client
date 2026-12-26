// Turns MediaPipe face landmarks into the tensor the engagement models expect.

export const NUM_LANDMARKS = 478;
const NUM_COORDS = 3;
const FRAME_SIZE = NUM_LANDMARKS * NUM_COORDS;
const MISSING = -1;

const NOSE_TIP = 1;
const LEFT_EYE_OUTER = 33;
const RIGHT_EYE_OUTER = 263;

/** What the models were trained to see when there is no face in the frame. */
export const NO_FACE = Object.freeze(
  Array.from({ length: NUM_LANDMARKS }, () => Object.freeze({ x: MISSING, y: MISSING, z: MISSING })),
);

/** Centre a frame on the nose tip and scale it by the distance between the eyes. */
const normalizeFrame = (data, start) => {
  const point = (index) => data.subarray(start + index * NUM_COORDS, start + index * NUM_COORDS + NUM_COORDS);
  const isMissing = (p) => p.some((value) => value === MISSING);
  const nose = Float32Array.from(point(NOSE_TIP));
  const left = point(LEFT_EYE_OUTER);
  const right = point(RIGHT_EYE_OUTER);
  if (isMissing(nose) || isMissing(left) || isMissing(right)) return;

  const scale = Math.hypot(left[0] - right[0], left[1] - right[1]);
  for (let i = 0; i < NUM_LANDMARKS; i++) {
    const p = point(i);
    if (isMissing(p)) continue;
    for (let axis = 0; axis < NUM_COORDS; axis++) p[axis] -= nose[axis];
    if (scale < 1e-6) continue;
    // Cap stray points at 5 eye-distances from the nose, keeping their direction.
    const distance = Math.hypot(p[0], p[1], p[2]);
    const factor = distance > 5 * scale ? 5 / distance : 1 / scale;
    for (let axis = 0; axis < NUM_COORDS; axis++) p[axis] *= factor;
  }
};

/** The latest `sequenceLength` frames, padded with "no face" when there are fewer. */
export const landmarksToTensor = (frames, sequenceLength, normalize) => {
  const data = new Float32Array(sequenceLength * FRAME_SIZE).fill(MISSING);
  frames.slice(-sequenceLength).forEach((frame, frameIndex) => {
    const start = frameIndex * FRAME_SIZE;
    for (let i = 0; i < Math.min(frame?.length || 0, NUM_LANDMARKS); i++) {
      const offset = start + i * NUM_COORDS;
      data[offset] = frame[i].x;
      data[offset + 1] = frame[i].y;
      data[offset + 2] = frame[i].z;
    }
    if (normalize) normalizeFrame(data, start);
  });
  return data;
};
