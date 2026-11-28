import exam from '../data/questions.json';
import practiceBank from '../data/practice.json';

const storageKey = 'smart-iq-test:last-report';
const schemaVersion = 1;

function contentRevision(value) {
  const text = JSON.stringify(value);
  let hash = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }

  return (hash >>> 0).toString(16);
}

const examRevision = contentRevision(exam);

const skillsById = new Map(
  practiceBank.skills
    .filter((skill) => skill.questions?.length)
    .map((skill) => [
      skill.id,
      {
        skill,
        revision: contentRevision({
          questions: skill.questions,
          extraQuestion: skill.extraQuestion ?? null,
        }),
      },
    ]),
);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isOptionIndex(value, question) {
  return Number.isInteger(value) && value >= 0 && value < question.options.length;
}

function readAnswer(value, question) {
  if (!isRecord(value) || typeof value.submitted !== 'boolean') return null;

  const { selected, submitted } = value;

  if (selected === null) {
    return submitted ? null : { selected, submitted };
  }

  return isOptionIndex(selected, question) ? { selected, submitted } : null;
}

function readAttempt(value, skill) {
  if (!isRecord(value)) return null;

  const { index, correctCount, completedOnce } = value;

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= skill.questions.length ||
    !Number.isInteger(correctCount) ||
    typeof completedOnce !== 'boolean'
  ) {
    return null;
  }

  const question = skill.questions[index];
  const answer = readAnswer(value, question);
  if (!answer) return null;

  const correctOnCurrentQuestion = Number(
    answer.submitted && answer.selected === question.correct,
  );

  if (correctCount < correctOnCurrentQuestion || correctCount > index + correctOnCurrentQuestion) {
    return null;
  }

  const finished = index === skill.questions.length - 1 && answer.submitted;
  const canHaveExtra = finished && correctCount < skill.questions.length && skill.extraQuestion;

  return {
    ...answer,
    index,
    correctCount,
    completedOnce: completedOnce || finished,
    extra: canHaveExtra ? readAnswer(value.extra, skill.extraQuestion) : null,
  };
}

export function loadLastReport() {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return null;

    const saved = JSON.parse(raw);

    if (
      !isRecord(saved) ||
      saved.version !== schemaVersion ||
      saved.examRevision !== examRevision ||
      !isRecord(saved.answers) ||
      typeof saved.timedOut !== 'boolean'
    ) {
      return null;
    }

    const answers = {};
    for (const question of exam.questions) {
      const selected = saved.answers[question.id];
      if (isOptionIndex(selected, question)) answers[question.id] = selected;
    }

    const attempts = new Map();

    if (Array.isArray(saved.attempts)) {
      for (const row of saved.attempts) {
        if (!isRecord(row)) continue;

        const definition = skillsById.get(row.skillId);
        if (!definition || row.revision !== definition.revision) continue;

        const attempt = readAttempt(row.attempt, definition.skill);
        if (attempt) attempts.set(row.skillId, attempt);
      }
    }

    return { answers, timedOut: saved.timedOut, attempts };
  } catch {
    return null;
  }
}

export function saveLastReport(report) {
  try {
    const attempts = [];

    for (const [skillId, attempt] of report.attempts) {
      const definition = skillsById.get(skillId);
      if (!definition) continue;

      attempts.push({ skillId, revision: definition.revision, attempt });
    }

    window.localStorage.setItem(storageKey, JSON.stringify({
      version: schemaVersion,
      examRevision,
      answers: report.answers,
      timedOut: report.timedOut,
      attempts,
    }));

    return true;
  } catch {
    return false;
  }
}

export function clearLastReport() {
  try {
    window.localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}
