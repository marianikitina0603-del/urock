import { mountDraft } from './draft.js';
import { byId } from './bank.js';
import { canOpen, clockRemaining, finishJob, loadLesson, newJob, newLesson, nextCase, ready, reportCsv, storageKey, validateJob } from './logic.js?v=2';
import { escapeHtml as e } from './svg.js';
import { catalog, clients, desk, office, referenceBody, referencePage, reportPage, solutionBody, teacher, urgent } from './views.js?v=2';

const main = document.querySelector('#workspace');
const modal = document.querySelector('#modal');
const clock = document.querySelector('#clock');
const toast = document.querySelector('#status');
const pages = { office, catalog, clients, desk, reference: referencePage, urgent, report: reportPage, teacher };
let storage;
try { storage = window.localStorage; }
catch { /* The game can run in memory when the browser blocks storage. */ }
let state = loadLesson(storage);
let zoom = 1;
let category = 'Жилая недвижимость';
let feedback = '';
let toastTimer;
let storageAlert = false;
let resetAction = '';
let clockExpired = false;

function announce(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 5400);
}
function save() {
  try { storage.setItem(storageKey, JSON.stringify(state)); }
  catch {
    if (!storageAlert) announce('Локальное сохранение недоступно. Экспортируйте отчёт до закрытия страницы.');
    storageAlert = true;
  }
}
function page() {
  const id = location.hash.slice(1);
  return Object.hasOwn(pages, id) ? id : 'office';
}
function currentCase() {
  const id = canOpen(state, state.current) ? state.current : nextCase(state);
  if (!id) return [];
  if (state.current !== id || !state.jobs[id]) {
    state.current = id;
    state.jobs[id] ??= newJob();
    save();
  }
  return [byId[id], state.jobs[id]];
}
function tick() {
  const active = state.settings.timed;
  clock.hidden = !active;
  if (!active) return;
  const seconds = Math.ceil(clockRemaining(state) / 1000);
  const text = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Время вышло';
  if (clock.textContent !== text) clock.textContent = text;
  clock.setAttribute('aria-label', seconds ? `Осталось ${Math.ceil(seconds / 60)} мин` : 'Время вышло');
  if (!seconds && !clockExpired && state.clock.deadline) {
    state.clock = { remaining: 0, deadline: null };
    clockExpired = true;
    save();
    announce('Время занятия вышло. Текущее дело можно закончить.');
    if (['teacher', 'office'].includes(page())) render();
  }
}
function render({ navigate = false, focus, scrollPlan = false } = {}) {
  const id = page();
  const previousPlan = main.querySelector('.plan-scroll');
  const planOffset = previousPlan ? [previousPlan.scrollLeft, previousPlan.scrollTop] : [0, 0];
  const scratch = main.querySelector('.scratch');
  const scratchOpen = scratch?.open;
  let content;
  let job;
  if (id === 'desk') {
    const [item, currentJob] = currentCase();
    job = currentJob;
    content = desk(state, item, job, zoom, feedback);
  }
  else if (id === 'catalog') content = catalog(state, category);
  else content = pages[id](state);
  main.innerHTML = content;
  const nextScratch = main.querySelector('.scratch');
  if (nextScratch) {
    if (!navigate && scratch) nextScratch.open = scratchOpen;
    mountDraft(nextScratch, job, save);
  }
  const plan = main.querySelector('.plan-scroll');
  if (plan && !navigate) {
    plan.scrollLeft = scrollPlan ? (plan.scrollWidth - plan.clientWidth) / 2 : planOffset[0];
    plan.scrollTop = planOffset[1];
  }
  for (const link of document.querySelectorAll('.nav a, .teacher-link')) {
    if (link.hash === `#${id}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (navigate) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
  tick();
}
function goToCase(id) {
  if (!canOpen(state, id)) return;
  state.current = id;
  state.jobs[id] ??= newJob();
  zoom = 1;
  feedback = '';
  save();
  if (page() === 'desk') render({ navigate: true });
  else location.hash = 'desk';
}
function openModal(title, content, wide = false) {
  modal.classList.toggle('wide', wide);
  modal.innerHTML = `<div class="modal-head"><h2 id="modal-title">${e(title)}</h2><button class="button compact" type="button" data-action="close-modal" aria-label="Закрыть окно">Закрыть</button></div><div class="modal-body">${content}</div>`;
  if (!modal.open) modal.showModal();
  modal.querySelector('[data-action="close-modal"]').focus();
}
function download() {
  const blob = new Blob([reportCsv(state)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kvadratny-metr-report.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function useHint(level, job, item) {
  if (level > state.settings.maxHints) return;
  if (!job.hints.includes(level)) job.hints.push(level);
  if (level === 2 && item.plan.guides.length) job.guides = true;
}
function check() {
  const [item, job] = currentCase();
  if (!item || job.done || !job.planOpen) return;
  const result = validateJob(item, job);
  if (ready(item, job)) feedback = 'Все ответы подтверждены. Можно отправить заключение.';
  else if (!result.submitted) feedback = 'Введите хотя бы один ответ для проверки.';
  else if (result.missing) feedback = 'Введённые ответы проверены. Заполните остальные поля и поправьте отмеченные ошибки.';
  else feedback = 'Верные ответы сохранены. Поправьте поля с замечаниями.';
  save();
  render({ focus: '[data-action="check"]' });
}
function clearField(control, field, job) {
  if (job.checked[field] !== false) return;
  delete job.checked[field];
  const answer = control.closest('.answer');
  if (answer) {
    answer.classList.remove('incorrect');
    answer.querySelector('.feedback').hidden = true;
    answer.querySelector('[aria-invalid]').setAttribute('aria-invalid', 'false');
  }
}
function chooseLine(choice) {
  const [item, job] = currentCase();
  if (item?.id !== 'r3' || job.checked.line === true || job.done) return;
  job.answers.line = choice;
  delete job.checked.line;
  save();
  render({ focus: `[data-line="${choice}"]` });
}
function timer(action) {
  const left = clockRemaining(state);
  if (action === 'timer-start') state.clock = { remaining: null, deadline: Date.now() + (left || state.settings.minutes * 60_000) };
  if (action === 'timer-pause') state.clock = { remaining: left, deadline: null };
  if (action === 'timer-reset') state.clock = { remaining: null, deadline: null };
  clockExpired = false;
  save();
  render();
}
function reorder(id, offset) {
  const ids = state.settings.main;
  const from = ids.indexOf(id);
  const to = from + offset;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  save();
  render({ focus: `[data-main="${id}"]` });
}

const actions = {
  open: button => goToCase(button.dataset.id),
  category: button => { category = button.dataset.category; render({ focus: '[aria-pressed="true"]' }); },
  reference: () => openModal('Справочник эксперта', referenceBody(), true),
  'jump-hints': () => main.querySelector('.hint-buttons button')?.focus(),
  'jump-scratch': () => {
    const scratch = main.querySelector('.scratch');
    if (!scratch) return;
    scratch.open = true;
    scratch.querySelector('[data-draft-tool][aria-pressed="true"]').focus();
  },
  solution: button => {
    const item = byId[button.dataset.id];
    const teacherMode = page() === 'teacher';
    const job = state.jobs[item.id];
    if (teacherMode || (job?.done && state.settings.solutions)) openModal(item.title, solutionBody(item, teacherMode, job), teacherMode);
  },
  'close-modal': () => modal.close(),
  export: download,
  reorder: button => reorder(button.dataset.id, Number(button.dataset.offset)),
  check,
  'timer-start': () => timer('timer-start'),
  'timer-pause': () => timer('timer-pause'),
  'timer-reset': () => timer('timer-reset'),
  reset: () => askReset(false),
  'reset-all': () => askReset(true),
  'confirm-reset': () => {
    if (!resetAction) return;
    state = newLesson(resetAction === 'all' ? undefined : state.settings);
    resetAction = '';
    feedback = '';
    zoom = 1;
    clockExpired = false;
    save();
    modal.close();
    render();
    announce('Занятие готово к новому старту.');
  },
  'view-plan': () => {
    const [, job] = currentCase();
    if (!job) return;
    job.planOpen = true;
    save();
    render({ focus: '.plan-scroll' });
  },
  'zoom-in': () => { zoom = Math.min(2.5, zoom + 0.25); render({ focus: '[data-action="zoom-in"]', scrollPlan: true }); },
  'zoom-out': () => { zoom = Math.max(1, zoom - 0.25); render({ focus: '[data-action="zoom-out"]', scrollPlan: true }); },
  'zoom-reset': () => { zoom = 1; render({ focus: '[data-action="zoom-in"]' }); },
  guides: () => {
    const [item, job] = currentCase();
    if (!item || !item.plan.guides.length || (!job.done && state.settings.maxHints < 2)) return;
    if (job.guides || job.done) job.guides = !job.guides;
    else useHint(2, job, item);
    save();
    render({ focus: '[data-action="guides"]' });
  },
  hint: button => {
    const [item, job] = currentCase();
    const level = Number(button.dataset.level);
    if (!job || job.done) return;
    useHint(level, job, item);
    save();
    render({ focus: `[data-hint="${level}"] summary` });
  },
  finish: () => {
    const [item, job] = currentCase();
    if (!item || !finishJob(item, job)) return;
    save();
    const end = state.settings.main.length && !nextCase(state) && !item.reserve;
    render();
    main.querySelector('.conclusion').scrollIntoView({ block: 'center' });
    announce(end ? 'Основной маршрут завершён. Итоговый отчёт готов.' : 'Заключение принято. Гонорар начислен.');
  },
};
function askReset(all) {
  resetAction = all ? 'all' : 'progress';
  openModal('Начать новое занятие?', `<p>${all ? 'Будут удалены результаты и настройки преподавателя.' : 'Ответы, черновики, таймер и статистика ученика будут удалены. Маршрут и другие настройки сохранятся.'}</p><div class="actions"><button type="button" class="button" data-action="close-modal">Отмена</button><button type="button" class="button danger" data-action="confirm-reset">Подтвердить сброс</button></div>`);
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button && !button.disabled) actions[button.dataset.action]?.(button);
  const candidate = event.target.closest('[data-line]');
  if (candidate) chooseLine(candidate.dataset.line);
});
document.addEventListener('keydown', event => {
  const candidate = event.target.closest('[data-line]');
  if (candidate && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    chooseLine(candidate.dataset.line);
  } else if (event.key === 'Enter' && event.target.matches('input[data-answer]:not([readonly])')) {
    event.preventDefault();
    check();
  }
});
main.addEventListener('input', ({ target }) => {
  if (target.id === 'expert-name') {
    state.name = target.value;
    save();
  }
  if (page() !== 'desk') return;
  const [, job] = currentCase();
  if (!job || job.done) return;
  const { answer, unit, shape } = target.dataset;
  if (answer && job.checked[answer] !== true) { job.answers[answer] = target.value; clearField(target, answer, job); }
  else if (unit && job.checked[unit] !== true) { job.units[unit] = target.value; clearField(target, unit, job); }
  else if (shape && job.checked.shapes !== true) {
    job.shapes = job.shapes.filter(value => value !== shape);
    if (target.checked) job.shapes.push(shape);
    if (job.checked.shapes === false) {
      delete job.checked.shapes;
      target.closest('fieldset').classList.remove('incorrect');
      target.closest('fieldset').querySelector('.bad-text')?.remove();
    }
  } else if (target.id === 'case-note') job.note = target.value;
  else return;
  save();
  if (answer === 'line') render({ focus: '#answer-line' });
});
main.addEventListener('change', ({ target }) => {
  if (page() !== 'teacher') return;
  const { main: id, reserve, setting } = target.dataset;
  if (id || reserve) {
    const key = id ? 'main' : 'reserve';
    const chosen = target.checked ? [...state.settings[key], id || reserve] : state.settings[key].filter(value => value !== (id || reserve));
    state.settings[key] = chosen;
  } else if (setting) {
    state.settings[setting] = target.checked;
    if (setting === 'timed' && !target.checked && state.clock.deadline) state.clock = { remaining: clockRemaining(state), deadline: null };
  } else if (target.id === 'duration') {
    const duration = Number(target.value);
    state.settings.minutes = Number.isInteger(duration) && duration >= 1 && duration <= 240 ? duration : state.settings.minutes;
    state.clock = { remaining: null, deadline: null };
    clockExpired = false;
  } else if (target.id === 'max-hints') {
    state.settings.maxHints = Number(target.value);
  } else return;
  save();
  const selector = target.id ? `#${target.id}` : id ? `[data-main="${id}"]` : reserve ? `[data-reserve="${reserve}"]` : `[data-setting="${setting}"]`;
  render({ focus: selector });
});
modal.addEventListener('close', () => { resetAction = ''; });
window.addEventListener('hashchange', () => {
  feedback = '';
  render({ navigate: true });
});
window.addEventListener('storage', event => {
  if (event.key !== storageKey) return;
  state = loadLesson(storage);
  if (!modal.open) render();
});
render();
setInterval(tick, 1000);
