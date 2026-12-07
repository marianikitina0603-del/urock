import assert from 'node:assert/strict';
import test from 'node:test';
import { bank, levels } from '../bank.mjs';
import { assignmentHash, geometryKey, validateDrawable } from '../assignments.mjs';
import { canonical, endpoints, fromPoints, lt, magnitude, mul, rational, sub } from '../math.mjs';
import { checkAnswer } from '../check-answer.mjs';

function interiorCrossing(segments) {
  function side([ax, ay], [bx, by], [cx, cy]) {
    return sub(mul(sub(bx, ax), sub(cy, ay)), mul(sub(by, ay), sub(cx, ax))).n;
  }
  return segments.some(([a, b], i) => segments.slice(i + 1).some(([c, d]) =>
    side(a, b, c) * side(a, b, d) < 0n && side(c, d, a) * side(c, d, b) < 0n));
}

test('В каталоге 30 рисунков с уникальными идентификаторами и названиями', () => {
  assert.equal(bank.length, 30);
  assert.equal(new Set(bank.map(task => task.id)).size, 30);
  assert.equal(new Set(bank.map(assignmentHash)).size, 30);
  assert.ok(bank.every(task => /^#task=r[0-9]{2}$/.test(assignmentHash(task))));
  assert.equal(new Set(bank.map(task => task.title)).size, 30);
  for (const level of levels) assert.equal(bank.filter(task => task.level === level.id).length, 6);
});

for (const task of bank) {
  test(`Банк · ${task.title} · ${task.lines.length} отрезков`, () => {
    const [min, max] = levels[task.level - 1].range;
    assert.ok(task.lines.length >= min && task.lines.length <= max);
    assert.equal(new Set(task.lines.map(geometryKey)).size, task.lines.length);
    const segments = task.lines.map(endpoints);
    task.lines.forEach((line, index) => {
      assert.doesNotThrow(() => validateDrawable(line));
      assert.ok(lt(line.a, line.c));
      const [a, b] = segments[index].map(point => point.map(canonical));
      assert.equal(geometryKey(fromPoints(a, b)), geometryKey(line));
      assert.equal(checkAnswer(line, [...a, ...b]).code, 'correct');
      assert.equal(checkAnswer(line, [...b, ...a]).code, 'correct');
      assert.notEqual(checkAnswer(line, [...a, ...a]).code, 'correct');
    });
    const coordinates = segments.flat(2);
    const slopes = task.lines.map(line => line.k);
    if (task.level <= 3) assert.ok(coordinates.every(q => q.d === 1n));
    if (task.level <= 2) {
      assert.ok(task.lines.every(line => line.k.d === 1n && line.b.d === 1n));
      assert.ok(slopes.every(q => !lt(rational(task.level === 1 ? 4n : 5n), magnitude(q))));
    }
    if (task.level === 2) {
      assert.ok(slopes.some(q => q.n > 0) && slopes.some(q => q.n < 0) && slopes.some(q => q.n === 0n));
      assert.ok(task.lines.some(line => line.a.n < 0n && line.c.n > 0n && line.b.n === 0n));
    }
    if (task.level === 3 || task.level === 5) {
      assert.ok(task.lines.some(line => line.k.d > 1n && line.notation === 'decimal'));
      assert.ok(task.lines.some(line => line.k.d > 1n && line.notation === 'fraction'));
    }
    if (task.level >= 4) {
      assert.ok(task.lines.some(line => line.b.d > 1n));
      assert.ok(task.lines.some(line => line.k.d > 1n));
      assert.ok(task.lines.some(line => line.a.d > 1n || line.c.d > 1n));
      assert.ok(segments.flat().some(([x]) => x.d > 1n));
      assert.ok(segments.flat().some(([, y]) => y.d > 1n));
    }
    if (task.level === 5) {
      assert.ok(coordinates.some(q => q.d === 1n));
      assert.ok(new Set(task.lines.map(line => line.color)).size >= 3);
      assert.ok(interiorCrossing(segments), 'Нужно пересечение внутри обоих отрезков.');
    }
  });
}
