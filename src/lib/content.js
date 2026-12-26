// Pure helpers for quizzes, summaries and times.

export const LANGUAGES = ['English', 'Hebrew'];

/** "HH:MM:SS", "MM:SS" or "SS" -> seconds. Returns NaN when it cannot be read. */
export const parseTimestamp = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string' || !/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(value.trim())) return NaN;
  return value.trim().split(':').reduce((total, part) => total * 60 + Number(part), 0);
};

export const formatTimestamp = (seconds) => {
  const total = Math.max(0, Math.floor(seconds || 0));
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

/** For display: "4:05" or "1:02:03". */
export const formatClock = (seconds) => {
  const [hours, minutes, rest] = formatTimestamp(seconds).split(':');
  return Number(hours) ? `${Number(hours)}:${minutes}:${rest}` : `${Number(minutes)}:${rest}`;
};

/** A stored video length for display: "0:07:08" -> "7:08". */
export const shortLength = (length) => {
  const seconds = parseTimestamp(length);
  return Number.isNaN(seconds) ? length : formatClock(seconds);
};

/** Two stored timestamps for display: "0:00 – 3:18". */
export const formatRange = (from, to) => `${shortLength(from)} – ${shortLength(to)}`;

export const countOf = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export const extractQuestions = (data) => [
  ...(data?.video_questions?.questions || []),
  ...(data?.generic_questions?.questions || []),
  ...(data?.subject_questions?.questions || []),
];

/**
 * Sort by time and give every question an id that is unique for the video.
 *
 * Long videos were generated in chunks that each restarted at "q1", so raw ids
 * repeat, and "q1" in English is not the same question as "q1" in Hebrew.
 * Answering one used to mark all of its namesakes as answered.
 */
export const normalizeQuestions = (questions, language) => {
  const seen = new Map();
  const prefix = language === 'Hebrew' ? 'he' : 'en';
  return [...questions]
    .map((question) => ({ question, start: parseTimestamp(question.question_origin) || 0 }))
    .sort((a, b) => a.start - b.start)
    .map(({ question }) => {
      const base = `${prefix}:${question.q_id}@${question.question_origin}`;
      const count = seen.get(base) || 0;
      seen.set(base, count + 1);
      return { ...question, q_id: count ? `${base}#${count + 1}` : base };
    });
};

/** The server answers with { video_summary: { summary: { Subject: [] } } }. */
export const extractSummary = (data) => {
  const summary = data?.video_summary || data;
  return Array.isArray(summary?.summary?.Subject) ? summary : null;
};
