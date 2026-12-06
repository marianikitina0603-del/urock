import {
  parseAngle, compareAngles, samePoint, coefficient, contains, equivalentFamilies,
  trig, series, cmp, q, rootsIn, interval, familiesIntersect,
} from './math.mjs';

export const feedback = {
  direction: 'Проверьте знак угла и направление движения от точки (1; 0).',
  quadrant: 'Сверьте четверть. Учитывайте знаки горизонтальной и вертикальной координат.',
  turn: 'Положение точки совпадает, но проверьте действительный угол и оборот.',
  value: 'Сверьте нужную координату или отношение координат и его знак.',
  missingSeries: 'Найдите все серии. Проверьте симметричные точки и шаг между корнями.',
  missing: 'Найдены не все ответы. Просмотрите промежуток слева направо.',
  extra: 'Есть лишний ответ. Проверьте уравнение и принадлежность заданному промежутку.',
  boundary: 'Проверьте скобку у граничного значения. Круглая исключает конец, квадратная включает.',
  duplicate: 'Один ответ записан дважды. Запишите каждый корень один раз.',
  transform: 'Преобразуйте оба конца через t = kx + b. При k < 0 поменяйте их местами вместе со скобками.',
  domain: 'Проверьте область определения и исключите значения с нулевым знаменателем.',
  order: 'Запишите корни по возрастанию.',
  bounds: 'Проверьте значения левой и правой границ по числовой прямой.',
};
const fail = code => ({ok: false, code, message: feedback[code]});
const ok = {ok: true, message: 'Верно.'};

export function parseAngles(text) {
  if (!text.trim()) throw new Error('Введите углы или отметьте «Корней нет».');
  const parts = text.trim().split(/[;\n]+/).filter(part => part.trim());
  if (parts.length > 120 || text.length > 3000) throw new Error('Список ответов слишком длинный.');
  return parts.map(parseAngle);
}

export function parseFamilies(text) {
  const lines = text.trim().split(/\n/).filter(line => line.trim());
  if (!lines.length) throw new Error('Запишите серии или отметьте «Корней нет».');
  if (lines.length > 12 || text.length > 1600) throw new Error('Допустимо не более 12 серий.');
  return lines.flatMap(line => {
    const parts = line.split(';');
    if (parts.length !== 2) throw new Error('В каждой строке запишите начальный угол и шаг через «;».');
    const period = parseAngle(parts[1]);
    if (period.term || cmp(period.p, q(0)) <= 0) throw new Error('Шаг серии должен быть положительной кратной π.');
    const base = parts[0].trim();
    const starts = base.startsWith('±') ? [base.slice(1), '-(' + base.slice(1) + ')'] : [base];
    return starts.map(value => series(parseAngle(value), period.p));
  });
}

export function checkFamilies(task, input) {
  if (task.excluded && familiesIntersect(input, task.excluded)) return fail('domain');
  return equivalentFamilies(input, task.families) ? ok : fail(input.length > task.families.length ? 'extra' : 'missingSeries');
}

export function checkInterval(answer, attempt, transformed = false) {
  if (!attempt.left || !attempt.right ||
      compareAngles(answer.left, attempt.left) !== 0 || compareAngles(answer.right, attempt.right) !== 0) {
    return fail(transformed ? 'transform' : 'bounds');
  }
  return answer.lc === attempt.lc && answer.rc === attempt.rc ? ok : fail(transformed ? 'transform' : 'boundary');
}

export function matches(task, actual, expected) {
  return task.kind === 'points' ? samePoint(actual, expected) : compareAngles(actual, expected) === 0;
}

export function checkAngles(task, input) {
  const expected = task.answer;
  if (input.some((value, index) => input.slice(0, index).some(previous => matches(task, previous, value)))) {
    return fail('duplicate');
  }
  for (const value of input) {
    if (expected.some(target => matches(task, value, target))) continue;
    if (task.allowed && !task.allowed(value)) return fail('domain');
    if (task.fn === 'tg' || task.fn === 'ctg') {
      const t = task.transform ? (task.transform.k[0] / task.transform.k[1]) * coefficient(value)
        + task.transform.b[0] / task.transform.b[1] : coefficient(value);
      if (trig(task.fn, t) === undefined) return fail('domain');
    }
    if (task.span && (compareAngles(task.span.left, value) === 0 || compareAngles(task.span.right, value) === 0)
        && !contains(task.span, value) &&
        rootsIn(task.families, interval(value, value), task.allowed).length) return fail('boundary');
    if (expected.some(target => samePoint(value, target))) return fail('turn');
    if (task.module === 0) {
      if (samePoint(value, {...expected[0], p: q(-expected[0].p[0], expected[0].p[1])})) return fail('direction');
      return fail('quadrant');
    }
    return fail('extra');
  }
  if (input.length !== expected.length) return fail('missing');
  if (task.kind === 'selection' && input.some((value, index) =>
    index && compareAngles(input[index - 1], value) > 0)) return fail('order');
  return ok;
}

export function checkChoice(task, input) {
  if (!input) throw new Error('Выберите один вариант.');
  return input === task.answer ? ok : fail(task.choiceError);
}
