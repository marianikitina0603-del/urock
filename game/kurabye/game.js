const $ = (selector) => document.querySelector(selector);
const screens = ['hall', 'bench', 'book'];
const key = 'urock.kurabye.first-order';
const weighing = ['solve', 'checked', 'weighed'];
const finishing = ['mix', 'pipe', 'bake', 'place', 'done'];

let bank;
let state;

function fresh() {
  return { version: bank.version, screen: 'hall', step: 0, phase: 'solve', draft: {}, hints: 0, explained: false, mass: null, used: [] };
}

function validSave(value) {
  if (!value || value.version !== bank.version || !screens.includes(value.screen)) return false;
  const { step, phase, draft, hints, explained, mass, used } = value;
  if (!Number.isInteger(step) || step < 0 || step > bank.tasks.length) return false;
  const task = bank.tasks[step];
  if (!(task ? weighing : finishing).includes(phase)) return false;
  if (!draft || Array.isArray(draft) || typeof draft !== 'object' ||
      !Object.values(draft).every((entry) => typeof entry === 'string') ||
      !Number.isInteger(hints) || hints < 0 || hints > 2 || typeof explained !== 'boolean') return false;
  if (!Array.isArray(used) || used.length !== step || !used.every((entry, index) => {
    const { output, fields } = bank.tasks[index];
    return entry?.mass === fields.find((field) => field.id === output.field).answer &&
      typeof entry?.explained === 'boolean';
  })) return false;
  const hasMass = phase === 'checked' || phase === 'weighed';
  return hasMass ? mass === task.fields.find((field) => field.id === task.output.field).answer : mass === null;
}

function storageNotice(message) {
  $('#storage-status').hidden = false;
  $('#storage-status').textContent = message;
}

function restore() {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fresh();
    const previous = JSON.parse(item);
    if (validSave(previous)) return previous;
    storageNotice('Сохранённый заказ несовместим с этой версией. Можно начать новый.');
  } catch {
    storageNotice('Не удалось прочитать сохранение. Можно начать новый заказ.');
  }
  return fresh();
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    storageNotice('Браузер не сохраняет прогресс. Заказ доступен, пока эта вкладка открыта.');
  }
}

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function button(label, run, primary = false) {
  const node = element('button', label, primary ? 'primary' : '');
  node.type = 'button';
  node.addEventListener('click', run);
  return node;
}

function switchTo(screen) {
  state.screen = screen;
  save();
  render();
  $({ hall: '#hall-title', bench: '#bench-title', book: '#book-title' }[screen]).focus();
}

function cookies(raw = false) {
  const tray = element('div', '', raw ? 'cookies raw' : 'cookies');
  tray.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i += 1) tray.append(element('span', '', 'cookie'));
  return tray;
}

function renderHall() {
  const done = state.phase === 'done';
  const display = $('#display-case');
  display.replaceChildren();
  if (done) display.append(cookies());
  display.append(element('p', done ? 'Курабье на витрине · 1 изделие' : 'Витрина пока пуста'));
  $('#order-title').textContent = done ? 'Первый заказ готов' : 'Первый заказ · Курабье';
  $('#hall-message').textContent = done
    ? 'Печенье на витрине. На этом пробный заказ завершён.'
    : 'Витрина пока пустая. Начнём с курабье — от его запаха обычно первым открывается аппетит.';
  const open = $('#open-order');
  open.textContent = done ? 'Посмотреть рецепт' : (state.step || state.phase !== 'solve' || Object.keys(state.draft).length ? 'Продолжить заказ' : 'Открыть заказ');
  open.onclick = () => switchTo(done ? 'book' : 'bench');
}

function normalise(field, entry) {
  const value = entry.trim().toLowerCase();
  if (field.type === 'symbol') return /^[xх]$/u.test(value) ? 'x' : null;
  const reading = field.unit === 'г' ? value.replace(/\s*г$/u, '') : value;
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+)(?:[.,][0-9]+)?$/u.test(reading)) return null;
  const number = Number(reading.replace(/[ \u00a0\u202f]/gu, '').replace(',', '.'));
  return Number.isFinite(number) && number > 0 ? number : null;
}

function makeField(field) {
  const holder = element('div', '', 'part');
  const label = element('label', field.label);
  label.htmlFor = 'answer-' + field.id;
  const control = element(field.options ? 'select' : 'input');
  control.id = label.htmlFor;
  control.name = field.id;
  if (field.options) {
    control.add(new Option('Выбери карту', ''));
    for (const option of field.options) control.add(new Option(option.label, option.value));
  } else {
    control.type = 'text';
    control.inputMode = field.type === 'symbol' ? 'text' : 'decimal';
    control.autocomplete = 'off';
  }
  control.value = state.draft[field.id] ?? '';
  control.addEventListener('input', () => {
    state.draft[field.id] = control.value;
    control.removeAttribute('aria-invalid');
    save();
  });
  holder.append(label, control);
  if (field.suggestions || field.type === 'symbol') {
    const suggestions = element('div', '', 'suggestions');
    for (const entry of field.suggestions ?? ['x']) {
      const shortcut = button(String(entry), () => {
        control.value = entry;
        control.dispatchEvent(new Event('input'));
        control.focus();
      });
      shortcut.setAttribute('aria-label', 'Вставить ' + entry + ' в поле «' + field.label + '»');
      suggestions.append(shortcut);
    }
    holder.append(suggestions);
  }
  return holder;
}

function buildForm(task) {
  const form = element('form');
  const grouped = new Set();
  if (task.groups) {
    const formula = element('div', '', 'formula');
    for (const group of task.groups) {
      if (grouped.size) {
        const equals = element('span', '=', 'equals');
        equals.setAttribute('aria-label', 'равно');
        formula.append(equals);
      }
      const fields = element('fieldset');
      fields.append(element('legend', group.label));
      const pair = element('div', '', 'pair');
      for (const [index, id] of group.fields.entries()) {
        if (index) pair.append(element('span', ':', 'ratio-mark'));
        pair.append(makeField(task.fields.find((field) => field.id === id)));
        grouped.add(id);
      }
      fields.append(pair);
      formula.append(fields);
    }
    form.append(formula);
  }
  for (const field of task.fields.filter((item) => !grouped.has(item.id))) form.append(makeField(field));
  const check = element('button', 'Проверить', 'primary');
  check.type = 'submit';
  const feedback = element('p');
  feedback.id = 'feedback';
  feedback.setAttribute('role', 'alert');
  form.append(check, feedback);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (state.phase !== 'solve') return;
    let firstError;
    let invalidFormat = false;
    const values = {};
    for (const field of task.fields) {
      const input = form.elements[field.id];
      const parsed = normalise(field, input.value);
      values[field.id] = parsed;
      const correct = parsed === field.answer;
      if (correct) input.removeAttribute('aria-invalid');
      else {
        input.setAttribute('aria-invalid', 'true');
        firstError ??= input;
        invalidFormat ||= parsed === null;
      }
    }
    if (firstError) {
      feedback.textContent = invalidFormat ? 'Проверь, что все поля заполнены в указанном формате.' : task.feedback;
      firstError.focus();
      return;
    }
    advance('solve', { phase: 'checked', mass: values[task.output.field] });
  });
  return form;
}

function renderHints(task, container) {
  const controls = element('div', '', 'hint-controls');
  const list = element('ol');
  list.id = 'hints';
  list.setAttribute('aria-live', 'polite');
  const solution = element('p', '', 'solution');
  solution.hidden = true;
  solution.setAttribute('aria-live', 'polite');
  const hint = button('', () => {
    state.hints = Math.min(state.hints + 1, task.hints.length);
    save();
    reveal();
    if (hint.hidden) explain.focus();
  });
  const explain = button('Показать разбор', () => {
    state.explained = true;
    save();
    reveal();
    $('#card form input, #card form select')?.focus();
  });
  function reveal() {
    list.replaceChildren(...task.hints.slice(0, state.hints).map((text) => element('li', text)));
    hint.hidden = state.hints >= task.hints.length;
    hint.textContent = 'Подсказка ' + (state.hints + 1);
    explain.hidden = state.hints < task.hints.length || state.explained;
    solution.hidden = !state.explained;
    solution.textContent = state.explained ? task.solution : '';
  }
  controls.append(hint, explain);
  container.append(controls, list, solution);
  reveal();
}

function advance(from, changes) {
  if (state.phase !== from) return;
  Object.assign(state, changes);
  save();
  render();
  const focus = state.screen === 'hall' ? $('#hall-title') :
    state.phase === 'solve' ? $('#bench-title') : $('#tool-action button') ?? $('#bench-title');
  focus.focus();
}

function bowlVisual(mixed = false) {
  const bowl = element('div', '', 'bowl');
  const body = element('div', '', 'bowl-body');
  body.append(element('div', '', mixed ? 'layer dough' : 'layer butter'));
  if (!mixed) {
    for (const task of bank.tasks.slice(0, state.used.length)) {
      const layer = element('div', '', 'layer');
      layer.dataset.ingredient = task.output.ingredient;
      body.append(layer);
    }
  }
  bowl.append(body, element('strong', 'Миска'));
  return bowl;
}

function scaleVisual(task) {
  const scale = element('div', '', 'scale');
  if (state.phase === 'weighed') {
    const dose = element('div', '', 'ingredient');
    dose.dataset.ingredient = task.output.ingredient;
    scale.append(dose);
  }
  scale.append(element('div', '', 'scale-pan'), element('div', (state.phase === 'weighed' ? state.mass : 0) + ' г', 'scale-base'), element('strong', 'Весы'));
  return scale;
}

function renderTools(task) {
  const visual = element('div', '', 'tool-visual');
  visual.setAttribute('aria-hidden', 'true');
  const target = $('#tool-action');
  target.replaceChildren();
  let status;
  if (task || state.phase === 'mix' || state.phase === 'pipe') {
    const names = state.used.map(({ mass }, index) => bank.tasks[index].output.label.toLowerCase() + ' ' + mass + ' г');
    status = state.phase === 'pipe' ? 'Тесто перемешано и готово к отсадке.' :
      'В миске: ' + ['масло ' + bank.butter + ' г', ...names].join(', ') + '.';
    if (task) visual.append(scaleVisual(task));
    visual.append(bowlVisual(state.phase === 'pipe'));
  } else {
    const tray = element('div', '', 'tray');
    tray.append(cookies(state.phase === 'bake'));
    visual.append(tray);
  }

  switch (state.phase) {
    case 'solve':
      status += ' Чаша весов пуста. Проверь расчёт в карточке, чтобы отмерить ингредиент.';
      break;
    case 'checked':
      status += ' Можно отмерить ' + state.mass + ' г.';
      target.append(button('Отмерить ' + state.mass + ' г', () => advance('checked', { phase: 'weighed' }), true));
      break;
    case 'weighed':
      status += ' На весах: ' + task.output.label.toLowerCase() + ' ' + state.mass + ' г.';
      target.append(button('Добавить в миску', () => {
        const used = [...state.used, { mass: state.mass, explained: state.explained }];
        const nextStep = state.step + 1;
        advance('weighed', { step: nextStep, phase: nextStep === bank.tasks.length ? 'mix' : 'solve', used, mass: null, hints: 0, explained: false, draft: {} });
      }, true));
      break;
    case 'mix':
      target.append(button('Перемешать', () => advance('mix', { phase: 'pipe' }), true));
      break;
    case 'pipe':
      target.append(button('Отсадить на противень', () => advance('pipe', { phase: 'bake' }), true));
      break;
    case 'bake':
      status = 'На противне — заготовки курабье.';
      target.append(button('Испечь', () => advance('bake', { phase: 'place' }), true));
      break;
    case 'place':
      status = 'Курабье испеклось. Печенье можно выставить в зале.';
      target.append(button('На витрину', () => advance('place', { phase: 'done', screen: 'hall' }), true));
      break;
    case 'done':
      status = 'Курабье уже на витрине.';
      target.append(button('Посмотреть витрину', () => switchTo('hall'), true));
  }
  $('#tools').replaceChildren(visual);
  $('#tool-status').textContent = status;
}

function renderBench() {
  const task = bank.tasks[state.step];
  $('#bench-title').textContent = task?.title ?? 'Приготовление курабье';
  $('#step-label').textContent = task ? 'Расчёт ' + (state.step + 1) + ' из ' + bank.tasks.length : 'Все расчёты проверены';
  const card = $('#card');
  card.replaceChildren();
  if (task) {
    card.append(element('p', task.prompt));
    if (state.phase === 'solve') {
      card.append(buildForm(task));
      renderHints(task, card);
    } else {
      const result = task.output.label + ' · ' + state.mass + ' г';
      card.append(element('p', 'Ответ принят. ' + result + (state.explained ? ' · С разбором' : ''), 'solution'));
    }
  } else {
    card.append(element('p', state.phase === 'done' ? 'Три расчёта выполнены, заказ выставлен в торговом зале.' :
      'Форма цветка — дело насадки. Теперь можно приготовить печенье по проверенной карте.'));
  }
  renderTools(task);
}

function renderBook() {
  const table = element('table');
  table.append(element('caption', 'Заказ на курабье'));
  const row = table.createTHead().insertRow();
  for (const title of ['Ингредиент', 'Масса', 'Статус']) {
    const cell = element('th', title);
    cell.scope = 'col';
    row.append(cell);
  }
  const data = table.createTBody();
  for (const [name, mass, status] of [
    ['Масло', bank.butter + ' г', 'Подготовлено'],
    ...bank.tasks.map((task, index) => {
      const record = state.used[index];
      const pendingMass = index === state.step ? state.mass : null;
      return [task.output.label, record || pendingMass ? (record?.mass ?? pendingMass) + ' г' : '—',
        record ? (record.explained ? 'Добавлено · С разбором' : 'Добавлено') : pendingMass ? 'Расчёт проверен' : 'Ждёт расчёта'];
    }),
  ]) {
    const line = data.insertRow();
    for (const value of [name, mass, status]) line.append(element('td', value));
  }
  $('#recipe').replaceChildren(table);
}

function render() {
  for (const name of screens) {
    $('#' + name).hidden = state.screen !== name;
    const nav = $('[data-screen="' + name + '"]');
    if (state.screen === name) nav.setAttribute('aria-current', 'page');
    else nav.removeAttribute('aria-current');
  }
  if (state.screen === 'hall') renderHall();
  else if (state.screen === 'bench') renderBench();
  else renderBook();
}

async function start() {
  try {
    const response = await fetch('tasks.json');
    if (!response.ok) throw new Error('Task bank failed to load.');
    bank = await response.json();
    if (!Number.isInteger(bank.version) || !Number.isFinite(bank.butter) || !bank.tasks?.length ||
        bank.tasks.some(({ fields, hints, output }) => !fields?.some((field) => field.id === output?.field && Number.isFinite(field.answer)) || hints?.length !== 2)) {
      throw new Error('Invalid task bank.');
    }
  } catch {
    $('#load-status').replaceChildren(element('p', 'Не удалось загрузить учебную карту.'), button('Повторить', start, true));
    return;
  }
  state = restore();
  $('#load-status').hidden = true;
  $('#reset').hidden = false;
  for (const nav of document.querySelectorAll('[data-screen]')) {
    nav.addEventListener('click', () => switchTo(nav.dataset.screen));
  }
  const dialog = $('#reset-dialog');
  $('#reset').addEventListener('click', () => {
    dialog.returnValue = 'cancel';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'reset') return;
    state = fresh();
    switchTo('hall');
  });
  render();
}

start();
