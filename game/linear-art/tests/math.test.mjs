import assert from 'node:assert/strict';
import test from 'node:test';
import { add, canonical, endpoints, formula, fromFormula, fromPoints, parseNumber, serializeLine } from '../math.mjs';
import { checkAnswer } from '../check-answer.mjs';
import { assignmentData, assignmentHash, decodeAssignment, parseAssignment } from '../assignments.mjs';

const line = fromFormula({ k: '3/2', b: '-1/2', a: '-2', c: '4' });

test('Точные целые, отрицательные, десятичные и обыкновенные дроби', () => {
  for (const raw of ['0,5', '0.5', '.5', ',5', '1/2', '2/4', '-2/-4', '+002 / +004']) {
    assert.equal(canonical(parseNumber(raw)), '1/2', raw);
  }
  assert.equal(canonical(parseNumber('−0,125')), '-1/8');
  assert.equal(canonical(parseNumber('007')), '7');
  assert.equal(canonical(parseNumber('9007199254740993')), '9007199254740993');
  assert.equal(canonical(add(parseNumber('0.1'), parseNumber('0.2'))), '3/10');
});

test('Некорректный числовой ввод отклоняется', () => {
  for (const raw of ['', ' ', '1/0', '1/2/3', '2+2', 'Math.PI', '1e2', 'NaN', '∞', '1,2.3', '2 1/2', '1'.repeat(65)]) {
    assert.throws(() => parseNumber(raw), undefined, raw);
  }
});

test('Формулы и границы переходят в координаты и обратно', () => {
  const edge = endpoints(line);
  assert.deepEqual(edge.map(point => point.map(canonical)), [['-2', '-7/2'], ['4', '11/2']]);
  assert.deepEqual(serializeLine(fromPoints(...edge.toReversed().map(point => point.map(canonical)))), serializeLine(line));
  assert.equal(formula(line), 'y = (3/2)x − 1/2');
  assert.equal(formula({ ...line, notation: 'decimal' }), 'y = 1,5x − 0,5');
  const horizontal = fromPoints(['-1', '0'], ['1', '0']);
  assert.equal(formula(horizontal), 'y = 0');
  assert.throws(() => fromFormula({ k: 0, b: 0, a: 1, c: 1 }), /меньше/);
  assert.throws(() => fromFormula({ k: 0, b: 0, a: 2, c: 1 }), /меньше/);
  assert.throws(() => fromPoints(['0,5', '1'], ['1/2', '2']), /Вертикальный/);
  assert.throws(() => fromPoints(['0,5', '1'], ['1/2', '2/2']), /совпадают/);
});

test('Проверка различает все типы ошибок и принимает оба порядка точек', () => {
  const cases = [
    [['-2', '−3,5', '4', '5.5'], 'correct', []],
    [['8/2', '22/4', '-4/2', '-7/2'], 'correct', []],
    [['-2', '', '4', ''], 'missing', [1, 3]],
    [['1/0', '-3.5', '4', 'х'], 'number', [0, 3]],
    [['-3', '-3.5', '4', '11/2'], 'x', [0]],
    [['-2', '-3.4', '4', '5.5'], 'first-y', [1]],
    [['-2', '-3.5', '4', '5'], 'second-y', [3]],
    [['-2', '-3.4', '4', '5'], 'both-y', [1, 3]],
    [['-2', '-3.5', '-2', '-7/2'], 'duplicate', [2, 3]],
    [['0', '-1/2', '2', '5/2'], 'not-ends', [0, 2]],
    [['-2', '-7/2', '2', '5/2'], 'not-ends', [2]],
    [['-3.5', '-2', '4', '5.5'], 'swapped', [0, 1]],
    [['-2', '-3.5', '5.5', '4'], 'swapped', [2, 3]],
    [['-2', '-3.4', '-2', '-3.5'], 'x', [0]],
  ];
  for (const [coordinates, code, fields] of cases) assert.deepEqual(checkAnswer(line, coordinates), { code, fields });
});

test('Пользовательская ссылка передаёт формулы, границы, кириллицу и цвет', () => {
  const original = parseAssignment({ version: 1, title: 'Мой «Маяк» 🐈', lines: [serializeLine(line)] });
  assert.deepEqual(decodeAssignment(assignmentHash(original)), original);
  assert.deepEqual(parseAssignment(JSON.parse(JSON.stringify(assignmentData(original)))), original);
  assert.throws(() => parseAssignment({ ...assignmentData(original), version: 2 }), /версии 1/);
  assert.throws(() => parseAssignment({ ...assignmentData(original), lines: Array(41).fill(serializeLine(line)) }), /от 1 до 40/);
  assert.throws(() => parseAssignment({ ...assignmentData(original), lines: Array(2).fill(serializeLine(line)) }), /одинаковые/);
  assert.throws(() => decodeAssignment('#custom=!!'), /повреждены/);
});
