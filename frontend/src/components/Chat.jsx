import { useEffect, useRef, useState } from 'react';

const demoTopics = [
  {
    id: 'patterns',
    label: 'حل الگو',
    prompt: 'برای حل الگو از کجا شروع کنم؟',
    keywords: ['الگو', 'دنباله'],
    reply:
      'اول اختلاف عددهای پشت‌سرهم رو حساب کن. اگه اختلاف‌ها ثابت نیستن، ببین خودشون الگویی دارن یا نه. گاهی هم دو عمل، مثل ضرب و تفریق، یکی‌درمیون تکرار می‌شن.',
  },
  {
    id: 'timing',
    label: 'مدیریت زمان',
    prompt: 'برای مدیریت زمان آزمون چی کار کنم؟',
    keywords: ['مدیریت زمان', 'زمان آزمون', 'تایمر'],
    reply:
      'دور اول سؤال‌هایی رو حل کن که راه‌حلشون برات روشنه. اگه روی سؤالی گیر کردی، برو سؤال بعدی و قبل از ثبت آزمون برگرد سراغ سؤال‌های بی‌پاسخ.',
  },
  {
    id: 'review',
    label: 'مرور کارنامه',
    prompt: 'بعد از دیدن کارنامه چی تمرین کنم؟',
    keywords: ['کارنامه', 'مرور نتیجه', 'تمرین هدفمند'],
    reply:
      'نتیجهٔ حوزه‌ها رو جداگانه ببین. از حوزه‌ای شروع کن که پاسخ درست کمتری داشتی. اول دلیل یکی از اشتباه‌هات رو پیدا کن، بعد یه سؤال مشابه رو بدون نگاه کردن به راه‌حل حل کن.',
  },
];

const initialMessages = [
  {
    id: 0,
    role: 'assistant',
    content:
      'سلام! 👋 این نسخهٔ آزمایشی دستیار تیزهوشانه. یکی از موضوع‌های پایین رو انتخاب کن یا دربارهٔ همون موضوع‌ها سؤال بپرس.',
  },
];

function getDemoReply(message) {
  const normalized = message
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ');

  const topic = demoTopics.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword)),
  );

  return (
    topic?.reply ??
    'توی این نسخه فقط برای حل الگو، مدیریت زمان و مرور کارنامه پاسخ نمونه دارم. یکی از موضوع‌ها رو انتخاب کن تا امتحانش کنیم.'
  );
}

function ChatLog({ messages }) {
  const logRef = useRef(null);

  useEffect(() => {
    const log = logRef.current;
    if (log && messages.length > 1) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messages.length]);

  return (
    <div
      ref={logRef}
      className="chat-messages"
      role="log"
      aria-label="پیام‌های گفت‌وگو"
      aria-relevant="additions"
      tabIndex={0}
      style={{ minHeight: 0, padding: '1rem' }}
    >
      {messages.map(({ id, role, content }) => {
        const isUser = role === 'user';

        return (
          <div
            key={id}
            className={`chat-msg ${isUser ? 'user' : 'ai'}`}
            style={{ minWidth: 0, flexShrink: 0 }}
          >
            <div className="msg-bubble" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <strong style={{ display: 'block', fontSize: '0.75rem' }}>
                {isUser ? 'تو' : 'دستیار آزمایشی'}
              </strong>
              <p dir="auto">{content}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ChatComposer({ onSend }) {
  const [draft, setDraft] = useState('');
  const message = draft.trim();

  function handleSubmit(event) {
    event.preventDefault();
    if (!message) return;

    onSend(message);
    setDraft('');
  }

  return (
    <form
      className="chat-input-area"
      onSubmit={handleSubmit}
      style={{ padding: '0.75rem', gap: '0.5rem' }}
    >
      <input
        className="chat-input"
        type="text"
        aria-label="متن پیام"
        placeholder="پیامت رو بنویس…"
        dir="auto"
        autoComplete="off"
        maxLength={400}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        style={{ minWidth: 0, fontSize: '1rem', paddingInline: '0.75rem', outline: 'revert' }}
      />
      <button
        className="chat-send"
        type="submit"
        disabled={!message}
        style={{ flexShrink: 0, paddingInline: '1rem', outline: 'revert' }}
      >
        ارسال
      </button>
    </form>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState(initialMessages);

  function sendMessage(content) {
    const reply = getDemoReply(content);

    setMessages((previous) => [
      ...previous,
      { id: previous.length, role: 'user', content },
      { id: previous.length + 1, role: 'assistant', content: reply },
    ]);
  }

  return (
    <section
      className="chat-page"
      aria-labelledby="chat-title"
      style={{ paddingBlockStart: '8rem' }}
    >
      <div
        className="chat-container"
        style={{ height: 'clamp(26rem, calc(100dvh - 9.25rem), 48rem)' }}
      >
        <header className="chat-header">
          <div className="chat-header-info">
            <div className="chat-avatar" aria-hidden="true" style={{ flexShrink: 0 }}>
              🤖
            </div>
            <div>
              <h1 id="chat-title" className="chat-name">دستیار تیزهوشان</h1>
              <p className="chat-status" style={{ color: 'var(--primary-dark)' }}>
                نسخهٔ نمایشی · بدون اتصال به هوش مصنوعی
              </p>
            </div>
          </div>
        </header>

        <ChatLog messages={messages} />

        <div
          role="group"
          aria-label="موضوع‌های پیشنهادی"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.75rem' }}
        >
          {demoTopics.map(({ id, label, prompt }) => (
            <button
              key={id}
              className="btn btn-outline"
              type="button"
              onClick={() => sendMessage(prompt)}
              style={{
                padding: '0.375rem 0.625rem',
                minHeight: '2.75rem',
                fontSize: '0.8125rem',
                outline: 'revert',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <ChatComposer onSend={sendMessage} />
      </div>
    </section>
  );
}
