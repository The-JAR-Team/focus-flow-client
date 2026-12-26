import { useRef, useState } from 'react';
import useEngagement from '../hooks/useEngagement';
import { REQUIRED_FRAMES } from '../lib/engagement';
import ModelSelector from './ModelSelector';
import { Page, PageHeader } from './Page';
import Spinner from './Spinner';

// Drawn on the camera picture, over a dark label, so the same in both themes.
const LEVELS = [
  { above: 0.88, color: '#62cb80', label: 'very engaged' },
  { above: 0.65, color: '#a5cf62', label: 'engaged' },
  { above: 0.45, color: '#ffa552', label: 'disengaged' },
  { above: -Infinity, color: '#ff8f86', label: 'very disengaged' },
];
const UNKNOWN = { color: '#ffffff' };

/** Draw the camera picture with a box around the face, labelled with its score. */
const drawFace = (canvas, video, landmarks, score) => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  if (!landmarks) return;

  const padding = 20;
  const xs = landmarks.map((point) => point.x * canvas.width);
  const ys = landmarks.map((point) => point.y * canvas.height);
  const left = Math.max(0, Math.min(...xs) - padding);
  const top = Math.max(0, Math.min(...ys) - padding);
  const width = Math.min(canvas.width, Math.max(...xs) + padding) - left;
  const height = Math.min(canvas.height, Math.max(...ys) + padding) - top;

  const { color, label } = score === null ? UNKNOWN : LEVELS.find(({ above }) => score > above);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, width, height);
  if (score === null) return;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(left, top - 48, width, 48);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.max(18, Math.min(24, width / 14))}px 'Rubik Variable', sans-serif`;
  ctx.fillText(label, left + width / 2, top - 30);
  ctx.font = `600 ${Math.max(20, Math.min(28, width / 18))}px 'Rubik Variable', sans-serif`;
  ctx.fillText(score.toFixed(2), left + width / 2, top - 8);
};

const EngagementMonitor = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isActive, setIsActive] = useState(true);
  const engagement = useEngagement({
    videoRef,
    isRunning: isActive,
    intervalSeconds: 1,
    onFace: (landmarks) => {
      if (canvasRef.current && videoRef.current) {
        drawFace(canvasRef.current, videoRef.current, landmarks, isActive ? engagement.score?.score ?? null : null);
      }
    },
  });
  const { camera, modelReady, bufferFrames, score, retry } = engagement;
  const problem = camera.state === 'error' ? camera.message : modelReady === false && 'The AI model could not be loaded';

  return (
    <Page narrow>
      <PageHeader title="Engagement monitor" meta="See what the model makes of your camera picture. Nothing is recorded." back={{ to: '/my-account', label: 'My account' }}>
        <button type="button" className="button" onClick={() => setIsActive(!isActive)}>{isActive ? 'Pause' : 'Resume'}</button>
      </PageHeader>

      {problem && (
        <p className="notice problem" role="alert">
          {problem}.
          <button type="button" onClick={retry}>Try again</button>
        </p>
      )}
      <div className="monitor" hidden={camera.state === 'error'}>
        <video ref={videoRef} muted playsInline />
        <canvas ref={canvasRef} />
        {camera.state === 'loading' && <Spinner message={camera.message} />}
      </div>
      <dl className="stats plain">
        <div><dt>Camera</dt><dd>{camera.message}</dd></div>
        <div><dt>Model</dt><dd>{modelReady ? 'Ready' : modelReady === null ? 'Loading' : 'Failed'}</dd></div>
        <div>
          <dt>Engagement</dt>
          <dd>{score && isActive ? `${Math.round(score.score * 100)}% (${score.name})` : `Measuring, ${bufferFrames} of ${REQUIRED_FRAMES}`}</dd>
        </div>
      </dl>
      <section className="section">
        <h2>Model</h2>
        <ModelSelector />
      </section>
    </Page>
  );
};

export default EngagementMonitor;
