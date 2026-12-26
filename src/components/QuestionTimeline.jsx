import { Check } from 'lucide-react';
import { formatClock, parseTimestamp } from '../lib/content';
import { explainedAt } from '../lib/questions';
import useScrollToActive from '../hooks/useScrollToActive';

const QuestionTimeline = ({ questions, answeredIds, currentTime, language, onSeek }) => {
  const items = questions.map((question) => ({
    ...question,
    start: parseTimestamp(question.question_origin) || 0,
    end: explainedAt(question),
  }));
  const currentIndex = items.findIndex((q) => currentTime >= q.start && currentTime < q.end);
  const nextIndex = items.findIndex((q) => q.start > currentTime);
  const containerRef = useScrollToActive(currentIndex === -1 ? nextIndex : currentIndex);

  const stateOf = (item, index) => {
    if (index === currentIndex) return 'current';
    if (currentIndex === -1 && index === nextIndex) return 'next';
    return item.end <= currentTime ? 'past' : '';
  };

  if (items.length === 0) return <p className="timeline-status">There are no questions for this video.</p>;
  return (
    <>
      <p className="timeline-status">
        {items.filter((q) => answeredIds.includes(q.q_id)).length} of {items.length} answered
      </p>
      <div className="timeline-list" ref={containerRef} dir={language === 'Hebrew' ? 'rtl' : 'ltr'}>
        {items.map((item, index) => (
          <button
            key={item.q_id}
            type="button"
            data-index={index}
            className={`timeline-item ${stateOf(item, index)}`}
            onClick={() => onSeek(item.start - 2)}
            title={`Go to ${formatClock(item.start)}`}
          >
            <span className="time">{formatClock(item.start)}</span>
            <span>{item.question}</span>
            {answeredIds.includes(item.q_id) && <Check aria-label="Answered" />}
          </button>
        ))}
      </div>
    </>
  );
};

export default QuestionTimeline;
