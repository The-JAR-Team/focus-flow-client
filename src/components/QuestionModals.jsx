import { useEffect, useRef, useState } from 'react';
import Modal from './Modal';

const TEXT = {
  English: {
    attention: 'Are you paying attention?',
    noQuestions: 'No questions available at this time.',
    continue: 'Continue',
    question: 'Question',
    dontKnow: "I don't know",
    correct: 'Correct',
    incorrect: 'Not correct',
    continuingIn: (seconds) => `Continuing in ${seconds}`,
    whatNext: 'What would you like to do?',
    keepWatching: 'Continue watching',
    rewind: 'Rewind to the explanation',
  },
  Hebrew: {
    attention: 'האם אתה מתמקד?',
    noQuestions: 'אין שאלות זמינות כרגע.',
    continue: 'המשך',
    question: 'שאלה',
    dontKnow: 'לא יודע/ת',
    correct: 'נכון!',
    incorrect: 'לא נכון.',
    continuingIn: (seconds) => `ממשיך בעוד ${seconds}`,
    whatNext: 'מה תרצה לעשות?',
    keepWatching: 'המשך צפייה',
    rewind: 'חזרה להסבר',
  },
};

const directionOf = (language) => (language === 'Hebrew' ? 'rtl' : 'ltr');

export function QuestionModal({ question, onAnswer, onContinue }) {
  const text = TEXT[question.language];

  // Looked away, but nothing has been explained yet that we could ask about.
  if (!question.text) {
    return (
      <Modal label={text.attention} dir={directionOf(question.language)} onDismiss={onContinue}>
        <h2>{text.attention}</h2>
        <p className="modal-text">{text.noQuestions}</p>
        <button type="button" className="button primary" onClick={onContinue}>{text.continue}</button>
      </Modal>
    );
  }

  return (
    <Modal label={text.question} dir={directionOf(question.language)}>
      <h2 className="modal-question">{question.text}</h2>
      <div className="answers">
        {question.answers.map((answer) => (
          <button type="button" className="answer" key={answer.key} onClick={() => onAnswer(answer.isCorrect)}>
            {answer.text}
          </button>
        ))}
      </div>
      <button type="button" className="button quiet dont-know" onClick={() => onAnswer(false)}>
        {text.dontKnow}
      </button>
    </Modal>
  );
}

export function DecisionModal({ isCorrect, onDecision, language }) {
  const text = TEXT[language];
  const [secondsLeft, setSecondsLeft] = useState(2);
  const onDecisionRef = useRef(onDecision);
  useEffect(() => {
    onDecisionRef.current = onDecision;
  });

  useEffect(() => {
    if (!isCorrect) return undefined;
    if (secondsLeft <= 0) {
      onDecisionRef.current('continue');
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [isCorrect, secondsLeft]);

  const verdict = isCorrect ? text.correct : text.incorrect;
  return (
    <Modal label={verdict} dir={directionOf(language)}>
      <h2 className={isCorrect ? 'verdict correct' : 'verdict incorrect'}>{verdict}</h2>
      <p className="modal-text">{isCorrect ? text.continuingIn(secondsLeft) : text.whatNext}</p>
      {!isCorrect && (
        <div className="button-row">
          <button type="button" className="button primary" onClick={() => onDecision('rewind')}>{text.rewind}</button>
          <button type="button" className="button" onClick={() => onDecision('continue')}>{text.keepWatching}</button>
        </div>
      )}
    </Modal>
  );
}
