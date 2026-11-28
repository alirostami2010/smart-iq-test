import { useEffect, useId, useRef, useState } from 'react';
import practiceBank from '../data/practice.json';
import TargetedPractice from './TargetedPractice.jsx';
import styles from './AnswerReview.module.css';

const numberFormat = new Intl.NumberFormat('fa-IR');

const statusLabels = {
  correct: 'پاسخ درست',
  wrong: 'پاسخ نادرست',
  unanswered: 'بی‌پاسخ',
};

const skillByQuestionId = new Map(
  practiceBank.skills
    .filter((skill) => skill.questions?.length)
    .flatMap((skill) =>
      skill.sourceQuestionIds.map((questionId) => [questionId, skill]),
    ),
);

function findRecommendation(items) {
  for (const status of ['wrong', 'unanswered']) {
    const item = items.find(
      (candidate) => candidate.status === status && skillByQuestionId.has(candidate.id),
    );

    if (item) {
      return { item, skill: skillByQuestionId.get(item.id) };
    }
  }

  return null;
}

function revealPractice(questionDetails, practice) {
  if (!questionDetails || !practice) return;

  questionDetails.open = true;
  practice.openAndFocus();
}

function PracticeRecommendation({ recommendation, onStart }) {
  const headingId = useId();
  const { item, skill } = recommendation;

  return (
    <section className={styles.recommendation} aria-labelledby={headingId}>
      <h3 id={headingId}>تمرین پیشنهادی</h3>
      <p>
        <strong>{skill.title}</strong> · سؤال {numberFormat.format(item.number)}
      </p>
      <p>
        {item.status === 'wrong'
          ? 'پاسخت به این سؤال درست نبود. با یه مثال تازه، همون مهارت رو تمرین کن.'
          : 'این سؤال رو بی‌پاسخ گذاشتی. اگه می‌خوای این مهارت رو امتحان کنی، از این تمرین شروع کن.'}
      </p>
      <button
        type="button"
        className={`btn btn-primary ${styles.recommendationAction}`}
        onClick={onStart}
      >
        شروع تمرین پیشنهادی
      </button>
    </section>
  );
}

function ReviewQuestion({ item, detailsRef, practiceRef }) {
  return (
    <li>
      <details className={styles.item} ref={detailsRef}>
        <summary>
          سؤال {numberFormat.format(item.number)} · {item.categoryName}
          {' '}
          <span className={styles.status} data-status={item.status}>
            {statusLabels[item.status]}
          </span>
        </summary>

        <div className={styles.body}>
          <p dir="auto"><strong>{item.prompt}</strong></p>

          {item.visual?.type === 'sequence' && (
            <p>
              دنباله: <bdi dir="ltr">{item.visual.items.join(' · ')}</bdi>
            </p>
          )}

          <dl className={styles.answers}>
            <div>
              <dt>پاسخ تو</dt>
              <dd><bdi>{item.selectedOption ?? 'پاسخی ثبت نشده'}</bdi></dd>
            </div>
            <div>
              <dt>پاسخ درست</dt>
              <dd><bdi>{item.correctOption}</bdi></dd>
            </div>
          </dl>

          <p>
            <strong>روش حل: </strong>
            {item.explanation || 'هنوز توضیحی برای این سؤال ثبت نشده.'}
          </p>

          <TargetedPractice
            ref={practiceRef}
            skill={skillByQuestionId.get(item.id)}
          />
        </div>
      </details>
    </li>
  );
}

export default function AnswerReview({ items }) {
  const headingId = useId();
  const [filter, setFilter] = useState('all');
  const recommendedQuestionRef = useRef(null);
  const recommendedPracticeRef = useRef(null);
  const openAfterFilterRef = useRef(false);

  const recommendation = findRecommendation(items);
  const visibleItems = filter === 'all'
    ? items
    : items.filter((item) => item.status === filter);

  // اگر سؤال با فیلتر قبلی پنهان بود، صبر می‌کنیم تا دوباره رندر شود.
  useEffect(() => {
    if (!openAfterFilterRef.current) return;

    openAfterFilterRef.current = false;
    revealPractice(recommendedQuestionRef.current, recommendedPracticeRef.current);
  }, [filter]);

  function startRecommendation() {
    if (!recommendation) return;

    if (filter !== 'all' && filter !== recommendation.item.status) {
      openAfterFilterRef.current = true;
      setFilter('all');
      return;
    }

    revealPractice(recommendedQuestionRef.current, recommendedPracticeRef.current);
  }

  return (
    <section className={styles.review} aria-labelledby={headingId}>
      <h2 id={headingId}>مرور تشریحی سؤال‌ها</h2>
      <p className={styles.help}>
        روی هر سؤال بزن تا پاسخ درست و روش حلش رو ببینی.
      </p>

      {recommendation ? (
        <PracticeRecommendation
          recommendation={recommendation}
          onStart={startRecommendation}
        />
      ) : items.some((item) => item.status !== 'correct') ? (
        <p className={styles.help}>
          برای سؤال‌های نادرست یا بی‌پاسخ این کارنامه، فعلاً تمرین مشابه آماده نیست.
        </p>
      ) : null}

      <label className={styles.filter}>
        نمایش سؤال‌ها
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">همهٔ سؤال‌ها</option>
          {Object.entries(statusLabels).map(([status, label]) => (
            <option key={status} value={status}>{label}</option>
          ))}
        </select>
      </label>

      <p className={styles.count} role="status">
        {visibleItems.length > 0
          ? `${numberFormat.format(visibleItems.length)} سؤال برای مرور`
          : 'در این دسته سؤالی نیست.'}
      </p>

      {visibleItems.length > 0 && (
        <ol className={styles.list} role="list">
          {visibleItems.map((item) => {
            const isRecommended = item.id === recommendation?.item.id;

            return (
              <ReviewQuestion
                key={item.id}
                item={item}
                detailsRef={isRecommended ? recommendedQuestionRef : undefined}
                practiceRef={isRecommended ? recommendedPracticeRef : undefined}
              />
            );
          })}
        </ol>
      )}
    </section>
  );
}
