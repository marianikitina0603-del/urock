const abs = value => value < 0n ? -value : value;

export function rational(n, d = 1n) {
  if (!d) throw new RangeError('Знаменатель должен быть отличен от нуля.');
  if (d < 0n) return rational(-n, -d);
  let a = abs(n), b = d;
  while (b) [a, b] = [b, a % b];
  return { n: n / a, d: d / a };
}

export function parseNumber(value) {
  const input = String(value).trim().replaceAll('−', '-');
  if (input.length > 64) throw new SyntaxError('Слишком длинная запись числа.');
  const fraction = input.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fraction) return rational(BigInt(fraction[1]), BigInt(fraction[2]));
  const decimal = input.match(/^([+-]?)(?:(\d+)(?:[.,](\d*))?|[.,](\d+))$/);
  if (!decimal) throw new SyntaxError('Введите целое число, десятичную или обыкновенную дробь.');
  const [, sign, whole = '0', tail, leadingTail] = decimal;
  const digits = tail ?? leadingTail ?? '';
  return rational(BigInt((sign === '-' ? '-' : '') + whole + digits), 10n ** BigInt(digits.length));
}

export const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => rational(a.n * b.n, a.d * b.d);
export const div = (a, b) => rational(a.n * b.d, a.d * b.n);
export const eq = (a, b) => a.n === b.n && a.d === b.d;
export const lt = (a, b) => a.n * b.d < b.n * a.d;
export const numeric = a => Number(a.n) / Number(a.d);
export const magnitude = a => ({ n: abs(a.n), d: a.d });
export const canonical = a => a.d === 1n ? String(a.n) : `${a.n}/${a.d}`;
export const display = a => canonical(a).replace('-', '−');
const ZERO = rational(0n);
const ONE = rational(1n);

export function decimal(a) {
  for (let digits = 0; digits <= 4; digits++) {
    const scale = 10n ** BigInt(digits);
    if (scale % a.d) continue;
    const integer = String(abs(a.n) * (scale / a.d)).padStart(digits + 1, '0');
    const sign = a.n < 0n ? '−' : '';
    return digits ? `${sign}${integer.slice(0, -digits)},${integer.slice(-digits)}` : sign + integer;
  }
  return display(a);
}

export const evaluate = (line, x) => add(mul(line.k, x), line.b);
export const endpoints = line => [line.a, line.c].map(x => [x, evaluate(line, x)]);
export const samePoint = (a, b) => eq(a[0], b[0]) && eq(a[1], b[1]);

export function fromFormula({ k, b, a, c, color = '#176b66', notation = 'fraction' }) {
  const line = { k: parseNumber(k), b: parseNumber(b), a: parseNumber(a), c: parseNumber(c) };
  if (!lt(line.a, line.c)) throw new RangeError('Левая граница должна быть меньше правой.');
  if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) throw new TypeError('Укажите цвет в виде #RRGGBB.');
  if (!['fraction', 'decimal'].includes(notation)) throw new TypeError('Неизвестный вид записи.');
  return { ...line, color, notation };
}

export function fromPoints(first, second, style = {}) {
  let [x1, y1] = first.map(parseNumber);
  let [x2, y2] = second.map(parseNumber);
  if (eq(x1, x2)) {
    if (eq(y1, y2)) throw new RangeError('Точки совпадают. Нужен отрезок ненулевой длины.');
    throw new RangeError('Вертикальный отрезок нельзя задать функцией y = kx + b.');
  }
  if (lt(x2, x1)) [x1, y1, x2, y2] = [x2, y2, x1, y1];
  const k = div(sub(y2, y1), sub(x2, x1));
  return fromFormula({ ...style, k: canonical(k), b: canonical(sub(y1, mul(k, x1))),
    a: canonical(x1), c: canonical(x2) });
}

export function formula(line) {
  const show = line.notation === 'decimal' ? decimal : display;
  const { k, b } = line;
  if (eq(k, ZERO)) return `y = ${show(b)}`;
  const term = `${k.n < 0n ? '−' : ''}${eq(magnitude(k), ONE) ? '' : show(magnitude(k))}x`;
  const split = term.includes('/') ? term.replace(/(\d+\/\d+)/, '($1)') : term;
  return `y = ${split}${b.n ? ` ${b.n < 0n ? '−' : '+'} ${show(magnitude(b))}` : ''}`;
}

export const interval = line => `${display(line.a)} ≤ x ≤ ${display(line.c)}`;
export const pointLabel = point => `(${display(point[0])}; ${display(point[1])})`;

export function serializeLine({ k, b, a, c, color, notation }) {
  return { k: canonical(k), b: canonical(b), a: canonical(a), c: canonical(c), color, notation };
}
