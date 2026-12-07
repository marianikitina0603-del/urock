import { eq, parseNumber, endpoints, evaluate, samePoint } from './math.mjs';

export function checkAnswer(line, inputs) {
  const missing = inputs.flatMap((value, i) => value.trim() ? [] : [i]);
  if (missing.length) return { code: 'missing', fields: missing };
  const invalid = [];
  const values = inputs.map((value, index) => {
    try { return parseNumber(value); } catch { invalid.push(index); return null; }
  });
  if (invalid.length) return { code: 'number', fields: invalid };

  const [x1, y1, x2, y2] = values;
  const a = [x1, y1], b = [x2, y2];
  const [left, right] = endpoints(line);
  const isEnd = point => samePoint(point, left) || samePoint(point, right);
  if (samePoint(a, b)) return { code: 'duplicate', fields: [2, 3] };
  if (isEnd(a) && isEnd(b)) return { code: 'correct', fields: [] };

  const swappedFirst = !isEnd(a) && isEnd([y1, x1]);
  const swappedSecond = !isEnd(b) && isEnd([y2, x2]);
  if (swappedFirst || swappedSecond) {
    return { code: 'swapped', fields: [...(swappedFirst ? [0, 1] : []), ...(swappedSecond ? [2, 3] : [])] };
  }
  const firstOnLine = eq(y1, evaluate(line, x1));
  const secondOnLine = eq(y2, evaluate(line, x2));
  const isBoundary = x => eq(x, line.a) || eq(x, line.c);
  if (firstOnLine && secondOnLine) return { code: 'not-ends',
    fields: [...(isBoundary(x1) ? [] : [0]), ...(isBoundary(x2) ? [] : [2])] };
  if (!isBoundary(x1) || !isBoundary(x2) || eq(x1, x2)) {
    const fields = [...(isBoundary(x1) ? [] : [0]), ...(isBoundary(x2) ? [] : [2])];
    return { code: 'x', fields: fields.length ? fields : [isEnd(b) ? 0 : 2] };
  }
  if (!firstOnLine && !secondOnLine) return { code: 'both-y', fields: [1, 3] };
  if (!firstOnLine) return { code: 'first-y', fields: [1] };
  return { code: 'second-y', fields: [3] };
}

export const feedback = {
  missing: 'Заполни все четыре координаты.',
  number: 'Проверь запись числа. Можно ввести, например, −3, 0,5 или 2/7.',
  duplicate: 'Ты ввёл одну и ту же точку дважды. У отрезка два разных конца.',
  swapped: 'Похоже, в выделенной точке перепутаны x и y. Абсциссу записывают первой.',
  'not-ends': 'Обе точки лежат на прямой, но для построения нужны именно концы заданного отрезка.',
  x: 'Проверь абсциссы. Они должны совпадать с двумя разными границами промежутка.',
  'first-y': 'Проверь ординату первой точки. Подставь её x в формулу ещё раз.',
  'second-y': 'Проверь ординату второй точки. Подставь её x в формулу ещё раз.',
  'both-y': 'Проверь обе ординаты. Подставь каждое значение x в формулу.',
};
