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

const initialAttempt = {
  index: 0,
  selected: null,
  submitted: false,
  correctCount: 0,
  completedOnce: false,
};

function PracticeSession({ skill, attempt, onAttemptChange, onNextPractice }) {
  const optionGroupName = useId();
  const stepHeadingRef = useRef(null);
  const feedbackHeadingRef = useRef(null);
  const focusTargetRef = useRef(null);

  const { index, selected, submitted, correctCount } = attempt;
  const total = skill.questions.length;
  const question = skill.questions[index];
  const isLastQuestion = index === total - 1;
  const isCorrect = selected === question.correct;

  useEffect(() => {
    const target = focusTargetRef.current;
    focusTargetRef.current = null;

    if (target === 'feedback') feedbackHeadingRef.current?.focus();
    if (target === 'step') stepHeadingRef.current?.focus();
  }, [index, submitted]);

  function updateAttempt(updater) {
    onAttemptChange((previous = initialAttempt) => updater(previous));
  }

  function selectOption(optionIndex) {
    updateAttempt((previous) => {
      if (previous.index !== index || previous.submitted) return previous;

      return { ...previous, selected: optionIndex };
    });
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (selected === null || submitted) return;

    focusTargetRef.current = 'feedback';

    updateAttempt((previous) => {
      if (previous.index !== index || previous.submitted || previous.selected === null) {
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
    if (isLastQuestion) return;

    focusTargetRef.current = 'step';

    updateAttempt((previous) => {
      if (previous.index !== index || !previous.submitted) return previous;

      return {
        ...previous,
        index: previous.index + 1,
        selected: null,
        submitted: false,
      };
    });
  }

  function restartPractice() {
    focusTargetRef.current = 'step';

    updateAttempt((previous) => ({
      ...initialAttempt,
      completedOnce: previous.completedOnce,
    }));
  }

  return (
    <div className={styles.panel}>
      <p className={styles.skill}>{skill.title}</p>

      <h3 className={styles.stepTitle} ref={stepHeadingRef} tabIndex={-1}>
        تمرین {numberFormat.format(index + 1)} از {numberFormat.format(total)}
      </h3>

      <form className={styles.form} onSubmit={submitAnswer}>
        <fieldset className={styles.fieldset} disabled={submitted}>
          <legend>{question.question}</legend>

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
                  onChange={() => selectOption(optionIndex)}
                />
                <span dir="auto">{option}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {!submitted ? (
          <button className={primaryAction} type="submit" disabled={selected === null}>
            ثبت پاسخ
          </button>
        ) : (
          <>
            <div className={styles.feedback} data-correct={isCorrect}>
              <h4 className={styles.feedbackTitle} ref={feedbackHeadingRef} tabIndex={-1}>
                {isCorrect ? 'درسته!' : 'این بار درست نبود.'}
              </h4>
              <p>پاسخ درست: <bdi>{question.options[question.correct]}</bdi></p>
              <p><strong>روش حل: </strong>{question.explanation}</p>
            </div>

            {isLastQuestion ? (
              <>
                <p>
                  <strong>نتیجهٔ تمرین: </strong>
                  {numberFormat.format(correctCount)} از {numberFormat.format(total)} پاسخ درست
                </p>

                {onNextPractice && (
                  <button className={primaryAction} type="button" onClick={onNextPractice}>
                    رفتن به تمرین پیشنهادی بعدی
                  </button>
                )}

                <button className={secondaryAction} type="button" onClick={restartPractice}>
                  تکرار همین مهارت
                </button>
              </>
            ) : (
              <button className={primaryAction} type="button" onClick={nextStep}>
                سؤال تمرینی بعدی
              </button>
            )}
          </>
        )}
      </form>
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
