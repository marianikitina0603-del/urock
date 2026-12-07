import { bank, levels } from './bank.mjs';
import { assignmentData, assignmentHash, geometryKey, MAX_LINES, parseAssignment, validateDrawable } from './assignments.mjs';
import { canonical, endpoints, formula, fromFormula, fromPoints, interval, pointLabel } from './math.mjs';
import { answerSvg, createBoard, download } from './graph.mjs';

const $ = id => document.getElementById(id);
const all = values => Array.from(values);
const element = (tag, content, className) => {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
};

function answerTable(assignment, includeAnswers) {
  const table = element('table');
  const headers = includeAnswers
    ? ['№', 'Функция', 'Промежуток', 'Левый конец', 'Правый конец']
    : ['№', 'Функция', 'Промежуток', 'Точка 1 (x₁; y₁)', 'Точка 2 (x₂; y₂)'];
  const heading = table.createTHead().insertRow();
  for (const headingText of headers) {
    const th = element('th', headingText);
    th.scope = 'col';
    heading.append(th);
  }
  const body = table.createTBody();
  assignment.lines.forEach((line, index) => {
    const row = body.insertRow();
    const points = includeAnswers ? endpoints(line).map(pointLabel) : ['(_______; _______)', '(_______; _______)'];
    for (const value of [index + 1, formula(line), interval(line), ...points]) row.insertCell().textContent = value;
  });
  return table;
}

function preparePrint(assignment, teacher) {
  const sheet = $('print-sheet');
  const source = assignment.level ? `Уровень «${levels[assignment.level - 1].title}»` : 'Пользовательское задание';
  const heading = element('h1', teacher ? `Графическая мастерская · ${assignment.title}` : 'Графическая мастерская · Секретный рисунок');
  const info = element('div', undefined, 'print-info');
  const count = assignment.lines.length;
  const ending = count % 100 >= 11 && count % 100 <= 14 ? 'отрезков'
    : count % 10 === 1 ? 'отрезок' : count % 10 >= 2 && count % 10 <= 4 ? 'отрезка' : 'отрезков';
  info.append(element('p', `${source} · ${count} ${ending}`));
  if (!teacher) info.append(element('p', 'Имя ____________________  Дата __________'));
  const instructions = element('p', teacher ? 'Формулы, промежутки и координаты крайних точек.' :
    'Вычисли обе крайние точки каждой функции. Запиши их координаты и построй отрезки на координатной плоскости.');
  const picture = answerSvg(assignment, { grid: true, blank: !teacher, colored: teacher, width: 720, height: 480 });
  picture.classList.add('print-art');
  picture.dataset.printInk = '';
  sheet.replaceChildren(heading, info, instructions, picture, answerTable(assignment, teacher));
}

export function setupTeacher({ customTasks, saveCustom, getCurrent, openTask }) {
  const dialog = $('teacher');
  const teacherSelect = $('teacher-task');
  const showTask = () => [...bank, ...customTasks()].find(task => task.id === teacherSelect.value) ?? bank[0];
  const builderBoard = createBoard($('builder-graph'));
  const teacherAnswer = $('teacher-answer');
  const fields = [1, 2, 3, 4].map(number => $(`custom-${number}`));
  const titleField = $('custom-title');
  const mode = $('constructor-mode');
  const color = $('custom-color');
  const undo = [];
  let lines = [], editing = null, revision = 0;
  let tab = 'catalog';

  function activateTab(next) {
    tab = next;
    $('teacher-catalog').hidden = tab !== 'catalog';
    $('constructor').hidden = tab !== 'builder';
    $('teacher-catalog-tab').setAttribute('aria-pressed', String(tab === 'catalog'));
    $('constructor-tab').setAttribute('aria-pressed', String(tab === 'builder'));
    if (tab === 'builder') refreshBuilder();
  }

  function hideAnswer() {
    teacherAnswer.hidden = true;
    teacherAnswer.replaceChildren();
    $('teacher-reveal').setAttribute('aria-expanded', 'false');
    $('teacher-reveal').textContent = 'Показать готовый ответ';
    $('share-output').hidden = true;
  }

  function refreshChoices(selected) {
    teacherSelect.replaceChildren();
    for (const level of levels) {
      const group = element('optgroup');
      group.label = level.title;
      for (const task of bank.filter(task => task.level === level.id)) group.append(new Option(task.title, task.id));
      teacherSelect.append(group);
    }
    const custom = customTasks();
    if (custom.length) {
      const group = element('optgroup');
      group.label = 'Пользовательские';
      group.append(...custom.map(task => new Option(task.title, task.id)));
      teacherSelect.append(group);
    }
    teacherSelect.value = selected;
    if (!teacherSelect.value) teacherSelect.selectedIndex = 0;
    const customList = $('custom-list');
    const previous = customList.value;
    customList.replaceChildren(...custom.map(task => new Option(task.title, task.id)));
    if (custom.some(task => task.id === previous)) customList.value = previous;
    if (!custom.length) customList.replaceChildren(new Option('Пока нет сохранённых заданий', ''));
    $('load-custom').disabled = !custom.length;
    hideAnswer();
  }

  function builderMessage(message = '', error = false) {
    const target = $('builder-status');
    target.hidden = !message;
    target.textContent = message;
    target.classList.toggle('error', error);
  }

  function refreshBuilder() {
    const preview = { id: `builder-${revision}`, title: 'Предпросмотр', lines };
    builderBoard.set(preview, all(lines.keys()));
    builderBoard.style({ colored: true });
    const list = $('builder-list');
    list.replaceChildren();
    if (!lines.length) list.append(element('p', 'Добавь первый отрезок, чтобы увидеть рисунок.', 'builder-row'));
    lines.forEach((line, index) => {
      const row = element('div', undefined, 'builder-row');
      row.classList.toggle('selected', editing === index);
      row.append(element('strong', `${index + 1}. ${formula(line)}  ·  ${interval(line)}`, 'math'));
      row.append(element('p', endpoints(line).map(pointLabel).join(' → '), 'math'));
      const actions = element('div', undefined, 'actions');
      const edit = element('button', 'Изменить', 'outline');
      edit.setAttribute('aria-label', `Изменить отрезок №${index + 1}`);
      edit.addEventListener('click', () => {
        editing = index;
        syncFields();
        refreshBuilder();
        fields[0].focus();
      });
      const remove = element('button', 'Удалить', 'text-button');
      remove.setAttribute('aria-label', `Удалить отрезок №${index + 1}`);
      remove.addEventListener('click', () => {
        remember();
        lines = lines.filter((_, position) => position !== index);
        cancelEdit();
        revision++;
        refreshBuilder();
        builderMessage('Отрезок удалён. Действие можно отменить.');
      });
      actions.append(edit, remove);
      row.append(actions);
      list.append(row);
    });
    $('undo').disabled = !undo.length;
    $('cancel-edit').hidden = editing === null;
    $('segment-submit').textContent = editing === null ? 'Добавить отрезок' : 'Сохранить отрезок';
  }

  function remember() {
    undo.push({ title: titleField.value, lines });
    if (undo.length > 100) undo.shift();
  }

  function syncFields() {
    const viaFormula = mode.value === 'formula';
    const labels = viaFormula ? ['k', 'b', 'a', 'c'] : ['x₁', 'y₁', 'x₂', 'y₂'];
    labels.forEach((symbol, i) => { $(`custom-label-${i + 1}`).textContent = symbol; });
    const line = lines[editing];
    if (!line) return;
    const numbers = viaFormula ? [line.k, line.b, line.a, line.c] : endpoints(line).flat();
    fields.forEach((input, i) => { input.value = canonical(numbers[i]); });
    color.value = line.color;
  }

  function cancelEdit() {
    editing = null;
    fields.forEach(input => { input.value = ''; });
  }

  function replaceDraft(task) {
    remember();
    lines = task.lines;
    titleField.value = task.title;
    cancelEdit();
    revision++;
    refreshBuilder();
  }

  function draftTask() {
    return parseAssignment(assignmentData({ title: titleField.value, lines }));
  }

  $('open-teacher').addEventListener('click', () => {
    refreshChoices(getCurrent().id);
    activateTab('catalog');
    dialog.showModal();
  });
  $('close-teacher').addEventListener('click', () => dialog.close());
  $('teacher-catalog-tab').addEventListener('click', () => activateTab('catalog'));
  $('constructor-tab').addEventListener('click', () => activateTab('builder'));
  teacherSelect.addEventListener('change', hideAnswer);

  $('teacher-play').addEventListener('click', () => {
    openTask(showTask());
    dialog.close();
  });
  $('teacher-reveal').addEventListener('click', () => {
    if (!teacherAnswer.hidden) return hideAnswer();
    const assignment = showTask();
    const svg = answerSvg(assignment);
    svg.classList.add('teacher-art');
    const table = element('div', undefined, 'table-wrap');
    table.append(answerTable(assignment, true));
    teacherAnswer.replaceChildren(element('h2', assignment.title), svg, table);
    teacherAnswer.hidden = false;
    $('teacher-reveal').setAttribute('aria-expanded', 'true');
    $('teacher-reveal').textContent = 'Скрыть ответ';
  });

  $('share').addEventListener('click', async () => {
    const link = new URL(location.href);
    link.hash = assignmentHash(showTask());
    $('share-link').value = link.href;
    $('share-output').hidden = false;
    try {
      await navigator.clipboard.writeText(link.href);
      $('share-status').textContent = 'Ссылка скопирована.';
    } catch {
      $('share-link').focus();
      $('share-link').select();
      $('share-status').textContent = 'Скопируй выделенную ссылку.';
    }
  });

  for (const [id, teacher] of [['print-student', false], ['print-teacher', true]]) {
    $(id).addEventListener('click', () => {
      preparePrint(showTask(), teacher);
      window.print();
    });
  }

  mode.addEventListener('change', () => {
    if (editing === null) fields.forEach(field => { field.value = ''; });
    syncFields();
  });
  $('segment-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      if (editing === null && lines.length >= MAX_LINES) throw new RangeError(`Лимит конструктора — ${MAX_LINES} отрезков.`);
      const [first, second, third, fourth] = fields.map(field => field.value);
      const style = { color: color.value, notation: mode.value === 'formula' && [first, second].some(value => /[.,]/.test(value)) ? 'decimal' : 'fraction' };
      const line = validateDrawable(mode.value === 'formula'
        ? fromFormula({ ...style, k: first, b: second, a: third, c: fourth })
        : fromPoints([first, second], [third, fourth], style));
      if (lines.some((existing, i) => i !== editing && geometryKey(existing) === geometryKey(line))) {
        throw new TypeError('Такой отрезок уже есть в рисунке.');
      }
      remember();
      const updating = editing !== null;
      lines = updating ? lines.map((prior, index) => index === editing ? line : prior) : [...lines, line];
      cancelEdit();
      revision++;
      refreshBuilder();
      builderMessage(updating ? 'Отрезок изменён.' : 'Отрезок добавлен.');
      fields[0].focus();
    } catch (error) {
      builderMessage(error.message, true);
    }
  });
  $('cancel-edit').addEventListener('click', () => { cancelEdit(); refreshBuilder(); builderMessage(); });
  $('undo').addEventListener('click', () => {
    const previous = undo.pop();
    if (!previous) return;
    lines = previous.lines;
    titleField.value = previous.title;
    revision++;
    cancelEdit();
    refreshBuilder();
    builderMessage('Последнее действие отменено.');
  });
  $('new-custom').addEventListener('click', () => {
    replaceDraft({ title: '', lines: [] });
    builderMessage('Создан новый черновик. Предыдущий можно вернуть кнопкой отмены.');
    titleField.focus();
  });
  $('load-custom').addEventListener('click', () => {
    const task = customTasks().find(item => item.id === $('custom-list').value);
    if (!task) return;
    replaceDraft(task);
    builderMessage('Задание загружено в конструктор.');
  });
  $('save-custom').addEventListener('click', () => {
    try {
      const assignment = draftTask();
      const saved = saveCustom(assignment);
      refreshChoices(assignment.id);
      builderMessage(saved ? 'Задание сохранено. Оно доступно во вкладке «Задания» и в каталоге ученика.' :
        'Задание доступно в этой вкладке. Для переноса сохрани JSON или ссылку.', !saved);
    } catch (error) { builderMessage(error.message, true); }
  });
  $('export-custom').addEventListener('click', () => {
    try {
      const assignment = draftTask();
      const json = JSON.stringify(assignmentData(assignment), null, 2);
      download(new Blob([json], { type: 'application/json;charset=utf-8' }), 'linear-art-task.json');
      builderMessage('Файл задания подготовлен.');
    } catch (error) { builderMessage(error.message, true); }
  });
  $('import-custom').addEventListener('click', () => $('json-file').click());
  $('json-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 200000) throw new RangeError('Размер файла должен быть не больше 200 КБ.');
      const assignment = parseAssignment(JSON.parse(await file.text()));
      replaceDraft(assignment);
      builderMessage('Файл загружен. Сохрани задание, чтобы открыть его ученику.');
    } catch (error) { builderMessage(`Импорт не выполнен. ${error.message}`, true); }
  });
}
