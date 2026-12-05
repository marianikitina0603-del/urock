import { byId, cases, defaultMain, defaultReserve, figures } from './bank.js';

export const storageKey = 'urock-real-estate-v1';
export const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 8 });
export const money = value => `${number.format(value)} €`;

export function newLesson(settings) {
  return {
    name: '', current: '', jobs: {}, clock: { remaining: null, deadline: null },
    settings: settings ?? { main: [...defaultMain], reserve: [...defaultReserve], minutes: 60, timed: false, openAll: false, maxHints: 3, solutions: true },
  };
}

export function newJob() {
  return { answers: {}, units: {}, checked: {}, wrong: {}, attempts: 0, rightFirst: 0, hints: [], guides: false, planOpen: false, shapes: [], scratch: '', scratchInk: [], note: '', done: false };
}

export function loadLesson(storage) {
  try {
    const saved = JSON.parse(storage.getItem(storageKey));
    if (!saved) return newLesson();
    const initial = newLesson();
    const source = saved.settings || {};
    function validList(value, fallback, reserve) {
      return Array.isArray(value) ? [...new Set(value.filter(id => byId[id]?.reserve === reserve))] : fallback;
    }
    const settings = { ...initial.settings, ...source,
      main: validList(source.main, initial.settings.main, false),
      reserve: validList(source.reserve, initial.settings.reserve, true),
      minutes: Number.isInteger(source.minutes) && source.minutes >= 1 && source.minutes <= 240 ? source.minutes : 60,
      maxHints: [0, 1, 2, 3].includes(source.maxHints) ? source.maxHints : 3,
    };
    const jobs = Object.fromEntries(cases.filter(({ id }) => saved.jobs?.[id]).map(({ id }) => [id, { ...newJob(), ...saved.jobs[id] }]));
    return { ...initial, ...saved, current: byId[saved.current] ? saved.current : '', settings, jobs };
  } catch {
    return newLesson();
  }
}

const decimalPattern = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
const groupedPattern = /^[+-]?\d{1,3}(?:[\u00a0\u202f ]\d{3})+(?:[.,]\d+)?$/;
export function parseNumber(value) {
  const parts = String(value ?? '').replace(/\u2212/g, '-').split('/').map(part => part.trim());
  if (parts.length > 2) return NaN;
  const values = parts.map(part => {
    if (!decimalPattern.test(part) && !groupedPattern.test(part)) return NaN;
    return Number(part.replace(/[\u00a0\u202f ]/g, '').replace(',', '.'));
  });
  return parts.length === 2 ? values[0] / values[1] : values[0];
}

export function match(field, value, unit) {
  if (field.units && unit !== field.unit) return false;
  if (field.options) return Array.isArray(field.value) ? field.value.includes(value) : field.value === value;
  const parsed = parseNumber(value);
  return Number.isFinite(parsed) && Math.abs(parsed - field.value) < 1e-8;
}

export function fieldsFor(item) {
  if (!item.shapes) return item.fields;
  return [{ id: 'shapes', label: 'Геометрические фигуры', topic: 'Чтение чертежей' }, ...item.fields];
}

export function validateJob(item, job) {
  if (job.done || !job.planOpen) return { submitted: false, missing: 0 };
  let submitted = false;
  let missing = 0;
  function record(id, value, correct) {
    if (job.checked[id] === true) return;
    if (!value) { missing++; return; }
    submitted = true;
    job.checked[id] = correct;
    if (!correct) job.wrong[id] = (job.wrong[id] || 0) + 1;
    if (correct && !job.wrong[id]) job.rightFirst++;
  }
  if (item.shapes) {
    const expected = new Set(item.shapes);
    const selected = new Set(job.shapes.filter(shape => figures.includes(shape)));
    record('shapes', selected.size, expected.size === selected.size && [...selected].every(value => expected.has(value)));
  }
  for (const field of item.fields) {
    const value = job.answers[field.id];
    record(field.id, String(value ?? '').trim(), match(field, value, job.units[field.id]));
  }
  if (submitted) job.attempts++;
  return { submitted, missing };
}

export function ready(item, job) {
  return job.planOpen && fieldsFor(item).every(field => job.checked[field.id] === true);
}

export function finishJob(item, job) {
  if (job.done || !ready(item, job)) return false;
  job.done = true;
  return true;
}

export function nextCase(state) {
  return state.settings.main.find(id => !state.jobs[id]?.done);
}
export function canOpen(state, id) {
  if (state.jobs[id]?.done) return true;
  if (state.settings.reserve.includes(id)) return true;
  return state.settings.main.includes(id) && (state.settings.openAll || nextCase(state) === id);
}
export function stats(state) {
  const completed = cases.filter(item => state.jobs[item.id]?.done);
  const used = cases.filter(item => state.jobs[item.id]);
  let correct = 0, wrong = 0, attempts = 0, hints = 0, first = 0;
  const topics = new Map();
  for (const item of used) {
    const job = state.jobs[item.id];
    attempts += job.attempts;
    hints += job.hints.length;
    first += job.rightFirst;
    for (const field of fieldsFor(item)) {
      if (job.checked[field.id] === true) correct++;
      const mistakes = job.wrong[field.id] || 0;
      wrong += mistakes;
      if (mistakes) topics.set(field.topic, (topics.get(field.topic) || 0) + mistakes);
    }
  }
  return {
    completed, used, correct, wrong, attempts, hints, first, topics: [...topics].sort((a, b) => b[1] - a[1]),
    fee: completed.reduce((total, item) => total + item.fee, 0),
    savings: completed.reduce((total, item) => total + (item.savings || 0), 0),
    discrepancies: completed.filter(item => ['over', 'under'].includes(state.jobs[item.id].answers.verdict)).length,
    reserves: completed.filter(item => item.reserve).length,
    remaining: state.settings.main.filter(id => !state.jobs[id]?.done).length,
  };
}

export function awardTitle(completed) {
  if (completed >= 8) return 'Ведущий эксперт';
  if (completed >= 4) return 'Эксперт по недвижимости';
  if (completed >= 1) return 'Младший эксперт';
  return 'Стажёр агентства';
}

export function clockRemaining(state, now = Date.now()) {
  if (state.clock.deadline) return Math.max(0, state.clock.deadline - now);
  return state.clock.remaining ?? state.settings.minutes * 60_000;
}

export function reportCsv(state) {
  const report = stats(state);
  const rows = [
    ['Эксперт', state.name || 'Без имени'], ['Статус', awardTitle(report.completed.length)],
    ['Проверено объектов', report.completed.length], ['Основных осталось', report.remaining],
    ['Правильных ответов', report.correct], ['Верно с первой проверки', report.first],
    ['Попыток проверки', report.attempts], ['Подсказок', report.hints],
    ['Выявлено расхождений', report.discrepancies], ['Гонорар, €', report.fee],
    ['Экономия клиентов, €', report.savings], ['Резервных дел', report.reserves], [],
    ['Тема для практики', 'Ошибок'], ...report.topics, [],
    ['Дело', 'Заявитель', 'Маршрут', 'Статус', 'Верных действий', 'Попыток', 'Подсказок', 'Гонорар, €', 'Экономия, €', 'Итог'],
    ...cases.filter(item => report.used.includes(item) || state.settings.main.includes(item.id)).map(item => {
      const job = state.jobs[item.id];
      return [item.title, item.client, item.reserve ? 'Резерв' : 'Основной', job?.done ? 'Завершено' : job ? 'В работе' : 'Ожидает',
        Object.values(job?.checked ?? {}).filter(Boolean).length, job?.attempts || 0, job?.hints.length || 0,
        job?.done ? item.fee : 0, job?.done ? item.savings || 0 : 0, job?.done ? item.outcome : ''];
    }),
  ];
  return '\uFEFF' + rows.map(row => row.map(cell => {
    let value = String(cell ?? '');
    if (/^[\s]*[=+@-]/.test(value)) value = `'${value}`;
    return `"${value.replaceAll('"', '""')}"`;
  }).join(';')).join('\r\n');
}
