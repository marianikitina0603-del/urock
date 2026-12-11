import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, resolve} from 'node:path';
import {gzipSync, gunzipSync} from 'node:zlib';

if (!process.argv[2]) throw new Error('Укажите путь к локальному checkout MathOGE.');
const checkout = resolve(process.argv[2]);
const bank = new URL('../bank/', import.meta.url);
const source = JSON.parse(readFileSync(new URL('source.json', bank)));
const index = JSON.parse(readFileSync(new URL('difficulty.json', bank)));
const revision = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
if (source.revision !== revision || index.revision !== revision) throw new Error('Ревизии исходника, индекса и банка различаются.');

const output = new URL(`figures/${revision}/`, bank);
const types = {'.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp'};
for (const number of Object.keys(source.sections)) {
  const section = JSON.parse(gunzipSync(readFileSync(new URL(number + '.json.gz', bank))));
  if (section.revision !== revision) throw new Error('Ревизия раздела не совпадает: ' + number);
  const files = [...new Set(section.tasks.filter(task => !task.issues.length && !index.exceptions[task.id]?.exclude)
    .flatMap(task => task.assets))].sort();
  if (!files.length) continue;
  const manifest = {};
  let chunk = 0;
  let size = 0;
  let pack = {};
  const flush = () => {
    if (!size) return;
    writeFileSync(new URL(`${number}-${chunk}.json.gz`, output), gzipSync(JSON.stringify(pack), {level: 9}));
    chunk++;
    size = 0;
    pack = {};
  };
  mkdirSync(output, {recursive: true});
  for (const path of files) {
    const type = types[extname(path).toLowerCase()];
    if (!type || !path.startsWith('assets/') || path.split('/').includes('..')) throw new Error('Неподдерживаемый рисунок: ' + path);
    const bytes = execFileSync('git', ['-C', checkout, 'show', `${revision}:${path}`]);
    if (size + bytes.length > 450_000) flush();
    manifest[path] = chunk;
    pack[path] = [type, bytes.toString('base64')];
    size += bytes.length;
  }
  flush();
  writeFileSync(new URL(number + '.json', output), JSON.stringify(manifest));
}
