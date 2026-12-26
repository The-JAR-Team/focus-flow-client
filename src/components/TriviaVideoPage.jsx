import { useCallback, useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import useContent, { useContentLanguage } from '../hooks/useContent';
import useServerData from '../hooks/useServerData';
import { formatClock, parseTimestamp, shortLength } from '../lib/content';
import { shuffle } from '../lib/questions';
import { findVideo } from '../services/libraryService';
import ContentStatus from './ContentStatus';
import LanguagePicker from './LanguagePicker';
import {
  ErrorPage, LoadingPage, Page, PageHeader,
} from './Page';
import QuizMode from './QuizMode';
import Segmented from './Segmented';
import Thumbnail from './Thumbnail';

const LENGTHS = [10, 25, 50];
const ORDERS = [
  { id: 'chronological', label: 'As in the video' },
  { id: 'random', label: 'Random' },
];
const byTime = (a, b) => parseTimestamp(a.question_origin) - parseTimestamp(b.question_origin);

function QuizSetup({ video }) {
  const [language, setLanguage] = useContentLanguage();
  const questions = useContent('questions', video.external_id, language);
  const [mode, setMode] = useState('chronological');
  const [length, setLength] = useState('all');
  const [showQuestions, setShowQuestions] = useState(false);
  const [quiz, setQuiz] = useState(null); // the questions being asked

  const available = questions.content || [];

  const start = () => {
    // A shorter quiz samples the whole video instead of only its beginning.
    const picked = shuffle(available).slice(0, length === 'all' ? undefined : length);
    setQuiz(mode === 'random' ? picked : picked.sort(byTime));
  };

  if (quiz) {
    return (
      <QuizMode video={video} questions={quiz} language={language} onExit={() => setQuiz(null)} />
    );
  }

  const [playlist] = video.playlists;
  const watchLink = playlist
    ? `/playlist/${playlist.playlist_id}/video/${video.external_id}`
    : `/video/${video.external_id}`;

  return (
    <Page narrow>
      <PageHeader
        title={video.video_name}
        back={{ to: '/trivia', label: 'Quizzes & summaries', state: { lastViewed: video.external_id } }}
        meta={[video.subject, shortLength(video.length)].filter(Boolean).join(' · ')}
      />

      <div className="quiz-setup">
        <div>
          <Thumbnail videoId={video.external_id} />
          <div className="button-row">
            <Link to={watchLink} className="button small">Watch video</Link>
            <Link to={`/trivia/${video.external_id}/summary`} className="button small">Read summary</Link>
          </div>
        </div>

        <div className="form">
          <div className="field">
            <span className="field-label">Language</span>
            <LanguagePicker value={language} onChange={setLanguage} />
          </div>
          <ContentStatus content={questions} noun="quiz" />
          {questions.content?.length === 0 && <p className="empty">There are no questions for this video.</p>}
          {available.length > 0 && (
            <>
              <div className="field">
                <span className="field-label">Order</span>
                <Segmented label="Order" options={ORDERS} value={mode} onChange={setMode} />
              </div>
              <div className="field">
                <span className="field-label">Questions</span>
                <Segmented
                  label="Questions"
                  options={[
                    ...LENGTHS.filter((n) => n < available.length).map((n) => ({ id: n, label: n })),
                    { id: 'all', label: `All ${available.length}` },
                  ]}
                  value={length}
                  onChange={setLength}
                />
              </div>
              <div><button type="button" className="button primary" onClick={start}>Start quiz</button></div>
            </>
          )}
        </div>
      </div>

      {available.length > 0 && (
        <section className="section">
          <button type="button" className="button quiet" onClick={() => setShowQuestions(!showQuestions)} aria-expanded={showQuestions}>
            {showQuestions ? 'Hide questions and answers' : 'Show questions and answers'}
          </button>
          {showQuestions && (
            <ol className="question-list" dir={language === 'Hebrew' ? 'rtl' : 'ltr'}>
              {available.map((q) => (
                <li key={q.q_id}>
                  <p className="muted">
                    {formatClock(parseTimestamp(q.question_origin))} · {language === 'Hebrew' ? 'רמת קושי' : 'Difficulty'} {q.difficulty}/5
                  </p>
                  <h3>{q.question}</h3>
                  <ul>
                    <li className="correct"><Check aria-label="Correct answer" />{q.answer1}</li>
                    {[q.answer2, q.answer3, q.answer4].map((answer) => <li key={answer}>{answer}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </Page>
  );
}

const loadVideo = async (videoId) => {
  const video = await findVideo(videoId);
  if (!video) throw new Error('It may have been removed, or you cannot see it with this account.');
  return video;
};

function TriviaVideoPage() {
  const { videoId } = useParams();
  const load = useCallback(() => loadVideo(videoId), [videoId]);
  const { data: video, error, isLoading } = useServerData(load);

  if (isLoading) return <LoadingPage message="Loading quiz" />;
  if (error) {
    return <ErrorPage title="Video not found" error={error.message} back={{ to: '/trivia', label: 'Quizzes & summaries' }} />;
  }
  return <QuizSetup key={video.external_id} video={video} />;
}

export default TriviaVideoPage;
