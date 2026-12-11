import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';

const checkout = process.argv[2];
if (!checkout) throw new Error('Укажите путь к проверенной копии репозитория MathOGE.');
const read = file => readFileSync(join(checkout, file), 'utf8');
const revision = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const live = 'https://marianikitina0603-del.github.io/mathoge/';
const app = read('js/app.js');
const initial = app.match(/^const tasks=(\[.*\]);\s*$/m);
if (!initial) throw new Error('Изменилось объявление массива tasks в MathOGE.');
const tasks = JSON.parse(initial[1]);
const context = vm.createContext({
  tasks,
  console,
  document: {getElementById: () => null, createElement: () => ({}), head: {appendChild() {}}},
  requestAnimationFrame() {}
});
context.window = context;
const run = file => new vm.Script(read('js/' + file), {filename: file}).runInContext(context, {timeout: 3000});
const sections = {};
for (let n = 6; n <= 19; n++) {
  const sources = n === 6 ? [] : [`number${n}-data.js`];
  if (n >= 8) sources.push(`number${n}-analogs.js`);
  if (n === 7) sources.push('number7-title.js');
  if (n === 8) sources.push('number8-latex.js', 'number8-fractions.js');
  if (n === 18) sources.push('number18-analogs-part2.js', 'number18-analogs-part3.js');
  sources.forEach(run);
  sections[n] = n === 6 ? ['app.js'] : sources;
}
run('fipi-answers.js');

const output = new URL('../bank/', import.meta.url);
mkdirSync(output, {recursive: true});
const write = (name, data) => {
  const content = JSON.stringify(data) + '\n';
  writeFileSync(new URL(name, output), name.endsWith('.gz') ? gzipSync(content, {level: 9}) : content);
};
const summary = {};
const anomalies = [];
for (const n of Object.keys(sections).map(Number)) {
  const ids = new Set();
  const extracted = tasks.filter(task => task.number === n).map(task => {
    const {id, sourceId, fipiId, number, prototype, kind, section, topic, subtopic, text, demo, ...fields} = task;
    const answer = String(fields.answer ?? '').trim() ?
      fields.answer : context.fipiAnswers[id] ?? context.fipiAnswers[sourceId] ?? context.fipiAnswers[fipiId] ?? '';
    const htmlAssets = [...String(text ?? '').matchAll(/\b(?:src|href)=(["'])(assets\/[^"']+)\1/g)].map(match => match[2]);
    const assets = [...new Set(htmlAssets)];
    const issues = [];
    if (!id || ids.has(id)) issues.push('Повторяющийся или пустой ID');
    if (!String(answer).trim() || (typeof answer !== 'string' && typeof answer !== 'number')) issues.push('Нет пригодного ответа');
    if (fields.placeholder || !text?.trim() || /задание (?:будет добавлено|загружается)|добавьте условие|заглушка/i.test(text)) issues.push('Заглушка или неполное условие');
    if (([11, 18].includes(number) || /(?:на|по) (?:графику|графике|рисунку|рисунке|чертежу|чертеже)/i.test(text))
      && !assets.length && !/<svg\b/i.test(text)) issues.push('Нет рисунка в условии');
    for (const asset of assets) {
      if (!existsSync(join(checkout, asset))) issues.push('Отсутствует файл ' + asset);
    }
    ids.add(id);
    if (issues.length) anomalies.push({id, number, reasons: issues});
    return {id, sourceId, fipiId, number, prototype, kind, section, topic, subtopic, text, answer, demo, assets, issues};
  });
  write(n + '.json.gz', {revision, tasks: extracted});
  summary[n] = {total: extracted.length, prototypes: extracted.filter(t => t.kind === 'Прототип').length};
}
write('source.json', {revision, live, sections, summary, anomalies});
console.table(summary);
console.log('Исключения при импорте:', anomalies.length);
