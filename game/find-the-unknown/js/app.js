import { accepts, answerHint } from './answers.js';
import { customBank, difficultyLevel, download, loadMathOGE, modes, prepareFigures, taskMarkup, verifyFigures } from './bank.js?v=3';
import { createSession, historyRows, readStore, selectTasks, updateHistory, withSessionLock, writeStore } from './session.js?v=2';
import { createScene } from './scene.js?v=4';

const $ = id => document.getElementById(id);
const form = $('config');
const field = name => form.elements.namedItem(name);
const numeric = name => Number(field(name).value);
const check = name => field(name).checked;
const locationFiles = {study: 'study.json', kitchen: 'kitchen.json'};
const readLocation = async id => {
  const response = await fetch(new URL('../locations/' + locationFiles[id] + '?v=2', import.meta.url));
  if (!response.ok) throw new Error('Комната пока недоступна.');
  return response.json();
};

let session = readStore('session', null);
let overrides = readStore('difficulty', {});
let custom = readStore('custom', null);
let scene, room, activeCache, clockAnchor;
let lastSaved = 0;
const reportResults = {solved: 'решено', found: 'найдено', pending: 'ожидает проверки', hidden: 'спрятано'};
const statusNames = {classified: 'методическая оценка', inherited: 'уровень прототипа', checked: 'сверен ответ', teacher: 'оценка преподавателя'};
const numberLabel = number => number ? '№' + number : 'Без номера';

function make(tag, label, cls) {
  const element = document.createElement(tag);
  if (label) element.textContent = label;
  if (cls) element.className = cls;
  if (tag === 'button') element.type = 'button';
  return element;
}

function table(headers, rows) {
  const wrapper = make('div', '', 'scroll-table');
  const grid = make('table', '', 'data-table');
  const head = grid.createTHead().insertRow();
  for (const header of headers) head.append(make('th', header));
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) {
      const td = tr.insertCell();
      if (value instanceof Node) td.append(value);
      else td.textContent = value;
    }
  }
  wrapper.append(grid);
  return wrapper;
}

function chips(container, values, previous) {
  container.replaceChildren(...values.map(value => {
    const label = make('label');
    const input = make('input');
    input.type = 'checkbox';
    input.value = value ?? 0;
    input.checked = previous.includes(value);
    label.append(input, document.createTextNode(value == null ? 'Без номера' : String(value)));
    return label;
  }));
}
function selected(id) {
  return [...$(id).querySelectorAll('input:checked')].map(input => Number(input.value));
}
function currentNumbers() {
  if (field('bank').value === 'custom') return custom?.numbers ?? [];
  return modes.mixed;
}
function currentManual() {
  return [...new Set(field('manual').value.split(/[\s,;]+/).filter(Boolean))];
}
function getConfig() {
  const bank = field('bank').value;
  const mode = field('mode').value;
  const ids = currentManual();
  const levels = selected('levels');
  const numbers = bank === 'custom' || mode === 'numbers' ? selected('numbers').map(n => n || null) :
    mode === 'manual' ? [...new Set(ids.map(id => Number(id.split('.')[0])).filter(n => modes.mixed.includes(n)))] : modes[mode];
  const distribution = field('distribution').value;
  return {location: field('location').value, bank, mode, numbers, levels, manual: ids, search: field('search').value,
    check: field('check').value, count: mode === 'manual' ? ids.length : numeric('count'),
    goalMin: numeric('goalMin'), goalMax: numeric('goalMax'), minutes: numeric('minutes'),
    distribution, seed: distribution === 'fixed' ? field('seed').value.trim() : crypto.randomUUID().slice(0, 12),
    empty: check('empty'), jokes: check('jokes'), hints: check('hints'), avoid: check('avoid'), motion: check('motion'),
    allowUnverified: bank === 'mathoge' && check('allowUnverified'),
    skills: field('skill').value ? [field('skill').value] : []};
}

function showSettings() {
  const useCustom = field('bank').value === 'custom';
  const mode = field('mode').value;
  for (const option of field('mode').options) option.disabled = useCustom && ['algebra', 'geometry', 'mixed'].includes(option.value);
  if (useCustom && field('mode').selectedOptions[0]?.disabled) field('mode').value = 'numbers';
  $('number-field').hidden = !(useCustom || mode === 'numbers');
  $('manual-field').hidden = mode !== 'manual';
  field('count').disabled = mode === 'manual';
  $('seed-field').hidden = field('distribution').value !== 'fixed';
  $('upload-field').hidden = !useCustom;
  $('unverified-field').hidden = useCustom;
  field('jokes').disabled = !check('empty');
  const levels = selected('levels').join('–') || 'не выбраны';
  const count = mode === 'manual' ? currentManual().length : numeric('count');
  const min = Math.min(numeric('goalMin'), count), max = Math.min(numeric('goalMax'), count);
  $('start-summary').textContent = `${numeric('minutes')} мин · ${count} задач · цель ${min === max ? max : min + '–' + max} · сложность ${levels}`;
}

function applyConfig(config) {
  if (!config) return;
  for (const name of ['location', 'bank', 'mode', 'count', 'goalMin', 'goalMax', 'minutes', 'search', 'check', 'distribution', 'seed']) {
    if (config[name] !== undefined) field(name).value = config[name];
  }
  for (const name of ['empty', 'jokes', 'hints', 'avoid', 'motion', 'allowUnverified']) {
    if (config[name] !== undefined) field(name).checked = config[name];
  }
  field('manual').value = config.manual?.join(' ') || '';
  chips($('numbers'), currentNumbers(), config.numbers || currentNumbers());
  chips($('levels'), [1, 2, 3, 4, 5], config.levels || [4, 5]);
  if (config.skills?.length && !Array.from(field('skill').options).some(option => option.value === config.skills[0])) {
    field('skill').add(new Option(config.skills[0], config.skills[0]));
    $('skill-field').hidden = false;
  }
  field('skill').value = config.skills?.[0] || '';
  showSettings();
}

chips($('numbers'), currentNumbers(), modes.mixed);
chips($('levels'), [1, 2, 3, 4, 5], [4, 5]);
applyConfig(readStore('config', null));
showSettings();
$('resume').hidden = !session;
if (session?.ended) $('resume').textContent = 'Посмотреть последний отчёт';
form.addEventListener('input', showSettings);
field('bank').addEventListener('change', () => {
  chips($('numbers'), currentNumbers(), currentNumbers());
  field('skill').value = '';
  $('skill-field').hidden = true;
  showSettings();
});
$('save-config').onclick = () => {
  $('bank-status').textContent = writeStore('config', getConfig()) ? 'Настройки сохранены в этом браузере.' : 'Браузер не смог сохранить настройки.';
};
$('load-config').onclick = () => {
  const config = readStore('config', null);
  applyConfig(config);
  $('bank-status').textContent = config ? 'Настройки загружены.' : 'Сохранённых настроек пока нет.';
};
$('custom-bank').onchange = async () => {
  try {
    const file = $('custom-bank').files[0];
    if (!file) return;
    if (file.size > 2_500_000) throw new Error('Файл банка должен быть меньше 2,5 МБ.');
    custom = customBank(JSON.parse(await file.text()));
    const persisted = writeStore('custom', custom);
    chips($('numbers'), currentNumbers(), currentNumbers());
    $('bank-status').textContent = `Загружен банк «${custom.name}», ${custom.tasks.length} задач.` + (persisted ? '' : ' Браузер не смог сохранить банк между перезагрузками.');
  } catch (error) {
    $('bank-status').textContent = error.message;
  }
};

async function activeBank(config) {
  if (config.bank === 'mathoge') return loadMathOGE(config.numbers, overrides);
  if (!custom) throw new Error('Загрузите файл собственного банка.');
  return {tasks: custom.tasks, rejected: []};
}

function setValidity(config) {
  if (!config.numbers?.length || !config.levels.length) throw new Error('Выберите номера заданий и хотя бы один уровень сложности.');
  if (config.mode === 'manual' && (config.count < 1 || config.count > 12)) throw new Error('Укажите от 1 до 12 разных ID.');
  if (config.goalMin > config.goalMax) throw new Error('Минимум цели должен быть не больше максимума.');
  if (config.distribution === 'fixed' && !config.seed) throw new Error('Укажите код раскладки.');
  config.goalMin = Math.min(config.goalMin, config.count);
  config.goalMax = Math.min(config.goalMax, config.count);
}

async function makeRound(config) {
  const [location, bank] = await Promise.all([readLocation(config.location), activeBank(config)]);
  let pool = bank.tasks;
  const recent = readStore('history', []);
  const rejected = [...bank.rejected];
  let selectedTasks;
  for (let attempt = 0; ; attempt++) {
    selectedTasks = selectTasks(pool, config, recent);
    const reviewNote = config.bank === 'mathoge' && !config.allowUnverified
      ? ' В подборе участвуют задания со сверенным ответом.' : '';
    if (selectedTasks.conflicts.length) throw new Error('Не удалось подобрать ID: ' + selectedTasks.conflicts.join(', ') +
      '. Проверьте уровни, номера и повторяющиеся семейства.' + reviewNote);
    if (selectedTasks.chosen.length < config.count) {
      const details = rejected.length ? ' Причины исключений есть в отчёте о банке.' : '';
      writeStore('load-issues', rejected);
      throw new Error(`Нужно ${config.count}, доступно ${selectedTasks.available} разных задач при выбранных фильтрах.` + reviewNote + details);
    }
    const checks = await Promise.all(selectedTasks.chosen.map(verifyFigures));
    const failed = selectedTasks.chosen.filter((_, i) => !checks[i]);
    if (!failed.length) break;
    const ids = new Set(failed.map(task => task.id));
    rejected.push(...failed.map(task => ({id: task.id, number: task.number, reasons: ['Рисунок не загрузился при запуске']})));
    pool = pool.filter(task => !ids.has(task.id));
    if (config.mode === 'manual' || attempt >= 4) {
      writeStore('load-issues', rejected);
      throw new Error('Рисунок не загрузился у заданий: ' + [...ids].join(', ') + '.');
    }
  }
  return {location, chosen: selectedTasks.chosen, rejected};
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  $('start').disabled = true;
  $('bank-status').textContent = 'Подбираем задания и проверяем рисунки…';
  let started = false;
  try {
    const config = getConfig();
    setValidity(config);
    const prior = session;
    const {location, chosen, rejected} = await makeRound(config);
    const savedSession = await withSessionLock(() => {
      const saved = readStore('session', null);
      if (saved && saved.id !== prior?.id) {
        followSavedSession(saved);
        throw new Error('В другой вкладке началась новая разминка. Продолжите её или повторите запуск.');
      }
      const previous = saved ?? prior;
      if (pendingTeacher(previous).length) throw new Error('В текущей разминке есть ответы для преподавателя. Оцените их в итогах перед новым запуском.');
      if (previous && !previous.ended) {
        finishSession(previous);
        updateHistory(previous);
      }
      session = createSession(location, chosen, config);
      if (chosen.some(task => task.revision)) session.sourceRevision = chosen.find(task => task.revision).revision;
      writeStore('load-issues', rejected);
      return persist(session);
    });
    enter(location);
    if (!savedSession) onSearchStatus('Браузер не смог сохранить сессию.');
    started = true;
  } catch (error) {
    $('bank-status').textContent = error.message;
  } finally {
    $('start').disabled = false;
    if (started) $('bank-status').textContent = '';
  }
});

$('resume').onclick = async () => {
  if (session?.ended) { showReport(); return; }
  try { enter(await readLocation(session.config.location)); }
  catch (error) { $('bank-status').textContent = error.message; }
};

function onSearchStatus(text) {
  $('scene-status').textContent = text;
}

function enter(location) {
  room = location;
  writeStore('screen', 'game');
  clockAnchor = null;
  activeCache = null;
  $('setup').hidden = true;
  $('game').hidden = false;
  $('open-report').hidden = false;
  $('options').hidden = false;
  $('hint').hidden = !session.config.hints;
  $('teacher-search').open = false;
  $('room-title').textContent = location.title;
  $('viewport').classList.remove('zoom');
  $('zoom').setAttribute('aria-pressed', 'false');
  $('zoom').textContent = 'Приблизить';
  $('viewport').scrollTo(0, 0);
  scene?.destroy();
  scene = createScene({root: $('scene'), toolPanel: $('tools'), location, session,
    onSave: save, onTask: openTask, onUpdate: updateScore, onStatus: onSearchStatus});
  updateScore();
  tick();
  $('room-title').scrollIntoView({block: 'nearest'});
}

$('options').onclick = () => {
  tick();
  leave();
};
$('next-session').onclick = () => {
  $('report').close();
  if (!$('game').hidden) leave();
};

function leave(updateScreen = true) {
  if (updateScreen) writeStore('screen', 'setup');
  $('setup').hidden = false;
  $('game').hidden = true;
  $('open-report').hidden = true;
  $('options').hidden = true;
  $('resume').hidden = !session;
  $('resume').textContent = session?.ended ? 'Посмотреть последний отчёт' : 'Продолжить разминку';
  if (session) applyConfig(session.config);
  scene?.destroy();
  scrollTo(0, 0);
}

$('zoom').onclick = event => {
  const zoomed = $('viewport').classList.toggle('zoom');
  event.currentTarget.setAttribute('aria-pressed', String(zoomed));
  event.currentTarget.textContent = zoomed ? 'Общий вид' : 'Приблизить';
};
$('hint').onclick = () => scene?.hint();
$('teacher-open-cache').onclick = () => scene?.openNext();

function updateScore() {
  const rows = Object.entries(session.findings);
  const found = rows.filter(([, entry]) => entry.result !== 'empty').length;
  const solved = rows.filter(([, entry]) => entry.result === 'solved').length;
  $('found-count').textContent = `Найдено ${found} из ${session.config.count}`;
  $('solved-count').textContent = `Решено ${solved}`;
  $('log-count').textContent = found;
}

function persist(current) {
  const saveToken = crypto.randomUUID();
  if (!writeStore('session', {...current, saveToken})) return false;
  current.saveToken = saveToken;
  return true;
}

function followSavedSession(saved) {
  session = null;
  activeCache = null;
  for (const id of ['task', 'log', 'report']) if ($(id).open) $(id).close();
  session = saved;
  leave(false);
  $('bank-status').textContent = 'Разминка обновилась в другой вкладке. Здесь можно продолжить сохранённую версию.';
}

function save({history = false} = {}) {
  const current = session;
  if (!current) return Promise.resolve(false);
  return withSessionLock(() => {
    if (session !== current) return false;
    const saved = readStore('session', null);
    if (saved && (saved.id !== current.id || saved.saveToken !== current.saveToken)) {
      followSavedSession(saved);
      return false;
    }
    if (persist(current)) {
      if (history) updateHistory(current);
      return true;
    }
    if (!$('game').hidden) onSearchStatus('Браузер не смог сохранить сессию.');
    else $('bank-status').textContent = 'Браузер не смог сохранить сессию.';
    return true;
  });
}

function tick() {
  const now = performance.now();
  if (!session || session.ended || document.hidden || $('game').hidden) {
    clockAnchor = null;
    return;
  }
  const elapsed = clockAnchor === null ? 0 : Math.min(now - clockAnchor, 4000);
  clockAnchor = now;
  const paused = $('log').open || $('report').open;
  if (!paused) {
    session.elapsedMs += elapsed;
    if (activeCache && $('task').open) {
      session.mathMs += elapsed;
      session.math[activeCache] = (session.math[activeCache] || 0) + elapsed;
    } else session.searchMs += elapsed;
  }
  const remaining = Math.max(0, Math.ceil(session.config.minutes * 60 - session.elapsedMs / 1000));
  $('clock').textContent = remaining ? `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}` : 'Время вышло';
  if (now - lastSaved > 2000) { save(); lastSaved = now; }
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => {
  clockAnchor = null;
  if (document.hidden && session && !session.ended && !$('game').hidden) save();
});
window.addEventListener('pagehide', () => {
  if (session && !session.ended && !$('game').hidden) save();
});

function typeset(target, markup) {
  delete target.dataset.mathError;
  if (!/\\\(|\\\[/.test(markup)) return;
  const unavailable = () => { target.dataset.mathError = 'true'; };
  const render = async () => {
    try {
      await window.MathJax.startup.promise;
      if (target.isConnected) await window.MathJax.typesetPromise([target]);
    } catch { unavailable(); }
  };
  if (window.MathJax?.startup?.promise) render();
  else if (window.mathJaxUnavailable) unavailable();
  else {
    $('mathjax').addEventListener('load', render, {once: true});
    $('mathjax').addEventListener('error', unavailable, {once: true});
  }
}

function renderTaskCopy(copy, task) {
  window.MathJax?.typesetClear?.([copy]);
  copy.replaceChildren(taskMarkup(task));
  delete copy.dataset.figureError;
  const figures = [...copy.querySelectorAll('img')];
  for (const img of figures) img.addEventListener('error', () => {
    if (copy.contains(img)) copy.dataset.figureError = 'true';
  }, {once: true});
  prepareFigures(copy).catch(() => {
    if (figures.some(img => copy.contains(img))) copy.dataset.figureError = 'true';
  });
  typeset(copy, task.text);
}
function openTask(cacheId) {
  if (session.ended) return;
  const task = session.placements[cacheId];
  const found = session.findings[cacheId];
  if (!task || !found) return;
  tick();
  activeCache = cacheId;
  $('task-source').textContent = `${task.origin} · ${numberLabel(task.number)} · ${task.id}`;
  $('task-carrier').textContent = room.caches.find(cache => cache.id === cacheId).carrier;
  $('answer-hint').textContent = answerHint(task);
  renderTaskCopy($('task-copy'), task);
  $('answer').value = found.draft ?? session.attempts[cacheId]?.at(-1)?.input ?? '';
  updateAnswer();
  $('task').showModal();
}

function showAnswerStatus(text, state = '') {
  $('answer-status').textContent = text;
  $('answer-status').dataset.state = state;
}
function updateAnswer() {
  const found = session.findings[activeCache];
  const last = session.attempts[activeCache]?.at(-1);
  const pending = found.result === 'pending';
  const solved = found.result === 'solved';
  $('answer').readOnly = solved || (pending && session.config.check === 'teacher');
  $('check-answer').disabled = $('answer').readOnly;
  $('check-answer').textContent = session.config.check === 'instant' ? 'Проверить' : 'Сохранить ответ';
  $('teacher-grading').hidden = !(session.config.check === 'teacher' && pending);
  if (solved) showAnswerStatus('Верно. Задание решено.', 'right');
  else if (pending) showAnswerStatus(session.config.check === 'teacher' ? 'Ответ сохранён для преподавателя.' : 'Ответ сохранён до завершения разминки.');
  else if (last?.correct === false) showAnswerStatus('Ответ не совпал. Можно попробовать ещё раз.', 'wrong');
  else showAnswerStatus('');
}

$('answer').addEventListener('input', () => {
  if (!activeCache || $('answer').readOnly) return;
  session.findings[activeCache].draft = $('answer').value;
  save();
});
function grade(cache, attempt, correct, current = session) {
  attempt.correct = correct;
  current.findings[cache].result = correct ? 'solved' : 'found';
}
$('answer-form').addEventListener('submit', event => {
  event.preventDefault();
  const found = session.findings[activeCache];
  if (!found || $('answer').readOnly) return;
  const input = $('answer').value.trim();
  if (!input) { showAnswerStatus('Введите ответ.'); return; }
  if (session.config.check === 'deferred' && session.attempts[activeCache]?.at(-1)?.input === input) return;
  const attempt = {input, time: new Date().toISOString()};
  (session.attempts[activeCache] ||= []).push(attempt);
  if (session.config.check === 'instant') grade(activeCache, attempt, accepts(session.placements[activeCache], input));
  else found.result = 'pending';
  save();
  updateAnswer();
  updateScore();
  scene?.render();
});
function teacherGrade(correct) {
  const attempt = session.attempts[activeCache]?.at(-1);
  if (!attempt || typeof attempt.correct === 'boolean') return;
  grade(activeCache, attempt, correct);
  save();
  updateAnswer();
  updateScore();
  scene?.render();
}
$('teacher-correct').onclick = () => teacherGrade(true);
$('teacher-wrong').onclick = () => teacherGrade(false);

$('task').addEventListener('close', () => {
  if (!activeCache) return;
  tick();
  activeCache = null;
  save();
});
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => $(button.dataset.close).close();

$('open-log').onclick = () => {
  const list = $('log-list');
  list.replaceChildren();
  for (const [cache, state] of Object.entries(session.findings)) {
    const task = session.placements[cache];
    if (!task) continue;
    const button = make('button', `${numberLabel(task.number)} · ${task.id} · ${reportResults[state.result]}`, 'button secondary');
    button.onclick = () => { $('log').close(); openTask(cache); };
    list.append(button);
  }
  if (!list.children.length) list.append(make('p', 'Здесь появятся найденные карточки.'));
  $('log').showModal();
};

function reportData() {
  const rows = historyRows(session);
  const found = rows.filter(row => row.result !== 'hidden');
  const solved = rows.filter(row => row.result === 'solved');
  return {
    id: session.id, start: session.started, end: session.ended, config: session.config, revision: session.sourceRevision,
    search: {found: found.length, opened: Object.keys(session.findings).length,
      hints: session.hints, teacherOpened: session.teacherOpened || 0, seconds: Math.round(session.searchMs / 1000)},
    math: {solved: solved.length, firstTry: solved.filter(row => row.firstTry).length,
      wrong: rows.reduce((sum, row) => sum + row.wrong, 0), unsolved: found.length - solved.length, seconds: Math.round(session.mathMs / 1000)},
    tasks: rows.map(row => ({...row, answers: session.attempts[row.cache] || []}))
  };
}
function seconds(value) { return `${Math.floor(value / 60)} мин ${value % 60} с`; }

function pendingTeacher(current) {
  if (current?.config.check !== 'teacher') return [];
  return Object.entries(current.attempts).filter(([cache, attempts]) =>
    current.findings[cache]?.result === 'pending' && attempts.length);
}

function reviewAnswers() {
  const review = make('section', '', 'teacher-review');
  const pending = pendingTeacher(session);
  if (!pending.length) return review;
  review.append(make('h3', 'Ответы для преподавателя'));
  for (const [cache, attempts] of pending) {
    const task = session.placements[cache];
    const attempt = attempts.at(-1);
    const row = make('div', '', 'review-answer');
    const details = make('details');
    const condition = make('div', '', 'task-copy');
    details.append(make('summary', 'Открыть условие и ключ'), condition,
      make('p', 'Ответ банка — ' + (Array.isArray(task.answer) ? task.answer.join('; ') : task.answer)));
    if (task.solution) details.append(make('p', task.solution));
    details.addEventListener('toggle', () => {
      if (details.open && !condition.hasChildNodes()) renderTaskCopy(condition, task);
    });
    const actions = make('div', '', 'actions');
    for (const [correct, label] of [[true, 'Засчитать ответ'], [false, 'Отметить ошибку']]) {
      const button = make('button', label, correct ? 'button ink' : 'button secondary');
      button.onclick = async () => {
        grade(cache, attempt, correct);
        if (await save({history: Boolean(session.ended)})) {
          updateScore();
          scene?.render();
          renderReport();
        }
      };
      actions.append(button);
    }
    row.append(make('h4', `${numberLabel(task.number)} · ${task.id}`), make('p', 'Ответ ученика — ' + attempt.input), details, actions);
    review.append(row);
  }
  return review;
}

function renderReport() {
  const data = reportData();
  const panels = make('div', '', 'report-grid');
  for (const [title, lines] of [
    ['Поиск', [`Найдено ${data.search.found} из ${data.config.count}`, `Тайников осмотрено: ${data.search.opened}`, `Подсказок: ${data.search.hints}`,
      `Открыто преподавателем: ${data.search.teacherOpened}`, `Время: ${seconds(data.search.seconds)}`]],
    ['Математика', [`Решено: ${data.math.solved} · с первой попытки: ${data.math.firstTry}`, `Ошибочных попыток: ${data.math.wrong}`,
      `Найдено и не решено: ${data.math.unsolved}`, `Время: ${seconds(data.math.seconds)}`]]
  ]) {
    const panel = make('section');
    panel.append(make('h3', title), ...lines.map(line => make('p', line)));
    panels.append(panel);
  }
  const byTopic = new Map();
  for (const entry of data.tasks.filter(row => row.result !== 'hidden')) {
    const label = [numberLabel(entry.number), entry.topic].filter(Boolean).join(' · ');
    const count = byTopic.get(label) ?? {solved: 0, found: 0};
    count.found++;
    if (entry.result === 'solved') count.solved++;
    byTopic.set(label, count);
  }
  const review = session.ended ? reviewAnswers() : make('div');
  $('report-body').replaceChildren(panels, review, make('p', `Код раскладки: ${data.config.seed}`, 'muted'),
    table(['ID', 'Уровень', 'Навык', 'Тайник', 'Результат', 'Попытки'], data.tasks.map(row =>
      [row.id, row.level, row.skills.join(', '), row.cache, reportResults[row.result], row.attempts])));
  if (byTopic.size) $('report-body').append(table(['Номер и тема', 'Решено из найденных'], [...byTopic].map(([key, count]) => [key, `${count.solved} / ${count.found}`])));
  for (const id of ['export-json', 'export-text', 'next-session']) $(id).hidden = !session.ended;
  $('next-session').disabled = Boolean(review.childElementCount);
  $('confirm-end').hidden = Boolean(session.ended);
}
function showReport() {
  tick();
  save();
  renderReport();
  $('report').showModal();
}
$('open-report').onclick = showReport;
function finishSession(current) {
  if (current.config.check === 'deferred') {
    for (const [cache, attempts] of Object.entries(current.attempts)) {
      for (const attempt of attempts) grade(cache, attempt, accepts(current.placements[cache], attempt.input), current);
    }
  }
  current.ended = new Date().toISOString();
}
$('confirm-end').onclick = async () => {
  const current = session;
  if (current.ended) return;
  finishSession(session);
  if (!await save({history: true})) return;
  updateScore();
  scene?.render();
  renderReport();
  $('report').addEventListener('close', () => {
    if (session === current) leave();
  }, {once: true});
};
$('export-json').onclick = () => download('find-the-unknown-result.json', JSON.stringify(reportData(), null, 2));
$('export-text').onclick = () => {
  const data = reportData();
  const title = data.config.location === 'study' ? 'Кабинет профессора' : 'Кухня';
  const text = [
    `Найди неизвестное — ${title}`, `Код раскладки: ${data.config.seed}`,
    `Поиск: найдено ${data.search.found}, осмотрено ${data.search.opened}, подсказок ${data.search.hints}, открыто преподавателем ${data.search.teacherOpened}. Время: ${seconds(data.search.seconds)}.`,
    `Математика: решено ${data.math.solved}, с первой попытки ${data.math.firstTry}, ошибок ${data.math.wrong}, найдено и не решено ${data.math.unsolved}. Время: ${seconds(data.math.seconds)}.`,
    '', ...data.tasks.map(row => [row.origin, numberLabel(row.number), row.topic, row.id, `уровень ${row.level}`, row.cache,
      reportResults[row.result], `попыток ${row.attempts}`, seconds(row.seconds)].filter(Boolean).join(' · '))
  ];
  download('find-the-unknown-result.txt', text.join('\n'), 'text/plain;charset=utf-8');
};

function showHistory() {
  const history = readStore('history', []);
  const out = $('history-body');
  out.replaceChildren();
  if (history.length) out.append(table(['Когда', 'ID', 'Уровень', 'Тайник', 'Результат', 'Попыток', 'Время'],
    history.slice(-200).reverse().map(row => [new Date(row.date).toLocaleString('ru'), row.id, row.level,
      row.cache, reportResults[row.result], row.attempts, seconds(row.seconds)])));
  else out.append(make('p', 'История пока пуста.'));
  $('history').showModal();
}
$('open-history').onclick = showHistory;
$('export-history').onclick = () => download('find-the-unknown-history.json', JSON.stringify(readStore('history', []), null, 2));

function editDifficulty(task, original) {
  const select = make('select');
  select.setAttribute('aria-label', 'Сложность ' + task.id);
  select.add(new Option('Из индекса', ''));
  for (let level = 1; level <= 5; level++) select.add(new Option(String(level), String(level)));
  select.value = String(overrides[task.id] || '');
  select.onchange = () => {
    if (select.value) overrides[task.id] = Number(select.value);
    else delete overrides[task.id];
    if (writeStore('difficulty', overrides)) original.textContent = 'Сохранено в браузере.';
    else original.textContent = 'Браузер не смог сохранить изменение.';
  };
  return select;
}

$('inspect-bank').onclick = async () => {
  const body = $('bank-inspector-body');
  body.replaceChildren(make('p', 'Загружаем разделы…'));
  $('bank-inspector').showModal();
  try {
    const config = getConfig();
    const bank = await activeBank({...config, numbers: currentNumbers()});
    const skills = [...new Set(bank.tasks.flatMap(task => task.meta.skills))].sort((a, b) => a.localeCompare(b, 'ru'));
    const previous = field('skill').value;
    field('skill').replaceChildren(new Option('Любой навык', ''), ...skills.map(skill => new Option(skill, skill)));
    field('skill').value = previous;
    $('skill-field').hidden = false;
    const numberSelect = make('select');
    numberSelect.setAttribute('aria-label', 'Номер для списка заданий');
    for (const number of currentNumbers()) numberSelect.add(new Option(numberLabel(number), String(number ?? 0)));
    const all = make('label');
    const box = make('input');
    box.type = 'checkbox';
    all.append(box, document.createTextNode(' Показывать аналоги'));
    const success = make('p', '', 'muted');
    success.setAttribute('role', 'status');
    const listing = make('div');
    const controls = make('div', '', 'inline-controls');
    controls.append(numberSelect, all);
    function addToManual(task) {
      const button = make('button', '+ В разминку', 'button secondary');
      button.setAttribute('aria-label', 'Добавить ' + task.id + ' в разминку');
      button.onclick = () => {
        const ids = currentManual();
        if (!ids.includes(task.id)) ids.push(task.id);
        if (ids.length > 12) { success.textContent = 'Для комнаты доступно не более 12 заданий.'; return; }
        field('manual').value = ids.join(' ');
        field('mode').value = 'manual';
        if (config.bank === 'custom') {
          const number = $('numbers').querySelector(`input[value="${task.number ?? 0}"]`);
          if (number) number.checked = true;
        }
        const level = difficultyLevel(task, overrides);
        $('levels').querySelector(`input[value="${level}"]`).checked = true;
        success.textContent = `${task.id} добавлено в ручной подбор.` +
          (task.revision && task.meta.status !== 'checked' && !check('allowUnverified')
            ? ' Перед выдачей сверьте ответ. Для включения карточки измените соответствующую настройку.' : '');
        showSettings();
      };
      return button;
    }
    function listingRows() {
      const list = bank.tasks.filter(task => task.number === (Number(numberSelect.value) || null) &&
        (box.checked || task.kind === 'Прототип' || config.bank === 'custom'));
      listing.replaceChildren(table(['ID', 'Уровень', 'Навык и обоснование', 'Мин.', 'Проверка', 'Правка', 'Подбор'], list.map(task => [
        task.id, difficultyLevel(task, overrides), task.meta.skills.join(', ') + '. ' + task.meta.reason,
        task.meta.minutes, statusNames[task.meta.status] || task.meta.status,
        config.bank === 'mathoge' ? editDifficulty(task, success) : '—', addToManual(task)
      ])));
    }
    numberSelect.onchange = listingRows;
    box.onchange = listingRows;
    function counts() {
      return table(['№ ОГЭ', 'В банке', 'Уровни 4–5', 'Сложные со сверенным ответом', 'Исключено'], currentNumbers().map(number => {
        const list = bank.tasks.filter(item => item.number === number);
        const hard = list.filter(task => difficultyLevel(task, overrides) >= 4);
        return [number ?? 'Без номера', list.length, hard.length,
          hard.filter(task => !task.revision || task.meta.status === 'checked').length,
          bank.rejected.filter(item => item.number === number).length];
      }));
    }
    const countTable = make('div');
    countTable.append(counts());
    const excluded = [...new Map([...bank.rejected, ...readStore('load-issues', [])].map(item => [item.id, item])).values()];
    const exportIssues = make('button', 'Скачать причины исключений', 'button secondary');
    exportIssues.onclick = () => download('mathoge-exclusions.json', JSON.stringify(excluded, null, 2));
    const auditLink = make('a', 'Отчёт о проверке на GitHub');
    auditLink.href = 'https://github.com/marianikitina0603-del/urock/blob/main/game/find-the-unknown/README.md';
    auditLink.target = '_blank';
    auditLink.rel = 'noopener';
    body.replaceChildren(countTable, controls, success, listing, exportIssues, make('br'), auditLink);
    listingRows();
    listing.addEventListener('change', event => {
      const name = event.target.getAttribute('aria-label');
      listingRows();
      countTable.replaceChildren(counts());
      [...listing.querySelectorAll('select')].find(select => select.getAttribute('aria-label') === name)?.focus();
    });
  } catch (error) {
    body.replaceChildren(make('p', error.message));
  }
};

if (session && !session.ended && readStore('screen', '') === 'game') $('resume').click();
