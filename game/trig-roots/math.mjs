const gcd = (a, b) => b === 0 ? Math.abs(a) : gcd(b, a % b);
const maxInteger = 1_000_000_000;

export function q(n, d = 1) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) {
    throw new Error('Проверьте числитель и знаменатель.');
  }
  const divisor = gcd(n, d) * Math.sign(d);
  n /= divisor;
  d /= divisor;
  if (Math.abs(n) > maxInteger || d > maxInteger) throw new Error('Слишком большая дробь.');
  return [n || 0, d];
}

export const number = ([n, d]) => n / d;
export const add = ([a, b], [c, d]) => {
  const divisor = gcd(b, d);
  return q(a * (d / divisor) + c * (b / divisor), (b / divisor) * d);
};
export const neg = ([n, d]) => q(-n, d);
export const sub = (a, b) => add(a, neg(b));
export const mul = ([a, b], [c, d]) => {
  const left = gcd(a, d), right = gcd(c, b);
  return q((a / left) * (c / right), (b / right) * (d / left));
};
export const div = (a, [n, d]) => mul(a, q(d, n));
export const cmp = ([a, b], [c, d]) => {
  const diff = BigInt(a) * BigInt(d) - BigInt(c) * BigInt(b);
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
};
export const floor = ([n, d]) => Math.floor(n / d);
const ceil = a => -floor(neg(a));
export const scalar = ([n, d]) => d === 1 ? String(n) : n + '/' + d;
const two = q(2);

export const angle = (n, d = 1) => ({p: q(n, d)});
export const rationalAngle = p => ({p});
const inverse = (fn, a) => fn === 'arcsin' ? Math.asin(a) : Math.atan(a);
const sameTerm = (a, b) => a.fn === b.fn && a.argument === b.argument;
export const coefficient = a => number(a.p) + (a.term
  ? number(a.term.c) * inverse(a.term.fn, a.term.argument) / Math.PI
  : 0);
export const plusAngle = (a, b) => {
  const p = add(a.p, b.p);
  if (!a.term || !b.term) return {p, ...(a.term || b.term ? {term: a.term || b.term} : {})};
  if (!sameTerm(a.term, b.term)) throw new Error('Запишите угол с одной обратной функцией.');
  const c = add(a.term.c, b.term.c);
  return c[0] ? {p, term: {...a.term, c}} : {p};
};
export const scaleAngle = (a, k) => ({
  p: mul(a.p, k), ...(a.term && k[0] ? {term: {...a.term, c: mul(a.term.c, k)}} : {}),
});
export const shiftAngle = (a, p) => ({...a, p: add(a.p, p)});

function floatCompare(a, b) {
  const margin = 8 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
  return Math.abs(a - b) <= margin ? 0 : Math.sign(a - b);
}

export function compareAngles(a, b) {
  if ((!a.term && !b.term) ||
      (a.term && b.term && sameTerm(a.term, b.term) && cmp(a.term.c, b.term.c) === 0)) {
    return cmp(a.p, b.p);
  }
  return floatCompare(coefficient(a), coefficient(b));
}

export const band = a => a.term ? Math.floor(coefficient(a) / 2) : floor(div(a.p, two));
export const onCircle = a => shiftAngle(a, q(-2 * band(a)));
export const samePoint = (a, b) => compareAngles(onCircle(a), onCircle(b)) === 0;
export const fullTurns = a => a.term
  ? Math.floor(Math.abs(coefficient(a)) / 2)
  : floor(div(q(Math.abs(a.p[0]), a.p[1]), two));

export function formatPi([n, d]) {
  if (!n) return '0';
  const magnitude = Math.abs(n);
  return (n < 0 ? '−' : '') + (magnitude === 1 ? '' : magnitude) + 'π' + (d === 1 ? '' : '/' + d);
}

export function formatAngle(a) {
  if (!a.term) return formatPi(a.p);
  const {c: [n, d], fn, label} = a.term;
  const term = (Math.abs(n) === 1 ? '' : Math.abs(n)) + fn + '(' + label + ')' + (d === 1 ? '' : '/' + d);
  if (!a.p[0]) return (n < 0 ? '−' : '') + term;
  return formatPi(a.p) + (n < 0 ? ' − ' : ' + ') + term;
}

export const interval = (left, right, lc = true, rc = true) => ({left, right, lc, rc});
export const formatInterval = i => (i.lc ? '[' : '(') + formatAngle(i.left) + '; ' +
  formatAngle(i.right) + (i.rc ? ']' : ')');
export function contains(i, a) {
  const left = compareAngles(a, i.left), right = compareAngles(a, i.right);
  return (left > 0 || (left === 0 && i.lc)) && (right < 0 || (right === 0 && i.rc));
}

export function transformInterval(i, k, b) {
  if (k[0] === 0) throw new Error('Коэффициент k должен быть ненулевым.');
  const left = shiftAngle(scaleAngle(i.left, k), b);
  const right = shiftAngle(scaleAngle(i.right, k), b);
  return k[0] > 0 ? interval(left, right, i.lc, i.rc) : interval(right, left, i.rc, i.lc);
}

export const series = (base, step) => ({base, step});

export function sortedUnique(angles) {
  return [...angles].sort(compareAngles)
    .filter((a, index, list) => index === 0 || compareAngles(a, list[index - 1]) !== 0);
}

export function rootsIn(seriesList, i, allowed = () => true) {
  const roots = [];
  for (const {base, step} of seriesList) {
    if (step[0] <= 0) throw new Error('Период серии должен быть положительным.');
    const ratio = edge => (coefficient(edge) - coefficient(base)) / number(step);
    const start = base.term || i.left.term
      ? Math.floor(ratio(i.left)) - 1 : ceil(div(sub(i.left.p, base.p), step));
    const end = base.term || i.right.term
      ? Math.ceil(ratio(i.right)) + 1 : floor(div(sub(i.right.p, base.p), step));
    if (end - start > 240) throw new Error('Слишком много корней для отображения.');
    for (let k = start; k <= end; k++) {
      const root = shiftAngle(base, mul(step, q(k)));
      if (contains(i, root) && allowed(root)) roots.push(root);
    }
  }
  return sortedUnique(roots);
}

export function formatSeries(s) {
  return formatAngle(s.base) + ' + ' + (cmp(s.step, q(1)) === 0 ? 'πn' : formatPi(s.step) + '·n');
}
export const formatFamilies = s => s.length ? s.map(formatSeries).join('  или  ') + ',  n ∈ ℤ' : 'Корней нет';
export const formatSet = angles => angles.length ? angles.map(formatAngle).join('; ') : 'Корней нет';

const commonPeriod = (a, b) => [...a, ...b].map(s => s.step).reduce(([n, d], [m, e]) =>
  q(n * (m / gcd(n, m)), gcd(d, e)));

export function equivalentFamilies(a, b) {
  if (!a.length || !b.length) return a.length === b.length;
  const span = interval(angle(0), rationalAngle(commonPeriod(a, b)), true, false);
  const first = rootsIn(a, span), second = rootsIn(b, span);
  return first.length === second.length && first.every((v, index) => compareAngles(v, second[index]) === 0);
}

export function familiesIntersect(a, b) {
  return a.some(left => b.some(right => {
    const [n, d] = left.step, [m, e] = right.step;
    const commonDenominator = d * (e / gcd(d, e));
    const grid = q(gcd(n * (commonDenominator / d), m * (commonDenominator / e)), commonDenominator);
    const diff = plusAngle(left.base, scaleAngle(right.base, q(-1)));
    if (!diff.term) return div(diff.p, grid)[1] === 1;
    const index = coefficient(diff) / number(grid);
    return floatCompare(index, Math.round(index)) === 0;
  }));
}

export function trig(fn, r) {
  const radians = r * Math.PI;
  const x = Math.cos(radians), y = Math.sin(radians);
  if (fn === 'sin') return y;
  if (fn === 'cos') return x;
  if (fn === 'tg') return Math.abs(x) < 1e-14 ? undefined : y / x;
  return Math.abs(y) < 1e-14 ? undefined : x / y;
}

export function readValue(source) {
  const text = source.trim().replace(/\s/g, '').replace(/[−–]/g, '-').replace(',', '.')
    .replace(/sqrt\((\d+)\)/gi, '√$1');
  const match = /^([+-]?)(?:(\d+(?:\.\d+)?)|(\d*)√(\d+))(?:\/(\d+))?$/.exec(text);
  if (!match) throw new Error('Введите число, дробь или значение вида √3/2.');
  const [, sign, literal, factor, radicand, denominator = '1'] = match;
  const value = (sign === '-' ? -1 : 1) * (literal === undefined
    ? Number(factor || 1) * Math.sqrt(Number(radicand)) : Number(literal)) / Number(denominator);
  if (!Number.isFinite(value) || Math.abs(value) > 10000) throw new Error('Значение вне допустимого диапазона.');
  return {value, label: text.replace(/^-/, '−')};
}

function inverseAngle(fn, arg) {
  if ((fn === 'arcsin' || fn === 'arccos') && Math.abs(arg.value) > 1) {
    throw new Error('Аргумент arcsin или arccos должен быть от −1 до 1.');
  }
  if (fn === 'arccos' || fn === 'arcctg') {
    const direct = inverseAngle(fn === 'arccos' ? 'arcsin' : 'arctg', arg);
    return shiftAngle(scaleAngle(direct, q(-1)), q(1, 2));
  }
  const positive = Math.abs(arg.value);
  const tabular = fn === 'arcsin'
    ? [[0, 0, 1], [.5, 1, 6], [Math.SQRT1_2, 1, 4], [Math.sqrt(3) / 2, 1, 3], [1, 1, 2]]
    : [[0, 0, 1], [1 / Math.sqrt(3), 1, 6], [1, 1, 4], [Math.sqrt(3), 1, 3]];
  const match = tabular.find(([value]) => floatCompare(positive, value) === 0);
  const sign = Math.sign(arg.value);
  return match ? angle(sign * match[1], match[2])
    : {p: q(0), term: {fn, c: q(sign), argument: positive, label: arg.label.replace(/^[−+]/, '')}};
}

export function solveTrig(fn, raw) {
  const arg = typeof raw === 'string' ? readValue(raw) : raw;
  if ((fn === 'sin' || fn === 'cos') && Math.abs(arg.value) > 1) return [];
  if ((fn === 'sin' || fn === 'cos') && arg.value === 0) {
    return [series(fn === 'sin' ? angle(0) : angle(1, 2), q(1))];
  }
  const main = inverseAngle({sin: 'arcsin', cos: 'arccos', tg: 'arctg', ctg: 'arcctg'}[fn], arg);
  if (fn === 'tg' || fn === 'ctg') return [series(main, q(1))];
  const other = fn === 'sin' ? shiftAngle(scaleAngle(main, q(-1)), q(1)) : scaleAngle(main, q(-1));
  return (samePoint(main, other) ? [main] : [main, other]).map(base => series(base, two));
}

export function mapFamilies(s, k, b) {
  return s.map(row => series(scaleAngle(shiftAngle(row.base, neg(b)), div(q(1), k)),
    div(row.step, q(Math.abs(k[0]), k[1]))));
}

export function parseAngle(source) {
  const input = source.trim().toLowerCase().replace(/\s/g, '').replace(/[−–]/g, '-').replace(/·/g, '*')
    .replace(/пи|pi/g, 'π')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)').replace(/\\π/g, 'π')
    .replace(/arctan/g, 'arctg').replace(/arccot/g, 'arcctg');
  const degrees = /^([+-]?\d+)(?:\/(\d+))?°$/.exec(input);
  if (degrees) return rationalAngle(div(q(Number(degrees[1]), Number(degrees[2] || 1)), q(180)));
  if (!input || input.length > 150) throw new Error('Введите угол, например −5π/6.');
  const tokens = input.match(/(?:arcsin|arccos|arctg|arcctg)\([+-]?(?:\d+(?:[.,]\d+)?|\d*√\d+)(?:\/\d+)?\)|\d+|π|[-+*/()]/g) || [];
  if (tokens.join('') !== input || tokens.length > 70) throw new Error('Не удалось прочитать угол.');
  let at = 0;
  const isAngle = v => Object.hasOwn(v, 'p');
  const next = () => tokens[at];
  const minus = v => isAngle(v) ? scaleAngle(v, q(-1)) : neg(v);
  function atom() {
    const token = tokens[at++];
    if (token === '+' || token === '-') {
      const value = atom();
      return token === '-' ? minus(value) : value;
    }
    if (token === '(') {
      const value = expression();
      if (tokens[at++] !== ')') throw new Error('Проверьте круглые скобки.');
      return value;
    }
    if (token === 'π') return angle(1);
    if (/^\d+$/.test(token || '')) return q(Number(token));
    const match = /^(arc\w+)\((.+)\)$/.exec(token || '');
    if (match) return inverseAngle(match[1], readValue(match[2]));
    throw new Error('Проверьте запись угла.');
  }
  function product() {
    let value = atom();
    while (next() && !['+', '-', ')'].includes(next())) {
      const op = ['*', '/'].includes(next()) ? tokens[at++] : '*';
      const right = atom();
      if (isAngle(right) && (op === '/' || isAngle(value))) throw new Error('Проверьте множитель при угле.');
      if (isAngle(right)) value = scaleAngle(right, value);
      else if (isAngle(value)) value = scaleAngle(value, op === '/' ? div(q(1), right) : right);
      else value = op === '/' ? div(value, right) : mul(value, right);
    }
    return value;
  }
  function expression() {
    let value = product();
    while (next() === '+' || next() === '-') {
      const op = tokens[at++];
      const right = product();
      if (isAngle(value) && isAngle(right)) value = plusAngle(value, op === '-' ? minus(right) : right);
      else if (!isAngle(value) && !isAngle(right)) value = op === '-' ? sub(value, right) : add(value, right);
      else if (!isAngle(value) && value[0] === 0) value = op === '-' ? minus(right) : right;
      else if (isAngle(value) && right[0] !== 0) throw new Error('Укажите π для каждого ненулевого слагаемого.');
      else if (!isAngle(value)) throw new Error('Укажите π для каждого ненулевого слагаемого.');
    }
    return value;
  }
  const result = expression();
  if (at !== tokens.length || (!isAngle(result) && result[0] !== 0)) {
    throw new Error('Укажите π, знак ° или обратную тригонометрическую функцию.');
  }
  return isAngle(result) ? result : angle(0);
}
