import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTask, tasksForMode } from '../bank.js';
import { onPlane, insideFace, onLine } from '../geometry.js';
import { introScene, introSteps, traceCases } from '../learning.js';
import { readTeachingLink, taskLink } from '../links.js';
import {
  readProgress, countProgress, recordExplanation, recordPrediction, showConstructionHelp,
  resetConstruction, saveConstruction,
} from '../progress.js';

test('Просмотр разбора даёт только отметку просмотра', () => {
  const state = readProgress(null, null);
  recordExplanation(state, '10');
  assert.deepEqual(countProgress(state), { explained: 1, predicted: 0, assisted: 0, independent: 0 });
  assert.equal(state.attempts['10'].assisted, true);
});

test('Прогноз учитывается при правильном ответе до показа решения в режиме прогноза', () => {
  const state = readProgress(null, null);
  assert.equal(recordPrediction(state, '10', true), true);
  assert.equal(recordPrediction(state, '11', false), false);
  const restored = readProgress(JSON.parse(JSON.stringify(state)), null);
  assert.equal(recordPrediction(restored, '11', true), false);
  assert.deepEqual(countProgress(restored), { explained: 0, predicted: 1, assisted: 0, independent: 0 });
});

test('Открытая подсказка переживает отмену и перезагрузку, сброс начинает новую попытку', () => {
  let state = readProgress(null, null);
  const actions = loadTask('10').plan.state.actions;
  showConstructionHelp(state, '10');
  saveConstruction(state, '10', actions.slice(0, -1));
  saveConstruction(state, '10', []);
  state = readProgress(JSON.parse(JSON.stringify(state)), null);
  assert.equal(saveConstruction(state, '10', actions, true), 'assisted');
  resetConstruction(state, '10');
  assert.equal(saveConstruction(state, '10', actions, true), 'independent');
  assert.deepEqual(countProgress(state), { explained: 0, predicted: 0, assisted: 1, independent: 1 });
});

test('Ранее сохранённые отметки без источника не выдают за самостоятельные решения', () => {
  const actions = loadTask('10').plan.state.actions;
  const v1 = { task: '10', mode: 'practice', completed: ['10', '11', '10'], drafts: { 10: actions } };
  const migrated = readProgress(null, v1);
  assert.deepEqual(migrated.legacy, ['10', '11']);
  assert.deepEqual(migrated.attempts['10'].actions, actions);
  assert.equal(migrated.attempts['10'].assisted, true);
  assert.deepEqual(countProgress(migrated), { explained: 0, predicted: 0, assisted: 0, independent: 0 });
});

test('Модуль следов включает только 11 построений следа и разбор параллельного случая', () => {
  const choices = tasksForMode('trace');
  assert.equal(choices.length, 12);
  for (const item of choices) {
    const loaded = loadTask(item.id);
    assert.equal(loaded.plan.method, item.options.parallelExample ? 'parallel' : 'trace');
  }
  assert.equal(choices.find(item => item.options.parallelExample).id, '19');
  assert.ok(!choices.some(item => item.id === '40'));
  assert.ok(tasksForMode('basics').some(item => item.id === '40'));
  assert.equal(tasksForMode('practice').length, 45);
});

test('Четыре слоя мини-урока задают сечение с четвёртой вершиной на DD₁', () => {
  assert.deepEqual(introSteps.map(step => step.layer), [1, 2, 3, 4]);
  assert.equal(introScene.section.polygon.length, 4);
  assert.equal(introScene.section.edgeHits['DD₁'].length, 1);
  assert.equal(introScene.section.edgeHits.AB.length, 0);
  for (const step of introSteps) assert.ok(step.question.answers[step.question.correct]);
});

test('Отрезок следа в основании, след вне грани и отсутствие следа', () => {
  const [inside, outside, parallel] = traceCases;
  assert.equal(inside.intersection.kind, 'line');
  for (const point of [inside.baseSide.a, inside.baseSide.b]) {
    assert.ok(insideFace(inside.model.base, point) && onLine(inside.intersection, point) && onPlane(inside.section.plane, point));
  }
  assert.equal(outside.intersection.kind, 'line');
  assert.ok(onPlane(outside.section.plane, outside.anchor) && onPlane(outside.model.base.plane, outside.anchor));
  assert.equal(outside.baseSide, undefined);
  assert.ok(!outside.section.polygon.some(point => insideFace(outside.model.base, point)));
  assert.equal(parallel.intersection.kind, 'parallel');
  assert.equal(parallel.anchor, null);
});

test('Ссылка восстанавливает модель, порядок точек, номера рёбер и крайние положения', () => {
  const specs = [['A₁B₁', 1], ['AA₁', .07], ['CD', 0]];
  const address = 'https://example.test/urock/game/sections/?ignored=value#anchor';
  const shared = new URL(taskLink(address, '01', 'teacher', { modelId: 'cube', specs }));
  assert.equal(shared.searchParams.get('task'), '01');
  assert.equal(shared.searchParams.get('mode'), 'teacher');
  assert.deepEqual(readTeachingLink(shared.searchParams), { modelId: 'cube', specs });
  assert.equal(new URL(taskLink(address, '01', 'predict', { modelId: 'cube', specs })).searchParams.has('points'), false);
});

test('Повреждённые ссылки преподавателя дают контролируемый отказ', () => {
  for (const [model, points] of [['__proto__', 'AB:30,BC:55,CD:70'], ['tetra', 'AB:15,AA₁:8,CD:40'],
    ['cube', 'AB:101,BC:22,CD:16'], ['cube', 'AB:-1,BC:22,CD:16'], ['cube', 'AB:1,BC:22'],
    ['cube', 'AB:1.5,BC:22,CD:16']]) {
    assert.deepEqual(readTeachingLink(new URLSearchParams({ mode: 'teacher', model, points })), { invalid: true });
  }
  assert.equal(readTeachingLink(new URLSearchParams({ mode: 'teacher', task: '01' })), null);
});
