const minus = /[−–—﹣－‒]/g;
const normalize = input => String(input ?? '').trim().replace(minus, '-');

function rational(input) {
  const match = normalize(input).match(/^([+-]?)(\d{0,32})(?:[.,](\d{1,32}))?$/);
  if (!match || !(match[2] || match[3])) return null;
  const numerator = BigInt((match[2] || '0') + (match[3] || ''));
  return [match[1] === '-' ? -numerator : numerator, 10n ** BigInt(match[3]?.length || 0)];
}

function numeric(input, format) {
  const value = normalize(input);
  if (format === 'integer' && !/^[+-]?\d+$/.test(value)) return null;
  if (format === 'decimal' && value.includes('/')) return null;
  const parts = value.split('/');
  if (parts.length === 1) return rational(value);
  if (parts.length !== 2 || !parts.every(part => /^[+-]?\d{1,32}$/.test(part.trim()))) return null;
  const divisor = BigInt(parts[1]);
  return divisor ? [BigInt(parts[0]), divisor] : null;
}

function equalNumbers(a, b, format) {
  const left = numeric(a, format);
  const right = numeric(b, format);
  return Boolean(left && right && left[0] * right[1] === right[0] * left[1]);
}

export function answerSpec(task) {
  if (task.answerType) return {type: task.answerType, format: task.answerFormat, unordered: task.unordered};
  if (task.number === 11) return {type: 'digits', format: 'table'};
  if (task.number === 19 && task.prototype === 2) return {type: 'digits'};
  if ([7, 13, 19].includes(task.number)) return {type: 'choice', format: 'integer'};
  if (task.id?.startsWith('6.9') && /числитель полученной дроби/i.test(task.text)) return {type: 'number', format: 'integer'};
  if (/в виде десятичной дроби/i.test(task.text)) return {type: 'number', format: 'decimal'};
  return {type: 'number'};
}

export function accepts(task, input) {
  const value = normalize(input);
  if (!value || value.length > 200) return false;
  const {type, format, unordered} = answerSpec(task);
  const expected = task.acceptedAnswers ?? [task.answer];
  if (type === 'digits' || type === 'choice') {
    const digits = format === 'table' ? value.replace(/\s+/g, '') : value;
    return /^\d+$/.test(digits) && expected.some(answer => digits === normalize(answer));
  }
  if (type === 'number') return expected.some(answer => equalNumbers(value, answer, format));
  if (type === 'multiple') {
    const values = value.split(';').map(normalize);
    return expected.some(answer => {
      const targets = Array.isArray(answer) ? answer : normalize(answer).split(';');
      if (targets.length !== values.length) return false;
      if (!unordered) return targets.every((target, i) => equalNumbers(values[i], target, format));
      const remaining = [...targets];
      return values.every(item => {
        const index = remaining.findIndex(target => equalNumbers(item, target, format));
        if (index < 0) return false;
        remaining.splice(index, 1);
        return true;
      });
    });
  }
  return false;
}

export function answerHint(task) {
  const {type, format} = answerSpec(task);
  if (type === 'digits') return 'Введите цифры подряд, без пробелов и разделителей.';
  if (type === 'choice') return 'Введите номер варианта.';
  if (type === 'multiple') return 'Разделите значения точкой с запятой.';
  if (format === 'integer') return 'Введите целое число.';
  if (format === 'decimal') return 'Введите десятичную дробь.';
  return 'Введите число. Для дроби можно использовать запятую или дробную черту.';
}
