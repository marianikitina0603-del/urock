import { bank, levels } from './bank.mjs';
import { assignmentData, assignmentHash, decodeAssignment, parseAssignment } from './assignments.mjs';
import { checkAnswer, feedback } from './check-answer.mjs';
import { createBoard, exportDrawing, MONOCHROME_INK } from './graph.mjs';
import { display, endpoints, evaluate, formula, interval, mul, pointLabel } from './math.mjs';
import { emptyProgress, progressStorageKey, read, readProgress, tally, updateProgress, write } from './storage.mjs';

const $ = id => document.getElementById(id);
const make = (tag, content, className) => {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
};

const board = createBoard($('board'));
const fields = ['x1', 'y1', 'x2', 'y2'].map($);
const catalog = $('task');
const functionList = $('functions');
const preferences = read('preferences', {}) ?? {};
const savedTasks = new Map();
const saved = read('custom', []);
if (Array.isArray(saved)) {
  for (const data of saved) {
    try {
      const assignment = parseAssignment(data);
      savedTasks.set(assignment.id, assignment);
    } catch { /* An invalid saved assignment must not prevent the workshop from opening. */ }
  }
}

const customTasks = () => [...savedTasks.values()];
let current;
let progress;
let selectedLevel = 1;
let storageAvailable = true;
let linkError = '';

async function persist(change) {
  const assignment = current;
  const { reset } = progress;
  const result = await updateProgress(assignment, latest => latest.reset === reset && change(latest));
  if (assignment !== current) return null;
  progress = { ...readProgress(assignment), active: progress.active };
  if (result.saved !== null) storageAvailable = result.saved;
  return result;
}

function saveCustom(task) {
  savedTasks.set(task.id, task);
  const stored = write('custom', customTasks().map(assignmentData));
  if (current) renderCatalog();
  return stored;
}

function status(target, message = '', error = false) {
  target.hidden = !message;
  target.textContent = message;
  target.classList.toggle('error', error);
}

function showFeedback(message, error = false, invalid = []) {
  status($('feedback'), message, error);
  fields.forEach((field, index) => {
    if (invalid.includes(index)) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', 'feedback');
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  });
}

function taskNumber(task, tasks) {
  return `Рисунок ${tasks.indexOf(task) + 1}`;
}

function renderCatalog() {
  const levelButtons = $('levels');
  const former = document.activeElement?.dataset.level;
  levelButtons.replaceChildren();
  for (const level of levels) {
    const button = make('button', level.title);
    button.type = 'button';
    button.dataset.level = level.id;
    button.setAttribute('aria-pressed', String(current.level === level.id));
    button.addEventListener('click', () => {
      if (current.level === level.id) return;
      const tasks = bank.filter(task => task.level === level.id);
      const remembered = read(`last-level.${level.id}`, null);
      openTask(tasks.find(task => task.id === remembered) ?? tasks[0]);
    });
    levelButtons.append(button);
    if (former === String(level.id)) button.focus({ preventScroll: true });
  }
  $('level-description').textContent = current.level
    ? levels[current.level - 1].description : 'Пользовательские задания преподавателя';
  catalog.replaceChildren();
  const levelTasks = bank.filter(task => task.level === selectedLevel);
  const addGroup = (tasks, label, custom = false) => {
    const group = document.createElement('optgroup');
    group.label = label;
    for (const task of tasks) {
      const completed = readProgress(task).entries.every(entry => entry.state);
      const generic = custom ? `Свой рисунок ${tasks.indexOf(task) + 1}` : taskNumber(task, tasks);
      const label = completed ? `✓ ${generic} · ${task.title}` : `${generic} · ${task.lines.length} отр.`;
      group.append(new Option(label, task.code ?? task.id));
    }
    catalog.append(group);
  };
  addGroup(levelTasks, levels[selectedLevel - 1].title);
  if (savedTasks.size) addGroup(customTasks(), 'Пользовательские', true);
  catalog.value = current.code ?? current.id;
}

function showHint() {
  const line = current.lines[progress.active];
  const count = progress.entries[progress.active].hints;
  const [a, b] = [line.a, line.c];
  const substitution = x => `${display(line.k)} · (${display(x)}) + (${display(line.b)})`;
  const hints = [
    '',
    'Возьми левую и правую границы промежутка. Подставь каждую вместо x в формулу, чтобы вычислить соответствующий y.',
    `Подставь x = ${display(a)} для одного конца и x = ${display(b)} для другого. Вводить точки можно в любом порядке.`,
    `Для x = ${display(a)} получаем y = ${substitution(a)}.\nДля x = ${display(b)} получаем y = ${substitution(b)}.\nВыполни вычисления.`,
    [a, b].map(x => `При x = ${display(x)}: y = ${substitution(x)} = (${display(mul(line.k, x))}) + (${display(line.b)}) = ${display(evaluate(line, x))}.`).join('\n')
      + `\nКонцы отрезка ${endpoints(line).map(pointLabel).join(' и ')}.`,
  ];
  status($('hint-text'), hints[count]);
  const button = $('hint');
  button.disabled = count >= 4 || !!progress.entries[progress.active].state;
  button.textContent = count >= 4 ? 'Все подсказки' : count ? `Подсказка ${count + 1}/4` : 'Подсказка';
}

function renderFunctions(rebuild) {
  if (rebuild) {
    functionList.replaceChildren();
    current.lines.forEach((line, index) => {
      const item = document.createElement('li');
      const button = make('button', '', 'function-button');
      button.type = 'button';
      button.append(make('span', index + 1, 'row-number'), make('span', formula(line), 'math row-formula'),
        make('span', interval(line), 'math row-interval'));
      button.addEventListener('click', () => {
        progress.active = index;
        void persist(latest => { latest.active = index; });
        showFeedback();
        renderSelection();
        renderProgress();
        if (!progress.entries[index].state) {
          if (matchMedia('(max-width: 760px)').matches) {
            $('answer').scrollIntoView({ block: 'center' });
          }
          fields[0].focus({ preventScroll: true });
        }
      });
      item.append(button);
      functionList.append(item);
    });
  }
  [...functionList.children].forEach((item, index) => {
    const button = item.firstElementChild;
    const complete = !!progress.entries[index].state;
    button.classList.toggle('done', complete);
    button.firstElementChild.textContent = complete ? '✓' : index + 1;
    button.setAttribute('aria-label', `Функция ${index + 1}, ${formula(current.lines[index])}, ${interval(current.lines[index])}${complete ? ', построена' : ''}`);
    if (index === progress.active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}

function renderSelection() {
  const line = current.lines[progress.active];
  const entry = progress.entries[progress.active];
  $('active-number').textContent = `№ ${progress.active + 1}`;
  $('active-formula').textContent = formula(line);
  $('active-interval').textContent = interval(line);
  fields.forEach((field, i) => {
    field.value = entry.draft[i];
    field.readOnly = !!entry.state;
  });
  const button = $('check-answer');
  button.disabled = !!entry.state;
  button.textContent = entry.state ? 'Отрезок построен' : 'Проверить и построить';
  showHint();
}

function renderProgress() {
  const totals = tally(progress);
  const target = current.lines.length;
  const complete = totals.done === target;
  $('counter').textContent = `${totals.done} / ${target}`;
  const meter = $('progress');
  meter.max = target;
  meter.value = totals.done;
  $('progress-note').textContent = !storageAvailable ? 'Браузер не смог сохранить работу. Она доступна в этой вкладке.' :
    complete ? 'Рисунок завершён.' : totals.done ? 'Выбирай любую оставшуюся функцию.' : 'Можно начать с любой функции.';
  $('completion').hidden = !complete;
  $('picture-title').textContent = complete ? current.title : '';
  $('completion-stats').textContent = complete
    ? `Самостоятельно — ${totals.independent}. С подсказками — ${totals.hinted}. После разбора координат — ${totals.shown}. Ошибки — ${totals.errors}. Подсказки — ${totals.hints}.`
    : '';
  const indices = progress.entries.flatMap((entry, index) => entry.state ? [index] : []);
  board.set(current, indices);
  board.style({
    grid: !complete || $('grid').checked,
    labels: $('labels').checked,
    colored: complete ? $('color').checked : false,
  });
  $('board').setAttribute('aria-label', complete ? `Координатная плоскость. ${current.title}` :
    `Координатная плоскость. Построено ${totals.done} из ${target} отрезков`);
  $('board-caption').textContent = complete ? 'Все отрезки построены.' : 'Здесь появятся проверенные отрезки.';
  $('labels').disabled = complete && !$('grid').checked;
  renderFunctions(false);
}

function openTask(task, updateUrl = true) {
  if (task.level) selectedLevel = task.level;
  if (!task.level && !savedTasks.has(task.id)) saveCustom(task);
  current = task;
  progress = readProgress(task);
  $('grid').checked = true;
  const hasColor = task.lines.some(line => line.color.toLowerCase() !== MONOCHROME_INK);
  $('color-option').hidden = !hasColor;
  $('color').checked = hasColor;
  functionList.scrollTop = 0;
  board.fit();
  showFeedback();
  status($('export-status'));
  if (updateUrl) {
    history.replaceState(null, '', assignmentHash(task));
    linkError = '';
  }
  write('current', task.id);
  if (task.level) write(`last-level.${task.level}`, task.id);
  renderCatalog();
  renderFunctions(true);
  renderSelection();
  renderProgress();
  if (linkError) showFeedback(linkError, true);
}

function taskFromLink() {
  try {
    if (location.hash.startsWith('#custom=')) return decodeAssignment(location.hash);
    if (location.hash.startsWith('#task=')) {
      const key = decodeURIComponent(location.hash.slice(6));
      const found = bank.find(task => task.code === key || task.id === key);
      if (found) {
        const canonical = assignmentHash(found);
        if (location.hash !== canonical) history.replaceState(null, '', canonical);
        return found;
      }
      throw new Error('Рисунок отсутствует в каталоге.');
    }
  } catch {
    linkError = 'Не удалось открыть задание по этой ссылке. Выбери рисунок в каталоге.';
  }
  return null;
}

window.addEventListener('storage', event => {
  if (!current || event.key !== progressStorageKey(current)) return;
  const { active, reset } = progress;
  const previous = progress.entries[active];
  progress = { ...readProgress(current), active };
  const entry = progress.entries[active];
  if (progress.reset !== reset || entry.state !== previous.state) {
    showFeedback();
    renderSelection();
  } else {
    showHint();
  }
  renderProgress();
  if (progress.reset !== reset || progress.entries.every(line => line.state)) renderCatalog();
});

fields.forEach((input, index) => {
  input.addEventListener('input', () => {
    const { active } = progress;
    const value = input.value;
    progress.entries[active].draft[index] = value;
    void persist(latest => {
      const entry = latest.entries[active];
      if (entry.state) return false;
      entry.draft[index] = value;
    });
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  });
});

$('answer').addEventListener('submit', async event => {
  event.preventDefault();
  const { active } = progress;
  if (progress.entries[active].state) return;
  const draft = fields.map(field => field.value);
  const result = checkAnswer(current.lines[active], draft);
  const saved = await persist(latest => {
    const entry = latest.entries[active];
    if (entry.state) return false;
    entry.draft = draft;
    if (result.code === 'correct') {
      entry.state = entry.hints === 4 ? 'shown' : entry.hints ? 'hinted' : 'independent';
    } else if (result.code !== 'missing') entry.errors++;
  });
  if (!saved) return;

  const complete = progress.entries.every(line => line.state);
  if (progress.active === active) {
    if (!saved.applied) {
      showFeedback();
      renderSelection();
    } else if (result.code === 'correct') {
      showFeedback(complete ? `Рисунок готов. ${current.title}.` : 'Верно. Отрезок появился на плоскости.');
      renderSelection();
    } else {
      showFeedback(feedback[result.code], true, result.fields);
      fields[result.fields[0]]?.focus({ preventScroll: true });
    }
  }
  renderProgress();
  if (complete) renderCatalog();
});

$('hint').addEventListener('click', async () => {
  const { active } = progress;
  const saved = await persist(latest => {
    const entry = latest.entries[active];
    if (entry.state || entry.hints >= 4) return false;
    entry.hints++;
  });
  if (saved && progress.active === active) showHint();
});
catalog.addEventListener('change', () => {
  const task = bank.find(task => task.code === catalog.value) ?? savedTasks.get(catalog.value);
  if (task) openTask(task);
});
$('next-task').addEventListener('click', () => {
  const choices = current.level ? bank : customTasks();
  const index = choices.indexOf(current);
  const after = [...choices.slice(index + 1), ...choices.slice(0, index + 1)];
  const next = after.find(task => readProgress(task).entries.some(entry => !entry.state)) ?? after[0];
  if (next && next.id !== current.id) {
    openTask(next);
    catalog.focus();
  } else {
    openTask(bank.find(task => readProgress(task).entries.some(entry => !entry.state)) ?? bank[0]);
    catalog.focus();
  }
});
$('reset-task').addEventListener('click', () => {
  $('reset-dialog').returnValue = '';
  $('reset-dialog').showModal();
});
$('reset-dialog').addEventListener('close', async event => {
  if (event.target.returnValue !== 'reset') return;
  const assignment = current;
  const saved = await persist(latest => Object.assign(latest, emptyProgress(assignment, latest.reset + 1)));
  if (!saved) return;
  progress.active = 0;
  $('grid').checked = true;
  $('color').checked = !$('color-option').hidden;
  board.fit();
  showFeedback('Текущее задание сброшено.');
  renderSelection();
  renderProgress();
  renderCatalog();
});

$('labels').checked = preferences.labels !== false;
$('labels').addEventListener('change', () => {
  write('preferences', { labels: $('labels').checked });
  renderProgress();
});
$('grid').addEventListener('change', renderProgress);
$('color').addEventListener('change', renderProgress);
$('zoom-in').addEventListener('click', () => board.zoom(1.25));
$('zoom-out').addEventListener('click', () => board.zoom(0.8));
$('zoom-reset').addEventListener('click', board.fit);

for (const format of ['png', 'svg']) {
  $(`save-${format}`).addEventListener('click', async () => {
    try {
      await exportDrawing(current, format, $('color').checked);
      status($('export-status'), `Файл ${format.toUpperCase()} подготовлен.`);
    } catch {
      status($('export-status'), 'Не удалось сохранить рисунок. Попробуй ещё раз.', true);
    }
  });
}

window.addEventListener('hashchange', () => {
  linkError = '';
  const task = taskFromLink();
  if (task) openTask(task, false);
  else if (linkError) showFeedback(linkError, true);
});
const lastTask = read('current', null);
openTask(taskFromLink() ?? bank.find(task => task.id === lastTask) ?? savedTasks.get(lastTask) ?? bank[0], false);

if (new URLSearchParams(location.search).get('mode') === 'teacher') {
  const { setupTeacher } = await import('./teacher.mjs');
  setupTeacher({ customTasks, saveCustom, getCurrent: () => current });
  const button = $('open-teacher');
  button.hidden = false;
  button.click();
}
