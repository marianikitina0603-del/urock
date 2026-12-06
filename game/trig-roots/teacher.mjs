import {
  parseAngle, compareAngles, interval, coefficient, solveTrig, rootsIn, formatFamilies, formatInterval, formatSet,
} from './math.mjs';
import {parseFamilies} from './check.mjs';

export function customTask(data) {
  const {left, right, lc, rc, source, value, lines} = data;
  if (![left, right, source].every(v => typeof v === 'string') ||
      typeof lc !== 'boolean' || typeof rc !== 'boolean') throw new Error('В ссылке не хватает данных задания.');
  const span = interval(parseAngle(left), parseAngle(right), lc, rc);
  if (compareAngles(span.left, span.right) >= 0) throw new Error('Левая граница должна быть меньше правой.');
  if (Math.max(Math.abs(coefficient(span.left)), Math.abs(coefficient(span.right))) > 16) {
    throw new Error('Используйте границы от −16π до 16π.');
  }
  if (coefficient(span.right) - coefficient(span.left) > 40) throw new Error('Интервал слишком длинный.');
  const custom = source === 'series';
  if (!custom && !['sin', 'cos', 'tg', 'ctg'].includes(source)) throw new Error('Выберите функцию.');
  const families = custom ? parseFamilies(lines || '') : solveTrig(source, value || '');
  const answer = rootsIn(families, span);
  if (answer.length > 120) throw new Error('Сузьте промежуток до 120 корней или меньше.');
  const equation = custom ? 'Отбор из заданных серий' : source + ' x = ' + value;
  return {id: 'teacher', module: 4, prompt: equation, kind: 'selection', equation, given: true, families, answer, span,
    fn: custom ? undefined : source, value, custom: true,
    explanation: 'На ' + formatInterval(span) + ' получаем ' + formatSet(answer) + '.',
    hints: ['Как повторяются представители серий?', 'Сверьте границы по числовой прямой.',
      'Просмотрите представителей всех серий слева направо.', formatFamilies(families) + '. На ' +
      formatInterval(span) + ' получаем ' + formatSet(answer) + '.']};
}

export function linkFor(data, current) {
  const url = new URL(current);
  url.hash = 'task=' + encodeURIComponent(JSON.stringify(data));
  return url.href;
}

export function fromLink(hash) {
  if (!hash.startsWith('#task=')) return undefined;
  if (hash.length > 7000) throw new Error('Ссылка на задание слишком длинная.');
  return customTask(JSON.parse(decodeURIComponent(hash.slice(6))));
}
