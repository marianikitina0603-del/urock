import { canonical, endpoints, fromFormula, numeric, serializeLine } from './math.mjs';

export const MAX_LINES = 40;

export function validateDrawable(line) {
  const values = [line.k, line.b, ...endpoints(line).flat()];
  if (values.some(value => Math.abs(numeric(value)) > 10000 || value.d > 1000000000n)) {
    throw new RangeError('Для координат и коэффициентов допустимы модуль до 10 000 и знаменатель до 1 000 000 000.');
  }
  return line;
}

export function assignmentData(assignment) {
  return { version: 1, title: assignment.title, lines: assignment.lines.map(serializeLine) };
}

function fingerprint(data) {
  let hash = 14695981039346656037n;
  for (const byte of new TextEncoder().encode(JSON.stringify(data))) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 1099511628211n);
  }
  return hash.toString(36);
}

export function parseAssignment(data) {
  if (typeof data !== 'object' || data === null || data.version !== 1) {
    throw new TypeError('Нужен JSON задания версии 1.');
  }
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title || title.length > 100) throw new RangeError('Укажи название длиной до 100 символов.');
  if (!Array.isArray(data.lines) || !data.lines.length || data.lines.length > MAX_LINES) {
    throw new RangeError(`В задании должно быть от 1 до ${MAX_LINES} отрезков.`);
  }
  const lines = data.lines.map((line, index) => {
    try {
      if (!line || ['k', 'b', 'a', 'c'].some(key => typeof line[key] !== 'string')) {
        throw new TypeError('Укажи k, b, a и c как строки с числами.');
      }
      return validateDrawable(fromFormula(line));
    } catch (error) {
      throw new TypeError(`Функция №${index + 1}. ${error.message}`);
    }
  });
  if (new Set(lines.map(geometryKey)).size !== lines.length) throw new TypeError('В задании есть одинаковые отрезки.');
  const result = { title, lines, level: null };
  return { ...result, id: `custom-${fingerprint(assignmentData(result))}` };
}

export function assignmentHash(assignment) {
  if (assignment.level) return `#task=${assignment.code}`;
  const encoded = Array.from(new TextEncoder().encode(JSON.stringify(assignmentData(assignment))),
    byte => String.fromCharCode(byte)).join('');
  return '#custom=' + btoa(encoded).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function studentUrl(assignment) {
  const url = new URL(location.href);
  url.searchParams.delete('mode');
  url.hash = assignmentHash(assignment);
  return url.href;
}

export function decodeAssignment(hash) {
  const payload = hash.slice('#custom='.length);
  if (!/^[\w-]{1,32000}$/.test(payload)) throw new TypeError('Данные в ссылке повреждены.');
  const bytes = Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), digit => digit.charCodeAt(0));
  return parseAssignment(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
}

export const geometryKey = line => [line.k, line.b, line.a, line.c].map(canonical).join(';');
