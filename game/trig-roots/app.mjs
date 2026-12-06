import {
  angle, q, number, coefficient, parseAngle, compareAngles, formatAngle, formatInterval, formatFamilies, formatSet,
  onCircle, band, fullTurns, scaleAngle, shiftAngle, neg, div, trig, rootsIn, interval, readValue,
} from './math.mjs';
import {BANK, MODULES, errors} from './bank.mjs';
import {checkAngles, checkChoice, checkFamilies, checkInterval, parseAngles, parseFamilies, matches} from './check.mjs';
import {renderCircle, renderLine, pointerLine, pointerPhase, splitBands} from './visual.mjs';
import {customTask, fromLink, linkFor} from './teacher.mjs';
import {renderFormula} from './formula.mjs';

const $ = id => document.getElementById(id);
const node = (tag, content, className) => {
  const el = document.createElement(tag);
  if (content !== undefined) el.textContent = content;
  if (className) el.className = className;
  return el;
};
const formulaNode = (tag, content, className) => {
  const el = node(tag, undefined, className);
  renderFormula(el, content);
  return el;
};

const createButton = (text, action) => {
  const button = node('button', text);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
};
const storageKey = 'urock.trig-roots.progress.v1';
let progress = {};
try { progress = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch { /* Storage is optional. */ }
let disclosures = {};
try { disclosures = JSON.parse(sessionStorage.getItem(storageKey) || '{}') || {}; } catch { /* Optional. */ }
function disclose(level) {
  disclosures[state.task.id] = Math.max(level, disclosures[state.task.id] || 0);
  try { sessionStorage.setItem(storageKey, JSON.stringify(disclosures)); } catch { /* Optional. */ }
}

const state = {
  module: 0, index: 0, task: BANK[0][0], mode: 'practice', custom: null, display: null, demoStep: 0,
  x: angle(0), precision: 12, hints: 0, shown: false, attempted: false, failed: false,
  history: [], marked: undefined, arc: false, picked: [], errorKey: '', completed: false,
};

function record(property, code) {
  if (state.task.custom) return;
  const entry = progress[state.task.id] ||= {errors: {}};
  if (property === 'error') entry.errors[code] = (entry.errors[code] || 0) + 1;
  else entry[property] = true;
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch { /* Training remains available. */ }
}

function fieldLabel(title, input, className) {
  const label = node('label', undefined, className);
  label.append(title, input);
  if (className === 'inline') label.prepend(input);
  return label;
}

function input(id, type = 'text') {
  const entry = node('input');
  entry.id = id;
  entry.type = type;
  entry.setAttribute('autocomplete', 'off');
  if (type !== 'checkbox' && type !== 'radio') entry.spellcheck = false;
  return entry;
}

function checkBox(id, label) { return fieldLabel(' ' + label, input(id, 'checkbox'), 'inline'); }

function fieldset(title) {
  const el = node('fieldset');
  el.append(node('legend', title));
  return el;
}

function answerText(id, title, placeholder) {
  const field = node('textarea');
  field.id = id;
  field.rows = 3;
  field.placeholder = placeholder;
  field.spellcheck = false;
  return fieldLabel(title, field);
}

function intervalFields(title) {
  const group = fieldset(title);
  const fields = node('div', undefined, 'form-grid');
  fields.append(fieldLabel('Левая граница', input('bound-left')), fieldLabel('Правая граница', input('bound-right')),
    checkBox('bound-lc', 'Включить левую'), checkBox('bound-rc', 'Включить правую'));
  group.append(fields);
  return group;
}

function needsFamilies(task) {
  return task.kind === 'series' || (task.kind === 'selection' && !task.given && !task.transform);
}

function setTask(task, mode = 'practice') {
  Object.assign(state, {task, mode, x: task.lessonKind === 'value' ? task.anchor : angle(0), precision: 12,
    hints: 0, shown: false, attempted: false, failed: false, history: [], marked: undefined,
    arc: false, picked: [], errorKey: '', completed: false});
  if (mode === 'learn') {
    state.shown = true;
    record('viewed');
  }
  render();
}

function say(message, status = '') {
  renderFormula($('result'), message);
  $('result').dataset.state = status;
}

function render() {
  const {task, mode, display, module, index} = state;
  const teaching = mode === 'teacher';
  $('modules').replaceChildren(...MODULES.map(({title}, i) => {
    const button = createButton(title, () => {
      Object.assign(state, {custom: null, display: null, module: i, index: 0});
      if (location.hash.startsWith('#task=')) history.replaceState(null, '', location.pathname + location.search);
      setTask(BANK[i][0]);
    });
    button.setAttribute('aria-current', String(!task.custom && i === module));
    return button;
  }));
  $('module-title').textContent = task.custom ? 'Пользовательское задание' : MODULES[module].title;
  $('learn-mode').hidden = task.custom;
  $('practice-mode').hidden = task.custom;
  $('learn-mode').setAttribute('aria-pressed', String(mode === 'learn'));
  $('practice-mode').setAttribute('aria-pressed', String(mode === 'practice'));
  const items = task.custom ? [task] : BANK[module];
  $('tasks').replaceChildren(...items.map((_, i) => new Option((i + 1) + ' из ' + items.length, i)));
  $('tasks').value = task.custom ? '0' : String(index);
  $('tasks').disabled = task.custom;
  $('prev').disabled = task.custom || index === 0;
  $('next').disabled = task.custom || index === items.length - 1;
  $('learn').hidden = mode !== 'learn';
  $('learn-content').replaceChildren(...MODULES[module].topics.map(line => formulaNode('li', line)));
  $('table-values').hidden = mode !== 'learn' || module !== 1;
  const prompt = [];
  if (task.kind === 'selection') {
    prompt.push(formulaNode('p', task.equation, 'prompt-main formula'));
    if (task.given) prompt.push(formulaNode('p', 'Общее решение. ' + formatFamilies(task.families), 'formula'));
    else if (!task.transform) prompt.push(node('p', 'а) Решите уравнение.'));
    if (task.transform) {
      prompt.push(formulaNode('p', 'Замена t = ' + task.transform.label + '. Постройте промежуток для t.', 'formula'));
    }
    prompt.push(formulaNode('p', (task.given || task.transform ? 'Отберите' : 'б) Отберите') +
      ' корни при x ∈ ' + formatInterval(task.span) + '.', 'formula'));
  } else {
    prompt.push(formulaNode('p', task.prompt, 'prompt-main'));
  }
  $('prompt').replaceChildren(...prompt);
  $('angle-readout').setAttribute('aria-label', 'Текущий угол');
  $('visual-title').textContent = task.transform ? 'Окружность аргумента t' : 'Окружность';
  $('line-t').hidden = !task.transform;
  $('precision-label').hidden = task.module < 3 && !task.custom;
  $('precision').value = state.precision;
  $('answer-title').textContent = teaching ? 'Демонстрация' : 'Ваше решение';
  $('solve-actions').hidden = teaching;
  $('hint').hidden = teaching;
  $('solution').hidden = teaching;
  $('hint-count').textContent = '0/4';
  $('hint').disabled = false;
  say('');
  $('help').hidden = true;
  $('help').textContent = '';
  for (const id of ['circle', 'line-x', 'line-t']) $(id).classList.remove('attention');

  const fields = [];
  if (teaching) {
    fields.push(node('p', 'Шаг ' + (state.demoStep + 1) + ' из 4', 'note'),
      formulaNode('p', ['Прочитайте условие и серии корней.',
        'Отметьте границы на прямой и проследите дугу в сторону возрастания.',
        'Просмотрите все обороты и сравните точки с представителями серий.',
        display.answer ? task.explanation : 'Запишите подходящие углы по возрастанию и проверьте скобки.'][state.demoStep]),
      createButton(state.demoStep < 3 ? 'Следующий шаг' : 'С начала', () => {
        state.demoStep = (state.demoStep + 1) % 4;
        render();
      }), createButton('Видимость и задание', () => $('teacher-dialog').showModal()),
      createButton('На весь экран', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await $('training').requestFullscreen();
        } catch { say('Полноэкранный режим недоступен в этом браузере.', 'error'); }
      }));
  } else {
    if (task.kind === 'choice') {
      const group = fieldset('Выберите ответ');
      task.choices.forEach((choice, index) => {
        const radio = input('choice-' + index, 'radio');
        radio.name = 'choice';
        radio.value = choice;
        const label = fieldLabel('', radio, 'inline');
        label.append(formulaNode('span', choice));
        group.append(label);
      });
      fields.push(group);
    }
    if (task.kind === 'interval' || task.transform) fields.push(intervalFields(task.transform ? 'Промежуток для t' : 'Границы промежутка'));
    if (needsFamilies(task)) {
      const group = fieldset(task.kind === 'selection' ? 'а) Общее решение' : 'Серии корней');
      group.append(node('p', 'Укажите начальный угол и шаг через «;». Каждую серию запишите на новой строке.', 'note'),
        answerText('families', 'Начальный угол и шаг', 'Например, π/6; 2π'),
        checkBox('families-none', 'Корней нет'));
      fields.push(group);
    }
    if (['angles', 'points', 'selection'].includes(task.kind)) {
      const group = fieldset(task.kind === 'selection' && !task.given && !task.transform ? 'б) Корни на промежутке' : 'Точный ответ');
      group.append(answerText('angles', task.kind === 'selection' ? 'Корни по возрастанию через «;»' : 'Углы через «;»',
        'Например, −π/3; 5π/6'));
      if (task.kind === 'selection') group.append(checkBox('angles-none', 'На промежутке корней нет'));
      group.append(node('p', 'Можно ввести π как pi. Отмеченные точки можно дополнять точными углами с клавиатуры.', 'note'));
      fields.push(group);
    }
  }
  $('answer-fields').replaceChildren(...fields);
  const actions = [];
  if (!teaching && $('angles')) actions.push(createButton(task.kind === 'selection' ? 'Отметить корень x' : 'Отметить угол',
    () => doAction(markAngle)));
  if (!teaching && $('bound-left')) {
    actions.push(createButton('Курсор → левая граница', () => doAction(() => putBound('left'))),
      createButton('Курсор → правая граница', () => doAction(() => putBound('right'))),
      createButton('Построить дугу', () => doAction(buildArc)));
  }
  $('visual-actions').replaceChildren(...actions);
  $('undo').disabled = true;
  if (mode === 'learn') reveal();
  renderVisual();
}

function readingIntervals() {
  const read = side => {
    const value = $('bound-' + side)?.value.trim();
    if (!value) return null;
    try { return parseAngle(value); } catch { return null; }
  };
  return interval(read('left'), read('right'), $('bound-lc')?.checked, $('bound-rc')?.checked);
}

function tryAngles() {
  if ($('angles-none')?.checked) return [];
  const text = $('angles')?.value.trim();
  if (!text) return [];
  try { return parseAngles(text); } catch { return state.picked; }
}

function tFromX(x) {
  const t = state.task.transform;
  return t ? shiftAngle(scaleAngle(x, t.k), t.b) : x;
}

function xFromT(arg) {
  const t = state.task.transform;
  return t ? scaleAngle(shiftAngle(arg, neg(t.b)), div(q(1), t.k)) : arg;
}

function setX(x) {
  if (Math.abs(coefficient(x)) > 52) x = angle(Math.sign(coefficient(x)) * 52);
  state.x = x;
  renderVisual();
}

function getBounds(span) {
  if (!span) return [];
  return [[span.left, span.lc, 'left'], [span.right, span.rc, 'right']].filter(([a]) =>
    a && Math.abs(coefficient(a)) <= 55);
}

function limits(angles) {
  const values = angles.filter(Boolean).map(coefficient).filter(v => Math.abs(v) <= 55);
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  if (high - low < 2.01 && low >= -1 && high <= 2) return [-1, 2];
  return [Math.floor(Math.min(low - .15, -1)), Math.ceil(Math.max(high + .15, 2))];
}

function renderVisual() {
  const {task, x, mode, display, shown, marked, demoStep, precision} = state;
  const teaching = mode === 'teacher';
  const t = tFromX(x);
  const rangeX = task.kind === 'interval' ? (shown ? task.span : readingIntervals()) :
    task.kind === 'selection' && (!teaching || demoStep >= 1) ? task.span : null;
  const rangeT = task.transform ? (shown ? task.workingSpan : readingIntervals()) : null;
  const built = state.arc || shown || teaching;
  const usable = span => span?.left && span?.right && compareAngles(span.left, span.right) < 0 &&
    Math.max(Math.abs(coefficient(span.left)), Math.abs(coefficient(span.right))) <= 55 &&
    coefficient(span.right) - coefficient(span.left) <= 42;
  const arcX = usable(rangeX) && (task.kind === 'selection' || built) && (!teaching || display.arc) ? rangeX : null;
  const arcT = usable(rangeT) && built ? rangeT : null;
  const selections = tryAngles();
  const candidates = teaching && display.families && demoStep >= 2
    ? rootsIn(task.families, interval(task.span.left, task.span.right)) : [];
  const revealed = teaching ? (display.answer && demoStep === 3 ? task.answer : [])
    : shown && Array.isArray(task.answer) && ['angles', 'points', 'selection'].includes(task.kind) ? task.answer : [];
  const marks = [...candidates.filter(a => !revealed.some(v => compareAngles(a, v) === 0)).map(a => ({a})),
    ...revealed.map(a => ({a, status: 'right'}))];
  for (const a of selections) {
    if (marks.some(mark => matches(task, mark.a, a))) continue;
    const valid = Array.isArray(task.answer) && task.answer.some(v => matches(task, v, a));
    marks.push({a, status: marked ? valid ? 'right' : 'wrong' : ''});
  }
  const projections = teaching ? display.projections : task.module === 1 ||
    (state.hints >= 2 && task.fn) || (shown && Boolean(task.fn));
  const lessonMarks = shown && task.kind === 'series' ? rootsIn(task.families, interval(angle(0), angle(2), true, false))
    .map(a => ({a, status: 'right'})) : [];
  const guide = task.fn && task.value !== undefined &&
    (teaching ? display.families && demoStep >= 2 : shown || state.hints >= 4) ? readValue(task.value).value : undefined;
  renderCircle($('circle'), {cursor: t, span: task.transform ? arcT : arcX, bounds: getBounds(task.transform ? rangeT : rangeX),
    marks: [...marks, ...lessonMarks].map(mark => ({...mark, a: tFromX(mark.a)})), anchor: task.anchor,
    projections, fn: task.fn, trace: task.module === 0, guide});
  renderFormula($('angle-readout'), (task.transform ? 't' : 'x') + ' = ' + formatAngle(t));
  const phase = onCircle(t);
  const companion = compareAngles(t, angle(0)) < 0 ? phase : shiftAngle(phase, q(-2));
  renderFormula($('angle-companion'), 'Та же точка при ' + formatAngle(companion));
  const turns = fullTurns(t);
  const start = angle(2 * band(t)), end = angle(2 * (band(t) + 1));
  const order = coefficient(t) < 0 ? 'по часовой стрелке' : coefficient(t) > 0 ? 'против часовой стрелки' : 'в начальной точке';
  const degrees = task.module === 0 ? ' Угол в градусах: ' +
    (coefficient(t) * 180).toLocaleString('ru', {maximumFractionDigits: 2}) + '°.' : '';
  renderFormula($('turn-note'), 'От 0: ' + order + '. Полных оборотов: ' + turns + '. Текущая дорожка ' +
    formatInterval(interval(start, end, true, false)) + '.' + degrees);
  const bands = splitBands((task.transform ? arcT : arcX) || interval(angle(0), angle(0)));
  const legends = [];
  if (task.module >= 3 || teaching) legends.push('● ○ границы');
  if (bands.length) legends.push('↺ дуга' + (bands.length > 1 ? ' · дорожек: ' + bands.length : ''));
  if (marks.length) legends.push('◆ отмечено', '■ верно', '× ошибка');
  if (guide !== undefined) legends.push('Оранжевый пунктир · условие уравнения');
  if (task.anchor && task.lessonKind === 'locate') legends.push('▲ заданная точка');
  if (projections) {
    const phase = coefficient(onCircle(t));
    const show = value => Math.abs(value) < 1e-12 ? '0' : value.toLocaleString('ru', {maximumFractionDigits: 3});
    legends.push('Проекции: cos ≈ ' + show(trig('cos', phase)) + ', sin ≈ ' + show(trig('sin', phase)));
    if (task.fn === 'tg' || task.fn === 'ctg') {
      const ratio = trig(task.fn, phase);
      legends.push(task.fn + ' = ' + (task.fn === 'tg' ? 'sin/cos' : 'cos/sin') +
        (ratio === undefined ? ' · не определён' : ' ≈ ' + show(ratio)));
    }
  }
  if (bands.length > 1) legends.push('Дорожки от внутренней: ' + bands.map((segment, index) => (index + 1) + ') ' +
    formatAngle(angle(2 * segment.k)) + '…' + formatAngle(angle(2 * segment.k + 2))).join(', '));
  renderFormula($('legend'), legends.join(' · '));
  renderAxes('x', x, arcX, rangeX, marks, precision, [task.span?.left, task.span?.right]);
  if (task.transform) {
    renderAxes('t', t, arcT, rangeT, marks.map(mark => ({...mark, a: tFromX(mark.a)})), precision,
      [task.workingSpan.left, task.workingSpan.right]);
  }
}

function renderAxes(id, cursor, arc, span, marks, precision, framing) {
  const currentLimits = limits([cursor, ...framing, ...(getBounds(span).map(([v]) => v)),
    ...marks.map(mark => mark.a)]);
  state['limits-' + id] = currentLimits;
  renderFormula($('line-' + id + '-value'), id + ' = ' + formatAngle(cursor));
  const slider = $('range-' + id);
  slider.min = currentLimits[0] * precision;
  slider.max = currentLimits[1] * precision;
  slider.value = Math.round(coefficient(cursor) * precision);
  slider.setAttribute('aria-valuetext', formatAngle(cursor));
  renderLine($('svg-' + id), {limits: currentLimits, cursor, span: arc, bounds: getBounds(span), marks});
}

function snapshot() {
  const fields = {};
  $('answer-fields').querySelectorAll('input, textarea').forEach(el => {
    fields[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value;
  });
  return {fields, picked: [...state.picked], arc: state.arc};
}

function remember(saved = snapshot()) {
  state.history.push(saved);
  if (state.history.length > 100) state.history.shift();
  $('undo').disabled = false;
}

function resetMark() {
  state.marked = undefined;
  say('');
  renderVisual();
}

function doAction(fn) {
  try {
    fn();
    resetMark();
  } catch (error) { say(error.message, 'error'); }
}

function markAngle() {
  if (Math.abs(coefficient(state.x)) > 52) throw new Error('Выберите угол в пределах шкалы.');
  const task = state.task;
  const selected = task.kind === 'points' ? onCircle(state.x) : state.x;
  const list = tryAngles();
  const found = list.findIndex(value => matches(task, value, selected));
  remember();
  if ($('angles-none')) $('angles-none').checked = false;
  if (found >= 0) list.splice(found, 1);
  else if (task.module === 0) list.splice(0, list.length, selected);
  else if (list.length < 120) list.push(selected);
  list.sort(compareAngles);
  $('angles').value = list.map(formatAngle).join('; ');
  state.picked = list;
}

function putBound(side) {
  remember();
  state.arc = false;
  $('bound-' + side).value = formatAngle(tFromX(state.x));
}

function buildArc() {
  const draft = readingIntervals();
  if (!draft.left || !draft.right) throw new Error('Сначала задайте оба конца.');
  if (compareAngles(draft.left, draft.right) >= 0) throw new Error('Левая граница должна быть меньше правой.');
  if (Math.max(Math.abs(coefficient(draft.left)), Math.abs(coefficient(draft.right))) > 55 ||
      coefficient(draft.right) - coefficient(draft.left) > 42) throw new Error('Промежуток выходит за пределы шкалы.');
  remember();
  state.arc = true;
}

function decide(final) {
  const task = state.task;
  const done = (result, stage) => ({...result, stage});
  if (task.kind === 'choice') return done(checkChoice(task, $('answer-fields').querySelector(':checked')?.value), '');
  if (task.kind === 'interval' || task.transform) {
    const intervalResult = checkInterval(task.transform ? task.workingSpan : task.span, readingIntervals(), !!task.transform);
    const stage = task.transform ? 'Промежуток для t' : 'Промежуток';
    if (!intervalResult.ok || (!final && !tryAngles().length && !$('angles-none')?.checked)) return done(intervalResult, stage);
    if (!state.arc && task.kind === 'interval') throw new Error('Нажмите «Построить дугу».');
    if (task.kind === 'interval') return done(intervalResult, stage);
  }
  if (needsFamilies(task)) {
    const answer = checkFamilies(task, $('families-none').checked ? [] : parseFamilies($('families').value));
    if (task.kind === 'series' || !answer.ok || (!final && !$('angles').value.trim() && !$('angles-none').checked)) {
      return done(answer, 'Общее решение');
    }
  }
  const angles = $('angles-none')?.checked ? [] : parseAngles($('angles').value);
  const result = checkAngles(task, angles);
  state.marked = result;
  return done(result, task.kind === 'selection' ? 'Отбор' : '');
}

function runCheck(final) {
  const task = state.task;
  try {
    const result = decide(final);
    state.attempted = true;
    if (!result.ok) {
      state.failed = true;
      const signature = result.code + JSON.stringify(snapshot().fields);
      if (signature !== state.errorKey) record('error', result.code);
      state.errorKey = signature;
    } else if (final && !state.completed) {
      state.completed = true;
      if (disclosures[task.id] || state.hints || state.shown || state.mode === 'learn') record('assisted');
      else record('independent');
      if (state.failed) record('retried');
    }
    const message = (result.stage ? result.stage + '. ' : '') +
      (result.ok && final && state.completed && !disclosures[task.id] && state.hints === 0 && !state.shown ? 'Верно. Задание решено самостоятельно.' : result.message);
    say(message, result.ok ? 'pass' : 'error');
    renderVisual();
  } catch (error) { say(error.message, 'error'); }
}

function reveal() {
  state.shown = true;
  disclose(5);
  record('viewed');
  $('help').hidden = false;
  renderFormula($('help'), state.task.explanation);
  if (state.task.lessonKind === 'place') state.x = state.task.target;
  renderVisual();
}

function goIndex(i) {
  if (state.task.custom || !BANK[state.module][i]) return;
  state.index = i;
  setTask(BANK[state.module][i], state.mode);
}

$('prev').onclick = () => goIndex(state.index - 1);
$('next').onclick = () => goIndex(state.index + 1);
$('tasks').onchange = e => goIndex(Number(e.target.value));
$('practice-mode').onclick = () => {
  if (state.mode !== 'practice') setTask(state.task);
};
$('learn-mode').onclick = () => {
  if (state.mode !== 'learn') setTask(state.task, 'learn');
};
$('check-step').onclick = () => runCheck(false);
$('check-final').onclick = () => runCheck(true);
$('solution').onclick = reveal;
function demonstrateStep() {
  const task = state.task;
  if (task.transform) {
    const mapped = tFromX(task.span.left);
    return 'Подставим левый конец x = ' + formatAngle(task.span.left) + '. Получаем t = ' +
      formatAngle(mapped) + '. При k ' + (number(task.transform.k) < 0 ? '< 0 это правый конец t.' : '> 0 это левый конец t.');
  }
  if (task.kind === 'interval' || task.kind === 'selection') {
    state.x = task.span.left;
    return 'Начнём с угла ' + formatAngle(task.span.left) + '. ' +
      (task.span.lc ? 'Квадратная скобка включает его в промежуток.' : 'Круглая скобка исключает его из промежутка.') +
      ' Дальше двигайтесь по возрастанию.';
  }
  if (task.kind === 'points' || task.kind === 'series') {
    return 'Выберем модель для ' + task.fn + ' x. ' +
      {sin: 'Проведите горизонтальную прямую y = a.',
        cos: 'Проведите вертикальную прямую x = a.',
        tg: 'Проведите прямую y = ax и исключите x = 0 в координатах точки.',
        ctg: 'Проведите прямую x = ay и исключите y = 0 в координатах точки.'}[task.fn];
  }
  if (task.module === 1) {
    return 'Опустим перпендикуляры к осям. Горизонтальная координата даёт cos x, вертикальная — sin x. Для tg и ctg сравните эти координаты.';
  }
  return 'Начнём в точке (1; 0). Сделаем один шаг π/12 ' +
    (coefficient(task.target) < 0 ? 'по часовой стрелке.' : 'против часовой стрелки.');
}

$('hint').onclick = () => {
  if (state.hints >= 4) return;
  const level = ++state.hints;
  disclose(level);
  $('hint-count').textContent = level + '/4';
  $('hint').disabled = level === 4;
  $('help').hidden = false;
  renderFormula($('help'), level === 4 ? demonstrateStep() : state.task.hints[level - 1]);
  for (const id of ['circle', 'line-x', 'line-t']) $(id).classList.remove('attention');
  if (level === 2) $(state.task.transform ? 'line-t' : state.task.module >= 3 ? 'line-x' : 'circle').classList.add('attention');
  if (level === 4 && state.task.module === 0) state.x = angle(Math.sign(coefficient(state.task.target)), 12);
  renderVisual();
};
$('undo').onclick = () => {
  const last = state.history.pop();
  if (!last) return;
  for (const [id, value] of Object.entries(last.fields)) {
    if (typeof value === 'boolean') $(id).checked = value;
    else $(id).value = value;
  }
  state.picked = last.picked;
  state.arc = last.arc;
  $('undo').disabled = state.history.length === 0;
  resetMark();
};

let prior = null;
$('answer-fields').addEventListener('focusin', () => { prior = snapshot(); });
$('answer-fields').addEventListener('change', event => {
  if (prior) {
    if (JSON.stringify(prior.fields) !== JSON.stringify(snapshot().fields)) remember(prior);
    prior = snapshot();
  }
  if (event.target.id === 'bound-left' || event.target.id === 'bound-right') state.arc = false;
  if (event.target.id === 'angles') state.picked = tryAngles();
  resetMark();
});
$('answer-fields').addEventListener('input', event => {
  if (event.target.id === 'angles' || event.target.id.startsWith('bound-')) {
    if (event.target.id === 'angles' && $('angles-none')?.checked) $('angles-none').checked = false;
    if (['bound-left', 'bound-right'].includes(event.target.id)) state.arc = false;
    resetMark();
  }
});

$('precision').onchange = e => { state.precision = Number(e.target.value); renderVisual(); };
const shiftCursor = step => setX(xFromT(shiftAngle(tFromX(state.x), step)));
$('turn-back').onclick = () => shiftCursor(q(-2));
$('turn-forward').onclick = () => shiftCursor(q(2));
$('step-back').onclick = () => shiftCursor(q(-1, state.precision));
$('step-forward').onclick = () => shiftCursor(q(1, state.precision));

function pointerDrag(el, start, move) {
  let drag;
  let inverse;
  el.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    inverse = el.getScreenCTM()?.inverse();
    if (!inverse) return;
    drag = start(event, inverse);
    el.setPointerCapture(event.pointerId);
  });
  el.addEventListener('pointermove', event => {
    if (drag && el.hasPointerCapture(event.pointerId)) move(event, drag, inverse);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    el.addEventListener(type, () => { drag = undefined; });
  }
}
function snap(r) { return angle(Math.round(r * state.precision), state.precision); }
pointerDrag($('circle'), (event, inverse) => {
  const phase = pointerPhase(event, inverse);
  const currentBand = band(tFromX(state.x));
  const value = 2 * currentBand + (phase < 0 ? phase + 2 : phase);
  setX(xFromT(snap(value)));
  return {phase, value};
}, (event, drag, inverse) => {
  const phase = pointerPhase(event, inverse);
  let delta = phase - drag.phase;
  if (delta > 1) delta -= 2;
  if (delta < -1) delta += 2;
  drag.value += delta;
  drag.phase = phase;
  setX(xFromT(snap(drag.value)));
});
for (const id of ['x', 't']) {
  $('range-' + id).oninput = e => {
    const a = angle(Number(e.target.value), state.precision);
    setX(id === 'x' ? a : xFromT(a));
  };
  const svg = $('svg-' + id);
  const usePosition = (event, drag, inverse) => {
    const a = snap(pointerLine(event, inverse, drag.range));
    setX(id === 'x' ? a : xFromT(a));
    return drag;
  };
  pointerDrag(svg, (event, inverse) => usePosition(event, {range: state['limits-' + id]}, inverse), usePosition);
}

$('progress-open').onclick = () => {
  const table = node('table');
  const head = node('tr');
  ['Модуль', 'Разбор', 'С подсказками', 'Самостоятельно', 'После ошибки'].forEach(label => {
    const th = node('th', label);
    th.scope = 'col';
    head.append(th);
  });
  table.append(node('thead'), node('tbody'));
  table.tHead.append(head);
  const list = node('ul', undefined, 'stat-list');
  BANK.forEach((tasks, index) => {
    const row = node('tr');
    const label = node('th', MODULES[index].title);
    label.scope = 'row';
    row.append(label);
    const logs = tasks.map(task => progress[task.id]).filter(Boolean);
    for (const prop of ['viewed', 'assisted', 'independent', 'retried']) {
      row.append(node('td', logs.filter(log => log[prop]).length + '/' + tasks.length));
    }
    table.tBodies[0].append(row);
    const counts = {};
    for (const log of logs) {
      for (const [code, count] of Object.entries(log.errors || {})) counts[code] = (counts[code] || 0) + count;
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (top.length) list.append(node('li', MODULES[index].title + ' · ' +
      top.map(([code, count]) => errors[code] + ' (' + count + ')').join(', ')));
  });
  const wrap = node('div', undefined, 'progress-table');
  wrap.append(table);
  $('progress-content').replaceChildren(wrap, node('h3', 'Частые ошибки'), list.children.length ? list :
    node('p', 'Статистика появится после проверок.', 'note'));
  $('progress-dialog').showModal();
};

function teacherData() {
  return {
    left: $('teacher-left').value, right: $('teacher-right').value, lc: $('teacher-lc').checked,
    rc: $('teacher-rc').checked, source: $('teacher-source').value, value: $('teacher-value').value,
    lines: $('teacher-series').value,
  };
}

$('teacher-open').onclick = () => $('teacher-dialog').showModal();
$('teacher-source').onchange = () => {
  const manual = $('teacher-source').value === 'series';
  $('teacher-value-label').hidden = manual;
  $('teacher-series-label').hidden = !manual;
};
$('teacher-form').onsubmit = event => {
  event.preventDefault();
  try {
    const task = customTask(teacherData());
    Object.assign(state, {custom: task, demoStep: 0,
      display: {projections: $('show-projections').checked, arc: $('show-arc').checked,
        families: $('show-families').checked, answer: $('show-answer').checked}});
    $('teacher-error').textContent = '';
    $('teacher-dialog').close();
    setTask(task, 'teacher');
  } catch (error) { $('teacher-error').textContent = error.message; }
};
$('make-link').onclick = () => {
  try {
    const data = teacherData();
    customTask(data);
    $('teacher-error').textContent = '';
    $('share-label').hidden = false;
    $('share-link').value = linkFor(data, location.href);
    $('share-link').select();
  } catch (error) {
    $('share-label').hidden = true;
    $('teacher-error').textContent = error.message;
  }
};

function openSharedTask() {
  try {
    const shared = fromLink(location.hash);
    if (!shared && state.task.custom) {
      Object.assign(state, {custom: null, display: null, module: 0, index: 0});
      setTask(BANK[0][0]);
    } else {
      setTask(shared || state.task);
    }
  } catch (error) {
    setTask(BANK[state.module][state.index]);
    say('Пользовательское задание не открыто. ' + error.message, 'error');
  }
}

for (const cell of $('table-values').querySelectorAll('td, th')) renderFormula(cell, cell.textContent);
window.addEventListener('hashchange', openSharedTask);
openSharedTask();
