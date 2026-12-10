const abs = value => value < 0n ? -value : value;

function gcd(a, b) {
  while (b !== 0n) [a, b] = [b, a % b];
  return abs(a);
}

function rational(n, d = 1n) {
  if (!d) throw new RangeError('zero denominator');
  const factor = gcd(n, d) * (d < 0n ? -1n : 1n);
  n /= factor;
  d /= factor;
  if (n.toString().length > 160 || d.toString().length > 160) throw new RangeError('expression too large');
  return { n, d };
}

const one = rational(1n);
const plus = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const times = (a, b) => rational(a.n * b.n, a.d * b.d);
const over = (a, b) => rational(a.n * b.d, a.d * b.n);
const negate = a => rational(-a.n, a.d);

function integerRoot(n) {
  if (n < 2n) return n;
  let previous = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  let next = (previous + n / previous) / 2n;
  while (next < previous) {
    previous = next;
    next = (previous + n / previous) / 2n;
  }
  return previous;
}

function exactRoot(value) {
  if (value.n < 0n) return null;
  const n = integerRoot(value.n);
  const d = integerRoot(value.d);
  return n * n === value.n && d * d === value.d ? rational(n, d) : null;
}

function normalize(terms) {
  const result = [];
  for (let { coefficient, radicand } of terms) {
    if (!coefficient.n || !radicand.n) continue;
    const root = exactRoot(radicand);
    if (root) {
      coefficient = times(coefficient, root);
      radicand = one;
    }
    const match = result.find(term => exactRoot(over(radicand, term.radicand)));
    if (match) {
      match.coefficient = plus(match.coefficient, times(coefficient, exactRoot(over(radicand, match.radicand))));
    } else {
      result.push({ coefficient, radicand });
    }
  }
  if (result.length > 12) throw new RangeError('too many terms');
  return result.filter(term => term.coefficient.n);
}

const scalar = coefficient => normalize([{ coefficient, radicand: one }]);
const multiply = (a, b) => normalize(a.flatMap(left => b.map(right => ({
  coefficient: times(left.coefficient, right.coefficient), radicand: times(left.radicand, right.radicand),
}))));
const opposite = terms => terms.map(term => ({ ...term, coefficient: negate(term.coefficient) }));

function divide(a, b) {
  if (b.length === 2) {
    const conjugate = [b[0], ...opposite([b[1]])];
    return divide(multiply(a, conjugate), multiply(b, conjugate));
  }
  if (b.length !== 1) throw new RangeError('unsupported denominator');
  const [{ coefficient, radicand }] = b;
  return multiply(a, [{ coefficient: over(one, times(coefficient, radicand)), radicand }]);
}

function decimal(text) {
  const [whole, fraction = ''] = text.replace(',', '.').split('.');
  return rational(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
}

function numericFraction(raw) {
  const match = raw.match(/^([+−-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))(?:\s*\/\s*(\d+(?:[.,]\d+)?|[.,]\d+))?$/);
  if (!match) return null;
  const lhs = decimal(match[1].replace('−', '-').replace(/^([+-]?)\./, '$10.'));
  return match[2] ? over(lhs, decimal(match[2])) : lhs;
}

function tokenize(input) {
  const source = input.toLowerCase().replace(/[−–]/g, '-').replace(/[×·⋅]/g, '*').replace(/[÷⁄]/g, '/');
  const tokens = source.match(/sqrt|\d+(?:[.,]\d+)?|[.,]\d+|[√+*/()-]|\S/g) ?? [];
  if (tokens.length > 60) throw new RangeError('expression too large');
  return tokens;
}

const decimalToken = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

// Each term is an exact rational coefficient times the square root of an exact rational.
function expression(input) {
  const tokens = tokenize(input);
  let index = 0;
  const take = word => tokens[index] === word && Boolean(++index);

  function atom() {
    if (take('(')) {
      const result = sum();
      if (!take(')')) throw new SyntaxError('missing parenthesis');
      return result;
    }
    const token = tokens[index++];
    if (!decimalToken.test(token ?? '')) throw new SyntaxError('expected number');
    return scalar(decimal(token));
  }

  function unary() {
    if (take('+')) return unary();
    if (take('-')) return opposite(unary());
    if (take('√') || take('sqrt')) {
      const inside = unary();
      if (!inside.length) return [];
      if (inside.length !== 1 || inside[0].radicand.n !== inside[0].radicand.d || inside[0].coefficient.n < 0n) {
        throw new RangeError('root must have a nonnegative rational argument');
      }
      return normalize([{ coefficient: one, radicand: inside[0].coefficient }]);
    }
    return atom();
  }

  function product() {
    let value = unary();
    while (index < tokens.length) {
      if (take('/')) value = divide(value, unary());
      else if (take('*') || ['√', 'sqrt', '('].includes(tokens[index])) value = multiply(value, unary());
      else break;
    }
    return value;
  }

  function sum() {
    let value = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = product();
      value = normalize([...value, ...(operator === '+' ? right : opposite(right))]);
    }
    return value;
  }

  const result = sum();
  if (index !== tokens.length) throw new SyntaxError('unexpected token');
  return result;
}

export function matches(field, value) {
  const { type, answer } = field;
  if (type === 'choice') return value === answer;
  if (type === 'set') return Array.isArray(value) && value.length === answer.length &&
    new Set(value).size === value.length && value.every(item => answer.includes(item));
  if (typeof value !== 'string' || value.length > 120 || !value.trim()) return false;
  try {
    const raw = value.trim();
    if (type === 'inequality') {
      const parts = raw.split('<');
      return parts.length === answer.length && parts.every((part, i) => matches(
        { type: 'number', answer: answer[i] }, part,
      ));
    }
    if (type === 'radical') {
      const terms = expression(raw);
      if (terms.length !== 1 || terms[0].coefficient.n <= 0n) return false;
      const { coefficient, radicand } = terms[0];
      const square = times(times(coefficient, coefficient), radicand);
      return square.n === BigInt(answer) * square.d;
    }
    const fraction = numericFraction(type === 'angle' ? raw.replace(/\s*°$/, '') : raw);
    if (!fraction || fraction.n < 0n) return false;
    return Number.isInteger(answer)
      ? fraction.n === BigInt(answer) * fraction.d
      : Math.abs(Number(fraction.n) / Number(fraction.d) - answer) <= 1e-8;
  } catch {
    return false;
  }
}
