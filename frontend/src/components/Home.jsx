import { useRef } from 'react';
import { Link } from 'react-router-dom';

const practiceAreas = [
  { id: 'pattern', icon: '🔍', title: 'تحلیل الگو' },
  { id: 'math', icon: '🔢', title: 'منطق ریاضی' },
  { id: 'verbal', icon: '🔤', title: 'استدلال کلامی' },
  { id: 'problem', icon: '🧩', title: 'حل مسئله' },
  { id: 'spatial', icon: '📐', title: 'درک فضایی' },
  { id: 'speed', icon: '⚡', title: 'محاسبهٔ ذهنی' },
];

const features = [
  {
    id: 'timed-test',
    icon: '⏱️',
    title: 'آزمون زمان‌دار',
    description: 'بین سؤال‌ها جابه‌جا شو و قبل از ارسال، پاسخ‌هات رو مرور کن.',
  },
  {
    id: 'report',
    icon: '📊',
    title: 'کارنامهٔ عملکرد',
    description: 'پاسخ‌های درست، نادرست و بی‌پاسخ و نتیجهٔ هر حوزه رو ببین.',
  },
  {
    id: 'adaptive-practice',
    icon: '🧠',
    title: 'تمرین تطبیقی',
    description: 'سطح سؤال‌های تمرینی بر اساس پاسخ‌هات تنظیم می‌شه.',
    planned: true,
  },
  {
    id: 'targeted-practice',
    icon: '🎯',
    title: 'تمرین هدفمند',
    description: 'برای موضوع‌هایی که برات سخت‌ترن، سؤال‌های مشابه حل کن.',
    planned: true,
  },
  {
    id: 'assistant',
    icon: '🤖',
    title: 'دستیار هوشمند',
    description: 'توی حالت تمرین سؤال بپرس و برای پیدا کردن راه‌حل، قدم‌به‌قدم راهنمایی بگیر.',
    planned: true,
  },
  {
    id: 'ranking',
    icon: '🏆',
    title: 'رتبه‌بندی',
    description: 'نتیجه‌ات رو با کسانی مقایسه کن که در همون آزمون شرکت کرده‌ن.',
    planned: true,
  },
];

const formatNumber = new Intl.NumberFormat('fa-IR');

function Hero({ onExplore }) {
  return (
    <section className="hero" aria-labelledby="home-title">
      <div className="hero-content">
        <span className="badge">نسخهٔ آزمایشی · تمرین و آمادگی</span>

        <h1 id="home-title">
          برای آزمون <span className="gradient-text">تیزهوشان</span> آماده شو
        </h1>

        <p className="hero-desc">
          یه آزمون تمرینی بده، ببین توی کدوم مهارت‌ها بهتر عمل کردی
          و بفهم برای دفعهٔ بعد روی چی بیشتر تمرین کنی.
        </p>

        <div className="hero-stats">
          <div className="stat">
            <span className="stat-num">{formatNumber.format(practiceAreas.length)}</span>
            <span className="stat-label">حوزهٔ تمرین</span>
          </div>
          <div className="stat">
            <span className="stat-num" aria-hidden="true">⏱️</span>
            <span className="stat-label">آزمون زمان‌دار</span>
          </div>
          <div className="stat">
            <span className="stat-num" aria-hidden="true">📊</span>
            <span className="stat-label">کارنامهٔ عملکرد</span>
          </div>
        </div>

        <div className="hero-buttons">
          <Link to="/test" className="btn btn-primary">
            شروع آزمون <span aria-hidden="true">←</span>
          </Link>
          <button type="button" className="btn btn-outline" onClick={onExplore}>
            امکانات سایت
          </button>
        </div>
      </div>
    </section>
  );
}

function Features({ headingRef }) {
  return (
    <section className="features" aria-labelledby="features-title">
      <h2
        id="features-title"
        className="section-title"
        ref={headingRef}
        tabIndex={-1}
        style={{ scrollMarginTop: '8rem' }}
      >
        امکانات سایت
      </h2>
      <p className="section-sub">
        تمرکز نسخهٔ اول روی آزمون و کارنامه‌ست. امکانات بعدی اینجا مشخص شده‌ن.
      </p>

      <div className="features-grid">
        {features.map(({ id, icon, title, description, planned }) => (
          <article className="feature-card" key={id}>
            <div className="f-icon" aria-hidden="true">{icon}</div>
            <h3>{title}</h3>
            <p>
              {planned && <strong>در برنامهٔ توسعه: </strong>}
              {description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function PracticeAreas() {
  return (
    <section className="categories" aria-labelledby="practice-areas-title">
      <h2 id="practice-areas-title" className="section-title">حوزه‌های تمرین</h2>
      <p className="section-sub">توی کارنامه، نتیجهٔ هر حوزه رو جداگانه می‌بینی.</p>

      <div className="cat-grid">
        {practiceAreas.map(({ id, icon, title }) => (
          <div className="cat-item" key={id}>
            <span className="cat-emoji" aria-hidden="true">{icon}</span>
            <span className="cat-name">{title}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const featuresHeadingRef = useRef(null);

  function showFeatures() {
    const heading = featuresHeadingRef.current;
    if (!heading) return;

    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  return (
    <>
      <Hero onExplore={showFeatures} />
      <Features headingRef={featuresHeadingRef} />
      <PracticeAreas />

      <section className="cta" aria-labelledby="start-title">
        <div className="cta-box">
          <h2 id="start-title">آماده‌ای شروع کنی؟</h2>
          <p>از یه آزمون تمرینی شروع کن و با کارنامه‌ات تمرین بعدی رو انتخاب کن.</p>
          <Link to="/test" className="btn btn-primary btn-lg">
            برو به آزمون
          </Link>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand">
          <span aria-hidden="true">🧠</span> تیزهوشان
        </div>
        <p>کارنامه عملکردت رو در همین تمرین نشون می‌ده، نه ضریب هوش (IQ).</p>
      </footer>
    </>
  );
}
