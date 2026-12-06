import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  angle, q, cmp, add, mul, div, parseAngle as A, formatAngle, coefficient, compareAngles,
  samePoint, band, fullTurns, interval, contains, transformInterval, rootsIn, trig, readValue,
  solveTrig, series, mapFamilies, formatSet, equivalentFamilies, familiesIntersect, shiftAngle, formatInterval,
} from '../math.mjs';
import {BANK, errors} from '../bank.mjs';
import {checkAngles, checkChoice, checkFamilies, checkInterval, parseFamilies} from '../check.mjs';
import {customTask, fromLink, linkFor} from '../teacher.mjs';
import {splitBands} from '../visual.mjs';

const show = list => list.map(formatAngle);
const I = (l, r, lc = true, rc = true) => interval(A(l), A(r), lc, rc);
const f = (a, n, d = 1) => series(A(a), q(n, d));
const near = (a, b) => Math.abs(a - b) < 1e-8;

test('Точные дроби, запись углов и близкие рациональные числа', () => {
  assert.deepEqual(q(28, -24), [-7, 6]);
  assert.deepEqual(add(q(-2, 3), q(1, 2)), [-1, 6]);
  assert.deepEqual(mul(q(16, 7), q(21, 8)), [6, 1]);
  assert.deepEqual(div(q(1, 3), q(-2, 7)), [-7, 6]);
  assert.equal(cmp(q(999999998, 999999999), q(999999999, 1000000000)), -1);
  assert.equal(formatAngle(A('−5π/12')), '−5π/12');
  assert.equal(formatAngle(A('-5pi/12')), '−5π/12');
  assert.equal(formatAngle(A('135°')), '3π/4');
  assert.equal(formatAngle(A('2(π/3) - π/6')), 'π/2');
  assert.equal(formatAngle(A('\\frac{7\\pi}{6}')), '7π/6');
  for (const bad of ['', 'NaN', '12', 'π/0', 'ππ', 'π/π', 'arcsin(2)', 'π)']) assert.throws(() => A(bad));
});

test('Оборот от нуля, дорожка числовой прямой и совпадающие точки', () => {
  assert.equal(band(A('−11π/6')), -1);
  assert.equal(fullTurns(A('−11π/6')), 0);
  assert.equal(fullTurns(A('−25π/6')), 2);
  assert.ok(samePoint(A('0'), A('−4π')));
  assert.equal(compareAngles(A('0'), A('−4π')), 1);
  assert.equal(splitBands(I('−5π/2', '9π/4')).length, 4);
  assert.equal(splitBands(I('0', '2π', false, false)).length, 1);
});

test('Границы промежутка, пустота, отрицательная замена, повторные корни', () => {
  assert.ok(contains(I('0', '2π'), A('2π')));
  assert.ok(!contains(I('0', '2π', true, false), A('2π')));
  assert.ok(contains(I('0', '2π'), A('999999999π/500000000')));
  assert.deepEqual(show(rootsIn([f('0', 1), f('π', 1)], I('−4π', '4π', false, true))),
    ['−3π', '−2π', '−π', '0', 'π', '2π', '3π', '4π']);
  assert.deepEqual(rootsIn([f('π/2', 2)], I('0', 'π/3')), []);
  const t = transformInterval(I('−π', '2π', true, false), q(-2), q(1, 3));
  assert.equal(formatInterval(t), '(−11π/3; 7π/3]');
});

test('Нетабличные записи и альтернативные серии', () => {
  const x = A('arcsin(1/3)');
  assert.ok(x.term);
  assert.equal(compareAngles(A('arccos(1/3)'), A('π/2 - arcsin(1/3)')), 0);
  assert.equal(compareAngles(A('arccos(-2/3)'), A('π/2 + arcsin(2/3)')), 0);
  assert.equal(compareAngles(A('arctan(-2)'), A('-arctg(2)')), 0);
  assert.equal(compareAngles(A('2arcsin(1/3)/4'), A('arcsin(1/3)/2')), 0);
  assert.ok(near(trig('sin', coefficient(x)), 1/3));
  assert.deepEqual(show(rootsIn([series(x, q(2))], interval(x, shiftAngle(x, q(2)), false, true))),
    ['2π + arcsin(1/3)']);
  assert.ok(equivalentFamilies([f('0', 1)], parseFamilies('0; 2π\nπ; 2π')));
  assert.ok(equivalentFamilies([f('π/3', 2), f('−π/3', 2)], parseFamilies('±π/3; 2π')));
  assert.ok(!equivalentFamilies([f('0', 1)], [f('0', 2)]));
  assert.ok(familiesIntersect([f('0', 1, 4)], [f('π/2', 1)]));
  assert.throws(() => parseFamilies('0; -π'));
});

const controls = [
  [BANK[4][0], ['3π/2']], [BANK[4][1], ['−4π/3', '−2π/3', '2π/3', '4π/3']],
  [BANK[4][2], ['0', 'π', '2π']], [BANK[4][3], ['π']], [BANK[4][4], ['−3π/4', 'π/4']],
  [BANK[5][0], ['−π', '−π/2', '0', 'π/2', 'π']], [BANK[5][5], ['5π/12', '17π/12']],
  [BANK[6][3], ['3π/2', '8π/3']],
];
for (const [index, [task, expected]] of controls.entries()) {
  test('Контрольный пример ' + (index + 1), () => assert.deepEqual(show(task.answer), expected));
}

test('Диагностика, порядок, неполное решение, запрещённая серия', () => {
  assert.equal(checkAngles(BANK[4][3], [A('0'), A('π')]).code, 'boundary');
  assert.equal(checkAngles(BANK[4][2], [A('π'), A('0'), A('2π')]).code, 'order');
  assert.equal(checkAngles(BANK[4][2], [A('0'), A('π'), A('π')]).code, 'duplicate');
  assert.equal(checkAngles(BANK[4][0], [A('−π/2')]).code, 'turn');
  assert.equal(checkAngles(BANK[4][2], [A('0')]).code, 'missing');
  assert.equal(checkAngles(BANK[4][2], [A('π/3')]).code, 'extra');
  assert.equal(checkChoice(BANK[0][3], 'Против часовой стрелки').code, 'direction');
  assert.equal(checkFamilies(BANK[6][4], parseFamilies('0; π/4')).code, 'domain');
  assert.equal(checkFamilies(BANK[6][3], parseFamilies('3π/2; 2π')).code, 'missingSeries');
  assert.equal(checkInterval(BANK[5][6].workingSpan, I('π', '2π'), true).code, 'transform');
});

test('Первые два модуля: углы, знаки, проекции и неопределённые отношения', () => {
  assert.deepEqual(show(BANK[0].filter(t => t.lessonKind === 'place').map(t => t.answer[0])),
    ['π/6', '−π/3', '3π/4', '7π/3', '−11π/6']);
  assert.deepEqual(BANK[0].filter(t => t.lessonKind === 'locate').map(t => band(t.answer[0])), [2, -2, -3]);
  assert.deepEqual(BANK[0].filter(t => t.lessonKind === 'turns').map(t => t.answer), ['3', '1']);
  assert.ok(near(trig('cos', 3/4), -Math.SQRT1_2));
  assert.ok(trig('sin', 7/6) < 0);
  assert.ok(trig('tg', 5/6) < 0);
  assert.equal(trig('tg', .5), undefined);
  assert.equal(trig('ctg', 1), undefined);
  assert.deepEqual(show(BANK[1].at(-1).answer), ['π/2', '3π/2']);
});

test('Преподаватель и переносимое задание', () => {
  const data = {left: '0', right: '2π', lc: false, rc: true, source: 'series', lines: '0; π\nπ; 2π'};
  const task = customTask(data);
  assert.equal(formatSet(task.answer), 'π; 2π');
  const hash = new URL(linkFor(data, 'https://example.test/urock/game/trig-roots/')).hash;
  assert.equal(formatSet(fromLink(hash).answer), 'π; 2π');
  assert.throws(() => fromLink('#task=%'));
  assert.throws(() => customTask({...data, left: '50π'}));
});

test('100 уникальных заданий и корректность всех ответов и серий', () => {
  assert.deepEqual(BANK.map(tasks => tasks.length), [15, 15, 15, 15, 20, 10, 10]);
  assert.equal(new Set(BANK.flat().map(task => task.id)).size, 100);
  for (const task of BANK.flat()) {
    assert.ok(task.prompt && task.explanation && task.hints.length === 4 && task.hints.every(Boolean), task.id);
    assert.ok(task.diagnoses.length && task.diagnoses.every(code => code in errors), task.id);
    if (task.kind === 'choice') {
      assert.ok(task.choices.includes(task.answer) && checkChoice(task, task.answer).ok, task.id);
      if (task.module === 1) {
        const measured = trig(task.fn, coefficient(task.anchor));
        const expected = {'положительный': 1, 'отрицательный': -1, 'ноль': 0}[task.answer];
        if (task.answer === 'не определён') assert.equal(measured, undefined, task.id);
        else if (expected !== undefined) assert.equal(Math.sign(measured), expected, task.id);
        else assert.ok(near(measured, readValue(task.answer).value), task.id);
      }
    } else if (task.kind === 'interval') {
      assert.ok(compareAngles(task.answer.left, task.answer.right) < 0 && splitBands(task.answer).length, task.id);
    } else if (task.kind === 'angles' || task.kind === 'points' || task.kind === 'selection') {
      assert.ok(checkAngles(task, task.answer).ok, task.id);
    } else assert.ok(checkFamilies(task, task.answer).ok, task.id);

    if (task.module === 0) continue;
    if (!task.families) continue;
    const window = task.span || I('0', '2π', true, false);
    const roots = task.kind === 'series' ? rootsIn(task.families, window) : task.answer;
    const transform = task.transform;
    const input = x => transform ? x * (transform.k[0] / transform.k[1]) + transform.b[0] / transform.b[1] : x;
    const formula = task.evaluate || (x => {
      const value = trig(task.fn, input(x));
      return value === undefined ? Infinity : value - readValue(task.value).value;
    });
    for (const root of roots) {
      assert.ok(contains(window, root) && (!task.allowed || task.allowed(root)), task.id);
      assert.ok(near(formula(coefficient(root)), 0), task.id + ' ' + formatAngle(root));
    }
    // Независимое сканирование дробной сетки для табличных корней.
    for (let n = Math.ceil(144 * coefficient(window.left)); n <= Math.floor(144 * coefficient(window.right)); n++) {
      const x = angle(n, 144);
      if (contains(window, x) && (!task.allowed || task.allowed(x)) && near(formula(coefficient(x)), 0)) {
        assert.ok(roots.some(root => compareAngles(root, x) === 0), task.id + ' потерян ' + formatAngle(x));
      }
    }
    if (transform) {
      const derived = mapFamilies(solveTrig(task.fn, task.value), transform.k, transform.b);
      assert.ok(equivalentFamilies(derived, task.families), task.id);
    }
  }
});

test('Выводы для нетабличных задач проверяются независимо по числу пересечений', () => {
  for (const [task, expected] of [[BANK[2][13], 2], [BANK[2][14], 2], [BANK[4][18], 4],
      [BANK[4][19], 5], [BANK[5][9], 4], [BANK[6][8], 5]]) {
    const roots = task.kind === 'series' ? rootsIn(task.answer, I('0', '2π', true, false)) : task.answer;
    assert.equal(roots.length, expected, task.id);
  }
});
