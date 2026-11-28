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

function getPracticeCandidates(items) {
  const candidates = [];
  const addedSkillIds = new Set();

  for (const status of ['wrong', 'unanswered']) {
    for (const item of items) {
      if (item.status !== status) continue;

      const skill = skillByQuestionId.get(item.id);
      if (!skill || addedSkillIds.has(skill.id)) continue;

      addedSkillIds.add(skill.id);
      candidates.push({ item, skill });
    }
  }

  return candidates;
}

function revealPractice(questionDetails, practice) {
  if (!questionDetails || !practice) return;

  questionDetails.open = true;
  practice.openAndFocus();
}

function PracticeRecommendation({ recommendation, inProgress, onStart }) {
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
          ? 'پاسخت به این سؤال درست نبود. با مثال‌های تازه، همون مهارت رو تمرین کن.'
          : 'این سؤال رو بی‌پاسخ گذاشتی. اگه می‌خوای این مهارت رو امتحان کنی، از این تمرین شروع کن.'}
      </p>
      <button
        type="button"
        className={`btn btn-primary ${styles.recommendationAction}`}
        onClick={onStart}
      >
        {inProgress ? 'ادامهٔ تمرین پیشنهادی' : 'شروع تمرین پیشنهادی'}
      </button>
    </section>
  );
}

function ReviewQuestion({
  item,
  skill,
  attempt,
  updateAttempt,
  onNextPractice,
  detailsRef,
  practiceRef,
}) {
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

          {skill && (
            <TargetedPractice
              ref={practiceRef}
              skill={skill}
              attempt={attempt}
              onAttemptChange={(updater) => updateAttempt(skill.id, updater)}
              onNextPractice={onNextPractice}
            />
          )}
        </div>
      </details>
    </li>
  );
}

export default function AnswerReview({ items }) {
  const headingId = useId();
  const [filter, setFilter] = useState('all');
  const [attempts, setAttempts] = useState(() => new Map());

  const recommendedQuestionRef = useRef(null);
  const recommendedPracticeRef = useRef(null);
  const pendingQuestionIdRef = useRef(null);

  const candidates = getPracticeCandidates(items);
  const remaining = candidates.filter(
    ({ skill }) => !attempts.get(skill.id)?.completedOnce,
  );
  const recommendation = remaining[0];
  const recommendedQuestionId = recommendation?.item.id;
  const completedCount = candidates.length - remaining.length;

  const visibleItems = filter === 'all'
    ? items
    : items.filter((item) => item.status === filter);

  function updateAttempt(skillId, updater) {
    setAttempts((previous) => {
      const current = previous.get(skillId);
      const updated = updater(current);
      if (updated === current) return previous;

      const next = new Map(previous);
      next.set(skillId, updated);
      return next;
    });
  }

  useEffect(() => {
    const pendingId = pendingQuestionIdRef.current;
    if (pendingId === null) return;

    pendingQuestionIdRef.current = null;

    if (pendingId === recommendedQuestionId) {
      revealPractice(recommendedQuestionRef.current, recommendedPracticeRef.current);
    }
  }, [filter, recommendedQuestionId]);

  function startRecommendation() {
    if (!recommendation) return;

    if (filter !== 'all' && filter !== recommendation.item.status) {
      pendingQuestionIdRef.current = recommendation.item.id;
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

      {candidates.length > 0 && (
        <p className={styles.count} role="status">
          تمرین‌های پیشنهادی انجام‌شده: {numberFormat.format(completedCount)}
          {' از '}
          {numberFormat.format(candidates.length)}
        </p>
      )}

      {recommendation ? (
        <PracticeRecommendation
          recommendation={recommendation}
          inProgress={attempts.has(recommendation.skill.id)}
          onStart={startRecommendation}
        />
      ) : candidates.length > 0 ? (
        <p className={styles.help}>
          همهٔ تمرین‌های پیشنهادی این کارنامه رو انجام دادی.
          می‌تونی از داخل هر سؤال دوباره تمرین کنی.
        </p>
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
            const skill = skillByQuestionId.get(item.id);
            const attempt = skill ? attempts.get(skill.id) : undefined;
            const isRecommended = item.id === recommendedQuestionId;

            return (
              <ReviewQuestion
                key={item.id}
                item={item}
                skill={skill}
                attempt={attempt}
                updateAttempt={updateAttempt}
                onNextPractice={
                  attempt?.completedOnce && recommendation
                    ? startRecommendation
                    : undefined
                }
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
