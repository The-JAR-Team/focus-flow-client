import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import YouTube from 'react-youtube';
import { formatClock, parseTimestamp } from '../lib/content';
import { CENTER, createGazeMonitor, estimateGaze } from '../lib/engagement';
import { pickQuestion, shuffledAnswers } from '../lib/questions';
import { announce } from '../services/changes';
import {
  getAnsweredIds, getSettings, saveAnsweredIds, saveSettings,
} from '../services/localSettings';
import { startWatchLog } from '../services/watchService';
import useContent, { useContentLanguage } from '../hooks/useContent';
import useEngagement from '../hooks/useEngagement';
import usePlaybackProgress from '../hooks/usePlaybackProgress';
import AttentionControls from './AttentionControls';
import ContentStatus from './ContentStatus';
import LanguagePicker from './LanguagePicker';
import { DecisionModal, QuestionModal } from './QuestionModals';
import QuestionTimeline from './QuestionTimeline';
import Segmented from './Segmented';
import Spinner from './Spinner';
import SummaryTimeline from './SummaryTimeline';

const FocusHistory = lazy(() => import('./FocusHistory')); // chart.js is large

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;
const LOAD_TIMEOUT_MS = 12000;

const TIMELINES = [
  { id: 'question', label: 'Questions' },
  { id: 'summary', label: 'Summary' },
];

const PLAYER_ERRORS = {
  100: 'This video was removed or is private.',
  101: 'The owner does not allow this video to be played here.',
  150: 'The owner does not allow this video to be played here.',
};

const exitFullscreen = () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};

/**
 * Mount with a `key` per video: all state in here belongs to one viewing.
 * `isResumed` says that `startTime` is where the viewer stopped last time.
 */
function VideoPlayer({ video, startTime, isResumed }) {
  const videoId = video.external_id;
  const webcamRef = useRef(null);
  const playerRef = useRef(null);
  const wasInterrupted = useRef(false);
  const hasStopped = useRef(false);

  const [showResumeNotice, setShowResumeNotice] = useState(isResumed);
  const [playerProblem, setPlayerProblem] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pauseStatus, setPauseStatus] = useState('Loading');

  // --- quiz and summary content -------------------------------------------
  const [language, setLanguage] = useContentLanguage();
  const [timelineType, setTimelineType] = useState('question');
  const [showTimeline, setShowTimeline] = useState(true);
  const questions = useContent('questions', videoId, language);
  const summary = useContent('summary', videoId, language, showTimeline && timelineType === 'summary');

  const [answeredIds, setAnsweredIds] = useState(() => getAnsweredIds(videoId));
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [wasCorrect, setWasCorrect] = useState(null);
  const lastAskedId = useRef(null);

  // --- attention tracking --------------------------------------------------
  const [settings, setSettings] = useState(getSettings);
  const [gaze, setGaze] = useState('');
  const [gazeMonitor] = useState(() => createGazeMonitor());
  const [watchLog] = useState(() => startWatchLog(videoId)); // null for guests

  const changeSettings = (changes) => {
    setSettings((previous) => ({ ...previous, ...changes }));
    saveSettings(changes);
    gazeMonitor.reset();
  };

  const { currentTime, sync } = usePlaybackProgress({
    playerRef,
    isPlaying,
    startTime,
    // Afterwards, pages that show how far somebody got have to load again.
    onSave: (seconds) => watchLog?.flush(seconds).then(() => announce('library')),
  });

  const askQuestion = () => {
    const player = playerRef.current;
    if (!player || activeQuestion) return;
    exitFullscreen();
    wasInterrupted.current = true;
    player.pauseVideo();

    const question = pickQuestion(
      questions.content || [], player.getCurrentTime(), answeredIds, lastAskedId.current,
    );
    if (!question) {
      setActiveQuestion({ language });
      return;
    }
    lastAskedId.current = question.q_id;
    setActiveQuestion({
      language,
      id: question.q_id,
      text: question.question,
      answers: shuffledAnswers(question),
      startTime: parseTimestamp(question.question_origin) || 0,
    });
  };

  const engagement = useEngagement({
    videoRef: webcamRef,
    enabled: settings.attention !== 'off',
    isRunning: isPlaying,
    intervalSeconds: settings.scoreInterval,
    onFace: (landmarks) => {
      const direction = landmarks ? estimateGaze(landmarks, settings.sensitivity) : '';
      setGaze(direction);
      if (settings.attention !== 'gaze' || !isPlaying) return;
      if (gazeMonitor.isAway(direction || CENTER)) askQuestion();
    },
    onScore: ({ score, durationMs }) => {
      watchLog?.add({
        videoTime: playerRef.current?.getCurrentTime() || 0,
        score,
        intervalSeconds: settings.scoreInterval,
        durationMs,
      });
      // Below 0.4 the model means "not engaged" or "nobody there".
      if (settings.attention === 'model' && isPlaying && score < 0.4) askQuestion();
    },
  });

  // --- player --------------------------------------------------------------
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!playerRef.current) {
        setPlayerProblem('YouTube is not responding.');
      }
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  const playerOptions = useMemo(() => ({
    playerVars: {
      autoplay: 1, controls: 1, start: Math.floor(startTime), origin: window.location.origin,
    },
  }), [startTime]);

  const handleReady = ({ target }) => {
    playerRef.current = target;
    setPlayerProblem(null);
    setPauseStatus('Ready');
    target.playVideo();
  };

  const handleStateChange = ({ data: state }) => {
    if (state === PLAYING) {
      wasInterrupted.current = false;
      gazeMonitor.reset();
      // Not already on pause: the last scores before it are still being sent then.
      if (hasStopped.current) watchLog?.breakOff();
      hasStopped.current = false;
      setIsPlaying(true);
      setPauseStatus('Playing');
    } else if (state === PAUSED || state === ENDED) {
      sync();
      setIsPlaying(false);
      hasStopped.current = true;
      if (state === ENDED) setPauseStatus('Finished');
      else setPauseStatus(wasInterrupted.current ? 'Paused for a question' : 'Paused');
    }
  };

  const seekTo = (seconds) => {
    const player = playerRef.current;
    if (!player) return;
    watchLog?.flush(player.getCurrentTime() || 0);
    watchLog?.breakOff();
    hasStopped.current = false;
    player.seekTo(Math.max(0, seconds), true);
    player.playVideo();
  };

  const startOver = () => {
    seekTo(0);
    watchLog?.startNewSession();
    setShowResumeNotice(false);
  };

  // --- answering -----------------------------------------------------------
  const changeAnswered = (ids) => {
    setAnsweredIds(ids);
    saveAnsweredIds(videoId, ids);
  };

  const closeQuestion = () => {
    setActiveQuestion(null);
    setWasCorrect(null);
    playerRef.current?.playVideo();
  };

  const handleAnswer = (isCorrect) => {
    if (isCorrect) changeAnswered([...answeredIds, activeQuestion.id]);
    setWasCorrect(isCorrect);
  };

  const handleDecision = (action) => {
    if (action === 'rewind') playerRef.current?.seekTo(Math.max(0, activeQuestion.startTime - 4), true);
    closeQuestion();
  };

  // --- focus history -------------------------------------------------------
  const [showChart, setShowChart] = useState(false);
  const toggleChart = async () => {
    // The chart comes from the server, so it has to know about the last seconds.
    if (!showChart && isPlaying) await watchLog.flush(playerRef.current.getCurrentTime() || 0);
    setShowChart(!showChart);
  };

  return (
    <div className={`player ${showTimeline ? 'with-timeline' : ''}`}>
      <div className="player-video">
        <div className="video-frame">
          <YouTube
            videoId={videoId}
            opts={playerOptions}
            onReady={handleReady}
            onStateChange={handleStateChange}
            onError={({ data }) => setPlayerProblem(PLAYER_ERRORS[data] || 'YouTube could not play this video.')}
          />
        </div>

        {playerProblem && (
          <p className="notice problem" role="alert">
            {playerProblem}
            <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">
              Open on YouTube
            </a>
          </p>
        )}
        {showResumeNotice && !playerProblem && (
          <p className="notice">
            Resumed from {formatClock(startTime)}
            <button type="button" onClick={startOver}>Start over</button>
          </p>
        )}
        {settings.attention !== 'off' && engagement.camera.state === 'error' && (
          <p className="notice problem">
            Attention tracking is off: {engagement.camera.message}.
            <button type="button" onClick={engagement.retry}>Try again</button>
          </p>
        )}
      </div>

      {showTimeline && (
        <aside className="timeline" aria-label="Questions and summary">
          <div className="timeline-header">
            <Segmented label="Show" options={TIMELINES} value={timelineType} onChange={setTimelineType} />
            <LanguagePicker value={language} onChange={setLanguage} />
          </div>
          <ContentStatus
            content={timelineType === 'question' ? questions : summary}
            noun={timelineType === 'question' ? 'quiz' : 'summary'}
          />
          {timelineType === 'question' && questions.content && (
            <QuestionTimeline
              questions={questions.content}
              answeredIds={answeredIds}
              currentTime={currentTime}
              language={language}
              onSeek={seekTo}
            />
          )}
          {timelineType === 'summary' && summary.content && (
            <SummaryTimeline
              summary={summary.content}
              currentTime={currentTime}
              language={language}
              onSeek={seekTo}
            />
          )}
        </aside>
      )}

      <div className="player-controls">
        <AttentionControls
          pauseStatus={pauseStatus}
          settings={settings}
          onSettingsChange={changeSettings}
          gaze={gaze}
          engagement={engagement}
        >
          <button
            type="button"
            className="button small"
            onClick={() => changeAnswered([])}
            disabled={!answeredIds.length}
          >
            Reset answered questions ({answeredIds.length})
          </button>
          {watchLog && (
            <button type="button" className="button small" onClick={() => { watchLog.startNewSession(); toast.success('A new session has started.'); }} title="Focus scores from now on are kept apart from the ones before">
              Start a new session
            </button>
          )}
        </AttentionControls>

        <div className="button-row">
          <button type="button" className="button" onClick={askQuestion}>Ask me a question now</button>
          {watchLog && (
            <button type="button" className="button" onClick={toggleChart} aria-expanded={showChart}>
              {showChart ? 'Hide focus chart' : 'Focus chart'}
            </button>
          )}
          <button type="button" className="button quiet" onClick={() => setShowTimeline(!showTimeline)}>
            {showTimeline ? 'Hide timeline' : 'Show timeline'}
          </button>
        </div>

        {showChart && (
          <Suspense fallback={<Spinner message="Loading the chart" />}>
            <FocusHistory videoId={videoId} durationSeconds={parseTimestamp(video.length)} />
          </Suspense>
        )}
      </div>

      <video ref={webcamRef} style={{ display: 'none' }} playsInline muted />

      {activeQuestion && wasCorrect === null && (
        <QuestionModal question={activeQuestion} onAnswer={handleAnswer} onContinue={closeQuestion} />
      )}
      {activeQuestion && wasCorrect !== null && (
        <DecisionModal
          isCorrect={wasCorrect}
          onDecision={handleDecision}
          language={activeQuestion.language}
        />
      )}
    </div>
  );
}

export default VideoPlayer;
