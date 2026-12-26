// Choosing and presenting quiz questions.
import { parseTimestamp } from './content.js';

const DEFAULT_EXPLANATION_SECONDS = 15;

/** When the answer to a question has been fully explained in the video. */
export const explainedAt = (question) => {
  const start = parseTimestamp(question.question_origin) || 0;
  const end = parseTimestamp(question.question_explanation_end);
  return Number.isNaN(end) || end < start ? start + DEFAULT_EXPLANATION_SECONDS : end;
};

/**
 * The most recently explained question that is still unanswered. The one asked
 * last only comes back when there is nothing else to ask.
 */
export const pickQuestion = (questions, currentTime, answeredIds, lastAskedId = null) => {
  const candidates = questions
    .filter((q) => !answeredIds.includes(q.q_id) && explainedAt(q) <= currentTime)
    .sort((a, b) => explainedAt(b) - explainedAt(a));
  return candidates.find((q) => q.q_id !== lastAskedId) || candidates[0] || null;
};

export const shuffle = (items, random = Math.random) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** The four answers in random order. In the data, answer1 is always the right one. */
export const shuffledAnswers = (question, random) =>
  shuffle(['answer1', 'answer2', 'answer3', 'answer4'], random)
    .filter((key) => question[key])
    .map((key) => ({ key, text: question[key], isCorrect: key === 'answer1' }));
