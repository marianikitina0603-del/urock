import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { accepts } from '../js/answers.js';
import { placeTasks, selectTasks } from '../js/session.js';

const bankURL = new URL('../bank/', import.meta.url);
const source = JSON.parse(await readFile(new URL('source.json', bankURL)));
const index = JSON.parse(await readFile(new URL('difficulty.json', bankURL)));
const numbers = Object.keys(source.sections).map(Number);
const sections = await Promise.all(numbers.map(async number =>
  JSON.parse(gunzipSync(await readFile(new URL(number + '.json.gz', bankURL))))));
const sourceTasks = sections.flatMap(section => section.tasks);
const tasks = sourceTasks.flatMap(task => {
  const local = index.exceptions[task.id];
  if (task.issues.length || local?.exclude) return [];
  return [{...task, origin: 'MathOGE', meta: {...index.prototypes[`${task.number}.${task.prototype}`], ...local}}];
});

test('Original bank IDs and delimiters have a consistent projection', () => {
  assert.equal(source.revision, index.revision);
  assert(sections.every(section => section.revision === source.revision));
  assert.equal(sourceTasks.length, new Set(sourceTasks.map(task => task.id)).size);
  assert.deepEqual(new Set(sourceTasks.filter(task => task.kind === 'Прототип').map(task => task.id)),
    new Set(Object.keys(index.prototypes)));
  for (const task of tasks) assert(accepts(task, task.answer), task.id);
});

test('Accept exact decimals or fractions and preserve requested answer types', () => {
  const task = {number: 8, answer: '−0,25', text: ''};
  assert(accepts(task, '–1/4'));
  assert(accepts(task, '-.250'));
  assert(!accepts(task, '–1/0'));
  assert(!accepts(task, '−0,25000001'));
  assert(accepts({number: 9, answer: '0', text: ''}, '0'));
  const digits = {number: 19, prototype: 2, answer: '013', text: ''};
  assert(accepts(digits, '013'));
  assert(!accepts(digits, '13'));
  assert(!accepts(digits, '0;1;3'));
  assert(!accepts({number: 6, id: '6.9.4', text: 'числитель полученной дроби', answer: '22'}, '44/2'));
  assert(accepts({number: 11, answer: '213'}, '2 1 3'));
  assert(accepts({answerType: 'multiple', answer: [[1, '-0,5']], acceptedAnswers: [[1, '-0,5']], unordered: true}, '−1/2;1'));
  assert(!accepts({answerType: 'multiple', answer: '1;2'}, '2;1'));
});

const config = {mode: 'mixed', numbers, levels: [4, 5], count: 8, seed: 'acceptance', search: 'medium', avoid: false};

test('Seeded rounds respect floors, mode, topic diversity and family exclusions', () => {
  const round = selectTasks(tasks, config, []).chosen;
  const ids = list => list.map(task => task.id);
  assert.equal(round.length, 8);
  assert.equal(new Set(round.map(task => task.number)).size, 8);
  assert(round.every(task => task.meta.level >= 4));
  assert.deepEqual(ids(round), ids(selectTasks(tasks, config, []).chosen));
  assert.notDeepEqual(ids(round), ids(selectTasks(tasks, {...config, seed: 'different'}, []).chosen));
  const recent = [{origin: round[0].origin, id: round[0].id, result: 'solved', date: new Date().toISOString()}];
  assert(!ids(selectTasks(tasks, {...config, avoid: true}, recent).chosen).includes(round[0].id));
  const small = selectTasks(tasks, {...config, numbers: [6]}, []);
  assert.equal(small.available, 2);
  assert(small.chosen.every(task => task.meta.level >= 4));
  assert.deepEqual(selectTasks(tasks, {...config, mode: 'manual', manual: ['6.9', '6.9.1']}, []).conflicts, ['6.9.1']);
});

test('Both independent room configs can accept the same tasks', async () => {
  const round = selectTasks(tasks, config, []).chosen;
  for (const name of ['study', 'kitchen']) {
    const room = JSON.parse(await readFile(new URL('../locations/' + name + '.json', import.meta.url)));
    assert.equal(room.caches.length, 12);
    assert(room.objects.length >= 18);
    assert(new Set(room.objects.map(item => item.action)).size >= 6);
    assert(room.caches.every(cache => room.objects.some(object => object.id === cache.object && (object.after ?? null) === cache.after)));
    const assignment = placeTasks(room, round, config);
    assert.deepEqual(Object.values(assignment).map(task => task.id), round.map(task => task.id));
    assert.deepEqual(assignment, placeTasks(room, round, config));
  }
});
