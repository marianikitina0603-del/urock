import { plan, sectors, tasks, tasksById, tutorial } from './tasks.js';
import { diagram } from './geometry.js?v=2';
import { matches } from './math.js';

const key = 'median-portal:v1';
const locationKey = `${key}:location`;
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const warning = document.querySelector('#storage-warning');
const nav = document.querySelector('#nav');
const main = tasks.filter(task => !task.isReserve);
const reserve = tasks.filter(task => task.isReserve);
const demo = { id: 'tutorial', diagramSpec: { kind: 'demo' } };
const complete = ['solved', 'solved_with_hints', 'reviewed'];
const labels = {
  not_started: 'Не начата', in_progress: 'В работе', solved: 'Самостоятельно',
  solved_with_hints: 'С подсказками', reviewed: 'Разобрана',
};
const scannerPaths = {
  triangles: [
    { label: 'Первая пара треугольников', options: ['ABM и DBM', 'ABM и DCM', 'ABM и ACM'], answer: 'ABM и DCM', feedback: 'При центральной симметрии A переходит в D, а B — в C.' },
    { label: 'Вторая пара треугольников', options: ['ACM и DBM', 'ACM и DCM', 'ACM и ABM'], answer: 'ACM и DBM', feedback: 'При центральной симметрии C переходит в B.' },
    { label: 'Признак равенства', options: ['По двум углам', 'По трём сторонам', 'По двум сторонам и вертикальному углу между ними'], answer: 'По двум сторонам и вертикальному углу между ними', feedback: 'Есть две пары равных сторон и вертикальные углы при M.' },
    { label: 'Признак параллельности', options: ['Равны накрест лежащие углы', 'Равны вертикальные углы при M', 'Равны диагонали'], answer: 'Равны накрест лежащие углы', feedback: 'Для параллельности сравните углы при разных вершинах.' },
  ],
  parallelogram: [
    { label: 'Признак параллелограмма', options: ['Диагонали равны', 'Диагонали перпендикулярны', 'Диагонали делятся пополам в M'], answer: 'Диагонали делятся пополам в M', feedback: 'BC и AD имеют общую середину M.' },
    { label: 'Свойство сторон', options: ['Противоположные стороны равны и параллельны', 'Все стороны равны', 'Соседние стороны перпендикулярны'], answer: 'Противоположные стороны равны и параллельны', feedback: 'Сопоставьте только противоположные стороны ABDC.' },
  ],
};

const fresh = () => ({ status: 'not_started', answers: {}, proof: [], choices: {}, attempts: 0, hints: [],
  solutionSeen: false, written: false, build: 0, view: 0, side: 1, target: '', tool: '', auxiliary: '',
  radii: false, drawingInputs: {}, route: '', routeChoices: {}, scan: false, rangeFeedback: false, errors: [] });
const blank = () => ({ screen: 'intro', tutorial: 0, started: false, lessonSeen: false,
  current: 'M01', entries: {}, repetitions: {}, teacherReserve: false, resetId: '' });
const maxBuild = task => task.interactionType === 'reverse' ? 5 : 3;
let storageReady = true;
let observedSave;
let state;
let feedback = null;
let dialogOpener;
let dialogDirty = false;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function showWarning(message) {
  warning.hidden = false;
  warning.textContent = message;
}

function sanitizeEntry(source, task) {
  if (!isRecord(source)) throw new TypeError('invalid task state');
  const entry = fresh();
  for (const prop of ['solutionSeen', 'written', 'radii', 'scan', 'rangeFeedback']) entry[prop] = source[prop] === true;
  for (const prop of ['build', 'attempts', 'view']) {
    if (Number.isSafeInteger(source[prop]) && source[prop] >= 0) entry[prop] = Math.min(source[prop], {
      build: maxBuild(task), view: 1, attempts: Number.MAX_SAFE_INTEGER,
    }[prop]);
  }
  entry.side = source.side === -1 ? -1 : 1;
  for (const [prop, options] of Object.entries({
    target: ['M', 'D', 'B', 'C'], tool: ['extend'], auxiliary: ['height', 'bisector'],
    route: Object.keys(scannerPaths), status: Object.keys(labels),
  })) if (options.includes(source[prop])) entry[prop] = source[prop];
  if (isRecord(source.drawingInputs)) {
    for (const name of ['base', 'radius-a', 'radius-d']) {
      if (/^(7|8|11|16|18)$/.test(source.drawingInputs[name] ?? '')) entry.drawingInputs[name] = source.drawingInputs[name];
    }
  }
  if (Array.isArray(source.hints)) entry.hints = [0, 1].filter(index => source.hints.includes(index));
  if (Array.isArray(source.errors)) entry.errors = source.errors.filter(item => typeof item === 'string').slice(-5).map(item => item.slice(0, 240));
  if (isRecord(source.answers)) {
    task.fields.forEach((field, index) => {
      const value = source.answers[index];
      if (typeof value === 'string') entry.answers[index] = value.slice(0, 120);
      if (field.type === 'set' && Array.isArray(value)) entry.answers[index] = value
        .filter(item => typeof item === 'string' && field.options.includes(item)).slice(0, field.options.length);
    });
  }
  if (isRecord(source.choices)) {
    task.proofSteps.forEach((step, index) => {
      if (step.options.includes(source.choices[index])) entry.choices[index] = source.choices[index];
    });
  }
  if (Array.isArray(source.proof)) {
    for (const [index, step] of task.proofSteps.entries()) {
      if (source.proof[index] !== step.answer) break;
      entry.proof.push(step.answer);
    }
  }
  if (entry.route && isRecord(source.routeChoices)) {
    scannerPaths[entry.route].forEach((step, index) => {
      if (step.options.includes(source.routeChoices[index])) entry.routeChoices[index] = source.routeChoices[index];
    });
  }
  if (entry.status === 'reviewed') entry.solutionSeen = true;
  if (complete.slice(0, 2).includes(entry.status) && (!allFieldsCorrect(task, entry) || entry.proof.length !== task.proofSteps.length ||
      task.id === 'M02' && !routeCorrect(entry))) entry.status = 'in_progress';
  return entry;
}

function readSave() {
  try {
    return localStorage.getItem(key);
  } catch {
    storageReady = false;
    showWarning('Хранилище недоступно. Игра продолжится, а после закрытия страницы прогресс сбросится.');
    return null;
  }
}

function applyLocation(destination, source) {
  if (Number.isInteger(source?.tutorial)) destination.tutorial = Math.max(0, Math.min(tutorial.length - 1, source.tutorial));
  if (Object.hasOwn(tasksById, source?.current)) destination.current = source.current;
  if (['intro', 'tutorial', 'map', 'task', 'reserve', 'results'].includes(source?.screen)) destination.screen = source.screen;
}

function restore(raw) {
  if (raw === null) return blank();
  try {
    const source = JSON.parse(raw);
    if (!isRecord(source) || !isRecord(source.entries)) throw new TypeError('invalid save');
    const result = blank();
    result.resetId = typeof source.resetId === 'string' ? source.resetId : '';
    result.started = source.started === true;
    result.lessonSeen = source.lessonSeen === true;
    result.teacherReserve = source.teacherReserve === true;
    applyLocation(result, source);
    for (const [id, task] of Object.entries(tasksById)) {
      if (Object.hasOwn(source.entries, id)) result.entries[id] = sanitizeEntry(source.entries[id], task);
      if (isRecord(source.repetitions) && Object.hasOwn(source.repetitions, id) && complete.includes(result.entries[id]?.status)) {
        result.repetitions[id] = sanitizeEntry(source.repetitions[id], task);
      }
    }
    return result;
  } catch {
    showWarning('Сохранение повреждено. Можно начать игру заново.');
    return blank();
  }
}

function restoreLocation() {
  if (state.started) {
    try {
      const location = JSON.parse(sessionStorage.getItem(locationKey));
      if (location?.resetId === state.resetId) applyLocation(state, location);
    } catch {
      // The shared save still includes the last screen.
    }
  }
  if (state.screen === 'task' && (!entryNow() || !canOpen(taskNow()))) state.screen = 'map';
}

function save() {
  if (!storageReady) return;
  const raw = JSON.stringify(state);
  try {
    localStorage.setItem(key, raw);
    observedSave = raw;
  } catch {
    storageReady = false;
    showWarning('Сохранить прогресс в этом браузере сейчас нельзя. Игра продолжится в открытой вкладке.');
    return;
  }
  try {
    const { screen, tutorial, current, resetId } = state;
    sessionStorage.setItem(locationKey, JSON.stringify({ screen, tutorial, current, resetId }));
  } catch {
    // The shared progress has already been saved.
  }
}

const sharedFields = ['started', 'lessonSeen', 'teacherReserve', 'entries', 'repetitions'];

function refreshProgress() {
  if (!storageReady) return;
  const raw = readSave();
  if (!storageReady || raw === observedSave) return;
  observedSave = raw;
  const latest = restore(raw);
  if (raw === null || latest.resetId !== state.resetId) {
    state = latest;
    feedback = null;
    dialogDirty = false;
    if (dialog.open) dialog.close();
    render(true);
    return;
  }

  const sharedChanged = sharedFields.some(name => JSON.stringify(state[name]) !== JSON.stringify(latest[name]));
  if (!sharedChanged) return;
  const onTask = state.screen === 'task';
  const previousEntry = onTask ? JSON.stringify(entryNow()) : null;
  for (const name of sharedFields) state[name] = latest[name];

  if (onTask && (!entryNow() || !canOpen(taskNow()))) {
    state.screen = 'map';
    feedback = null;
    if (dialog.open) dialog.close();
    render(true);
  } else if (onTask && JSON.stringify(entryNow()) !== previousEntry) {
    feedback = { message: 'Эта задача обновилась в другой вкладке.', kind: 'notice' };
    if (dialog.open) dialog.close();
    render();
  } else if (!onTask) {
    if (dialog.open) dialogDirty = true;
    else render();
  }
}

function withProgress(action) {
  const update = () => {
    refreshProgress();
    action();
  };
  if (storageReady && navigator.locks) navigator.locks.request(key, update);
  else update();
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const taskNow = () => tasksById[state.current];
const entryNow = () => state.repetitions[state.current] || state.entries[state.current];
const original = (task, s = state) => s.entries[task.id]?.status ?? 'not_started';
const finished = (task, s = state) => complete.includes(original(task, s));
const mainCount = () => main.filter(task => finished(task)).length;
const reserveCount = () => reserve.filter(task => finished(task)).length;
const stageDone = (stage, s = state) => main.filter(task => task.stage === stage).every(task => finished(task, s));

function canOpen(task, s = state) {
  if (task.isReserve) return s.teacherReserve || stageDone(task.stage, s);
  const position = main.indexOf(task);
  return main.slice(0, position).every(previous => finished(previous, s));
}

function go(screen) {
  state.screen = screen;
  feedback = null;
  save();
  render(true);
}

function openTask(id, repeat = false) {
  const task = tasksById[id];
  if (!task || !canOpen(task)) return;
  state.current = id;
  state.entries[id] ??= fresh();
  if (repeat && finished(task)) state.repetitions[id] = fresh();
  const entry = entryNow();
  if (entry.status === 'not_started') entry.status = 'in_progress';
  go('task');
}

const button = (label, action, attrs = '', cls = 'button') =>
  `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const status = value => `<span class="status status-${value}">${labels[value]}</span>`;
const backMap = () => button('← К карте', 'map', '', 'quiet');
const sectionHead = (kicker, title, lead = '') =>
  `<div class="section-head"><p class="eyebrow">${kicker}</p><h1 tabindex="-1">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;
const meter = (value, max) => `<progress value="${value}" max="${max}" aria-label="Прогресс"></progress>`;

function svgDrawing(task, options, title) {
  const frame = diagram(task, options);
  return { ...frame, html: `<svg id="figure" viewBox="0 0 420 ${frame.height}" role="img" aria-label="${escape(title)}"
    class="${options.target ? 'placement' : ''}">${frame.markup}</svg>` };
}

function intro() {
  const figure = svgDrawing(demo, { build: 3, view: 0, side: 1, tutorial: 5 }, 'Треугольники ABC и ABD по разные стороны портала');
  return `<div class="hero">
    <section class="hero-copy">
      <p class="eyebrow"><span class="signal"></span> Станция пространственных переходов</p>
      <h1 tabindex="-1">По ту сторону<br><em>медианы</em></h1>
      <p class="lead">Откройте второй треугольник, исследуйте его связи и решите задачи на доказательство и вычисление.</p>
      <div class="intro-meta"><span>${plan.grade} класс</span><span>Геометрия</span><span>${plan.duration} минут</span></div>
      <div class="actions">${button(state.started ? 'Продолжить' : 'Войти на станцию', state.started ? 'resume' : 'start', '', 'button primary')}</div>
    </section>
    <div class="hero-figure" aria-hidden="true">
      <div class="hero-orbit"></div><div class="hero-orbit"></div><div class="hero-orbit"></div>
      <span class="reticle r1">+</span><span class="reticle r2">+</span><span class="reticle r3">+</span>
      ${figure.html}
      <div class="hero-caption"><span class="world-blue"><i></i>Мир ABC</span><span class="world-gold"><i></i>Портал M</span><span class="world-violet"><i></i>Мир ABD</span></div>
    </div>
  </div>`;
}

function tutorialScreen() {
  const i = state.tutorial;
  const figure = svgDrawing(demo, { build: 0, view: 0, side: 1, tutorial: i }, 'Пошаговое построение треугольника ABD');
  return `${sectionHead('Инструктаж', 'Как открыть второй мир', 'Продлим медиану, чтобы собрать две стороны и удвоенную медиану в одном треугольнике.')}
    <div class="work-grid"><div class="instrument">${legend()}${figure.html}</div>
    <section class="panel tutorial-panel"><p class="eyebrow">Шаг ${i + 1} из ${tutorial.length}</p>
      ${meter(i + 1, tutorial.length)}<p class="tutorial-text">${tutorial[i]}</p>
      ${i === 6 ? '<p class="muted">У медианы в общем случае нет свойств высоты, биссектрисы или оси симметрии.</p>' : ''}
      <div class="actions">${button('Назад', 'tutorial-prev', i === 0 ? 'disabled' : '')}
      ${button(i === 6 ? 'К карте станции' : 'Дальше', 'tutorial-next', '', 'button primary')}</div>
      ${i < 6 ? button('Завершить инструктаж', 'tutorial-finish', '', 'quiet') : ''}
    </section></div>`;
}

function taskTile(task) {
  const available = canOpen(task);
  return `<button type="button" class="task-tile" data-action="task" data-id="${task.id}" ${available ? '' : 'disabled'}>
    <span><strong>${task.title}</strong><small>${task.minutes} мин · ${['базовая', 'повышенная', 'углублённая'][task.difficulty - 1]}</small></span>
    ${available ? status(original(task)) : '<span class="status">Закрыта</span>'}</button>`;
}

function mapScreen() {
  return `${sectionHead('Карта станции', 'Выберите сектор', 'Завершите задачи сектора, чтобы открыть следующий. Разобранные задачи тоже открывают путь.')}
    <div class="map-progress panel"><div><strong>Основной маршрут</strong><span>${mainCount()} из 10 завершено</span></div>${meter(mainCount(), 10)}</div>
    <div class="sector-grid">${sectors.map((sector, i) => {
      const list = main.filter(task => task.stage === i);
      return `<section class="sector panel sector-${i}">
        <div class="sector-head"><span class="sector-icon" aria-hidden="true">${sector.icon}</span>
          <div><h2>${sector.title}</h2><p>${sector.label} · ${sector.minutes} мин</p></div></div>
        <div class="tiles">${list.map(taskTile).join('')}</div>
      </section>`;
    }).join('')}</div>
    <section class="map-footer panel"><div><h2>Резервная лаборатория</h2><p>Пять дополнительных задач · ${reserveCount()} из 5 завершено</p></div>
    ${button('Открыть резерв', 'reserve')}</section>
    <div class="actions footer-actions">${button('Повторить инструктаж', 'tutorial', '', 'quiet')}${button('Сбросить игру', 'reset', '', 'quiet')}</div>`;
}

function reserveScreen() {
  return `${backMap()}${sectionHead('Резервная лаборатория', 'Дополнительные задачи', 'Резерв открывается после тематических секторов. Преподаватель может открыть его сразу.')}
    <div class="panel reserve-panel"><div class="map-progress"><div><strong>Резерв</strong><span>${reserveCount()} из 5 завершено</span></div>
      ${meter(reserveCount(), 5)}</div><div class="tiles">${reserve.map(taskTile).join('')}</div>
      ${state.teacherReserve ? '' : button('Открыть весь резерв', 'teacher-reserve')}</div>`;
}

function legend(showSecond = true) {
  return `<div class="legend"><span class="world-blue"><i></i>Исходный ABC</span>
    <span class="world-gold"><i></i>Медиана</span>${showSecond ? '<span class="world-violet"><i></i>Вспомогательный ABD</span>' : ''}</div>`;
}

function diagramOptions(task, entry) {
  const reviewed = entry.status === 'reviewed' && entry.solutionSeen;
  return { ...entry, build: task.id === 'M02' || task.id === 'M07' ? 3 : entry.build,
    scan: entry.scan || reviewed };
}

const select = (name, options, value, disabled = false) =>
  `<select name="${name}" ${disabled ? 'disabled' : ''}><option value="">Выберите…</option>${options.map(option =>
    `<option value="${escape(option)}" ${option === value ? 'selected' : ''}>${escape(option)}</option>`).join('')}</select>`;

function alternatives(target) {
  const options = target === 'D'
    ? [['Равный отрезок за M на луче AM', 'D'], ['Равный отрезок от M к A', 'wrong']]
    : target === 'C'
      ? [['За M на луче BM, MC = BM', 'C'], ['Со стороны B от M', 'wrong']]
      : target === 'B'
        ? [['Пересечение дуг над AD', 'B'], ['Пересечение дуг под AD', 'Bmirror'], ['Точка на AD', 'wrong']]
        : [['Середина отрезка', 'M'], ['Конец отрезка', 'wrong']];
  if (!target) return '';
  return `<div class="alternatives"><p>${{ M: 'Коснитесь области середины.', D: 'Коснитесь луча за M на расстоянии AM от M.',
    C: 'Укажите точку за M на расстоянии BM от M.', B: 'Укажите одно из двух пересечений дуг.' }[target]}</p>
    <details><summary>Построение с клавиатуры</summary>
      <div class="actions">${options.map(([label, point]) => button(label, 'keyboard-place', `data-point="${point}"`)).join('')}</div>
    </details></div>`;
}

function constructionControls(task, entry) {
  const { build, target, tool, auxiliary, radii, view } = entry;
  let markup = '';
  if (task.interactionType === 'reveal') {
    markup = build < 3 ? button('Открыть вспомогательный треугольник', 'reveal', '', 'button primary')
      : '<p class="success">Портал открыт · ABD доступен</p>';
  }
  if (task.interactionType === 'double' || task.id === 'M07' || task.id === 'M10') {
    const modes = task.id === 'M07' ? ['H внутри BC', 'H вне BC'] :
      task.id === 'M10' ? ['а) Общая схема', 'б) ∠BAM = 36°'] : ['Конструкция 1', 'Конструкция 2'];
    markup += `<div class="segment-tabs">${modes.map((mode, i) => button(mode, 'view', `data-view="${i}" aria-pressed="${view === i}"`)).join('')}</div>`;
    if (task.id === 'M07') markup += '<p class="muted">Пунктир — высота AH. Координата H может выходить за границы отрезка BC.</p>';
  }
  if (task.interactionType === 'explore') {
    markup += `<div class="actions compact">${[['Продлить отрезок', 'extend'], ['Высота', 'height'], ['Биссектриса', 'bisector']]
      .map(([label, type]) => button(label, 'tool', `data-tool="${type}" aria-pressed="${tool === type || auxiliary === type}"`)).join('')}</div>`;
  }
  if (task.interactionType === 'build' || task.interactionType === 'explore' && tool === 'extend') {
    if (task.id === 'M01' && build === 0) {
      markup += button('BC · отметить середину', 'target', 'data-point="M"', 'button primary');
    } else if (build < 2) {
      markup += button('Луч AM · отложить отрезок за M', 'target', 'data-point="D"', 'button primary');
    } else if (build === 2) {
      markup += button('Соединить D с B и C', 'connect', '', 'button primary');
    } else {
      markup += '<p class="success">Портал стабилен · построение выполнено</p>';
    }
  }
  if (task.interactionType === 'reverse') {
    if (!build) markup += `<label class="field">Длина AD${select('base', ['8', '11', '16', '18'], entry.drawingInputs.base)}</label>
      ${button('Построить AD', 'reverse-base', '', 'button primary')}`;
    else if (build === 1 && !radii) {
      markup += `<div class="field-grid"><label class="field">Радиус из A${select('radius-a', ['7', '8', '11'], entry.drawingInputs['radius-a'])}</label>
        <label class="field">Радиус из D${select('radius-d', ['7', '8', '11'], entry.drawingInputs['radius-d'])}</label></div>${button('Провести дуги', 'radii', '', 'button primary')}`;
    } else if (build === 1) markup += button('Выбрать пересечение дуг · B', 'target', 'data-point="B"', 'button primary');
    else if (build === 2) markup += button('AD · отметить середину', 'target', 'data-point="M"', 'button primary');
    else if (build === 3) markup += button('Луч BM · отразить B', 'target', 'data-point="C"', 'button primary');
    else if (build === 4) markup += button('Соединить A и B с C', 'connect', '', 'button primary');
    else markup += '<p class="success">Исходный треугольник восстановлен</p>';
  }
  if (target) markup += alternatives(target);
  const reset = (['build', 'reverse', 'explore', 'reveal'].includes(task.interactionType) && (build || target || tool || auxiliary));
  if (reset) markup += button('Сбросить построение', 'reset-drawing', '', 'quiet small');
  return markup;
}

function renderField(field, index, entry, locked, useNumberLine) {
  const value = entry.answers[index];
  if (field.type === 'choice') return `<label class="field">${escape(field.label)}${select(`answer-${index}`, field.options, value, locked)}</label>`;
  if (field.type === 'set') {
    const layout = useNumberLine ? 'number-line' : 'pill-grid';
    const mark = useNumberLine ? 'number-line-mark' : 'pill';
    return `<fieldset class="field options"><legend>${escape(field.label)}</legend>
      <div class="${layout}" ${useNumberLine ? `style="--mark-count: ${field.options.length}"` : ''}>
      ${field.options.map((option, j) => `<label class="${mark}"><input type="checkbox" name="answer-${index}-${j}" value="${escape(option)}" data-set="${index}"
      ${Array.isArray(value) && value.includes(option) ? 'checked' : ''} ${locked ? 'disabled' : ''}><span>${escape(option)}</span></label>`).join('')}
      </div></fieldset>`;
  }
  const format = field.type === 'radical' ? 'Точный ответ с √ или sqrt(…)'
    : field.type === 'inequality' ? 'Вводите знаки < между числами' : '';
  return `<label class="field">${escape(field.label)}<input name="answer-${index}" type="text"
    ${field.type === 'number' || field.type === 'angle' ? 'inputmode="decimal"' : ''} maxlength="120" autocomplete="off"
    value="${escape(value)}" ${locked ? 'readonly' : ''}>${format ? `<small>${escape(format)}</small>` : ''}</label>`;
}

function scanner(task, entry, locked) {
  if (task.id !== 'M02') return '';
  const choices = { triangles: 'Через равенство треугольников', parallelogram: 'Через параллелограмм' };
  return `<fieldset class="proof"><legend>Обоснование связей</legend>
    <div class="segment-tabs">${Object.entries(choices).map(([route, name]) =>
      button(name, 'route', `data-route="${route}" aria-pressed="${entry.route === route}" ${locked ? 'disabled' : ''}`)).join('')}</div>
    ${(scannerPaths[entry.route] ?? []).map((step, i) =>
      `<label class="field">${step.label}${select(`route-${i}`, step.options, entry.routeChoices[i], locked)}</label>`).join('')}
    </fieldset>`;
}

function buildRequired(task, entry) {
  return ['build', 'explore', 'reverse', 'reveal'].includes(task.interactionType) && entry.build < maxBuild(task);
}

function proofPanel(task, entry, locked, blocked) {
  if (!task.proofSteps.length) return '';
  if (entry.status === 'reviewed') return '<p class="muted">Разбор доступен в карточке решения.</p>';
  const i = entry.proof.length;
  const step = task.proofSteps[i];
  return `<fieldset class="proof"><legend>Логические шаги · ${i} из ${task.proofSteps.length}</legend>
    ${entry.proof.map(answer => `<p class="proof-done"><span aria-hidden="true">✓</span> ${escape(answer)}</p>`).join('')}
    ${step && blocked && !locked ? '<p class="muted">Сначала завершите построение на чертеже.</p>' : ''}
    ${step && !locked && !blocked ? `<label class="field">${step.label}${select(`proof-${i}`, step.options, entry.choices[i])}</label>
      ${button('Проверить шаг', 'proof-check')}` : ''}
    </fieldset>`;
}

function solutionMarkup(task) {
  return `<section class="solution"><h2>Разбор задачи</h2>${task.solution.map(line => `<p>${escape(line)}</p>`).join('')}</section>`;
}

function feedbackMarkup(entry) {
  const message = feedback?.message ?? (entry.status === 'reviewed' ? 'Задача разобрана.' :
    complete.includes(entry.status) ? 'Проверяемые ответы и шаги приняты.' : '');
  return `<p id="feedback" class="feedback ${feedback?.kind ?? ''}" tabindex="-1" role="status">${escape(message)}</p>`;
}

function taskScreen() {
  const task = taskNow(), entry = entryNow();
  const locked = complete.includes(entry.status);
  const blocked = buildRequired(task, entry);
  const proofBlocked = entry.proof.length < task.proofSteps.length;
  const options = diagramOptions(task, entry);
  const figure = svgDrawing(task, options, task.diagramSpec.kind === 'scale'
    ? 'Сравнение длин отрезков' : 'Геометрический чертёж к заданию');
  const next = task.isReserve ? reserve[reserve.indexOf(task) + 1] : main[main.indexOf(task) + 1];
  return `<div class="task-heading">${backMap()}
    ${sectionHead(task.isReserve ? 'Резервная лаборатория' : sectors[task.stage].title, task.title)}
    <div class="task-meta">${status(entry.status)}<span>${task.minutes} мин</span>
      <span>${entry.hints.length} из 2 подсказок</span>${state.repetitions[task.id] ? '<span>Повтор</span>' : ''}</div></div>
    <div class="work-grid">
      <div class="task-left">
        <section class="panel statement"><h2>Задание</h2>${task.statement.map(line => `<p>${escape(line)}</p>`).join('')}</section>
        <section class="instrument"><div class="instrument-head"><h2>${task.diagramSpec.kind === 'scale' ? 'Детектор аномалий' : 'Чертёж'}</h2><span aria-hidden="true">⌖</span></div>
        ${task.diagramSpec.kind === 'scale' ? '' : legend(options.build >= (task.interactionType === 'reverse' ? 5 : 2))}${figure.html}
        <div class="tools">${feedback?.inDrawing ? feedbackMarkup(entry) : ''}${constructionControls(task, entry)}</div></section>
      </div>
      <section class="panel terminal">
        <h2>${task.id === 'M07' ? 'Вывод формулы' : 'Терминал проверки'}</h2>
        ${scanner(task, entry, locked)}
        ${proofPanel(task, entry, locked, blocked)}
        ${task.fields.length ? `<div class="field-grid answer-fields">${task.fields.map((field, i) => renderField(field, i, entry, locked, task.id === 'M05')).join('')}</div>` : ''}
        ${task.written ? `<label class="written"><input type="checkbox" name="written" ${entry.written ? 'checked' : ''}>
          <span>${task.id === 'M07' ? 'Вывод записан в тетради' : 'Доказательство записано в тетради'}<small>Тетрадь проверяет преподаватель</small></span></label>` : ''}
        ${feedback?.inDrawing ? '' : feedbackMarkup(entry)}
        <div class="actions">
          ${locked ? '' : button('Проверить', 'check', '', 'button primary')}
          ${locked ? '' : button('Подсказки', 'hint')}
          ${locked ? '' : button('Разобрать задачу', 'review', '', 'quiet')}
          ${locked && !entry.solutionSeen ? button('Открыть решение', 'review') : ''}
        </div>
        ${!locked && (blocked || proofBlocked) ? '<p class="muted small">Для зачёта выполните построение и проверяемые шаги, предусмотренные в задаче.</p>' : ''}
        ${entry.solutionSeen ? solutionMarkup(task) : ''}
        ${locked ? `<div class="actions next-actions">
          ${next && canOpen(next) ? button('Дальше →', 'task', `data-id="${next.id}"`, 'button primary') :
            button(task.isReserve ? 'К резерву' : 'Итоги маршрута', task.isReserve ? 'reserve' : 'results', '', 'button primary')}
          ${button('Повторить', 'repeat', `data-id="${task.id}"`)}
        </div>` : ''}
      </section>
    </div>`;
}

const skills = [
  ['Построение', ['M01']], ['Перенос связей', ['M02', 'M03', 'M04']], ['Неравенство', ['M05']],
  ['Площади', ['M03', 'M06', 'M09']], ['Формула', ['M07', 'M08']], ['Задачи в стиле ЕГЭ', ['M09', 'M10']],
];

function resultsScreen() {
  const groups = complete.map(value => main.filter(task => original(task) === value).length);
  const written = tasks.filter(task => state.entries[task.id]?.written || state.repetitions[task.id]?.written);
  const logical = tasks.filter(task => [state.entries[task.id], state.repetitions[task.id]].some(entry => {
    if (!entry) return false;
    if (task.id === 'M02') return complete.slice(0, 2).includes(entry.status) && routeCorrect(entry);
    return task.proofSteps.length > 0 && task.proofSteps.length === entry.proof.length;
  }));
  const trouble = [...main].reverse().find(task => state.entries[task.id]?.errors.length);
  return `${backMap()}${sectionHead('Журнал станции', 'Итоги маршрута')}
    <div class="stats-grid">${[[`${mainCount()}/10`, 'Основные завершены'], [groups[0], 'Самостоятельно'],
      [groups[1], 'С подсказками'], [groups[2], 'Разобрано'], [`${reserveCount()}/5`, 'Резерв завершён'],
      [written.length, 'Работы для проверки']].map(([value, name]) =>
      `<div class="panel stat"><strong>${value}</strong><span>${name}</span></div>`).join('')}</div>
    <div class="sector-grid results-lower">
      <section class="panel"><h2>Приёмы</h2><ul class="skill-list">${skills.map(([label, ids]) => {
        const solved = ids.filter(id => ['solved', 'solved_with_hints'].includes(original(tasksById[id]))).length;
        return `<li><span>${label}</span><span>${solved}/${ids.length} решено</span>${meter(solved, ids.length)}</li>`;
      }).join('')}</ul></section>
      <section class="panel"><h2>Доказательства</h2>
        <p>Логические шаги проверены: ${logical.length ? logical.map(task => `${task.id} «${task.title}»`).join(', ') : 'пока нет'}.</p>
        <p>Письменное доказательство или вывод требует проверки: ${written.length ? written.map(task => `${task.id} «${task.title}»`).join(', ') : 'нет отмеченных работ'}.</p>
        <h2>На что обратить внимание</h2><p>${trouble ? `«${trouble.title}». ${escape(state.entries[trouble.id].errors.at(-1))}` :
          mainCount() === 10 ? 'Попробуйте восстановить исходный треугольник по двум сторонам и медиане в резервной лаборатории.' :
            'Продолжите основной маршрут. Здесь появится рекомендация по вашим ответам.'}</p>
      </section>
    </div>
    <section class="panel result-tasks"><h2>Основные задачи</h2>${resultRows(main)}
      <h2>Резервные задачи</h2>${resultRows(reserve)}</section>`;
}

function resultRows(list) {
  return list.map(task => `<div class="result-row"><span><strong>${task.id}</strong> ${task.title}</span>
    ${status(original(task))}${state.repetitions[task.id] ? `<span class="repeat-status">Повтор · ${labels[state.repetitions[task.id].status]}</span>` : ''}
    ${canOpen(task) ? button(finished(task) ? 'Повторить' : 'Открыть', finished(task) ? 'repeat' : 'task', `data-id="${task.id}"`, 'quiet') : ''}
    </div>`).join('');
}

function findAction(dataset) {
  return [...document.querySelectorAll('[data-action]')].find(item => !item.disabled && !item.closest('[hidden]') &&
    Object.entries(dataset).every(([key, value]) => item.dataset[key] === value));
}

function render(focusHeading = false, focusFeedback = false) {
  const focused = document.activeElement;
  const name = focused?.name;
  const active = focused?.dataset?.action && app.contains(focused) ? { ...focused.dataset } : null;
  const wasInTools = focused?.closest('.tools');
  const wasInTerminal = focused?.closest('.terminal');
  const keyboardOpen = app.querySelector('.alternatives details')?.open;
  nav.hidden = !state.started || state.screen === 'intro';
  const screens = { intro, tutorial: tutorialScreen, map: mapScreen, task: taskScreen, reserve: reserveScreen, results: resultsScreen };
  app.innerHTML = screens[state.screen]();
  if (keyboardOpen && !focusHeading) {
    const details = app.querySelector('.alternatives details');
    if (details) details.open = true;
  }
  if (focusHeading) {
    window.scrollTo(0, 0);
    app.querySelector('h1')?.focus({ preventScroll: true });
  } else if (focusFeedback) {
    app.querySelector('#feedback')?.focus({ preventScroll: true });
    return;
  } else {
    const same = active ? findAction(active) : name ? app.querySelector(`[name="${CSS.escape(name)}"]:not(:disabled)`) : null;
    if (same) {
      same.focus({ preventScroll: true });
    } else if (wasInTools || wasInTerminal) {
      const nextTool = wasInTools && app.querySelector('.tools .primary:not(:disabled), .tools select:not(:disabled)');
      const nextAnswer = app.querySelector('.terminal input:not(:disabled):not([readonly]), .terminal select:not(:disabled), .terminal button:not(:disabled)');
      (nextTool || nextAnswer || app.querySelector('h1'))?.focus();
    }
  }
}

function announce(message, kind = 'notice', remember = false, inDrawing = false) {
  feedback = { message, kind, inDrawing };
  if (remember) {
    const entry = entryNow();
    entry.errors = [...entry.errors, message].slice(-5);
  }
  save();
  render(false, true);
}

function allFieldsCorrect(task, entry) {
  return task.fields.every((field, i) => matches(field, entry.answers[i]));
}

function routeCorrect(entry) {
  return scannerPaths[entry.route]?.every((step, i) => entry.routeChoices[i] === step.answer) === true;
}

function checkAnswer() {
  const task = taskNow(), entry = entryNow();
  if (complete.includes(entry.status)) return;
  if (buildRequired(task, entry)) return announce('Сначала завершите построение на чертеже.');
  if (entry.proof.length !== task.proofSteps.length) return announce('Сначала проверьте все логические шаги.');
  if (task.id === 'M02' && !routeCorrect(entry)) {
    if (!entry.route) return announce('Выберите способ обоснования связей.');
    const incorrect = scannerPaths[entry.route].findIndex((step, i) => entry.routeChoices[i] !== step.answer);
    if (!entry.routeChoices[incorrect]) return announce('Заполните все шаги выбранного обоснования.');
    entry.attempts++;
    return announce(scannerPaths[entry.route][incorrect].feedback, 'error', true);
  }
  for (const [i, field] of task.fields.entries()) {
    if (!matches(field, entry.answers[i])) {
      if (task.id === 'M05' && i < 4) entry.rangeFeedback = true;
      if (entry.answers[i] === undefined || entry.answers[i] === '') return announce(`Заполните поле «${field.label}».`);
      entry.attempts++;
      return announce(field.feedback, 'error', true);
    }
  }
  entry.attempts++;
  entry.scan = true;
  entry.status = entry.hints.length ? 'solved_with_hints' : 'solved';
  announce(task.id === 'M07' ? 'Вывод принят. Формулы открыты в справочнике.' : 'Задание выполнено.', 'success');
}

function checkStep() {
  const task = taskNow(), entry = entryNow(), index = entry.proof.length;
  const step = task.proofSteps[index];
  if (!step || complete.includes(entry.status) || buildRequired(task, entry)) return;
  if (!entry.choices[index]) return announce('Выберите обоснование текущего шага.');
  entry.attempts++;
  if (entry.choices[index] !== step.answer) return announce(step.feedback, 'error', true);
  entry.proof.push(step.answer);
  if (task.id === 'M07' && entry.proof.length === task.proofSteps.length) {
    entry.status = entry.hints.length ? 'solved_with_hints' : 'solved';
    return announce('Вывод принят. Запишите его в тетради. Формулы доступны в справочнике.', 'success');
  }
  announce('Шаг принят.', 'success');
}

function place(point) {
  const task = taskNow(), entry = entryNow(), target = entry.target;
  const errors = {
    M: 'Отметьте точку, которая делит выбранный отрезок пополам.',
    D: 'Точка D должна лежать на луче AM за M, причём MD = AM.',
    B: 'Вершина B должна лежать на обеих дугах.',
    C: 'После центральной симметрии C лежит за M на луче BM и MC = BM.',
  };
  if (!target) return;
  if (point !== target && !(target === 'B' && point === 'Bmirror')) return announce(errors[target], 'error', true, true);
  if (target === 'B') entry.side = point === 'Bmirror' ? -1 : 1;
  entry.build = target === 'M' ? task.interactionType === 'reverse' ? 3 : 1 : target === 'C' ? 4 : 2;
  entry.target = '';
  announce(`Точка ${target} построена.`, 'success', false, true);
}

function placeOnFigure(event) {
  const svg = event.target.closest('#figure.placement');
  if (!svg || state.screen !== 'task') return;
  const entry = entryNow();
  const matrix = svg.getScreenCTM();
  if (!matrix) return;
  const frame = diagram(taskNow(), diagramOptions(taskNow(), entry));
  const options = entry.target === 'B' ? ['B', 'Bmirror'] : [entry.target];
  const hit = options.find(point => {
    const [x, y] = frame.points[point];
    const screen = new DOMPoint(x, y).matrixTransform(matrix);
    return Math.hypot(event.clientX - screen.x, event.clientY - screen.y) <= 23;
  });
  place(hit);
}

function openDialog(title, body) {
  if (!dialog.open) dialogOpener = { ...document.activeElement?.dataset };
  document.querySelector('#dialog-body').innerHTML = `<h2 id="dialog-title">${title}</h2>${body}
    <div class="actions dialog-close">${button('Закрыть', 'close-dialog')}</div>`;
  if (!dialog.open) dialog.showModal();
}

function openHints() {
  const task = taskNow(), entry = entryNow();
  openDialog('Подсказки', task.hints.map((hint, i) => entry.hints.includes(i)
    ? `<p><strong>Подсказка ${i + 1}.</strong> ${escape(hint)}</p>`
    : `<div class="hint-action">${button(`Открыть подсказку ${i + 1}`, 'uncover-hint', `data-hint="${i}" ${i && !entry.hints.includes(0) ? 'disabled' : ''}`)}</div>`).join(''));
  dialog.querySelector('[data-action="uncover-hint"]:not(:disabled), [data-action="close-dialog"]')?.focus();
}

function reference() {
  const unlocked = finished(tasksById.M07);
  openDialog('Справочник станции', `<p>Если M — общая середина BC и AD, то ABDC — параллелограмм. В ABD стороны AB, BD = AC и AD = 2AM.</p>
    <p>Площади ABC и ABD равны. Для сторон x, y, z формула Герона даёт S = √(p(p − x)(p − y)(p − z)), где p = (x + y + z)/2.</p>
    ${unlocked ? '<div class="formulas"><p>mₐ = √(2b² + 2c² − a²)/2</p><p>a² = 2b² + 2c² − 4mₐ²</p><p class="muted">a = BC, b = AC, c = AB, mₐ = AM.</p></div>' :
      '<p class="muted">Формула медианы откроется после завершения вывода в терминале.</p>'}`);
}

function start() {
  state.started = true;
  go('tutorial');
}

function finishTutorial() {
  state.lessonSeen = true;
  go('map');
}

function setDrawing(change) {
  Object.assign(entryNow(), change);
  feedback = null;
  save();
  render();
}

function onAction(control) {
  const { action, id, point, view, tool, route, hint } = control.dataset;
  switch (action) {
    case 'start': return start();
    case 'resume': return go(state.lessonSeen ? 'map' : 'tutorial');
    case 'tutorial': return go('tutorial');
    case 'tutorial-next':
      if (state.tutorial === tutorial.length - 1) return finishTutorial();
      state.tutorial++;
      return go('tutorial');
    case 'tutorial-prev':
      state.tutorial = Math.max(0, state.tutorial - 1);
      return go('tutorial');
    case 'tutorial-finish': return finishTutorial();
    case 'map':
    case 'reserve':
    case 'results': return go(action);
    case 'reference': return reference();
    case 'teacher-reserve':
      state.teacherReserve = true;
      return go('reserve');
    case 'task': return openTask(id);
    case 'repeat': return openTask(id, true);
    case 'view': return setDrawing({ view: Number(view) });
    case 'route':
      if (entryNow().route !== route) setDrawing({ route, routeChoices: {} });
      return;
    case 'target': return setDrawing({ target: point });
    case 'keyboard-place': return place(point);
    case 'reveal': return setDrawing({ build: 3 });
    case 'connect': return setDrawing({ build: maxBuild(taskNow()), target: '' });
    case 'tool':
      return tool === 'extend' ? setDrawing({ tool, auxiliary: '' }) : setDrawing({ tool: '', auxiliary: entryNow().auxiliary === tool ? '' : tool, target: '' });
    case 'reset-drawing':
      return setDrawing({ build: 0, target: '', side: 1, tool: '', auxiliary: '', radii: false, drawingInputs: {} });
    case 'reverse-base':
      if (app.querySelector('[name="base"]').value !== String(taskNow().diagramSpec.length)) {
        return announce('Основание AD должно вдвое превышать длину медианы.', 'error', true, true);
      }
      return setDrawing({ build: 1 });
    case 'radii':
      if (app.querySelector('[name="radius-a"]').value !== String(taskNow().diagramSpec.u) ||
          app.querySelector('[name="radius-d"]').value !== String(taskNow().diagramSpec.v)) {
        return announce('Сопоставьте радиусы дуг с длинами AB и BD.', 'error', true, true);
      }
      return setDrawing({ radii: true, target: 'B' });
    case 'proof-check': return checkStep();
    case 'check': return checkAnswer();
    case 'hint': return openHints();
    case 'uncover-hint':
      if (!entryNow().hints.includes(Number(hint))) entryNow().hints.push(Number(hint));
      save();
      dialogDirty = true;
      return openHints();
    case 'review':
      if (complete.includes(entryNow().status)) {
        entryNow().solutionSeen = true;
        save();
        render();
        return;
      }
      return openDialog('Открыть полный разбор?', '<p>Задача получит статус «Разобрана» и откроет путь дальше.</p>' +
        button('Открыть разбор', 'confirm-review', '', 'button primary'));
    case 'confirm-review':
      dialog.close();
      entryNow().status = 'reviewed';
      entryNow().solutionSeen = true;
      entryNow().build = maxBuild(taskNow());
      entryNow().target = '';
      entryNow().tool = taskNow().interactionType === 'explore' ? 'extend' : '';
      entryNow().auxiliary = '';
      return announce('Задача разобрана.', 'success');
    case 'reset':
      return openDialog('Сбросить игру?', '<p>Прогресс, ответы и повторы на этом устройстве будут удалены.</p>' +
        button('Сбросить весь прогресс', 'confirm-reset', '', 'button danger'));
    case 'confirm-reset':
      dialog.close();
      state = blank();
      state.resetId = globalThis.crypto?.randomUUID?.() ?? String(Date.now());
      return go('intro');
    case 'close-dialog': return dialog.close();
  }
}

function captureInput({ name, value, checked, set }) {
  const entry = entryNow();
  if (!name) return;
  const index = Number(name.split('-')[1]);
  if (['base', 'radius-a', 'radius-d'].includes(name)) entry.drawingInputs[name] = value;
  else if (name === 'written') entry.written = checked;
  else if (complete.includes(entry.status)) return;
  else if (set !== undefined) {
    const values = entry.answers[index] ?? [];
    entry.answers[index] = checked ? [...new Set([...values, value])] : values.filter(item => item !== value);
  } else if (name.startsWith('answer-')) entry.answers[index] = value;
  else if (name.startsWith('proof-')) entry.choices[index] = value;
  else if (name.startsWith('route-')) entry.routeChoices[index] = value;
  else return;
  save();
}

dialog.addEventListener('close', () => {
  if (dialog.open) return;
  const opener = dialogOpener;
  dialogOpener = null;
  if (dialogDirty) {
    dialogDirty = false;
    render();
  }
  const focused = document.activeElement;
  if (opener?.action && (focused === document.body || dialog.contains(focused))) {
    (findAction(opener) || app.querySelector('h1'))?.focus({ preventScroll: true });
  }
});

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  const figure = event.target.closest('#figure.placement');
  if (control) {
    withProgress(() => {
      if (control.isConnected && !control.disabled) onAction(control);
    });
  } else if (figure) {
    withProgress(() => {
      if (figure.isConnected) placeOnFigure(event);
    });
  }
});
app.addEventListener('input', ({ target }) => {
  if (state.screen !== 'task' || !target.name) return;
  const entry = entryNow();
  const { name, value, checked, dataset: { set } } = target;
  withProgress(() => {
    if (state.screen !== 'task' || (!target.isConnected && entryNow() !== entry)) return;
    const control = target.isConnected ? target : app.querySelector(`[name="${CSS.escape(name)}"]`);
    if (!control || control.disabled || control.readOnly) return;
    captureInput({ name, value, checked, set });
    if (control !== target) {
      // Keep input sent while this task's drawing was being redrawn.
      if (control.type === 'checkbox') control.checked = checked;
      else control.value = value;
    }
  });
});
app.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input[type="text"]')) {
    withProgress(() => {
      if (event.target.isConnected) checkAnswer();
    });
  }
});
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) refreshProgress();
});
observedSave = readSave();
state = restore(observedSave);
restoreLocation();
render();
