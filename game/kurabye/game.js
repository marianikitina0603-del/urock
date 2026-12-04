import { chocolatePhases, chocolateView, grams } from './chocolate.js?v=2';
import { giftBoxes, giftPhases, giftView } from './gifts.js';

import { cakePhases, cakeShape, cakeView } from './cake.js';
import { reserveVisual } from './reserve.js';

const $ = (selector) => document.querySelector(selector);
const screens = ['hall', 'bench', 'book', 'reserve'];
const key = 'urock.kurabye.first-order';
const weighing = ['solve', 'checked', 'weighed'];
const finishing = ['mix', 'pipe', 'bake', 'place', 'done'];
const workshops = {
  chocolate: { phases: chocolatePhases, view: chocolateView, finish: 'set' },
  gifts: { phases: giftPhases, view: giftView, finish: 'closeBoxes' },
  cake: { phases: cakePhases, view: cakeView, finish: 'stand' }
};

let bank;
let state;

function blankOrder() {
  return { step: 0, phase: 'solve', draft: {}, hints: 0, explained: false, mass: null, doses: null, used: [] };
}

function fresh() {
  return { version: bank.version, screen: 'hall', order: 0, completed: [], opened: false, menu: false, extras: {}, extra: null, ...blankOrder() };
}

function currentOrder() {
  return bank.orders[state.order];
}

function answerOf(task, id) {
  return task.fields.find((field) => field.id === id)?.answer;
}

function ingredientMass(task) {
  return task.output.packageMass ?? answerOf(task, task.output.field);
}

function validDoses(task, doses) {
  const fields = task?.output.fields;
  return Array.isArray(doses) && doses.length === fields?.length &&
    fields.every((id, index) => doses[index] === answerOf(task, id));
}

function validRecords(records, tasks, count) {
  return Array.isArray(records) && records.length === count && records.every((entry, index) => {
    const task = tasks[index];
    return typeof entry?.explained === 'boolean' &&
      (task.output.fields ? validDoses(task, entry.doses) : entry.mass === ingredientMass(task));
  });
}

function validAttempt(attempt) {
  return attempt?.draft && !Array.isArray(attempt.draft) && typeof attempt.draft === 'object' &&
    Object.values(attempt.draft).every((entry) => typeof entry === 'string') &&
    Number.isInteger(attempt.hints) && attempt.hints >= 0 && attempt.hints <= 2 && typeof attempt.explained === 'boolean';
}

function validSave(value) {
  if (!value || value.version !== bank.version || !screens.includes(value.screen)) return false;
  const { step, phase, mass, doses, used, order, completed, opened, menu, extras, extra } = value;
  const recipe = Number.isInteger(order) && bank.orders[order];
  if (!recipe || !Number.isInteger(step) || step < 0 || step > recipe.tasks.length) return false;
  if (!Array.isArray(completed) || completed.length !== order || !completed.every((records, index) =>
    validRecords(records, bank.orders[index].tasks, bank.orders[index].tasks.length))) return false;
  const task = recipe.tasks[step];
  const workshop = workshops[recipe.id];
  const phases = workshop ? workshop.phases(task) : task ? weighing : finishing;
  if (!phases.includes(phase)) return false;
  if (!validAttempt(value) || typeof opened !== 'boolean' || typeof menu !== 'boolean') return false;
  const ready = order === bank.orders.length - 1 && phase === 'done';
  if ((opened || menu) && !ready) return false;
  if (!extras || typeof extras !== 'object' || Array.isArray(extras) ||
      (!opened && (value.screen === 'reserve' || extra || Object.keys(extras).length))) return false;
  if (extra !== null && !bank.reserve.some((task) => task.id === extra)) return false;
  if (!Object.entries(extras).every(([id, attempt]) => {
    const task = bank.reserve.find((item) => item.id === id);
    return task && validAttempt(attempt) && typeof attempt.applied === 'boolean' &&
      (attempt.values === null ? !attempt.applied : validDoses(task, attempt.values));
  })) return false;
  if (!validRecords(used, recipe.tasks, step)) return false;
  if (workshop) return mass === null && (task && phase !== 'solve' ? validDoses(task, doses) : doses === null);
  const hasMass = phase === 'checked' || phase === 'weighed';
  return hasMass ? mass === ingredientMass(task) : mass === null;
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
    const migrated = [1, 2, 3, 4].includes(previous?.version)
      ? { ...fresh(), ...previous, version: bank.version }
      : previous;
    if (validSave(migrated)) return migrated;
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
  $({ hall: '#hall-title', bench: '#bench-title', book: '#book-title', reserve: '#reserve-title' }[screen]).focus();
}

function cookies(order, raw = false, batch = false) {
  const tray = element('div', '', raw ? 'cookies raw' : 'cookies');
  tray.dataset.dish = order.id;
  tray.setAttribute('aria-hidden', 'true');
  if (batch) tray.classList.add('batch');
  for (let i = 0; i < (batch ? order.portions.order : 6); i += 1) tray.append(element('span', '', 'cookie'));
  if (!raw && !batch && order.illustration) {
    const plate = element('img', '', 'pastry-plate');
    plate.alt = '';
    plate.addEventListener('load', () => tray.replaceChildren(plate), { once: true });
    plate.src = order.illustration;
  }
  return tray;
}

function product(order, records) {
  if (!workshops[order.id]) return cookies(order);
  const plate = element('div', '', 'cookies');
  plate.dataset.dish = order.id;
  plate.setAttribute('aria-hidden', 'true');
  if (order.id === 'gifts') {
    const count = order.boxes;
    plate.append(giftBoxes({ element, count, cells: records[0].doses[0] / count,
      hazelnut: records[1].doses[1] / count, caramel: records[2].doses[0], closed: true }));
  } else if (order.id === 'cake') {
    plate.append(cakeShape(element, 2, true, true, true));
  } else {
    plate.append(element('span', '', 'chocolate-bar'), element('span', '', 'chocolate-bar small-bar'));
  }
  const picture = element('img', '', 'pastry-plate');
  picture.alt = '';
  picture.addEventListener('load', () => plate.replaceChildren(picture), { once: true });
  picture.src = order.illustration;
  return plate;
}

function renderHall() {
  const order = currentOrder();
  const done = state.phase === 'done';
  const next = bank.orders[state.order + 1];
  const ready = done && !next;
  const sign = $('#shop-sign');
  sign.textContent = state.opened ? 'Открыто' : 'Закрыто';
  sign.disabled = !ready || state.opened;
  sign.onclick = () => {
    if (!ready || state.opened) return;
    state.opened = true;
    switchTo('hall');
  };
  $('.hall-scene').classList.toggle('shop-open', state.opened);
  $('#display-menu').hidden = !state.menu;
  const menu = $('#add-menu');
  menu.hidden = !ready || state.menu || state.opened;
  menu.onclick = () => {
    if (!ready || state.menu || state.opened) return;
    state.menu = true;
    switchTo('hall');
  };
  const display = $('#display-case');
  display.replaceChildren();
  const plated = bank.orders.slice(0, state.order + Number(done));
  display.classList.toggle('has-products', plated.length > 0);
  display.style.setProperty('--dish-count', plated.length);
  for (const [index, recipe] of plated.entries()) {
    const dish = element('div', '', 'display-dish');
    dish.append(product(recipe, state.completed[index] ?? state.used), element('p', recipe.title));
    display.append(dish);
  }
  if (!plated.length) display.append(element('p', 'Витрина пока пуста'));
  $('#order-title').textContent = done ? 'Заказ готов · ' + order.title : 'Заказ ' + (state.order + 1) + ' · ' + order.title;
  $('#hall-message').textContent = done
    ? (next ? 'На витрине стало уютнее. Следующий заказ — ' + next.title.toLowerCase() + '.' : 'Готово заказов: ' + plated.length + '. Карты доступны в книге рецептов.')
    : order.intro;
  if (ready) {
    $('#order-title').textContent = state.opened ? 'Кондитерская открыта!' : 'Витрина готова';
    $('#hall-message').textContent = state.opened ? 'Открыто. Первую коробку уже просят отложить.' :
      'Пять заказов на витрине. Переверни табличку «Закрыто», чтобы открыть кондитерскую.';
  }
  const open = $('#open-order');
  const inProgress = state.step || state.phase !== 'solve' || Object.keys(state.draft).length;
  open.textContent = done ? (next ? 'Открыть следующий заказ' : 'Посмотреть рецепты') : (inProgress ? 'Продолжить заказ' : 'Открыть заказ');
  open.onclick = () => {
    if (done && next) {
      state.completed.push(state.used);
      state.order += 1;
      Object.assign(state, blankOrder());
      switchTo('bench');
    } else {
      switchTo(done ? 'book' : 'bench');
    }
  };
}

function normalise(field, entry) {
  const value = entry.trim().toLowerCase();
  if (field.type === 'symbol') return /^[xх]$/u.test(value) ? 'x' : null;
  const reading = field.unit === 'г' ? value.replace(/\s*г$/u, '') : value;
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+)(?:[.,][0-9]+)?$/u.test(reading)) return null;
  const number = Number(reading.replace(/[ \u00a0\u202f]/gu, '').replace(',', '.'));
  return Number.isFinite(number) && number > 0 && (!field.integer || Number.isSafeInteger(number)) ? number : null;
}

function makeField(field, attempt) {
  const holder = element('div', '', 'part');
  const label = element('label', field.label);
  label.htmlFor = 'answer-' + field.id;
  const control = element(field.options ? 'select' : 'input');
  control.id = label.htmlFor;
  control.name = field.id;
  if (field.options) {
    control.add(new Option('Выбери ответ', ''));
    for (const option of field.options) control.add(new Option(option.label, option.value));
  } else {
    control.type = 'text';
    control.inputMode = field.type === 'symbol' ? 'text' : 'decimal';
    control.autocomplete = 'off';
  }
  control.value = attempt.draft[field.id] ?? '';
  control.addEventListener('input', () => {
    attempt.draft[field.id] = control.value;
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

function buildForm(task, attempt, onCorrect) {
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
        pair.append(makeField(task.fields.find((field) => field.id === id), attempt));
        grouped.add(id);
      }
      fields.append(pair);
      formula.append(fields);
    }
    form.append(formula);
  }
  for (const field of task.fields.filter((item) => !grouped.has(item.id))) form.append(makeField(field, attempt));
  const check = element('button', 'Проверить', 'primary');
  check.type = 'submit';
  const feedback = element('p');
  feedback.id = 'feedback';
  feedback.setAttribute('role', 'alert');
  form.append(check, feedback);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.isConnected) return;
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
    const result = task.output.fields
      ? { doses: task.output.fields.map((id) => values[id]) }
      : { mass: task.output.packageMass ?? values[task.output.field] };
    onCorrect(result);
  });
  return form;
}

function renderHints(task, container, attempt) {
  const controls = element('div', '', 'hint-controls');
  const list = element('ol');
  list.id = 'hints';
  list.setAttribute('aria-live', 'polite');
  const solution = element('p', '', 'solution');
  solution.hidden = true;
  solution.setAttribute('aria-live', 'polite');
  const hint = button('', () => {
    attempt.hints = Math.min(attempt.hints + 1, task.hints.length);
    save();
    reveal();
    if (hint.hidden) explain.focus();
  });
  const explain = button('Показать разбор', () => {
    attempt.explained = true;
    save();
    reveal();
    container.querySelector('form input, form select')?.focus();
  });
  function reveal() {
    list.replaceChildren(...task.hints.slice(0, attempt.hints).map((text) => element('li', text)));
    hint.hidden = attempt.hints >= task.hints.length;
    hint.textContent = 'Подсказка ' + (attempt.hints + 1);
    explain.hidden = attempt.hints < task.hints.length || attempt.explained;
    solution.hidden = !attempt.explained;
    solution.textContent = attempt.explained ? task.solution : '';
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

function bakingProp(asset, className) {
  const prop = element('div', '', 'baking-prop ' + className);
  const image = element('img', '', 'baking-prop-image');
  image.src = 'assets/' + asset + '.webp';
  image.alt = '';
  prop.append(image);
  return prop;
}

function ingredientPortion(kind) {
  const portion = element('span', '', 'ingredient-portion');
  portion.dataset.ingredient = kind;
  return portion;
}

function bowlVisual(order, mixed = false) {
  const bowl = element('div', '', 'bowl');
  const prop = bakingProp('mixing-bowl', 'bowl-image');
  if (mixed) {
    prop.append(ingredientPortion('dough'));
  } else {
    if (order.preparedButter) prop.append(ingredientPortion('butter'));
    for (const task of order.tasks.slice(0, state.used.length)) {
      prop.append(ingredientPortion(task.output.ingredient));
    }
  }
  bowl.append(prop, element('strong', 'Миска'));
  return bowl;
}

function ingredientTool(task) {
  const mode = task.output.tool ?? 'scale';
  const hasDose = state.phase === 'weighed';
  const tool = element('div', '', 'scale');
  if (mode === 'pack') {
    const pack = element('div', task.output.packageMass + ' г', 'butter-pack');
    tool.append(pack, element('strong', 'Упаковка масла'));
  } else if (mode === 'measure') {
    const cup = element('div', '', 'measure-cup');
    if (hasDose) cup.append(element('div', '', 'measure-fill'));
    cup.append(element('span', (hasDose ? state.mass : 0) + ' г'));
    tool.append(cup, element('strong', 'Мерная ёмкость'));
  } else {
    const prop = bakingProp('kitchen-scale', 'scale-image');
    if (hasDose) prop.append(ingredientPortion(task.output.ingredient));
    prop.append(element('span', (hasDose ? state.mass : 0) + ' г', 'scale-display'));
    tool.append(prop, element('strong', 'Весы'));
  }
  return tool;
}

function addIngredient(order, phase) {
  const used = [...state.used, { mass: state.mass, explained: state.explained }];
  const step = state.step + 1;
  advance(phase, { ...blankOrder(), step, phase: step === order.tasks.length ? 'mix' : 'solve', used });
}

function renderTools(order, task) {
  const visual = element('div', '', 'tool-visual baking-tools');
  if (!task) visual.classList.add('one-prop');
  visual.setAttribute('aria-hidden', 'true');
  const target = $('#tool-action');
  target.replaceChildren();
  const dose = state.mass + ' г';
  const mode = task?.output.tool ?? 'scale';
  const portions = order.portions?.order;
  let status;
  if (task || state.phase === 'mix' || state.phase === 'pipe') {
    const names = state.used.map(({ mass }, index) => order.tasks[index].output.label.toLowerCase() + ' ' + mass + ' г');
    if (order.preparedButter) names.unshift('масло ' + order.preparedButter + ' г');
    status = names.length ? 'В миске: ' + names.join(', ') + '.' : 'Миска пока пуста.';
    if (state.phase === 'pipe') status = portions ? 'Тесто готово к делению на ' + portions + ' порции.' : 'Тесто перемешано и готово к отсадке.';
    if (task) visual.append(ingredientTool(task));
    visual.append(bowlVisual(order, state.phase === 'pipe'));
  } else {
    const tray = element('div', '', 'tray');
    tray.append(cookies(order, state.phase === 'bake', Boolean(portions)));
    visual.append(tray);
  }

  switch (state.phase) {
    case 'solve':
      status += mode === 'pack' ? ' Упаковка для заказа отмерена. Сначала восстанови базовую строку карты.' :
        mode === 'measure' ? ' Проверь расчёт, чтобы наполнить мерную ёмкость.' :
        ' Чаша весов пуста. Проверь расчёт в карточке, чтобы отмерить ингредиент.';
      break;
    case 'checked':
      if (mode === 'pack') {
        status += ' Можно переложить подготовленные ' + dose + ' масла.';
        target.append(button('Переложить ' + dose + ' масла', () => addIngredient(order, 'checked'), true));
      } else {
        status += ' Можно отмерить ' + dose + '.';
        const label = mode === 'measure' ? 'Наполнить ёмкость · ' : 'Отмерить ';
        target.append(button(label + dose, () => advance('checked', { phase: 'weighed' }), true));
      }
      break;
    case 'weighed':
      status += (mode === 'measure' ? ' В мерной ёмкости: ' : ' На весах: ') + task.output.label.toLowerCase() + ' ' + dose + '.';
      target.append(button('Добавить в миску', () => addIngredient(order, 'weighed'), true));
      break;
    case 'mix':
      target.append(button('Перемешать', () => advance('mix', { phase: 'pipe' }), true));
      break;
    case 'pipe':
      target.append(button(portions ? 'Разложить ' + portions + ' порции' : 'Отсадить на противень', () => advance('pipe', { phase: 'bake' }), true));
      break;
    case 'bake':
      status = portions ? 'На противне ' + portions + ' заготовки.' : 'На противне — заготовки курабье.';
      target.append(button('Испечь', () => advance('bake', { phase: 'place' }), true));
      break;
    case 'place':
      status = 'Печенье испеклось. Заказ можно выставить в зале.';
      target.append(button('На витрину', () => advance('place', { phase: 'done', screen: 'hall' }), true));
      break;
    case 'done':
      status = 'Заказ уже на витрине.';
      target.append(button('Посмотреть витрину', () => switchTo('hall'), true));
  }
  $('#tools').replaceChildren(visual);
  $('#tool-status').textContent = status;
}

function renderWorkshop(workshop, order, task) {
  const { visual, status, action, next } = workshop.view({ order, task, state, element, product });
  visual.setAttribute('aria-hidden', 'true');
  $('#tools').replaceChildren(visual);
  $('#tool-status').textContent = status;
  const target = $('#tool-action');
  target.replaceChildren();
  if (action) {
    const phase = state.phase;
    target.append(button(action, () => {
      if (next === 'apply') {
        const step = state.step + 1;
        const used = [...state.used, { doses: state.doses, explained: state.explained }];
        advance(phase, { ...blankOrder(), step, phase: step === order.tasks.length ? workshop.finish : 'solve', used });
      } else {
        advance(phase, next);
      }
    }, true));
  } else if (state.phase === 'done') {
    target.append(button('Посмотреть витрину', () => switchTo('hall'), true));
  }
}

function resultText(task, values) {
  return task.output.labels.map((label, index) => {
    const amount = task.output.units ? values[index] + ' ' + task.output.units[index] : grams(values[index]);
    return label + ' — ' + amount.trimEnd();
  }).join(', ');
}

function checkedText(order, task) {
  const output = task.output;
  if (output.fields) return resultText(task, state.doses);
  const reference = answerOf(task, output.referenceField) ?? output.referenceMass;
  if (!order.portions) return output.label + ' · ' + state.mass + ' г';
  return output.label + ' · ' + reference + ' г на ' + order.portions.reference +
    ' → ' + state.mass + ' г на ' + order.portions.order;
}

function renderBench() {
  const order = currentOrder();
  const task = order.tasks[state.step];
  $('#bench-title').textContent = task?.title ?? 'Приготовление ' + order.dish;
  $('#step-label').textContent = task ? 'Расчёт ' + (state.step + 1) + ' из ' + order.tasks.length : 'Все расчёты проверены';
  const card = $('#card');
  card.replaceChildren();
  if (task) {
    for (const paragraph of task.prompt.split('\n\n')) card.append(element('p', paragraph));
    if (state.phase === 'solve') {
      card.append(buildForm(task, state, (result) => advance('solve', { phase: 'checked', ...result })));
      renderHints(task, card, state);
    } else {
      const result = checkedText(order, task);
      card.append(element('p', 'Ответ принят. ' + result + (state.explained ? ' · С разбором' : ''), 'solution'));
    }
  } else {
    card.append(element('p', state.phase === 'done' ? 'Три расчёта выполнены, заказ выставлен в торговом зале.' :
      order.finishNote));
  }
  const workshop = workshops[order.id];
  if (workshop) renderWorkshop(workshop, order, task);
  else renderTools(order, task);
}

function recipeTable(order, records, current) {
  const table = element('table');
  table.append(element('caption', order.title));
  if (order.portions) table.classList.add('with-reference');
  const workshop = workshops[order.id];
  if (workshop) table.classList.add('with-doses');
  const header = order.portions ? [order.portions.reference + ' шт.', order.portions.order + ' шт.'] : [workshop ? 'Расчёт' : 'Масса'];
  const row = table.createTHead().insertRow();
  for (const title of [workshop ? 'Этап' : 'Ингредиент', ...header, 'Статус']) {
    const cell = element('th', title);
    cell.scope = 'col';
    row.append(cell);
  }
  const data = table.createTBody();
  const rows = order.preparedButter ? [['Масло', order.preparedButter + ' г', 'Подготовлено']] : [];
  for (const [index, task] of order.tasks.entries()) {
    const record = records[index];
    const pending = current && index === state.step ? state.mass : null;
    const applied = record?.mass ?? pending;
    const output = task.output;
    const entry = [output.label];
    if (output.fields) {
      const doses = record?.doses ?? (current && index === state.step ? state.doses : null);
      rows.push([output.label, doses ? resultText(task, doses) : '—',
        record ? (record.explained ? 'Применено · С разбором' : 'Применено') : doses ? 'Расчёт проверен' : 'Ждёт расчёта']);
      continue;
    }
    if (order.portions) {
      const reference = output.referenceMass ?? (applied ? answerOf(task, output.referenceField) : null);
      entry.push(reference ? reference + ' г' : '—');
    }
    const shown = applied ?? output.packageMass;
    entry.push(shown ? shown + ' г' : '—');
    entry.push(record ? (record.explained ? 'Добавлено · С разбором' : 'Добавлено') : pending ? 'Расчёт проверен' : 'Ждёт расчёта');
    rows.push(entry);
  }
  for (const values of rows) {
    const line = data.insertRow();
    for (const value of values) line.append(element('td', value));
  }
  return table;
}

function renderBook() {
  const tables = state.completed.map((records, index) => recipeTable(bank.orders[index], records, false));
  tables.push(recipeTable(currentOrder(), state.used, true));
  $('#recipe').replaceChildren(...tables);
  if (state.opened) $('#recipe').append(button('Дополнительные заказы', () => switchTo('reserve'), true));
}

function renderReserve() {
  const list = $('#reserve-list');
  const card = $('#reserve-card');
  list.replaceChildren();
  card.replaceChildren();
  if (!state.extra) {
    for (const task of bank.reserve) {
      const completed = state.extras[task.id]?.applied ? ' · готово' : '';
      list.append(button(task.title + ' · ' + task.minutes + ' мин' + completed, () => {
        state.extra = task.id;
        switchTo('reserve');
      }));
    }
    return;
  }
  const task = bank.reserve.find((item) => item.id === state.extra);
  const attempt = state.extras[task.id] ??= { draft: {}, hints: 0, explained: false, values: null, applied: false };
  card.append(button('← Все дополнительные заказы', () => {
    state.extra = null;
    switchTo('reserve');
  }));
  card.append(element('h3', task.title), element('p', task.prompt));
  if (attempt.applied) {
    card.append(element('p', 'Дополнительный заказ готов.', 'solution'), reserveVisual(task, attempt.values, element));
  } else if (attempt.values) {
    card.append(element('p', 'Ответ принят. ' + resultText(task, attempt.values), 'solution'),
      button(task.action, () => {
        attempt.applied = true;
        switchTo('reserve');
      }, true));
  } else {
    card.append(buildForm(task, attempt, (result) => {
      attempt.values = result.doses;
      switchTo('reserve');
    }));
    renderHints(task, card, attempt);
  }
}

function render() {
  $('[data-screen="reserve"]').hidden = !state.opened;
  if (state.screen !== 'bench') $('#card').replaceChildren();
  if (state.screen !== 'reserve') $('#reserve-card').replaceChildren();
  for (const name of screens) {
    $('#' + name).hidden = state.screen !== name;
    const nav = $('[data-screen="' + name + '"]');
    if (state.screen === name) nav.setAttribute('aria-current', 'page');
    else nav.removeAttribute('aria-current');
  }
  if (state.screen === 'hall') renderHall();
  else if (state.screen === 'bench') renderBench();
  else if (state.screen === 'book') renderBook();
  else renderReserve();
}

async function start() {
  try {
    const response = await fetch('tasks.json?v=3');
    if (!response.ok) throw new Error('Task bank failed to load.');
    bank = await response.json();
    const validTask = (task) => (task.output?.fields ?? [task.output?.field])
      .every((id) => Number.isFinite(answerOf(task, id))) && task.hints?.length === 2;
    if (!Number.isInteger(bank.version) || !bank.orders?.length || bank.orders.some((order) =>
      !order.tasks?.length || !order.tasks.every(validTask)) || !bank.reserve?.length || !bank.reserve.every(validTask)) {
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
