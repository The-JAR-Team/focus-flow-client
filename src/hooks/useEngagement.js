import { useEffect, useRef, useState } from 'react';
import { createEngagementTracker } from '../lib/engagement';
import { initializeOnnxModel, predictEngagement } from '../services/engagementOnnxService';
import useFaceMesh from './useFaceMesh';

/**
 * Camera -> face landmarks -> engagement score. Scores are produced only while
 * `isRunning`; `enabled: false` switches the camera off.
 */
export default function useEngagement({
  videoRef, enabled = true, isRunning, intervalSeconds, onFace, onScore,
}) {
  const [camera, setCamera] = useState({ state: 'loading', message: 'Starting' });
  const [modelReady, setModelReady] = useState(null); // null while loading
  const [bufferFrames, setBufferFrames] = useState(0);
  const [score, setScore] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const trackerRef = useRef(null);
  const onScoreRef = useRef(onScore);
  useEffect(() => {
    onScoreRef.current = onScore;
  });

  useEffect(() => {
    const tracker = createEngagementTracker({
      predict: predictEngagement,
      onBuffer: setBufferFrames,
      onResult: (result) => {
        setScore(result);
        onScoreRef.current?.(result);
      },
    });
    trackerRef.current = tracker;
    return () => tracker.stop();
  }, []);

  useEffect(() => {
    trackerRef.current.setScoreInterval(intervalSeconds);
  }, [intervalSeconds]);

  useEffect(() => {
    if (enabled && isRunning) trackerRef.current.start();
    else trackerRef.current.stop();
  }, [enabled, isRunning]);

  useEffect(() => {
    if (!enabled) return undefined;
    let isCurrent = true;
    setModelReady(null);
    initializeOnnxModel().then((ready) => isCurrent && setModelReady(ready));
    return () => { isCurrent = false; };
  }, [enabled, retryKey]);

  useFaceMesh({
    enabled,
    videoRef,
    retryKey,
    onStatus: setCamera,
    onResults: ({ multiFaceLandmarks }) => {
      const landmarks = multiFaceLandmarks?.[0] || null;
      trackerRef.current.setFace(landmarks);
      onFace?.(landmarks);
    },
  });

  return { camera, modelReady, bufferFrames, score, retry: () => setRetryKey((n) => n + 1) };
}
