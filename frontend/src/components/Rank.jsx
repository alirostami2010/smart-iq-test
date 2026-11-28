import { Link } from 'react-router-dom';

const numberFormat = new Intl.NumberFormat('fa-IR');

const demoLeaderboard = {
  questionCount: 30,
  entries: [
    { id: 'demo-a', rank: 1, alias: 'داوطلب الف', correct: 28 },
    { id: 'demo-b', rank: 2, alias: 'داوطلب ب', correct: 26 },
    { id: 'demo-c', rank: 3, alias: 'داوطلب ج', correct: 24 },
    { id: 'demo-d', rank: 3, alias: 'داوطلب د', correct: 24 },
    { id: 'demo-e', rank: 5, alias: 'داوطلب هـ', correct: 22 },
  ],
};

function Leaderboard({ entries, questionCount }) {
  return (
    <ol className="rank-list" role="list" aria-label="جدول رتبه‌های نمونه">
      {entries.map(({ id, rank, alias, correct }) => (
        <li
          key={id}
          className={rank <= 3 ? `rank-item top-${rank}` : 'rank-item'}
        >
          <div
            className="rank-position"
            style={{ flexDirection: 'column', lineHeight: 1.15, color: 'var(--dark)' }}
          >
            <span style={{ fontSize: '0.625rem' }}>رتبه</span>
            <span>{numberFormat.format(rank)}</span>
          </div>

          <div className="rank-info">
            <p className="rank-name">{alias}</p>
          </div>

          <div>
            <p className="rank-score">
              {numberFormat.format(correct)} از {numberFormat.format(questionCount)}
            </p>
            <p className="rank-score-label" style={{ color: 'var(--text)' }}>
              پاسخ درست
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Rank() {
  return (
    <section
      className="rank-page"
      aria-labelledby="rank-title"
      style={{ paddingBlockStart: '8rem' }}
    >
      <header>
        <h1 id="rank-title" className="section-title">رتبه‌بندی آزمون</h1>
        <p className="section-sub" style={{ color: 'var(--text)' }}>
          این جدول نمایشیه و نتیجهٔ آزمونت اینجا ثبت نمی‌شه.
          توی این نمونه، داوطلب‌هایی که تعداد پاسخ درست برابری دارن، هم‌رتبه‌ان.
        </p>
      </header>

      <Leaderboard
        entries={demoLeaderboard.entries}
        questionCount={demoLeaderboard.questionCount}
      />

      <div className="result-actions" style={{ marginBlockStart: '1.5rem' }}>
        <Link to="/test" className="btn btn-outline">
          رفتن به آزمون تمرینی
        </Link>
      </div>
    </section>
  );
}
