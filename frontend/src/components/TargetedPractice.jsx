import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import styles from './TargetedPractice.module.css';

const numberFormat = new Intl.NumberFormat('fa-IR');
const actionClass = `btn btn-primary ${styles.action}`;

const initialAttempt = {
  index: 0,
  selected: null,
  submitted: false,
  correctCount: 0,
};

function PracticeSession({ skill }) {
  const [attempt, setAttempt] = useState(initialAttempt);
  const optionGroupName = useId();
  const stepHeadingRef = useRef(null);
  const feedbackHeadingRef = useRef(null);
  const hasSubmittedRef = useRef(false);

  const { index, selected, submitted, correctCount } = attempt;
  const total = skill.questions.length;
  const question = skill.questions[index];
  const finished = index >= total;

  useEffect(() => {
    if (!hasSubmittedRef.current) return;

    const heading = submitted
      ? feedbackHeadingRef.current
      : stepHeadingRef.current;

    heading?.focus();
  }, [index, submitted]);

  function selectOption(optionIndex) {
    setAttempt((previous) => {
      if (previous.index !== index || previous.submitted) return previous;
      return { ...previous, selected: optionIndex };
    });
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (!question || selected === null || submitted) return;

    hasSubmittedRef.current = true;

    setAttempt((previous) => {
      if (previous.index !== index || previous.submitted || previous.selected === null) {
        return previous;
      }

      return {
        ...previous,
        submitted: true,
        correctCount: previous.correctCount + Number(previous.selected === question.correct),
      };
    });
  }

  function nextStep() {
    setAttempt((previous) => {
      if (previous.index !== index || !previous.submitted) return previous;

      return {
        ...initialAttempt,
        index: previous.index + 1,
        correctCount: previous.correctCount,
      };
    });
  }

  return (
    <div className={styles.panel}>
      <p className={styles.skill}>{skill.title}</p>

      <h3 className={styles.stepTitle} ref={stepHeadingRef} tabIndex={-1}>
        {finished
          ? 'نتیجهٔ تمرین'
          : `تمرین ${numberFormat.format(index + 1)} از ${numberFormat.format(total)}`}
      </h3>

      {finished ? (
        <>
          <p>
            {numberFormat.format(correctCount)} از {numberFormat.format(total)} تمرین رو درست جواب دادی.
          </p>

          <button
            className={actionClass}
            type="button"
            onClick={() => setAttempt(initialAttempt)}
          >
            تمرین دوباره
          </button>
        </>
      ) : (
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
                  className={styles.option}
                  key={optionIndex}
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

          {submitted ? (
            <>
              <div className={styles.feedback} data-correct={selected === question.correct}>
                <h4 className={styles.feedbackTitle} ref={feedbackHeadingRef} tabIndex={-1}>
                  {selected === question.correct ? 'درسته!' : 'این بار درست نبود.'}
                </h4>
                <p>پاسخ درست: <bdi>{question.options[question.correct]}</bdi></p>
                <p><strong>روش حل: </strong>{question.explanation}</p>
              </div>

              <button className={actionClass} type="button" onClick={nextStep}>
                {index + 1 === total ? 'دیدن نتیجهٔ تمرین' : 'تمرین بعدی'}
              </button>
            </>
          ) : (
            <button className={actionClass} type="submit" disabled={selected === null}>
              ثبت پاسخ
            </button>
          )}
        </form>
      )}
    </div>
  );
}

export default forwardRef(function TargetedPractice({ skill }, ref) {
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
        تمرین همین مهارت
      </summary>
      <PracticeSession key={skill.id} skill={skill} />
    </details>
  );
});
