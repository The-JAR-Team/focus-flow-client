import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { countOf, formatClock, parseTimestamp } from '../lib/content';
import { shuffledAnswers } from '../lib/questions';
import { Page, PageHeader } from './Page';

const TEXT = {
  English: {
    correct: 'Correct', incorrect: 'Not correct', watch: 'Watch the explanation', next: 'Next question', finish: 'See results',
  },
  Hebrew: {
    correct: 'נכון!', incorrect: 'לא נכון.', watch: 'צפייה בהסבר', next: 'השאלה הבאה', finish: 'סיום',
  },
};

const prepare = (questions) => questions.map((question) => ({
  question,
  answers: shuffledAnswers(question),
  start: parseTimestamp(question.question_origin) || 0,
}));

function QuizMode({ video, questions, language, onExit }) {
  const [round, setRound] = useState(() => ({ items: prepare(questions), isRetry: false }));
  const [index, setIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState(null);
  const [mistakes, setMistakes] = useState([]);
  const [isComplete, setIsComplete] = useState(false);

  const total = round.items.length;
  const answeredCount = index + (selectedKey === null ? 0 : 1);
  const score = (isComplete ? total : answeredCount) - mistakes.length;
  const text = TEXT[language];
  const current = round.items[index];

  const begin = (items, isRetry) => {
    setRound({ items: prepare(items), isRetry });
    setIndex(0);
    setSelectedKey(null);
    setMistakes([]);
    setIsComplete(false);
  };

  const select = (answer) => {
    setSelectedKey(answer.key);
    if (!answer.isCorrect) setMistakes((previous) => [...previous, current.question]);
  };

  const next = () => {
    if (index < total - 1) {
      setIndex(index + 1);
      setSelectedKey(null);
      return;
    }
    setIsComplete(true);
  };

  if (isComplete) {
    return (
      <Page narrow>
        <PageHeader title={round.isRetry ? 'Practice complete' : 'Quiz complete'} meta={video.video_name} />
        <p className="score">
          {Math.round((score / total) * 100)}%
          <span className="muted">{score} of {total} correct</span>
        </p>
        <div className="button-row">
          {mistakes.length > 0 && (
            <button type="button" className="button primary" onClick={() => begin(mistakes, true)}>
              Practice {countOf(mistakes.length, 'mistake')}
            </button>
          )}
          <button type="button" className="button" onClick={() => begin(questions, false)}>Try again</button>
          <button type="button" className="button" onClick={onExit}>Change settings</button>
          <Link to="/trivia" state={{ lastViewed: video.external_id }} className="button quiet">All quizzes</Link>
        </div>
      </Page>
    );
  }

  const isAnswered = selectedKey !== null;
  const isRight = selectedKey === 'answer1';
  const resultOf = (answer) => {
    if (!isAnswered) return '';
    if (answer.isCorrect) return 'correct';
    return answer.key === selectedKey ? 'incorrect' : '';
  };

  return (
    <Page narrow>
      <div className="quiz-bar">
        <span>{round.isRetry ? 'Practice' : 'Question'} {index + 1} of {total}</span>
        <span>Score {score}</span>
        <button type="button" className="button small quiet" onClick={onExit}>End quiz</button>
      </div>
      <div className="quiz-progress" aria-hidden><div style={{ width: `${(answeredCount / total) * 100}%` }} /></div>

      <div dir={language === 'Hebrew' ? 'rtl' : 'ltr'}>
        <h1 className="quiz-question">{current.question.question}</h1>
        <div className="answers">
          {current.answers.map((answer) => {
            const result = resultOf(answer);
            return (
              <button key={answer.key} type="button" className={`answer ${result}`} onClick={() => select(answer)} disabled={isAnswered}>
                {answer.text}
                {result === 'correct' && <Check aria-label={text.correct} />}
                {result === 'incorrect' && <X aria-label={text.incorrect} />}
              </button>
            );
          })}
        </div>
        {isAnswered && (
          <div className="quiz-feedback" role="status">
            <strong className={isRight ? 'correct' : 'incorrect'}>{isRight ? text.correct : text.incorrect}</strong>
            {current.question.explanation_snippet && <blockquote>{current.question.explanation_snippet}</blockquote>}
            <div className="button-row">
              <button type="button" className="button primary" onClick={next} autoFocus>
                {index < total - 1 ? text.next : text.finish}
              </button>
              <Link to={`/video/${video.external_id}?t=${current.start}`} target="_blank" className="button quiet">
                {text.watch} ({formatClock(current.start)})
              </Link>
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}

export default QuizMode;
