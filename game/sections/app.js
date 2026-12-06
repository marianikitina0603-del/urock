import { models, givenPoints, sectionOf, shapeNames } from './geometry.js';
import {
  tools, edgeRef, faceRef, accepts, entityAt, describe, initialConstruction, perform,
  restoreConstruction, isComplete, relatedHighlights,
} from './construction.js';
import { analyticGuide, solutionPlan } from './solutions.js';
import { tasks, tasksForMode, loadTask, levels } from './bank.js';
import { checkPrediction } from './prediction.js';
import { createDiagram, makeScene } from './visualization.js';
import {
  progressKey, legacyKey, progressKinds, readProgress, countProgress, recordExplanation,
  recordPrediction, showConstructionHelp, saveConstruction, resetConstruction,
} from './progress.js';
import { readTeachingLink, taskLink } from './links.js';
import { introScene, introSteps, traceCases, traceIntro } from './learning.js';

const $ = id => document.getElementById(id);
const modeNames = ['explore', 'predict', 'basics', 'trace', 'practice', 'teacher'];
const learningNames = ['intro', 'trace-demo'];
const modeDefaults = { basics: '10', trace: '28' };
const lessonPresets = {
  basics: [['10', 'Стороны на гранях'], ['40', 'Продление прямой'], ['20', 'Параллельные грани']],
  trace: [['28', 'След пересекает основание'], ['29', 'След вне основания'], ['19', 'Параллельный случай']],
};
const layerNames = ['Многогранник и точки', 'Секущая плоскость', 'Пересечения с гранями', 'Многоугольник сечения', 'Отсечённая часть'];
const layerDescriptions = [
  'Три различные точки, которые не лежат на одной прямой, задают секущую плоскость.',
  'Голубой участок изображает бесконечную плоскость σ. Она продолжается во всех направлениях.',
  'Пунктир показывает отрезки пересечения с гранями. Прямые пересечения плоскостей продолжаются за пределами граней.',
  'Сечение состоит из всех общих точек плоскости σ и многогранника. Его внутренняя область закрашена зелёным.',
  'Выберите, какую часть оставить по одну сторону от плоскости. Зелёная грань показывает срез.',
];
const geometryMessages = {
  duplicate: 'Две заданные точки совпали. Разведите их, чтобы задать плоскость.',
  collinear: 'Три точки лежат на одной прямой. Через эту прямую можно провести бесконечно много плоскостей.',
  edge: 'У плоскости и многогранника общее ребро. Многоугольного сечения нет.',
  point: 'У плоскости и многогранника одна общая точка. Многоугольного сечения нет.',
};

function safeRead(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null');
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

const progress = readProgress(safeRead(progressKey), safeRead(legacyKey));
const selection = new URLSearchParams(location.search);
const teachingLink = readTeachingLink(selection);
const requestedMode = selection.get('mode');
const deepLearning = learningNames.includes(requestedMode);
let returnMode = requestedMode === 'trace-demo' ? 'trace' :
  modeNames.includes(progress.mode) ? progress.mode : 'explore';
let mode = [...modeNames, ...learningNames].includes(requestedMode) ? requestedMode : returnMode;
const requestedTask = loadTask(selection.get('task')) || loadTask(progress.task);
let task = modeTask(deepLearning ? returnMode : mode, requestedTask, teachingLink?.modelId);
let modeNotice = teachingLink?.invalid
  ? 'Положение точек в ссылке прочитать не удалось. Показаны точки задания.'
  : requestedTask && requestedTask.id !== task.id && (mode === 'trace' || mode === 'basics') ? modeTaskNotice(requestedTask) : '';
let filter = '';
let specs = (teachingLink?.specs || task.specs).map(spec => [...spec]);
let given = givenPoints(task.model, specs);
let section = sectionOf(task.model, given);
let starting = initialConstruction(given);
let work = restoreConstruction(task.model, task.given, progress.attempts[task.id]?.actions);
let layer = 1;
let cut = 0;
let faceOpacity = .55;
let showHelpers = true;
let extensions = new Set();
let activePoint = null;
let hover = null;
let focus = [];
let errors = [];
let tool = 'select';
let operands = [];
let workFeedback = null;
let hintLevel = 0;
let selectedHint = null;
let teacherHidden = false;
let teacherGuide = false;
let guidePosition = 0;
let cachedGuide = [];
let prediction;
let predictionResult;
let predictionCounted = false;
let predictionPick;
let normalView = false;
let toastTimer;
let fullscreenFallback = false;
let learningStep = 0;
let learningAnswer = null;
let traceCase = traceCases.find(example => example.id === selection.get('case')) || traceCases[0];

const canEdit = () => mode === 'explore' || mode === 'teacher';
const learning = () => learningNames.includes(mode);
const custom = () => specs.some(([edge, t], index) => edge !== task.specs[index][0] || t !== task.specs[index][1]);
const guiding = () => mode === 'basics' || mode === 'trace' || (mode === 'teacher' && teacherGuide);
const guideStep = () => guiding() && guidePosition > 0 ? cachedGuide[guidePosition - 1] : null;
const displayState = () => mode === 'practice' ? work : guideStep()?.state || starting;

function save() {
  try {
    progress.task = task.id;
    progress.mode = learning() ? returnMode : mode;
    localStorage.setItem(progressKey, JSON.stringify(progress));
  } catch {
    // The trainer remains usable when storage is disabled.
  }
}

function explainTask() {
  if (custom()) return;
  recordExplanation(progress, task.id);
  save();
  renderProgress();
}

function resetPrediction() {
  prediction = { edges: new Set(), faces: new Set(), count: '', shape: '' };
  predictionResult = null;
  predictionPick = 'edge';
  predictionCounted = false;
}

function node(tag, className = '', label = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (label) element.textContent = label;
  return element;
}

function button(label, className, action, selected) {
  const item = node('button', className, label);
  item.type = 'button';
  if (selected !== undefined) pressed(item, selected);
  if (action) item.addEventListener('click', action);
  return item;
}

function pressed(item, selected) {
  item.setAttribute('aria-pressed', String(Boolean(selected)));
}

function fillOptions(select, options, value) {
  select.replaceChildren(...options.map(([id, title]) => new Option(title, id)));
  select.value = value;
}

function renderProgress() {
  $('bank-size').textContent = tasks.length;
  const counts = countProgress(progress);
  $('progress-counts').replaceChildren(...progressKinds.map(([kind, label]) => {
    const metric = node('div', 'progress-metric');
    const value = node('dd', '', String(counts[kind]));
    value.dataset.progress = kind;
    metric.append(node('dt', '', label), value);
    return metric;
  }));
  $('legacy-progress').hidden = !progress.legacy.length;
  $('legacy-progress').textContent = 'Старые отметки без указания режима: ' + progress.legacy.length + '.';
  renderTaskStatus();
}

function visibleTasks() {
  return tasksForMode(mode).filter(item => item.modelId === task.modelId && (!filter || String(item.level) === filter));
}

function modeTask(targetMode, preferred, manualModel) {
  const eligible = tasksForMode(targetMode);
  const modelId = manualModel || preferred?.modelId;
  if (preferred && preferred.modelId === modelId && eligible.some(item => item.id === preferred.id)) return preferred;
  const preferredId = modeDefaults[targetMode] || '01';
  const next = eligible.find(item => item.id === preferredId && item.modelId === modelId) ||
    eligible.find(item => item.modelId === modelId) || eligible.find(item => item.id === preferredId) || eligible[0];
  return loadTask(next.id);
}

function modeTaskNotice(previous) {
  const name = mode === 'trace' ? 'Метод следов' : 'Основы построения';
  return 'В режиме «' + name + '» открыто подходящее задание № ' + task.id +
    '. Задание № ' + previous.id + ' доступно в режиме «Самостоятельно».';
}

function renderTaskStatus() {
  const record = custom() ? null : progress.records[task.id];
  const labels = progressKinds.filter(([kind]) => record?.[kind]).map(([, label]) => node('span', '', label));
  $('task-status').hidden = !labels.length;
  $('task-status').replaceChildren(...labels);
}

function renderBank() {
  const eligible = tasksForMode(mode);
  fillOptions($('model'), Object.values(models).filter(model => eligible.some(item => item.modelId === model.id))
    .map(model => [model.id, model.title]), task.modelId);
  const availableLevels = new Set(eligible.map(item => item.level));
  fillOptions($('level'), [['', 'Все уровни'], ...levels.map((level, index) => [index + 1, (index + 1) + ' · ' + level])
    .filter(([id]) => availableLevels.has(id))], filter);
  const matching = visibleTasks();
  if (!matching.some(item => item.id === task.id)) filter = '';
  $('level').value = filter;
  const current = visibleTasks();
  fillOptions($('task'), current.map(item => [item.id, '№ ' + item.id + ' · ' + item.title]), task.id);
  const index = current.findIndex(item => item.id === task.id);
  $('task-back').disabled = index <= 0;
  $('task-next').disabled = index >= current.length - 1;
  const presets = lessonPresets[mode];
  $('lesson-presets').hidden = !presets;
  $('lesson-presets').replaceChildren(...(presets || []).map(([id, label]) =>
    button(label, 'button small', () => setTask(id), task.id === id)));
  if (mode === 'trace') $('lesson-presets').append(button('Как возникает след', 'button small', () => changeMode('trace-demo')));
}

function renderContext() {
  $('task-number').textContent = custom() ? 'Свободное построение' : 'Задание ' + task.id + ' · Уровень ' + task.level;
  $('task-title').textContent = custom() ? task.model.title : task.title;
  $('given-chips').replaceChildren(...given.map(point => {
    const make = canEdit()
      ? button('', 'given-chip', () => choosePoint(point.id), point.id === activePoint)
      : node('span', 'given-chip');
    if (!canEdit()) make.dataset.entity = point.id;
    make.append(node('strong', '', point.label + ' ∈ ' + point.edgeId),
      node('small', '', Math.round(point.t * 100) + '%'));
    return make;
  }));
  const warning = section.kind === 'face'
    ? 'Плоскость σ совпадает с плоскостью грани ' + section.coincidentFace.id +
      '. Сечение равно всей грани. Общая часть этих плоскостей тоже является плоскостью.'
    : geometryMessages[section.kind];
  $('free-case').hidden = !warning || teacherHidden;
  $('free-case').textContent = warning || '';
  $('mode-notice').hidden = !modeNotice;
  $('mode-notice').textContent = modeNotice;
  renderTaskStatus();
}

function changeMode(next) {
  if (![...modeNames, ...learningNames].includes(next) || mode === next) return;
  const wasEditable = canEdit();
  const previous = task;
  if (!learning()) returnMode = mode;
  mode = next;
  if (learning()) {
    learningStep = 0;
    learningAnswer = null;
    traceCase = traceCases[0];
    space.reset();
    return paintAll();
  }
  const nextTask = modeTask(next, task);
  if (nextTask.id !== task.id) {
    task = nextTask;
    return setTask(task.id, modeTaskNotice(previous));
  }
  modeNotice = '';
  resetView();
  if (!canEdit() || !wasEditable) {
    specs = task.specs.map(spec => [...spec]);
    calculate();
  }
  paintAll();
  save();
}

function resetView() {
  layer = 1;
  cut = 0;
  activePoint = null;
  focus = [];
  hover = null;
  errors = [];
  teacherHidden = false;
  teacherGuide = false;
  guidePosition = 0;
  operands = [];
  tool = 'select';
  workFeedback = null;
  hintLevel = 0;
  selectedHint = null;
  resetPrediction();
  normalView = false;
  space.reset();
}

function setTask(id, notice = '') {
  const next = loadTask(id);
  if (!next || !tasksForMode(mode).some(item => item.id === id)) return;
  task = next;
  modeNotice = notice;
  specs = task.specs.map(spec => [...spec]);
  work = restoreConstruction(task.model, task.given, progress.attempts[task.id]?.actions);
  resetView();
  calculate();
  extensions = new Set();
  paintAll();
  save();
}

function calculate() {
  given = givenPoints(task.model, specs);
  section = sectionOf(task.model, given);
  starting = initialConstruction(given);
}

function selectModel(id) {
  const eligible = tasksForMode(mode);
  const next = eligible.find(item => item.modelId === id && filter && String(item.level) === filter) ||
    eligible.find(item => item.modelId === id && item.level === task.level) ||
    eligible.find(item => item.modelId === id);
  if (next) setTask(next.id);
}

function selectLevel(level) {
  filter = level;
  if (!level || String(task.level) === level) return renderBank();
  const next = visibleTasks()[0] || tasksForMode(mode).find(item => String(item.level) === level);
  if (next) setTask(next.id);
}

function effectiveLayer() {
  if (mode === 'predict') return predictionResult ? 4 : 1;
  if (mode === 'practice') return isComplete(work, section) ? 4 : 1;
  if (mode === 'teacher' && teacherHidden) return 1;
  if (guiding()) {
    if (guidePosition && guidePosition === cachedGuide.length && section.sides?.length) return 4;
    return guideStep()?.layer || (mode === 'teacher' ? layer : 1);
  }
  return layer;
}

function updateGeometry() {
  if (learning()) return drawLesson();
  const displayed = effectiveLayer();
  const scene = makeScene(task.model, section, displayState(), {
    layer: displayed, faceOpacity, showHelpers, cut,
    extensionIds: new Set([...extensions, ...(guideStep()?.extensions || [])]),
    previewLine: guideStep()?.previewLine,
  });
  space.update(scene);
  school.update(scene);
  $('normal-view').disabled = !section.sides?.length || (displayed < 3 && !canEdit()) || teacherHidden ||
    (mode === 'teacher' && teacherGuide && displayed < 3);
  if ($('normal-view').disabled && normalView) setNormal(false);
  updateHighlights();
}

function updateHighlights() {
  if (!prediction) return;
  if (learning()) {
    for (const view of document.querySelectorAll('.diagram-svg')) {
      view.dataset.pick = '';
      for (const item of view.querySelectorAll('[data-entity]')) {
        item.classList.toggle('is-highlight', mode === 'trace-demo' && learningStep === 0 &&
          item.dataset.entity === faceRef(traceCase.model.base.id));
        item.classList.remove('is-choice', 'is-error');
      }
    }
    return;
  }
  const active = guideStep();
  const hints = hintLevel >= 2 && selectedHint ? selectedHint.info.focus : [];
  const highlights = relatedHighlights(task.model, displayState(), [
    ...focus, ...operands, ...hints, ...(active?.focus || []), ...(active?.emphasis || []), ...(hover ? [hover] : []),
    ...(activePoint && canEdit() ? [activePoint] : []),
  ]);
  const wrong = new Set(errors);
  const selected = new Set();
  if (mode === 'predict') {
    for (const id of prediction.edges) selected.add(edgeRef(id));
    for (const id of prediction.faces) selected.add(faceRef(id));
    for (const id of predictionResult?.edges.extra || []) wrong.add(edgeRef(id));
    for (const id of predictionResult?.faces.extra || []) wrong.add(faceRef(id));
  }
  for (const svg of document.querySelectorAll('.diagram-svg')) {
    svg.dataset.pick = mode === 'predict' ? predictionPick : mode === 'practice'
      ? tools[tool].inputs?.[operands.length] || '' : '';
  }
  for (const item of document.querySelectorAll('.diagram-svg [data-entity]')) {
    const id = item.dataset.entity;
    item.classList.toggle('is-highlight', highlights.has(id));
    item.classList.toggle('is-choice', selected.has(id));
    item.classList.toggle('is-error', wrong.has(id));
  }
}

function selectOnDiagram(id) {
  if (learning()) return;
  const entity = entityAt(task.model, displayState(), id);
  if (!entity) return;
  if (mode === 'predict' && entity.type === predictionPick) return togglePrediction(entity.type, entity.label);
  if (mode === 'practice') return takeOperand(id);
  focus = [id];
  if (canEdit() && entity.type === 'point' && entity.given) return choosePoint(entity.id);
  if (canEdit() && entity.type === 'edge' && activePoint) return editPoint(activePoint, entity.label);
  showSelection(entity);
  updateHighlights();
}

function showSelection(entity) {
  $('diagram-selection').textContent = entity ? ({
    edge: 'Ребро ', face: 'Грань ', vertex: 'Вершина ', point: 'Точка ',
  }[entity.type] || '') + entity.label : '';
}

function hoverOnDiagram(id) {
  if (hover === id) return;
  hover = id;
  updateHighlights();
}

function dragEdge(id) {
  if (!canEdit()) return null;
  const point = given.find(point => point.id === id);
  return point ? task.model.edgeById[point.edgeId] : null;
}

function setNormal(enabled) {
  normalView = enabled;
  pressed($('normal-view'), enabled);
  space.lookNormal(enabled);
}

const diagramSettings = {
  onPick: selectOnDiagram, onHover: hoverOnDiagram, dragEdge,
  onDrag: (id, t) => editPoint(id, null, t),
  onPaint: updateHighlights, onOrbit: enabled => setNormal(enabled),
};
const space = createDiagram($('space'), diagramSettings);
const school = createDiagram($('school'), { ...diagramSettings, school: true });

function choosePoint(id) {
  activePoint = activePoint === id ? null : id;
  focus = activePoint ? [activePoint] : [];
  renderContext();
  syncEditors();
  showSelection(given.find(point => point.id === activePoint));
  updateHighlights();
}

function editPoint(id, edge, t) {
  const index = given.findIndex(point => point.id === id);
  if (index < 0 || !canEdit()) return;
  const [beforeEdge, beforeT] = specs[index];
  const updated = [edge || beforeEdge, typeof t === 'number' ? Math.round(t * 100) / 100 : beforeT];
  activePoint = id;
  focus = [id, edgeRef(updated[0])];
  if (updated[0] !== beforeEdge || updated[1] !== beforeT) {
    specs[index] = updated;
    calculate();
    if (!section.plane) layer = 1;
    else if (layer === 5 && section.kind !== 'polygon') layer = 4;
    if (layer !== 5) cut = 0;
    if (teacherGuide) {
      guidePosition = 0;
      refreshGuide();
      renderGuide();
    }
  }
  renderContext();
  syncEditors();
  renderLayers();
  showSelection(given[index]);
  updateGeometry();
}

function makeEditors() {
  $('point-editors').replaceChildren(...given.map(point => {
    const field = node('div', 'point-editor');
    field.dataset.point = point.id;
    const choose = button(point.label, 'chip', () => choosePoint(point.id), point.id === activePoint);
    choose.setAttribute('aria-label', 'Выбрать точку ' + point.label);
    const edge = node('select');
    edge.setAttribute('aria-label', 'Ребро точки ' + point.label);
    fillOptions(edge, task.model.edges.map(item => [item.id, item.id]), point.edgeId);
    edge.addEventListener('change', () => editPoint(point.id, edge.value));
    const range = node('input');
    range.type = 'range';
    range.min = '0';
    range.max = '100';
    range.step = '1';
    range.setAttribute('aria-label', 'Положение точки ' + point.label + ' на ребре');
    range.addEventListener('input', () => editPoint(point.id, null, Number(range.value) / 100));
    field.append(choose, edge, node('output'), range);
    return field;
  }));
  syncEditors();
}

function syncEditors() {
  for (const point of given) {
    const field = $('point-editors').querySelector('[data-point="' + point.id + '"]');
    if (!field) continue;
    const percentage = Math.round(point.t * 100);
    field.classList.toggle('active', point.id === activePoint);
    pressed(field.querySelector('button'), point.id === activePoint);
    field.querySelector('select').value = point.edgeId;
    field.querySelector('input').value = percentage;
    field.querySelector('output').textContent = percentage + '%';
  }
  $('restore-points').hidden = !custom();
}

function setLayer(next) {
  if (!canEdit() || (teacherHidden && next > 1)) return;
  if (next === 5 && section.kind !== 'polygon') return;
  if (next > 1 && !section.plane) return;
  if (mode === 'teacher' && teacherGuide) {
    teacherGuide = false;
    guidePosition = 0;
    renderGuide();
  }
  layer = next;
  cut = next === 5 ? (cut || 1) : 0;
  if (layer >= 4) explainTask();
  renderLayers();
  updateGeometry();
}

function renderLayers() {
  $('advance-layer-view').hidden = !canEdit() || guiding();
  if (!canEdit()) return;
  $('layer-caption').textContent = teacherHidden ? 'Ответ скрыт. Можно продолжать изменять положение точек.' :
    layerDescriptions[layer - 1];
  for (const option of $('layers').children) {
    const number = Number(option.dataset.layer);
    pressed(option, number === layer);
    option.disabled = number > 1 && (teacherHidden || !section.plane || (number === 5 && section.kind !== 'polygon'));
  }
  $('layer-next').disabled = layer === 5 || teacherHidden || !section.plane || (layer === 4 && section.kind !== 'polygon');
  $('advance-layer-view').disabled = $('layer-next').disabled;
  $('advance-layer-view').textContent = layer < 5 ? 'Слой ' + (layer + 1) + ' →' : '5 слоёв';
  $('cut-controls').hidden = layer !== 5 || teacherHidden || section.kind !== 'polygon';
  for (const option of $('cut-picks').children) pressed(option, Number(option.dataset.cut) === cut);
  $('teacher-options').hidden = mode !== 'teacher';
  $('toggle-answer').textContent = teacherHidden ? 'Показать ответ' : 'Скрыть ответ';
  pressed($('toggle-guide'), teacherGuide);
  $('toggle-guide').disabled = teacherHidden;
}

function makeLayers() {
  $('layers').replaceChildren(...layerNames.map((name, index) => {
    const option = button('', 'button layer-button', () => setLayer(index + 1));
    option.dataset.layer = index + 1;
    option.append(node('span', 'stage-number', String(index + 1)), node('span', '', name));
    return option;
  }));
}

function renderExtensions() {
  $('extend-faces').replaceChildren(...task.model.faces.map(face => {
    const option = button(face.id, 'chip', () => {
      if (extensions.has(face.id)) extensions.delete(face.id);
      else extensions.add(face.id);
      pressed(option, extensions.has(face.id));
      updateGeometry();
    }, extensions.has(face.id));
    return option;
  }));
}

function makePrediction() {
  for (const [type, field, items] of [
    ['edge', 'predict-edges', task.model.edges], ['face', 'predict-faces', task.model.faces],
  ]) {
    $(field).replaceChildren(...items.map(item => {
      const option = button(item.id, 'chip', () => togglePrediction(type, item.id));
      option.dataset.item = item.id;
      return option;
    }));
  }
  fillOptions($('predict-count'), [['', 'Выберите'], ...[3, 4, 5, 6].map(count => [count, String(count)])], prediction.count);
  fillOptions($('predict-shape'), [['', 'Выберите'], ...Object.entries(shapeNames)], prediction.shape);
}

function togglePrediction(type, id) {
  const set = type === 'edge' ? prediction.edges : prediction.faces;
  if (set.has(id)) set.delete(id);
  else set.add(id);
  predictionResult = null;
  predictionPick = type;
  focus = [type === 'edge' ? edgeRef(id) : faceRef(id)];
  showSelection(entityAt(task.model, starting, focus[0]));
  renderPrediction();
  updateGeometry();
}

function renderPrediction() {
  $('edge-count').textContent = '(' + prediction.edges.size + ')';
  $('face-count').textContent = '(' + prediction.faces.size + ')';
  for (const option of $('choice-mode').children) pressed(option, predictionPick === option.dataset.pick);
  for (const [field, selected, report] of [
    ['predict-edges', prediction.edges, predictionResult?.edges], ['predict-faces', prediction.faces, predictionResult?.faces],
  ]) {
    for (const option of $(field).children) {
      pressed(option, selected.has(option.dataset.item));
      option.classList.toggle('wrong', Boolean(report?.extra.includes(option.dataset.item)));
    }
  }
  $('hide-prediction').hidden = !predictionResult;
  const result = $('prediction-result');
  result.hidden = !predictionResult;
  if (!predictionResult) {
    result.replaceChildren();
    return;
  }
  const title = node('h3', 'result-title', predictionResult.correct ? 'Прогноз подтвердился' : 'Проверьте различия с чертежом');
  const summary = node('div', 'feedback-summary');
  const checks = [
    ['Рёбра', predictionResult.edges.correct], ['Грани', predictionResult.faces.correct],
    ['Число вершин', predictionResult.count], ['Форма', predictionResult.shape],
  ];
  for (const [label, correct] of checks) {
    summary.append(node('span', 'result-item' + (correct ? '' : ' wrong'), label + (correct ? ' ✓' : ' · исправить')));
  }
  const details = node('ul', 'reason-list');
  details.append(...predictionResult.details.map(reason => node('li', '', reason)));
  const review = predictionResult.correct && !predictionCounted && !progress.records[task.id]?.predicted
    ? [node('p', 'small-text muted', 'Ответ уже был открыт для этого задания. Эта проверка помогает разобрать сечение.')] : [];
  result.replaceChildren(title, ...review, summary, ...(predictionResult.details.length ? [details] : []));
}

function runPrediction() {
  if (!prediction.count || !prediction.shape) {
    toast('Выберите количество вершин и форму сечения.');
    (!prediction.count ? $('predict-count') : $('predict-shape')).focus();
    return;
  }
  predictionResult = checkPrediction(task.model, section, prediction);
  predictionCounted = recordPrediction(progress, task.id, predictionResult.correct);
  if (!predictionResult.correct) recordExplanation(progress, task.id);
  save();
  renderProgress();
  renderPrediction();
  updateGeometry();
}

function pickTool(id) {
  tool = id;
  operands = [];
  errors = [];
  focus = [];
  workFeedback = null;
  hintLevel = 0;
  selectedHint = null;
  renderPractice();
  updateHighlights();
}

function takeOperand(id) {
  const entity = entityAt(task.model, work, id);
  if (!entity) return;
  showSelection(entity);
  if (tool === 'select') {
    focus = [id];
    workFeedback = { message: describe(task.model, entity) };
    renderWorkMessage();
    updateHighlights();
    return;
  }
  const expected = tools[tool].inputs[operands.length];
  if (!accepts(entity, expected)) {
    errors = [id];
    workFeedback = { error: true, message: tools[tool].prompt };
    renderWorkMessage();
    updateHighlights();
    return;
  }
  errors = [];
  focus = [];
  workFeedback = null;
  if (operands.includes(id)) operands = [];
  else operands.push(id);
  if (operands.length === tools[tool].inputs.length) {
    const action = { tool, ids: operands };
    operands = [];
    return applyAction(action);
  }
  renderPractice();
  updateHighlights();
}

function applyAction(action) {
  const result = perform(task.model, work, action);
  hintLevel = 0;
  selectedHint = null;
  if (!result.ok) {
    errors = action.ids;
    workFeedback = { error: true, message: result.message };
  } else {
    errors = [];
    focus = [result.entity.id, ...action.ids];
    const alreadyComplete = isComplete(work, section);
    work = result.state;
    workFeedback = { info: result.info, message: result.added ? '' : 'Объект уже построен.' };
    if (result.added) {
      const outcome = saveConstruction(progress, task.id, work.actions, !alreadyComplete && isComplete(work, section));
      if (outcome) renderProgress();
      save();
    }
  }
  renderPractice();
  updateGeometry();
}

function clearWork(undo) {
  const previous = undo ? work.actions.slice(0, -1) : [];
  work = restoreConstruction(task.model, task.given, previous);
  if (undo) saveConstruction(progress, task.id, work.actions);
  else resetConstruction(progress, task.id);
  operands = [];
  errors = [];
  focus = [];
  hintLevel = 0;
  selectedHint = null;
  workFeedback = null;
  showSelection(null);
  save();
  renderPractice();
  updateGeometry();
}

function groupItems(label, items) {
  if (!items.length) return null;
  const group = node('div', 'object-group');
  group.append(node('span', '', label));
  for (const entity of items) {
    const option = button(entity.label, 'chip', () => takeOperand(entity.id), operands.includes(entity.id));
    if (entity.symbol) option.title = entity.symbol + ' · ' + entity.label;
    group.append(option);
  }
  return group;
}

function renderPractice() {
  if (mode !== 'practice') return;
  const choose = Object.entries(tools).map(([id, settings]) => {
    const option = button('', 'button small', () => pickTool(id), tool === id);
    const icon = node('span', '', settings.icon);
    icon.setAttribute('aria-hidden', 'true');
    option.append(icon, document.createTextNode(settings.label));
    option.title = settings.prompt;
    return option;
  });
  $('tool-picker').replaceChildren(...choose);
  const allowed = tools[tool].inputs?.[operands.length] || 'all';
  const edges = task.model.edges.map(edge => entityAt(task.model, work, edgeRef(edge.id)));
  const groups = [
    ['Точки', work.points, allowed === 'all' || allowed === 'point'],
    ['Рёбра', edges, allowed === 'all' || allowed === 'linear' || allowed === 'edge'],
    ['Грани', task.model.faces.map(face => entityAt(task.model, work, faceRef(face.id))), allowed === 'all'],
    ['Построения', work.lines, allowed === 'all' || allowed === 'linear'],
  ];
  $('tool-choices').replaceChildren(...groups.filter(([, , visible]) => visible)
    .map(([label, items]) => groupItems(label, items)).filter(Boolean));
  const first = operands.length ? entityAt(task.model, work, operands[0])?.label : '';
  $('tool-instruction').textContent = first ? 'Выбрано ' + first + '. ' +
    (allowed === 'point' ? 'Укажите точку.' : 'Укажите второй объект.') : tools[tool].prompt;
  const assisted = Boolean(progress.attempts[task.id]?.assisted);
  $('attempt-status').textContent = assisted
    ? 'В этой попытке уже открывалась подсказка или разбор. Сброс начнёт новую попытку.'
    : 'В этой попытке подсказки и разбор ещё не открывались.';
  $('undo').disabled = work.actions.length === 0;
  $('reset-work').disabled = work.actions.length === 0 && !assisted;
  renderWorkMessage();
  renderHint();
}

function explanation(info, headings = ['Что строим', 'Обоснование', 'Принадлежность', 'Как продолжить']) {
  return ['what', 'why', 'where', 'next'].filter(key => info[key]).map((key, index) => {
    const paragraph = node('p');
    paragraph.append(node('strong', '', headings[index] + '. '), document.createTextNode(info[key]));
    return paragraph;
  });
}

function renderWorkMessage() {
  const container = $('work-message');
  const complete = isComplete(work, section);
  container.classList.toggle('error', Boolean(workFeedback?.error));
  container.classList.toggle('success', complete && !workFeedback?.error);
  container.replaceChildren(
    ...(complete ? [node('p', '', 'Сечение построено. Все стороны лежат в нужных гранях, граница замкнута.')] : []),
    ...(workFeedback?.message ? [node('p', '', workFeedback.message)] : []),
    ...(workFeedback?.info ? explanation(workFeedback.info) : []),
  );
}

function chooseHint(level) {
  hintLevel = hintLevel === level ? 0 : level;
  const options = { ...task.options, parallelExample: false, requireTrace: false };
  selectedHint = hintLevel ? solutionPlan(task.model, section, work, options)?.operations[0] : null;
  if (selectedHint) {
    showConstructionHelp(progress, task.id);
    save();
  }
  renderPractice();
  updateHighlights();
}

function renderHint() {
  const complete = isComplete(work, section);
  const labels = ['Вопрос', 'Подсветка', 'Действие', 'Показ шага'];
  $('hint-picks').replaceChildren(...labels.map((label, index) => {
    const option = button(label, 'button small', () => chooseHint(index + 1), hintLevel === index + 1);
    option.disabled = complete;
    return option;
  }));
  const container = $('hint-content');
  if (!hintLevel) return container.replaceChildren();
  if (!selectedHint) {
    return container.replaceChildren(node('p', '', 'Проверьте известные точки и грани. Попробуйте провести прямую через две точки одной грани.'));
  }
  const info = selectedHint.info;
  const text = hintLevel === 1 ? info.question : hintLevel === 2 ?
    'На чертежах выделены объекты для следующего шага. ' + info.question : info.what;
  if (hintLevel < 4) return container.replaceChildren(node('p', '', text));
  container.replaceChildren(...explanation(info), button('Выполнить показанный шаг', 'button small primary', () => {
    const { action } = selectedHint;
    tool = action.tool;
    operands = [];
    applyAction(action);
  }));
}

function refreshGuide() {
  if (!guiding()) {
    cachedGuide = [];
    return;
  }
  if (custom()) {
    cachedGuide = solutionPlan(task.model, section, starting, { connectFirst: true, preferParallel: true })?.steps ||
      analyticGuide(task.model, section, starting);
  } else {
    cachedGuide = mode === 'trace' ? task.explanations :
      (task.explanations.length ? task.explanations : analyticGuide(task.model, section, starting));
  }
}

function renderGuide() {
  $('guide').hidden = !guiding();
  $('guide-forward-view').hidden = !guiding();
  $('projection-label').hidden = guiding();
  if (!guiding()) return;
  const length = cachedGuide.length;
  const title = { basics: 'Основы построения', trace: 'Метод следов', teacher: 'Пошаговый показ' }[mode];
  $('guide-title').textContent = title;
  if (mode === 'trace') {
    $('guide-subtitle').textContent = task.plan?.method === 'parallel'
      ? 'Плоскость основания параллельна секущей плоскости. Сечение построим по боковым граням.'
      : 'Постройте след секущей плоскости на плоскости основания.';
  } else {
    $('guide-subtitle').textContent = 'На обоих чертежах видны объекты, которые уже построены.';
  }
  $('guide-back').disabled = guidePosition === 0;
  $('guide-next').disabled = guidePosition >= length;
  $('guide-forward-view').disabled = guidePosition >= length;
  $('guide-next').textContent = guidePosition >= length && length > 0 ? 'Разбор завершён' :
    guidePosition === 0 ? 'Начать разбор →' : 'Следующий шаг →';
  $('guide-forward-view').textContent = guidePosition >= length ? 'Разбор завершён' : 'Шаг ' + (guidePosition + 1) + ' →';
  $('guide-practice').hidden = mode === 'teacher';
  const bar = node('progress');
  bar.max = Math.max(1, length);
  bar.value = guidePosition;
  bar.setAttribute('aria-label', 'Шаги разбора');
  $('guide-status').replaceChildren(node('span', '', 'Шаг ' + guidePosition + ' из ' + length), bar);
  const step = guideStep();
  if (step) {
    $('guide-content').replaceChildren(...explanation(step));
  } else if (mode === 'trace') {
    $('guide-content').replaceChildren(
      node('p', '', 'Грань лежит в плоскости, а ребро — на прямой. Плоскость и прямая продолжаются за пределы многогранника.'),
      node('p', '', 'Две различные непараллельные плоскости пересекаются по прямой. Эта прямая называется следом одной плоскости на другой.'),
      node('p', '', 'След может пересекать основание по отрезку, проходить через вершину или лежать вне основания. У параллельных плоскостей следа нет.'),
    );
  } else {
    $('guide-content').replaceChildren(node('p', '', length
      ? 'Начните с двух точек на одной грани. На каждом шаге проверяйте, каким плоскостям принадлежат построенные объекты.'
      : 'Измените положение точек, чтобы задать секущую плоскость.'));
  }
}

function moveGuide(step) {
  const next = guidePosition + step;
  if (next < 0 || next > cachedGuide.length) return;
  guidePosition = next;
  focus = [];
  if (step > 0 && !custom()) {
    if (guidePosition === cachedGuide.length) explainTask();
    else {
      showConstructionHelp(progress, task.id);
      save();
    }
  }
  renderGuide();
  updateGeometry();
}

function toast(message, fallbackUrl) {
  const box = $('toast');
  box.replaceChildren(document.createTextNode(message));
  box.hidden = false;
  clearTimeout(toastTimer);
  if (fallbackUrl) {
    const field = node('input', 'copy-field');
    field.value = fallbackUrl;
    field.readOnly = true;
    field.setAttribute('aria-label', 'Ссылка на задание');
    box.append(field);
    field.focus();
    field.select();
  } else {
    toastTimer = setTimeout(() => { box.hidden = true; }, 2500);
  }
}

async function copyTask() {
  const target = taskLink(location.href, task.id, mode, { modelId: task.modelId, specs });
  try {
    await navigator.clipboard.writeText(target);
    toast(mode === 'teacher' ? 'Ссылка с положением трёх точек скопирована.' :
      custom() ? 'Ссылка на исходное задание скопирована.' : 'Ссылка на задание скопирована.');
  } catch {
    toast('Скопируйте ссылку на задание.', target);
  }
}

function updateFullscreen() {
  const active = Boolean(document.fullscreenElement) || fullscreenFallback;
  document.body.classList.toggle('presentation', active);
  pressed($('fullscreen'), active);
  const label = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
  $('fullscreen').lastElementChild.textContent = label;
  $('fullscreen').setAttribute('aria-label', label);
}

async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (fullscreenFallback) fullscreenFallback = false;
  else {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      fullscreenFallback = true;
    }
  }
  updateFullscreen();
}

function drawLesson() {
  const intro = mode === 'intro';
  const example = intro ? introScene : traceCase;
  const extending = !intro && learningStep >= 1;
  const scene = makeScene(example.model, example.section, example.state, {
    layer: intro ? introSteps[learningStep].layer : extending ? 2 : 1,
    cut: 0,
    faceOpacity: .48,
    showHelpers: true,
    extensionIds: extending ? [example.model.base.id] : [],
    comparison: extending ? { ...traceCase, reveal: learningStep === traceIntro.length - 1 } : null,
  });
  space.update(scene);
  school.update(scene);
  updateHighlights();
}

function renderLesson() {
  const intro = mode === 'intro';
  const steps = intro ? introSteps : traceIntro;
  const stage = steps[learningStep];
  const answered = learningAnswer === stage.question?.correct;
  const last = learningStep === steps.length - 1;
  $('lesson-kind').textContent = (intro ? 'Вводный урок на кубе' : 'Как возникает след') +
    ' · Шаг ' + (learningStep + 1) + ' из ' + steps.length;
  $('lesson-title').textContent = stage.title;
  $('lesson-description').textContent = stage.text || traceCase.result;
  $('trace-cases').hidden = intro;
  $('trace-cases').replaceChildren(...(intro ? [] : traceCases.map(example => button(example.title, 'button small', () => {
    traceCase = example;
    renderLesson();
    drawLesson();
  }, traceCase.id === example.id))));
  $('school-card').hidden = intro && learningStep < 2;
  $('workspace').classList.toggle('single-diagram', $('school-card').hidden);
  $('lesson-question').hidden = !stage.question;
  if (stage.question) {
    $('lesson-question-text').textContent = stage.question.text;
    $('lesson-answers').replaceChildren(...stage.question.answers.map((answer, index) =>
      button(answer, 'button', () => {
        learningAnswer = index;
        renderLesson();
      }, index === learningAnswer)));
    $('lesson-feedback').textContent = learningAnswer === null ? '' :
      (answered ? 'Верно. ' : 'Попробуйте ещё раз. ') + stage.question.reason;
    $('lesson-feedback').classList.toggle('correct', answered);
  }
  $('lesson-back').disabled = learningStep === 0;
  $('lesson-next').disabled = Boolean(stage.question && !answered);
  $('lesson-next').textContent = last ? (intro ? 'К тренажёру →' : 'К методу следов →') : 'Дальше →';
}

function moveLesson(direction) {
  const steps = mode === 'intro' ? introSteps : traceIntro;
  const next = learningStep + direction;
  if (next >= steps.length) return changeMode(returnMode);
  if (next < 0) return;
  learningStep = next;
  learningAnswer = null;
  renderLesson();
  drawLesson();
}

function paintAll() {
  document.body.classList.toggle('lesson-mode', learning());
  for (const id of ['page-title', 'modes', 'assignment', 'scene-controls']) $(id).hidden = learning();
  $('lesson-header').hidden = $('lesson-controls').hidden = !learning();
  if (learning()) {
    for (const id of ['visual-mode', 'prediction', 'practice', 'guide', 'guide-forward-view']) $(id).hidden = true;
    showSelection(null);
    renderLesson();
    updateGeometry();
    return;
  }
  $('school-card').hidden = false;
  $('workspace').classList.remove('single-diagram');
  for (const tab of $('modes').children) pressed(tab, tab.dataset.mode === mode);
  renderProgress();
  renderBank();
  renderContext();
  showSelection(null);
  $('visual-mode').hidden = !canEdit();
  $('prediction').hidden = mode !== 'predict';
  $('practice').hidden = mode !== 'practice';
  if (canEdit()) makeEditors();
  renderExtensions();
  renderLayers();
  if (mode === 'predict') {
    makePrediction();
    renderPrediction();
  }
  renderPractice();
  refreshGuide();
  renderGuide();
  updateGeometry();
}

$('model').addEventListener('change', event => selectModel(event.target.value));
$('level').addEventListener('change', event => selectLevel(event.target.value));
$('task').addEventListener('change', event => setTask(event.target.value));
$('task-back').addEventListener('click', () => {
  const matches = visibleTasks();
  setTask(matches[matches.findIndex(item => item.id === task.id) - 1]?.id);
});
$('task-next').addEventListener('click', () => {
  const matches = visibleTasks();
  setTask(matches[matches.findIndex(item => item.id === task.id) + 1]?.id);
});
$('modes').addEventListener('click', event => {
  const tab = event.target.closest('[data-mode]');
  if (tab) changeMode(tab.dataset.mode);
});
$('zoom-out').addEventListener('click', () => space.zoom(1 / 1.18));
$('zoom-in').addEventListener('click', () => space.zoom(1.18));
$('reset-camera').addEventListener('click', () => {
  setNormal(false);
  space.reset();
});
$('normal-view').addEventListener('click', () => {
  const next = !normalView;
  if (next && canEdit() && effectiveLayer() < 4 && !guiding()) setLayer(4);
  setNormal(next);
});
$('opaque').addEventListener('input', event => {
  faceOpacity = Number(event.target.value) / 100;
  $('opaque-value').textContent = event.target.value + '%';
  updateGeometry();
});
$('helpers').addEventListener('change', event => {
  showHelpers = event.target.checked;
  updateGeometry();
});
$('layer-next').addEventListener('click', () => setLayer(layer + 1));
$('advance-layer-view').addEventListener('click', () => setLayer(layer + 1));
$('cut-picks').addEventListener('click', event => {
  if (event.target.dataset.cut === undefined) return;
  cut = Number(event.target.dataset.cut);
  renderLayers();
  updateGeometry();
});
$('restore-points').addEventListener('click', () => setTask(task.id));
$('choice-mode').addEventListener('click', event => {
  if (!event.target.dataset.pick) return;
  predictionPick = event.target.dataset.pick;
  renderPrediction();
  updateHighlights();
});
for (const [field, property] of [['predict-count', 'count'], ['predict-shape', 'shape']]) {
  $(field).addEventListener('change', event => {
    prediction[property] = event.target.value;
    predictionResult = null;
    renderPrediction();
    updateGeometry();
  });
}
$('check-prediction').addEventListener('click', runPrediction);
$('hide-prediction').addEventListener('click', () => {
  predictionResult = null;
  renderPrediction();
  updateGeometry();
});
$('undo').addEventListener('click', () => clearWork(true));
$('reset-work').addEventListener('click', () => clearWork(false));
$('guide-back').addEventListener('click', () => moveGuide(-1));
$('guide-next').addEventListener('click', () => moveGuide(1));
$('guide-forward-view').addEventListener('click', () => moveGuide(1));
$('guide-practice').addEventListener('click', () => changeMode('practice'));
$('leave-lesson').addEventListener('click', () => changeMode(returnMode));
$('lesson-back').addEventListener('click', () => moveLesson(-1));
$('lesson-next').addEventListener('click', () => moveLesson(1));
$('toggle-answer').addEventListener('click', () => {
  teacherHidden = !teacherHidden;
  teacherGuide = false;
  guidePosition = 0;
  focus = [];
  renderContext();
  renderGuide();
  renderLayers();
  updateGeometry();
});
$('toggle-guide').addEventListener('click', () => {
  teacherGuide = !teacherGuide;
  guidePosition = 0;
  layer = 1;
  cut = 0;
  refreshGuide();
  renderGuide();
  renderLayers();
  updateGeometry();
});
$('share').addEventListener('click', copyTask);
$('fullscreen').addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && fullscreenFallback) {
    fullscreenFallback = false;
    updateFullscreen();
  }
});

resetPrediction();
makeLayers();
paintAll();
