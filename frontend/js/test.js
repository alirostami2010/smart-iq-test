// ===== متغیرها =====
let questions = [];
let currentQuestion = 0;
let userAnswers = [];
let timeRemaining = 20 * 60;
let timerInterval = null;
let testStarted = false;

// ===== تبدیل اعداد فارسی =====
function toPersian(n) {
    const d = '۰۱۲۳۴۵۶۷۸۹';
    return n.toString().replace(/\d/g, x => d[x]);
}

// ===== بارگذاری سؤالات =====
async function loadQuestions() {
    try {
        const res = await fetch('data/questions.json');
        const data = await res.json();
        questions = data.questions;
        userAnswers = new Array(questions.length).fill(-1);
    } catch (err) {
        console.error('خطا در بارگذاری سؤالات:', err);
    }
}

// ===== شروع آزمون =====
function startTest() {
    if (questions.length === 0) {
        alert('سؤالات بارگذاری نشده. لطفاً صفحه را رفرش کنید.');
        return;
    }

    currentQuestion = 0;
    userAnswers = new Array(questions.length).fill(-1);
    timeRemaining = 20 * 60;
    testStarted = true;

    document.getElementById('testStart').style.display = 'none';
    document.getElementById('testPage').style.display = 'block';
    document.getElementById('resultPage').style.display = 'none';

    renderQuestion();
    startTimer();
}

// ===== خروج =====
function exitTest() {
    if (confirm('آیا می‌خواهید آزمون را متوقف کنید؟')) {
        clearInterval(timerInterval);
        testStarted = false;
        document.getElementById('testStart').style.display = 'flex';
        document.getElementById('testPage').style.display = 'none';
        document.getElementById('resultPage').style.display = 'none';
    }
}

// ===== تایمر =====
function startTimer() {
    clearInterval(timerInterval);
    updateTimer();
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateTimer();
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            submitTest();
        }
    }, 1000);
}

function updateTimer() {
    const m = Math.floor(timeRemaining / 60);
    const s = timeRemaining % 60;
    document.getElementById('timerText').textContent =
        toPersian(m) + ':' + toPersian(s.toString().padStart(2, '0'));

    const display = document.getElementById('timerDisplay');
    if (timeRemaining < 120) {
        display.classList.add('warning');
    } else {
        display.classList.remove('warning');
    }
}

// ===== نمایش سؤال =====
function renderQuestion() {
    const q = questions[currentQuestion];
    const card = document.getElementById('questionCard');

    document.getElementById('questionCounter').textContent =
        'سؤال ' + toPersian(currentQuestion + 1) + ' از ' + toPersian(questions.length);

    const progress = ((currentQuestion + 1) / questions.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';

    // بصری سؤال
    let visualHTML = '';
    if (q.visual && q.visual.type === 'sequence') {
        visualHTML = '<div class="question-visual"><div class="pattern-sequence">';
        q.visual.items.forEach((item, i) => {
            const isLast = i === q.visual.items.length - 1;
            if (isLast) {
                visualHTML += '<span class="question-mark">' + item + '</span>';
            } else {
                visualHTML += '<span class="item">' + item + '</span>';
                visualHTML += '<span class="separator">،</span>';
            }
        });
        visualHTML += '</div></div>';
    }

    // گزینه‌ها
    const letters = ['الف', 'ب', 'ج', 'د'];
    let optionsHTML = '<div class="options">';
    q.options.forEach((opt, i) => {
        const selected = userAnswers[currentQuestion] === i ? ' selected' : '';
        optionsHTML += '<button class="option-btn' + selected + '" onclick="selectOption(' + i + ')">' +
            '<span class="option-letter">' + letters[i] + '</span>' +
            '<span>' + opt + '</span>' +
        '</button>';
    });
    optionsHTML += '</div>';

    card.innerHTML =
        '<div class="question-type">' + q.icon + ' ' + q.categoryName + '</div>' +
        '<div class="question-text">' + q.question + '</div>' +
        visualHTML +
        optionsHTML;

    // دکمه‌ها
    document.getElementById('prevBtn').style.visibility =
        currentQuestion === 0 ? 'hidden' : 'visible';

    const nextBtn = document.getElementById('nextBtn');
    if (currentQuestion === questions.length - 1) {
        nextBtn.textContent = 'ارسال ✓';
        nextBtn.onclick = submitTest;
    } else {
        nextBtn.textContent = 'بعدی ←';
        nextBtn.onclick = nextQuestion;
    }
}

// ===== انتخاب گزینه =====
function selectOption(index) {
    userAnswers[currentQuestion] = index;
    renderQuestion();
}

// ===== ناوبری =====
function nextQuestion() {
    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        renderQuestion();
    }
}

function prevQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        renderQuestion();
    }
}

// ===== ارسال آزمون =====
function submitTest() {
    clearInterval(timerInterval);
    testStarted = false;

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    const catScores = {};
    questions.forEach((q, i) => {
        if (!catScores[q.category]) {
            catScores[q.category] = { name: q.categoryName, correct: 0, total: 0 };
        }
        catScores[q.category].total++;

        if (userAnswers[i] === -1) {
            unanswered++;
        } else if (userAnswers[i] === q.correct) {
            correct++;
            catScores[q.category].correct++;
        } else {
            wrong++;
        }
    });

    // محاسبه IQ
    const accuracy = correct / questions.length;
    let iq = Math.round(70 + accuracy * 90);
    iq = Math.min(160, iq);

    // نمایش نتیجه
    showResult(iq, correct, wrong, unanswered, catScores);
}

// ===== نمایش نتیجه =====
function showResult(iq, correct, wrong, unanswered, catScores) {
    document.getElementById('testPage').style.display = 'none';
    document.getElementById('resultPage').style.display = 'flex';

    // ایموجی و عنوان
    let emoji, title;
    if (iq >= 145) { emoji = '🏆'; title = 'نابغه مطلق!'; }
    else if (iq >= 130) { emoji = '🎉'; title = 'بسیار عالی!'; }
    else if (iq >= 115) { emoji = '😊'; title = 'خوبه!'; }
    else if (iq >= 100) { emoji = '👍'; title = 'متوسط'; }
    else { emoji = '💪'; title = 'با تلاش بیشتر!'; }

    document.getElementById('resultEmoji').textContent = emoji;
    document.getElementById('resultTitle').textContent = title;

    // انیمیشن IQ
    let current = 0;
    const interval = setInterval(() => {
        if (current < iq) {
            current++;
            document.getElementById('iqNumber').textContent = toPersian(current);
        } else {
            clearInterval(interval);
        }
    }, 25);

    // آمار
    document.getElementById('correctCount').textContent = toPersian(correct);
    document.getElementById('wrongCount').textContent = toPersian(wrong);
    document.getElementById('unanswered').textContent = toPersian(unanswered);

    // نمودار دسته‌ها
    const colors = {
        pattern: '#6C3FF1',
        math: '#00D4AA',
        verbal: '#FF6B35',
        problem: '#FFB800',
        spatial: '#4B21C4',
        speed: '#FF4757'
    };

    let barsHTML = '';
    for (const [cat, data] of Object.entries(catScores)) {
        const pct = data.total > 0 ? (data.correct / data.total) * 100 : 0;
        barsHTML +=
            '<div class="category-bar-item">' +
                '<span class="cat-label">' + data.name + '</span>' +
                '<div class="cat-bar">' +
                    '<div class="cat-fill" data-width="' + pct + '" style="background:' + (colors[cat] || '#6C3FF1') + '"></div>' +
                '</div>' +
                '<span class="cat-score">' + toPersian(data.correct) + '/' + toPersian(data.total) + '</span>' +
            '</div>';
    }
    document.getElementById('categoryBars').innerHTML = barsHTML;

    // انیمیشن نمودارها
    setTimeout(() => {
        document.querySelectorAll('.cat-fill').forEach(fill => {
            fill.style.width = fill.dataset.width + '%';
        });
    }, 500);
}

// ===== شروع مجدد =====
function restartTest() {
    document.getElementById('resultPage').style.display = 'none';
    document.getElementById('testStart').style.display = 'flex';
    document.getElementById('iqNumber').textContent = '0';
    document.querySelectorAll('.cat-fill').forEach(f => f.style.width = '0%');
}

// ===== رفتن به خانه =====
function goHome() {
    window.location.href = '../index.html';
}

// ===== راه‌اندازی =====
loadQuestions();
