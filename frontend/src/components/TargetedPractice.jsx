import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from 'react';
import styles from './TargetedPractice.module.css';

const numberFormat = new Intl.NumberFormat('fa-IR');
const primaryAction = `btn btn-primary ${styles.action}`;
const secondaryAction = `btn btn-outline ${styles.action}`;

const emptyAnswer = {
  selected: null,
  submitted: false,
};

const initialAttempt = {
  ...emptyAnswer,
  index: 0,
  correctCount: 0,
  completedOnce: false,
  extra: null,
};

function PracticeQuestionForm({ question, answer, onSelect, onSubmit }) {
  const optionGroupName = useId();
  const feedbackHeadingRef = useRef(null);
  const focusFeedbackRef = useRef(false);
  const { selected, submitted } = answer;
  const isCorrect = selected === question.correct;

  useEffect(() => {
    if (!submitted || !focusFeedbackRef.current) return;

    focusFeedbackRef.current = false;
    feedbackHeadingRef.current?.focus();
  }, [submitted]);

  function handleSubmit(event) {
    event.preventDefault();
    if (selected === null || submitted) return;

    focusFeedbackRef.current = true;
    onSubmit();
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <fieldset className={styles.fieldset} disabled={submitted}>
        <legend dir="auto">{question.question}</legend>

        {question.visual?.type === 'sequence' && (
          <p className={styles.sequence}>
            دنباله: <bdi dir="ltr">{question.visual.items.join(' · ')}</bdi>
          </p>
        )}

        <div className={styles.options}>
          {question.options.map((option, optionIndex) => (
            <label
              key={optionIndex}
              className={styles.option}
              data-selected={selected === optionIndex}
            >
              <input
                type="radio"
                name={optionGroupName}
                value={optionIndex}
                checked={selected === optionIndex}
                onChange={() => onSelect(optionIndex)}
              />
              <span dir="auto">{option}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {submitted ? (
        <div className={styles.feedback} data-correct={isCorrect}>
          <h4 className={styles.feedbackTitle} ref={feedbackHeadingRef} tabIndex={-1}>
            {isCorrect ? 'درسته!' : 'این بار درست نبود.'}
          </h4>
          <p>پاسخ درست: <bdi>{question.options[question.correct]}</bdi></p>
          <p><strong>روش حل: </strong>{question.explanation}</p>
        </div>
      ) : (
        <button className={primaryAction} type="submit" disabled={selected === null}>
          ثبت پاسخ
        </button>
      )}
    </form>
  );
}

function ExtraPractice({ question, answer, onSelect, onSubmit }) {
  let label = 'حل یک سؤال تازه از همین مهارت';

  if (answer.submitted) {
    label = 'مرور پاسخ سؤال تکمیلی';
  } else if (answer.selected !== null) {
    label = 'ادامهٔ سؤال تکمیلی';
  }

  return (
    <details className={styles.practice}>
      <summary className={styles.summary}>{label}</summary>
      <div className={styles.panel}>
        <p>
          این سؤال اختیاریه و نتیجهٔ تمرین اصلی رو تغییر نمی‌ده.
          اول خودت حلش کن، بعد روش حل رو ببین.
        </p>
        <PracticeQuestionForm
          question={question}
          answer={answer}
          onSelect={onSelect}
          onSubmit={onSubmit}
        />
      </div>
    </details>
  );
}

function PracticeSession({ skill, attempt, onAttemptChange, onNextPractice }) {
  const stepHeadingRef = useRef(null);
  const focusStepRef = useRef(false);

  const { index, submitted, correctCount } = attempt;
  const total = skill.questions.length;
  const question = skill.questions[index];
  const isLastQuestion = index === total - 1;
  const finished = isLastQuestion && submitted;
  const extraQuestion = finished && correctCount < total ? skill.extraQuestion : null;
  const extraAnswer = attempt.extra ?? emptyAnswer;

  useEffect(() => {
    if (!focusStepRef.current) return;

    focusStepRef.current = false;
    stepHeadingRef.current?.focus();
  }, [index, submitted]);

  function updateAttempt(updater) {
    onAttemptChange((previous = initialAttempt) => updater(previous));
  }

  function selectOption(optionIndex) {
    updateAttempt((previous) => {
      if (
        previous.index !== index ||
        previous.submitted ||
        previous.selected === optionIndex
      ) {
        return previous;
      }

      return { ...previous, selected: optionIndex };
    });
  }

  function submitAnswer() {
    updateAttempt((previous) => {
      if (
        previous.index !== index ||
        previous.submitted ||
        previous.selected === null
      ) {
        return previous;
      }

      return {
        ...previous,
        submitted: true,
        correctCount: previous.correctCount + Number(previous.selected === question.correct),
        completedOnce: previous.completedOnce || isLastQuestion,
      };
    });
  }

  function nextStep() {
    if (isLastQuestion || !submitted) return;
    focusStepRef.current = true;

    updateAttempt((previous) => {
      if (previous.index !== index || !previous.submitted) return previous;

      return {
        ...previous,
        ...emptyAnswer,
        index: previous.index + 1,
      };
    });
  }

  function restartPractice() {
    focusStepRef.current = true;

    updateAttempt((previous) => ({
      ...initialAttempt,
      completedOnce: previous.completedOnce,
    }));
  }

  function updateExtraAnswer(updater) {
    if (!extraQuestion) return;

    updateAttempt((previous) => {
      if (
        previous.index !== total - 1 ||
        !previous.submitted ||
        previous.correctCount >= total
      ) {
        return previous;
      }

      const current = previous.extra ?? emptyAnswer;
      const updated = updater(current);

      return updated === current ? previous : { ...previous, extra: updated };
    });
  }

  function selectExtraOption(optionIndex) {
    updateExtraAnswer((previous) => {
      if (previous.submitted || previous.selected === optionIndex) return previous;
      return { ...previous, selected: optionIndex };
    });
  }

  function submitExtraAnswer() {
    updateExtraAnswer((previous) => {
      if (previous.submitted || previous.selected === null) return previous;
      return { ...previous, submitted: true };
    });
  }

  if (!question) return null;

  return (
    <div className={styles.panel}>
      <p className={styles.skill}>{skill.title}</p>

      <h3 className={styles.stepTitle} ref={stepHeadingRef} tabIndex={-1}>
        تمرین {numberFormat.format(index + 1)} از {numberFormat.format(total)}
      </h3>

      <PracticeQuestionForm
        key={question.id}
        question={question}
        answer={attempt}
        onSelect={selectOption}
        onSubmit={submitAnswer}
      />

      {finished ? (
        <>
          <p>
            <strong>نتیجهٔ تمرین: </strong>
            {numberFormat.format(correctCount)} از {numberFormat.format(total)} پاسخ درست
          </p>

          {extraQuestion && (
            <ExtraPractice
              question={extraQuestion}
              answer={extraAnswer}
              onSelect={selectExtraOption}
              onSubmit={submitExtraAnswer}
            />
          )}

          {onNextPractice && (
            <button className={primaryAction} type="button" onClick={onNextPractice}>
              رفتن به تمرین پیشنهادی بعدی
            </button>
          )}

          <button className={secondaryAction} type="button" onClick={restartPractice}>
            تکرار همین مهارت
          </button>
        </>
      ) : submitted ? (
        <button className={primaryAction} type="button" onClick={nextStep}>
          سؤال تمرینی بعدی
        </button>
      ) : null}
    </div>
  );
}

export default forwardRef(function TargetedPractice(
  { skill, attempt = initialAttempt, onAttemptChange, onNextPractice },
  ref,
) {
  const detailsRef = useRef(null);
  const summaryRef = useRef(null);

  useImperativeHandle(ref, () => ({
    openAndFocus() {
      const details = detailsRef.current;
      const summary = summaryRef.current;
      if (!details || !summary) return;

      details.open = true;
      summary.focus({ preventScroll: true });
      summary.scrollIntoView({ block: 'center', behavior: 'instant' });
    },
  }), []);

  if (!skill?.questions?.length) return null;

  return (
    <details ref={detailsRef} className={styles.practice}>
      <summary ref={summaryRef} className={styles.summary}>
        تمرین همین مهارت{attempt.completedOnce ? ' · انجام شد' : ''}
      </summary>
      <PracticeSession
        key={skill.id}
        skill={skill}
        attempt={attempt}
        onAttemptChange={onAttemptChange}
        onNextPractice={onNextPractice}
      />
    </details>
  );
});
