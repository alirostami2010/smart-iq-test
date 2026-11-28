import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import exam from '../data/questions.json';
import {
  clearLastReport,
  loadLastReport,
  saveLastReport,
} from '../storage/lastReportStorage.js';
import AnswerReview from './AnswerReview.jsx';

const { questions, durationMinutes = 20 } = exam;
const totalQuestions = questions.length;
const durationSeconds = durationMinutes * 60;
const optionLetters = ['الف', 'ب', 'ج', 'د'];
const pageSpacing = { paddingBlockStart: '8rem' };
const storageActionStyle = { paddingInline: '1rem' };

const numberFormat = new Intl.NumberFormat('fa-IR');
const percentFormat = new Intl.NumberFormat('fa-IR', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const clockFormat = new Intl.NumberFormat('fa-IR', {
  minimumIntegerDigits: 2,
  useGrouping: false,
});

function readyState(lastReport) {
  return {
    phase: 'ready',
    index: 0,
    answers: {},
    deadline: null,
    secondsLeft: durationSeconds,
    lastReport,
  };
}

function initializeTest() {
  return readyState(loadLastReport());
}

function examReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return readyState(state.lastReport);

    case 'resume':
      return state.phase === 'ready' && state.lastReport
        ? { ...state, phase: 'result' }
        : state;

    case 'clearReport':
      return readyState(null);

    case 'updatePractice': {
      if (state.phase !== 'result' || !state.lastReport) return state;

      const { lastReport } = state;
      const previous = lastReport.attempts.get(action.skillId);
      const updated = action.updater(previous);
      if (updated === previous) return state;

      const attempts = new Map(lastReport.attempts);
      attempts.set(action.skillId, updated);

      return { ...state, lastReport: { ...lastReport, attempts } };
    }

    case 'start':
      if (state.phase !== 'ready' || totalQuestions === 0) return state;

      return {
        ...readyState(state.lastReport),
        phase: 'running',
        deadline: action.now + durationSeconds * 1000,
      };

    default:
      break;
  }

  if (state.phase !== 'running') return state;

  // مهلت ثابت است تا کند شدن تایمر در پس‌زمینه زمان اضافه نکند.
  const secondsLeft = Math.max(0, Math.ceil((state.deadline - action.now) / 1000));

  if (secondsLeft === 0 || action.type === 'submit') {
    const lastReport = {
      answers: state.answers,
      timedOut: secondsLeft === 0,
      attempts: new Map(),
    };

    return { ...readyState(lastReport), phase: 'result' };
  }

  switch (action.type) {
    case 'exit':
      return readyState(state.lastReport);

    case 'move':
      return {
        ...state,
        secondsLeft,
        index: Math.min(totalQuestions - 1, Math.max(0, state.index + action.step)),
      };

    case 'answer': {
      const id = questions[state.index].id;
      const answers = { ...state.answers };

      if (answers[id] === action.option) {
        delete answers[id];
      } else {
        answers[id] = action.option;
      }

      return { ...state, secondsLeft, answers };
    }

    default:
      return state.secondsLeft === secondsLeft ? state : { ...state, secondsLeft };
  }
}

function buildReport(items, answers) {
  const counts = { correct: 0, wrong: 0, unanswered: 0 };
  const byCategory = new Map();
  const reviewItems = [];

  for (const [index, question] of items.entries()) {
    const answer = answers[question.id];
    const status = answer === undefined
      ? 'unanswered'
      : answer === question.correct ? 'correct' : 'wrong';

    const category = byCategory.get(question.category) ?? {
      id: question.category,
      name: question.categoryName,
      correct: 0,
      total: 0,
    };

    counts[status] += 1;
    category.total += 1;
    if (status === 'correct') category.correct += 1;
    byCategory.set(question.category, category);

    reviewItems.push({
      id: question.id,
      number: index + 1,
      categoryName: question.categoryName,
      prompt: question.question,
      visual: question.visual,
      selectedOption: answer === undefined ? null : question.options[answer],
      correctOption: question.options[question.correct],
      explanation: question.explanation,
      status,
    });
  }

  return {
    ...counts,
    accuracy: items.length ? counts.correct / items.length : 0,
    categories: [...byCategory.values()],
    reviewItems,
  };
}

function StorageMessage({ message }) {
  if (!message) return null;

  return <p role="status" style={{ marginBlock: '0.75rem 0' }}>{message}</p>;
}

function TestIntro({ headingRef, hasLastReport, onStart, onResume, onClear, storageMessage }) {
  return (
    <section className="test-start" style={pageSpacing} aria-labelledby="test-intro-title">
      <div className="test-start-box">
        <div className="test-start-icon" aria-hidden="true">🧠</div>
        <h1 id="test-intro-title" ref={headingRef} tabIndex={-1}>آزمون تمرینی تیزهوشان</h1>
        <p>وقتی دکمهٔ شروع رو بزنی، زمان آزمون شروع می‌شه.</p>

        <ul className="test-rules">
          <li className="rule">{numberFormat.format(totalQuestions)} سؤال چهارگزینه‌ای</li>
          <li className="rule">{numberFormat.format(durationMinutes)} دقیقه فرصت پاسخ‌گویی</li>
          <li className="rule">می‌تونی سؤال‌ها رو رد کنی و بعداً برگردی.</li>
          <li className="rule">این آزمون تمرینی نمرهٔ منفی نداره.</li>
        </ul>

        <div className="result-actions">
          {totalQuestions > 0 ? (
            <button className="btn btn-primary btn-lg" type="button" onClick={onStart}>
              شروع آزمون <span aria-hidden="true">←</span>
            </button>
          ) : (
            <p role="status">در حال حاضر سؤالی برای این آزمون آماده نیست.</p>
          )}

          {hasLastReport && (
            <>
              <button
                className="btn btn-outline"
                type="button"
                style={storageActionStyle}
                onClick={onResume}
              >
                ادامه از آخرین کارنامه
              </button>
              <button
                className="btn btn-outline"
                type="button"
                style={storageActionStyle}
                onClick={onClear}
              >
                پاک کردن پیشرفت
              </button>
            </>
          )}
        </div>

        <p style={{ marginBlock: '1rem 0' }}>
          فقط آخرین کارنامه و پیشرفت تمرین‌هاش در همین مرورگر ذخیره می‌شن.
          اگه از آزمون در حال اجرا خارج بشی، پاسخ‌های اون آزمون ذخیره نمی‌شن.
        </p>

        <StorageMessage message={storageMessage} />
      </div>
    </section>
  );
}

function QuestionCard({ question, answer, onAnswer, headingRef }) {
  return (
    <article className="question-card" aria-labelledby="question-title">
      <span className="question-type">
        <span aria-hidden="true">{question.icon}</span> {question.categoryName}
      </span>

      <h1 id="question-title" className="question-text" ref={headingRef} tabIndex={-1} dir="auto">
        {question.question}
      </h1>

      {question.visual?.type === 'sequence' && (
        <div className="question-visual">
          <div className="pattern-sequence" role="group" aria-label="دنباله" dir="ltr">
            {question.visual.items.map((item, index) => (
              <span className={item === '؟' ? 'question-mark' : 'item'} key={index}>
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="options" role="group" aria-label="گزینه‌های پاسخ">
        {question.options.map((option, index) => {
          const selected = answer === index;

          return (
            <button
              key={index}
              type="button"
              className={`option-btn${selected ? ' selected' : ''}`}
              aria-pressed={selected}
              onClick={() => onAnswer(index)}
            >
              <span className="option-letter" aria-hidden="true">{optionLetters[index]}</span>
              <span dir="auto">{option}</span>
            </button>
          );
        })}
      </div>

      <p className="stat-label" style={{ marginBlockStart: '0.75rem' }}>
        برای پاک کردن پاسخ، دوباره همون گزینه رو بزن.
      </p>
    </article>
  );
}

function TestRunner({ state, headingRef, send }) {
  const { index, answers, secondsLeft } = state;
  const question = questions[index];
  const answered = Object.keys(answers).length;
  const remaining = totalQuestions - answered;
  const clock = `${clockFormat.format(Math.floor(secondsLeft / 60))}:${clockFormat.format(secondsLeft % 60)}`;

  function submit() {
    if (remaining > 0 && !window.confirm(
      `${numberFormat.format(remaining)} سؤال بی‌پاسخ مونده. آزمون رو ثبت می‌کنی؟`,
    )) {
      send({ type: 'tick' });
      return;
    }

    send({ type: 'submit' });
  }

  function exit() {
    const confirmed = window.confirm('از آزمون خارج می‌شی؟ پاسخ‌های این تلاش ذخیره نمی‌شن.');
    send({ type: confirmed ? 'exit' : 'tick' });
  }

  return (
    <section className="test-page" style={pageSpacing}>
      <div className="test-container">
        <header className="test-header">
          <div className="question-counter">
            سؤال {numberFormat.format(index + 1)} از {numberFormat.format(totalQuestions)}
          </div>

          <div
            className={`timer-display${secondsLeft <= 120 ? ' warning' : ''}`}
            role="timer"
            aria-label="زمان باقی‌مانده"
          >
            <span aria-hidden="true">⏱️</span>
            <bdi dir="ltr">{clock}</bdi>
          </div>

          <button className="exit-btn" type="button" onClick={exit}>خروج</button>
        </header>

        <div className="progress-wrapper">
          <p className="stat-label">
            {numberFormat.format(answered)} از {numberFormat.format(totalQuestions)} سؤال پاسخ داده شده
          </p>
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="تعداد سؤال‌های پاسخ‌داده‌شده"
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
            aria-valuenow={answered}
          >
            <div
              className="progress-fill"
              style={{ width: `${answered / totalQuestions * 100}%` }}
            />
          </div>
        </div>

        <QuestionCard
          key={question.id}
          question={question}
          answer={answers[question.id]}
          onAnswer={(option) => send({ type: 'answer', option })}
          headingRef={headingRef}
        />

        <div className="test-navigation" role="group" aria-label="کنترل‌های آزمون">
          {index > 0 && (
            <button className="nav-btn prev" type="button" onClick={() => send({ type: 'move', step: -1 })}>
              سؤال قبلی
            </button>
          )}
          {index < totalQuestions - 1 && (
            <button className="nav-btn next" type="button" onClick={() => send({ type: 'move', step: 1 })}>
              سؤال بعدی
            </button>
          )}
          <button className="nav-btn prev" type="button" onClick={submit}>
            پایان و ثبت آزمون
          </button>
        </div>
      </div>
    </section>
  );
}

function TestResult({ lastReport, onReset, onClear, onAttemptChange, headingRef, storageMessage }) {
  const report = buildReport(questions, lastReport.answers);
  const stats = [
    { label: 'پاسخ درست', value: report.correct },
    { label: 'پاسخ نادرست', value: report.wrong },
    { label: 'بی‌پاسخ', value: report.unanswered },
  ];

  return (
    <section className="result-page" style={pageSpacing} aria-labelledby="test-result-title">
      <div className="result-container">
        <div className="result-card">
          <h1 id="test-result-title" className="result-title" ref={headingRef} tabIndex={-1}>
            کارنامهٔ آزمون تمرینی
          </h1>

          {lastReport.timedOut && (
            <p>زمان آزمون تموم شد. کارنامه بر اساس پاسخ‌هایی حساب شده که تا اون لحظه انتخاب کردی.</p>
          )}
          <p className="badge">{percentFormat.format(report.accuracy)} پاسخ درست از کل سؤال‌ها</p>

          <dl className="result-stats">
            {stats.map(({ label, value }) => (
              <div className="stat-item" key={label}>
                <dt className="stat-label">{label}</dt>
                <dd className="stat-value">{numberFormat.format(value)}</dd>
              </div>
            ))}
          </dl>

          <section className="category-bars" aria-labelledby="category-result-title">
            <h2 id="category-result-title">پاسخ‌های درست به تفکیک حوزه</h2>
            {report.categories.map(({ id, name, correct, total }) => (
              <div className="category-bar-item" key={id}>
                <span className="cat-label">{name}</span>
                <div className="cat-bar" aria-hidden="true">
                  <div
                    className="cat-fill"
                    style={{ width: `${correct / total * 100}%`, background: 'var(--primary)' }}
                  />
                </div>
                <bdi className="cat-score" dir="ltr">
                  {numberFormat.format(correct)}/{numberFormat.format(total)}
                </bdi>
              </div>
            ))}
          </section>

          <div className="result-actions">
            <button className="btn btn-primary" type="button" onClick={onReset}>
              آزمون دوباره
            </button>
            <Link className="btn btn-outline" to="/">صفحهٔ اصلی</Link>
            <button
              className="btn btn-outline"
              type="button"
              style={storageActionStyle}
              onClick={onClear}
            >
              پاک کردن پیشرفت
            </button>
          </div>

          <StorageMessage message={storageMessage} />
        </div>

        <AnswerReview
          items={report.reviewItems}
          attempts={lastReport.attempts}
          onAttemptChange={onAttemptChange}
        />
      </div>
    </section>
  );
}

export default function Test() {
  const [state, dispatch] = useReducer(examReducer, undefined, initializeTest);
  const [storageMessage, setStorageMessage] = useState('');
  const { phase, index, lastReport } = state;
  const headingRef = useRef(null);
  const previousReportRef = useRef(lastReport);

  function send(action) {
    dispatch({ ...action, now: Date.now() });
  }

  function clearProgress() {
    if (!window.confirm('آخرین کارنامه و پیشرفت تمرین‌هاش از این مرورگر پاک بشن؟')) return;

    if (!clearLastReport()) {
      setStorageMessage('پاک کردن پیشرفت از حافظهٔ مرورگر ممکن نشد. می‌تونی دوباره امتحان کنی.');
      return;
    }

    dispatch({ type: 'clearReport' });
    setStorageMessage('آخرین کارنامه و پیشرفت تمرین‌ها پاک شد.');

    if (phase === 'ready') headingRef.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    // باز کردن کارنامه به‌تنهایی نباید دوباره آن را بنویسد.
    if (previousReportRef.current === lastReport) return;
    previousReportRef.current = lastReport;

    if (!lastReport) return;

    setStorageMessage(
      saveLastReport(lastReport)
        ? ''
        : 'ذخیره در مرورگر انجام نشد. آخرین تغییرها ممکنه بعد از رفرش از دست برن.',
    );
  }, [lastReport]);

  useEffect(() => {
    if (phase !== 'running') return;

    const tick = () => dispatch({ type: 'tick', now: Date.now() });
    const intervalId = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [phase]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  }, [phase, index]);

  if (phase === 'running') {
    return <TestRunner state={state} headingRef={headingRef} send={send} />;
  }

  if (phase === 'result' && lastReport) {
    return (
      <TestResult
        lastReport={lastReport}
        onReset={() => dispatch({ type: 'reset' })}
        onClear={clearProgress}
        onAttemptChange={(skillId, updater) => dispatch({
          type: 'updatePractice',
          skillId,
          updater,
        })}
        headingRef={headingRef}
        storageMessage={storageMessage}
      />
    );
  }

  return (
    <TestIntro
      headingRef={headingRef}
      hasLastReport={Boolean(lastReport)}
      onStart={() => send({ type: 'start' })}
      onResume={() => dispatch({ type: 'resume' })}
      onClear={clearProgress}
      storageMessage={storageMessage}
    />
  );
}
