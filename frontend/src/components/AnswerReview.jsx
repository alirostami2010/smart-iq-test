import { useId, useState } from 'react';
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
  practiceBank.skills.flatMap((skill) =>
    skill.sourceQuestionIds.map((questionId) => [questionId, skill]),
  ),
);

function ReviewQuestion({ item }) {
  return (
    <li>
      <details className={styles.item}>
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
          <TargetedPractice skill={skillByQuestionId.get(item.id)} />
        </div>
      </details>
    </li>
  );
}

export default function AnswerReview({ items }) {
  const headingId = useId();
  const [filter, setFilter] = useState('all');

  const visibleItems = filter === 'all'
    ? items
    : items.filter((item) => item.status === filter);

  return (
    <section className={styles.review} aria-labelledby={headingId}>
      <h2 id={headingId}>مرور تشریحی سؤال‌ها</h2>
      <p className={styles.help}>
        روی هر سؤال بزن تا پاسخ درست و روش حلش رو ببینی.
      </p>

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
          {visibleItems.map((item) => <ReviewQuestion key={item.id} item={item} />)}
        </ol>
      )}
    </section>
  );
}
