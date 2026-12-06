import test from 'node:test';
import assert from 'node:assert/strict';
import {
  models, givenPoints, sectionOf, planeThrough, planeIntersection, lineIntersection, clipPolygon,
  signed, onPlane, onLine, onSegment, insideFace, sub, cross, dot, norm, unit, samePoint, parallel,
} from '../geometry.js';
import { initialConstruction, perform, isComplete, entityAt, edgeRef } from '../construction.js';
import { solutionPlan } from '../solutions.js';
import { tasks, loadTask } from '../bank.js';
import { checkPrediction } from '../prediction.js';

const tolerance = 1e-7;
const separation = 1e-5;
const act = (tool, ...ids) => ({ tool, ids });
const sectionWith = (model, specs) => sectionOf(model, givenPoints(model, specs));

function assertSection(model, given, section) {
  assert.ok(['polygon', 'face'].includes(section.kind));
  const normal = cross(sub(given[1].p, given[0].p), sub(given[2].p, given[0].p));
  const signedDistance = p => dot(unit(normal), sub(p, given[0].p));
  for (const edge of model.edges) {
    const [a, b] = [signedDistance(edge.a), signedDistance(edge.b)].map(v => Math.abs(v) <= 1e-8 ? 0 : v);
    const hits = section.edgeHits[edge.id];
    assert.equal(hits.length, Number(a === 0) + Number(b === 0) + Number(a * b < 0), edge.id);
    for (const point of hits) {
      assert.ok(onSegment(point, edge.a, edge.b), edge.id);
      assert.ok(Math.abs(signedDistance(point)) <= tolerance);
      assert.ok(section.polygon.some(vertex => samePoint(vertex, point)));
    }
  }
  const { polygon, sides } = section;
  assert.ok(polygon.length >= 3 && polygon.length <= model.faces.length);
  assert.equal(polygon.length, sides.length);
  assert.ok(polygon.every((point, index) => {
    return polygon.findIndex(vertex => samePoint(vertex, point)) === index &&
      model.edges.some(edge => onSegment(point, edge.a, edge.b)) &&
      Math.abs(signedDistance(point)) <= tolerance;
  }));
  for (let index = 0; index < sides.length; index++) {
    const side = sides[index];
    const next = sides[(index + 1) % sides.length];
    assert.ok(samePoint(side.a, polygon[index]));
    assert.ok(samePoint(side.b, next.a), 'Closed boundary');
    assert.ok(side.faces.length && side.faces.every(face => insideFace(face, side.a) && insideFace(face, side.b)));
    assert.ok(dot(cross(sub(side.b, side.a), sub(next.b, next.a)), section.plane.n) > 0);
  }
}

function assertOperation(task, state, operation) {
  const { model, section } = task;
  const { action } = operation;
  const inputs = action.ids.map(id => entityAt(model, state, id));
  const [a, b] = inputs;
  const result = perform(model, state, action);
  assert.ok(result.ok && result.added, result.message || JSON.stringify(action));
  assert.equal(result.entity.id, operation.entity.id);
  assert.ok(result.info.what && result.info.why && result.info.where && result.info.next);
  const output = result.entity;
  if (output.type === 'point') {
    assert.ok(onPlane(section.plane, output.p) && inputs.every(item => onLine(item.line, output.p)));
    assert.ok(inputs.filter(item => item.domain).every(item => onSegment(output.p, ...item.domain)));
    assert.ok(inputs.some(item => item.section));
  } else if (action.tool === 'extend') {
    assert.ok(onLine(output.line, a.a) && onLine(output.line, a.b));
    assert.ok(model.faces.filter(face => face.edges.some(edge => edgeRef(edge.id) === a.id))
      .every(face => onPlane(face.plane, output.line.p) && Math.abs(dot(face.plane.n, output.line.u)) <= tolerance));
  } else if (action.tool === 'parallel') {
    assert.ok(a.section && parallel(a.line.u, output.line.u) && onLine(output.line, b.p));
    assert.ok(onPlane(section.plane, output.line.p) && Math.abs(dot(section.plane.n, output.line.u)) <= tolerance);
  } else {
    assert.ok(inputs.every(point => onLine(output.line, point.p) && onPlane(section.plane, point.p)));
    if (action.tool === 'segment') {
      assert.ok(model.faces.some(face => inputs.every(point => insideFace(face, point.p))));
      assert.ok(output.domain.every((point, index) => samePoint(point, inputs[index].p)));
    }
  }
  return result.state;
}

test('Классификация плоскостей и прямых, включая совпадение и скрещивание', () => {
  assert.equal(planeThrough([0, 0, 0], [0, 0, 0], [0, 1, 1]).kind, 'duplicate');
  assert.equal(planeThrough([0, 0, 0], [.5, .5, .5], [1, 1, 1]).kind, 'collinear');
  const ground = planeThrough([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  assert.equal(planeIntersection(ground, { n: [0, 0, 1], d: 0 }).kind, 'coincident');
  assert.equal(planeIntersection(ground, { n: [0, 0, 1], d: separation }).kind, 'parallel');
  const tilted = { n: unit([1, 0, 1]), d: 2 };
  const intersection = planeIntersection(ground, tilted);
  assert.equal(intersection.kind, 'line');
  assert.ok(onPlane(ground, intersection.p) && onPlane(tilted, intersection.p));
  assert.ok(Math.abs(dot(intersection.u, tilted.n)) < tolerance);
  const a = { p: [0, 0, 0], u: [1, 0, 0] };
  assert.equal(lineIntersection(a, { p: [0, 0, 1], u: [0, 1, 0] }).kind, 'skew');
  assert.equal(lineIntersection(a, { p: [0, 1, 0], u: [1, 0, 0] }).kind, 'parallel');
  assert.equal(lineIntersection(a, { p: [1, 0, 0], u: [-1, 0, 0] }).kind, 'coincident');
  assert.deepEqual(lineIntersection(a, { p: [1, 1, 0], u: [0, 1, 0] }).p, [1, 0, 0]);
});

test('Прохождение через вершину, целое ребро и совпадение с гранью', () => {
  const cube = models.cube;
  const specs = [['AB', 0], ['AB', 1], ['CC₁', .53]];
  const section = sectionWith(cube, specs);
  assertSection(cube, givenPoints(cube, specs), section);
  assert.equal(section.edgeHits.AB.length, 2);
  assert.equal(section.edgeHits['AA₁'].length, 1);
  assert.equal(sectionWith(cube, [['AB', .1], ['BC', .7], ['CD', .4]]).kind, 'face');
  assert.equal(sectionWith(cube, [['AB', 0], ['DA', 1], ['CC₁', .53]]).kind, 'duplicate');
  assert.equal(sectionWith(cube, [['AB', .2], ['AB', .4], ['AB', .9]]).kind, 'collinear');
});

for (const item of tasks) {
  test('Задание ' + item.id + ' — ' + item.title, () => {
    const task = loadTask(item.id);
    const { given, model, section, plan } = task;
    assertSection(model, given, section);
    assert.ok(plan?.operations.length);
    let state = initialConstruction(given);
    for (const operation of plan.operations) state = assertOperation(task, state, operation);
    assert.ok(isComplete(state, section));
    for (const side of section.sides) {
      assert.ok(state.lines.some(line => line.type === 'side' && line.domain.some(point => samePoint(point, side.a)) &&
        line.domain.some(point => samePoint(point, side.b))));
    }
    const lastSide = state.lines.findLastIndex(line => line.type === 'side');
    assert.equal(isComplete({ ...state, lines: state.lines.filter((_, index) => index !== lastSide) }, section), false);
    for (const half of [-1, 1]) for (const face of model.faces) {
      assert.ok(clipPolygon(face.points, section.plane, half)
        .every(point => signed(section.plane, point) * half >= -tolerance && insideFace(face, point)));
    }
    const predicted = checkPrediction(model, section, {
      edges: new Set(Object.keys(section.edgeHits).filter(id => section.edgeHits[id].length)),
      faces: new Set(section.faces.map(face => face.id)), count: section.polygon.length, shape: section.shape,
    });
    assert.ok(predicted.correct);
    if (item.options.trace) {
      const observed = state.lines.find(line => line.type === 'trace')?.line;
      const expected = planeIntersection(section.plane, model.base.plane);
      assert.equal(plan.method, 'trace');
      assert.ok(observed && expected.kind === 'line' && onLine(expected, observed.p) && parallel(expected.u, observed.u));
      const outside = state.points.filter(point => !point.given && onPlane(model.base.plane, point.p) && !insideFace(model.base, point.p));
      assert.ok(outside.length >= (item.options.trace === 'outside' ? 3 : 2));
    }
    if (item.level === 3) assert.ok(state.actions.some(action => action.tool === 'parallel'));
    let student = initialConstruction(given);
    const hintOptions = { ...task.options, parallelExample: false, requireTrace: false };
    for (let i = 0; !isComplete(student, section) && i < 60; i++) {
      const next = solutionPlan(model, section, student, hintOptions)?.operations[0];
      assert.ok(next, 'Hint stalled at step ' + i);
      student = assertOperation(task, student, next);
    }
    assert.ok(isComplete(student, section));
  });
}

test('Сечения с тремя, четырьмя, пятью и шестью вершинами в банке', () => {
  assert.equal(tasks.length, 45);
  assert.equal(new Set(tasks.map(task => task.id)).size, 45);
  assert.deepEqual([...new Set(tasks.map(task => loadTask(task.id).section.polygon.length))].sort(), [3, 4, 5, 6]);
});

for (const id of ['28', '29', '30', '36', '42']) {
  test('Задание ' + id + ' решается без построения следа основания', () => {
    const task = loadTask(id);
    const plan = solutionPlan(task.model, task.section, initialConstruction(task.given), { preferParallel: true, connectFirst: true });
    assert.ok(plan);
    assert.equal(task.plan.method, 'trace');
    assert.equal(plan.method, 'faces');
    let state = initialConstruction(task.given);
    for (const operation of plan.operations) state = assertOperation(task, state, operation);
    assert.ok(isComplete(state, task.section));
    assert.ok(!state.lines.some(line => line.type === 'trace'));
  });
}

test('Ребро с двумя доказанными точками σ и сторона с промежуточными точками', () => {
  const model = models.tetra;
  const given = givenPoints(model, [['AB', .28], ['AB', .73], ['CD', .46]]);
  const section = sectionOf(model, given);
  let state = initialConstruction(given);
  const build = (tool, ...ids) => {
    const result = perform(model, state, act(tool, ...ids));
    assert.ok(result.ok, result.message);
    state = result.state;
    return result.entity;
  };
  const ab = build('extend', edgeRef('AB'));
  assert.equal(ab.section, true);
  assert.equal(entityAt(model, state, edgeRef('AB')).section, true);
  const a = build('intersect', ab.id, edgeRef('CA'));
  const b = build('intersect', ab.id, edgeRef('BC'));
  assert.equal(a.label + b.label, 'AB');
  build('segment', 'p', a.id);
  build('segment', b.id, 'p');
  build('segment', a.id, 'm');
  const mn = build('segment', 'm', 'n');
  assert.equal(isComplete(state, section), false);
  const nb = build('segment', 'n', b.id);
  assert.equal(isComplete(state, section), true);
  assert.equal(build('intersect', mn.id, nb.id).label, 'N');
});

test('Пересечение диагоналей сечения даёт внутреннюю точку', () => {
  const { model, section, plan } = loadTask('19');
  const state = plan.state;
  const fourth = state.points.find(point => !point.given);
  const a = perform(model, state, act('line', 'm', 'p'));
  const b = perform(model, a.state, act('line', 'n', fourth.id));
  const crossing = perform(model, b.state, act('intersect', a.entity.id, b.entity.id));
  assert.ok(crossing.ok && onPlane(section.plane, crossing.entity.p));
  assert.ok(model.faces.every(face => signed(face.plane, crossing.entity.p) < 0));
  assert.match(crossing.info.next, /внутренней области сечения/);
});

test('При совпадении σ и плоскости основания произвольная прямая не является следом', () => {
  const model = models.cube;
  const given = givenPoints(model, [['AB', .3], ['BC', .6], ['DA', .4]]);
  const result = perform(model, initialConstruction(given), act('line', 'm', 'n'));
  assert.ok(result.ok);
  assert.equal(result.entity.type, 'line');
  assert.doesNotMatch(result.info.next, /след/);
});

test('Наружное пересечение требует продолжения ребра, скрещивающиеся прямые не пересекаются', () => {
  const { model, given, plan } = loadTask('28');
  const line = plan.operations[0];
  const extension = plan.operations[1];
  const state = perform(model, initialConstruction(given), line.action).state;
  assert.match(perform(model, state, act('intersect', line.entity.id, extension.action.ids[0])).message, /пределами ребра/);
  assert.match(perform(model, state, act('intersect', edgeRef('AB'), edgeRef('CC₁'))).message, /скрещиваются/);
  assert.match(perform(model, state, act('segment', 'n', 'p')).message, /одной грани/);
});

test('Устойчивость на 5000 детерминированных наборах точек, включая концы рёбер', () => {
  let seed = 902733;
  const next = (limit) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 2 ** 32 * limit);
  };
  let valid = 0;
  for (const model of Object.values(models)) for (let index = 0; index < 1000; index++) {
    const given = givenPoints(model, Array.from({ length: 3 }, () => [model.edges[next(model.edges.length)].id, next(101) / 100]));
    const section = sectionOf(model, given);
    if (!section.sides) continue;
    valid++;
    assertSection(model, given, section);
    assert.ok(section.polygon.every(point => Number.isFinite(norm(point))));
  }
  assert.ok(valid > 4400);
});
