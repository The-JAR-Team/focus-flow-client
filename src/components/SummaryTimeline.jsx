import { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { countOf, formatClock, parseTimestamp } from '../lib/content';
import useScrollToActive from '../hooks/useScrollToActive';

const contains = (item, time) => time >= item.start && time < item.end;

const toSubjects = (summary) => (summary?.summary.Subject || []).map((subject) => ({
  title: subject.subject_title,
  overview: subject.subject_overall_summary,
  start: parseTimestamp(subject.subject_start_time) || 0,
  end: parseTimestamp(subject.subject_end_time) || 0,
  points: (subject.sub_summaries || []).flatMap((group) => group.properties || []).map((point) => ({
    text: point.summary_text,
    start: parseTimestamp(point.source_start_time) || 0,
    end: parseTimestamp(point.source_end_time) || 0,
  })),
}));

const SummaryTimeline = ({ summary, currentTime, language, onSeek }) => {
  const subjects = useMemo(() => toSubjects(summary), [summary]);
  const currentIndex = subjects.findIndex((subject) => contains(subject, currentTime));
  const nextIndex = subjects.findIndex((subject) => subject.start > currentTime);
  const containerRef = useScrollToActive(currentIndex === -1 ? nextIndex : currentIndex);

  const [openIndex, setOpenIndex] = useState(-1);
  useEffect(() => {
    if (currentIndex !== -1) setOpenIndex(currentIndex); // follow the video
  }, [currentIndex]);

  const stateOf = (subject, index) => {
    if (index === currentIndex) return 'current';
    if (currentIndex === -1 && index === nextIndex) return 'next';
    return subject.end <= currentTime ? 'past' : '';
  };

  if (subjects.length === 0) return <p className="timeline-status">There is no summary for this video.</p>;
  return (
    <>
      <p className="timeline-status">{countOf(subjects.length, 'part')}</p>
      <div className="timeline-list" ref={containerRef} dir={language === 'Hebrew' ? 'rtl' : 'ltr'}>
        {subjects.map((subject, index) => (
          <div key={`${index}-${subject.start}`} data-index={index}>
            <button
              type="button"
              className={`timeline-item ${stateOf(subject, index)}`}
              onClick={() => setOpenIndex(openIndex === index ? -1 : index)}
              aria-expanded={index === openIndex}
            >
              <span className="time">{formatClock(subject.start)}</span>
              <span>{subject.title}</span>
              <ChevronDown aria-hidden />
            </button>
            {index === openIndex && (
              <div className="timeline-details">
                <p>{subject.overview}</p>
                {subject.points.map((point, pointIndex) => (
                  <button
                    key={pointIndex}
                    type="button"
                    className={`timeline-item ${contains(point, currentTime) ? 'current' : ''}`}
                    onClick={() => onSeek(point.start)}
                    title={`Go to ${formatClock(point.start)}`}
                  >
                    <span className="time">{formatClock(point.start)}</span>
                    <span>{point.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
};

export default SummaryTimeline;
