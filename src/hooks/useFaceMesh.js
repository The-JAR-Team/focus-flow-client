import { useEffect, useRef } from 'react';

const ASSETS = `${import.meta.env.BASE_URL}mediapipe/face_mesh/`;
const MIN_FRAME_GAP_MS = 66; // about 15 fps is plenty for gaze and engagement
const MAX_ERRORS = 10;

// Loading the face model is slow, so one instance is shared by the whole app.
let sharedFaceMesh = null;

const loadScript = (src) => new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = src;
  script.onload = resolve;
  script.onerror = () => {
    script.remove();
    reject(new Error(`Could not load ${src}`));
  };
  document.head.appendChild(script);
});

const getFaceMesh = () => {
  if (!sharedFaceMesh) {
    // MediaPipe ships a classic script that sets window.FaceMesh; bundling it breaks it.
    sharedFaceMesh = (async () => {
      if (!window.FaceMesh) await loadScript(`${ASSETS}face_mesh.js`);
      const faceMesh = new window.FaceMesh({ locateFile: (file) => ASSETS + file });
      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      await faceMesh.initialize();
      return faceMesh;
    })();
    sharedFaceMesh.catch(() => { sharedFaceMesh = null; }); // allow a retry
  }
  return sharedFaceMesh;
};

/**
 * Feeds the webcam through MediaPipe FaceMesh while enabled. The camera is
 * released on unmount. Change `retryKey` to start over after a failure.
 *
 * onStatus receives { state: 'loading' | 'ready' | 'error', message }.
 */
export default function useFaceMesh({ enabled = true, videoRef, onResults, onStatus, retryKey = 0 }) {
  const callbacks = useRef({ onResults, onStatus });
  useEffect(() => {
    callbacks.current = { onResults, onStatus };
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let stream = null;
    let frameRequest = 0;

    const report = (state, message) => {
      if (!cancelled) callbacks.current.onStatus?.({ state, message });
    };

    const stopStream = () => stream?.getTracks().forEach((track) => track.stop());

    const run = async () => {
      report('loading', 'Waiting for the camera');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser has no camera access');
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      });
      const video = videoRef.current;
      if (cancelled || !video) {
        stopStream(); // unmounted while the permission prompt was open
        return;
      }
      video.srcObject = stream;
      await video.play();

      report('loading', 'Loading the face model');
      const faceMesh = await getFaceMesh();
      if (cancelled) return;

      let isReady = false;
      faceMesh.onResults((results) => {
        if (cancelled) return;
        if (!isReady) {
          isReady = true;
          report('ready', 'Tracking');
        }
        callbacks.current.onResults(results);
      });

      let errors = 0;
      let lastSent = 0;
      const loop = async (time) => {
        if (cancelled) return;
        if (time - lastSent >= MIN_FRAME_GAP_MS && video.readyState >= 2) {
          lastSent = time;
          try {
            await faceMesh.send({ image: video });
            errors = 0;
          } catch (error) {
            errors += 1;
            if (errors > MAX_ERRORS) {
              console.error('FaceMesh stopped:', error);
              report('error', 'Face tracking stopped working');
              return;
            }
          }
        }
        if (!cancelled) frameRequest = requestAnimationFrame(loop);
      };
      frameRequest = requestAnimationFrame(loop);
    };

    run().catch((error) => {
      const messages = {
        NotAllowedError: 'Camera access was denied',
        NotFoundError: 'No camera was found',
        NotReadableError: 'The camera is in use by another app',
      };
      console.warn('Face tracking unavailable:', error);
      report('error', messages[error.name] || 'Face tracking could not start');
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRequest);
      stopStream();
    };
  }, [enabled, videoRef, retryKey]);
}
