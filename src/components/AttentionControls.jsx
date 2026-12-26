import { REQUIRED_FRAMES } from '../lib/engagement';
import Segmented from './Segmented';

const TRIGGERS = [
  { id: 'gaze', label: 'I look away' },
  { id: 'model', label: 'My focus is low' },
  { id: 'off', label: 'Never' },
];

const MODEL_STATUS = { true: 'Ready', false: 'Could not be loaded', null: 'Loading' };
const DOTS = { ready: 'on', error: 'problem', loading: 'waiting' };

/** When the player interrupts, what the camera sees, and how strict it is. */
function AttentionControls({
  pauseStatus, settings, onSettingsChange, gaze, engagement, children,
}) {
  const { camera, modelReady, bufferFrames, score } = engagement;
  const isTracking = settings.attention !== 'off';

  const readings = [
    ['Player', pauseStatus],
    ...(isTracking ? [
      ['Camera', camera.message],
      ['Gaze', gaze || 'No face found'],
      ['AI model', MODEL_STATUS[modelReady]],
      ['Focus score', score ? `${score.score.toFixed(2)} (${score.name})` : 'Needs 10 seconds of playback'],
      ['Frames collected', `${bufferFrames} of ${REQUIRED_FRAMES}`],
    ] : []),
  ];

  return (
    <section className="attention">
      <div className="attention-main">
        <div className="field">
          <span className="field-label">Pause and ask me a question when</span>
          <Segmented label="Pause and ask me a question when" options={TRIGGERS} value={settings.attention} onChange={(attention) => onSettingsChange({ attention })} />
        </div>
        <p className="muted camera">
          <span className={`dot ${isTracking ? DOTS[camera.state] || '' : ''}`} />
          {isTracking && camera.state !== 'error' ? camera.message : 'Camera off'}
          {isTracking && score && ` · Focus ${Math.round(score.score * 100)}%`}
        </p>
      </div>

      <details>
        <summary>Tracking settings and details</summary>
        <div className="attention-details">
          {isTracking && (
            <div className="form">
              <label className="field">
                <span className="field-label">Look-away sensitivity: {settings.sensitivity}</span>
                <input type="range" min="0" max="10" value={settings.sensitivity} onChange={(e) => onSettingsChange({ sensitivity: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span className="field-label">Score my focus every {settings.scoreInterval} s</span>
                <input type="range" min="0.5" max="10" step="0.5" value={settings.scoreInterval} onChange={(e) => onSettingsChange({ scoreInterval: Number(e.target.value) })} />
              </label>
            </div>
          )}
          <dl className="readings">
            {readings.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <div>{children}</div>
        </div>
      </details>
    </section>
  );
}

export default AttentionControls;
