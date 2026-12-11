import { accepts } from './answers.js';

const bankURL = new URL('../bank/', import.meta.url);
const blocked = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'AUDIO', 'VIDEO', 'FOREIGNOBJECT', 'ANIMATE', 'SET', 'USE']);
const numberRange = Array.from({length: 14}, (_, i) => i + 6);
export const modes = {mixed: numberRange, algebra: numberRange.slice(0, 9), geometry: numberRange.slice(9)};
const isMathOGE = task => task.origin === 'MathOGE' && Boolean(task.revision);

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Не удалось загрузить ${url.pathname.split('/').pop()} (HTTP ${response.status}).`);
  if (!url.pathname.endsWith('.gz')) return response.json();
  const data = await response.arrayBuffer();
  const source = new Uint8Array(data)[0] === 31 ?
    new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')) : new Blob([data]).stream();
  return new Response(source).json();
}

export function customBank(input) {
  if (!Array.isArray(input?.tasks) || input.tasks.length === 0 || input.tasks.length > 3000) {
    throw new Error('В файле ожидается массив tasks (от 1 до 3000 записей).');
  }
  const base = input.baseURL ? new URL(input.baseURL) : null;
  if (base && base.protocol !== 'https:') throw new Error('Для рисунков собственного банка требуется адрес HTTPS.');
  const ids = new Set();
  const numbers = new Set();
  const tasks = input.tasks.map(task => {
    const {id, number = null, prototype, topic, text, answer, answerType, answerFormat, unordered, acceptedAnswers, difficulty, assets} = task;
    const level = difficulty?.level;
    if (typeof id !== 'string' || !/^[\w.:-]{1,90}$/.test(id) || ids.has(id) || (number !== null && (!Number.isInteger(number) || number < 1)) ||
        typeof text !== 'string' || !text.trim() || ![1, 2, 3, 4, 5].includes(level) ||
        !['number', 'digits', 'choice', 'multiple'].includes(answerType) ||
        (acceptedAnswers !== undefined && !Array.isArray(acceptedAnswers))) {
      throw new Error('Проверьте ID, необязательный номер, условие, тип ответа и уровень задачи ' + String(id ?? 'без ID') + '.');
    }
    const testAnswer = Array.isArray(answer) ? answer.join(';') : String(answer ?? '');
    if (!accepts({answer, answerType, answerFormat, unordered, acceptedAnswers}, testAnswer)) throw new Error('Некорректный ключ ответа для ' + id + '.');
    const resourceURLs = Array.isArray(assets) ? assets.map(src => {
      const url = new URL(src, base ?? undefined);
      if (url.protocol !== 'https:') throw new Error('Адрес рисунка должен использовать HTTPS.');
      return url.href;
    }) : [];
    ids.add(id);
    numbers.add(number);
    return {id, number, prototype: prototype ?? id, class: task.class, subject: task.subject,
      source: task.source, solution: task.solution == null ? undefined : String(task.solution),
      topic: String(topic ?? ''), text, answer, answerType, answerFormat,
      unordered, acceptedAnswers, assets: resourceURLs, base: base?.href, origin: String(input.name || 'Свой банк'),
      meta: {level, skills: Array.isArray(difficulty.skills) ? difficulty.skills.map(String) : [String(topic || task.subject || number || 'Общий навык')],
        reason: String(difficulty.reason || ''), minutes: Number(difficulty.minutes) || 1, status: 'teacher'}};
  });
  return {name: String(input.name || 'Свой банк'), numbers: [...numbers].sort((a, b) => (a ?? Infinity) - (b ?? Infinity)), tasks};
}

const memo = new Map();
function read(name) {
  if (!memo.has(name)) memo.set(name, json(new URL(name, bankURL)).catch(error => {
    memo.delete(name);
    throw error;
  }));
  return memo.get(name);
}

export function difficultyLevel(task, overrides) {
  if (!isMathOGE(task)) return task.meta.level;
  const inherited = task.meta.inheritsLevel ? overrides[`${task.number}.${task.prototype}`] : null;
  const level = overrides[task.id] ?? inherited;
  return [1, 2, 3, 4, 5].includes(level) ? level : task.meta.baseLevel;
}

export async function loadMathOGE(numbers, overrides = {}) {
  const [source, index, ...sections] = await Promise.all([
    read('source.json'), read('difficulty.json'), ...numbers.map(number => read(`${number}.json.gz`))
  ]);
  if (sections.some(section => section.revision !== source.revision) || index.revision !== source.revision) {
    throw new Error('Ревизии банка и классификатора различаются. Обновите страницу.');
  }
  const tasks = [];
  const rejected = [];
  for (const section of sections) for (const task of section.tasks) {
    const family = `${task.number}.${task.prototype}`;
    const individual = index.exceptions[task.id] || {};
    const originMeta = index.prototypes[family];
    const reasons = [...task.issues, ...(individual.exclude ? [individual.exclude] : [])];
    if (!originMeta) reasons.push('Отсутствует классификация');
    if (reasons.length) {
      rejected.push({id: task.id, number: task.number, reasons});
      continue;
    }
    const {exclude, ...individualMeta} = individual;
    const meta = {...originMeta, ...individualMeta};
    if (task.id !== family && !individualMeta.status) meta.status = individualMeta.level ? 'classified' : 'inherited';
    meta.baseLevel = meta.level;
    meta.inheritsLevel = individualMeta.level == null;
    const entry = {...task, meta, base: source.live, origin: 'MathOGE', revision: source.revision};
    meta.level = difficultyLevel(entry, overrides);
    tasks.push(entry);
  }
  return {tasks, rejected, source};
}

function resourceURL(value, task) {
  try {
    const url = new URL(value, task.base);
    if (url.protocol !== 'https:') return null;
    if (isMathOGE(task) && !url.href.startsWith(new URL('assets/', task.base).href)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function putFigure(image, value, task) {
  const url = resourceURL(value, task);
  image.removeAttribute('src');
  if (!url) return;
  if (!isMathOGE(task)) {
    image.src = url;
    return;
  }
  const prefix = new URL('assets/', task.base).href;
  image.dataset.mathogePack = `figures/${task.revision}/${task.number}`;
  image.dataset.mathogePath = 'assets/' + decodeURIComponent(url.slice(prefix.length));
}

export async function prepareFigures(root) {
  const images = [...root.querySelectorAll('img[data-mathoge-pack]')];
  await Promise.all(images.map(async image => {
    const base = image.dataset.mathogePack;
    const path = image.dataset.mathogePath;
    const manifest = await read(base + '.json');
    const chunk = manifest[path];
    if (!Number.isInteger(chunk)) throw new Error('Рисунок отсутствует в снимке MathOGE.');
    const pack = await read(`${base}-${chunk}.json.gz`);
    const record = pack[path];
    if (!record) throw new Error('Рисунок отсутствует в снимке MathOGE.');
    image.src = `data:${record[0]};base64,${record[1]}`;
  }));
}

export function taskMarkup(task) {
  const template = document.createElement('template');
  // Protect operators immediately followed by letters inside TeX.
  template.innerHTML = task.text.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, formula => {
    const spaced = isMathOGE(task)
      ? formula.replace(/([\d}])\s+и\s+(?=[a-z]\s*=)/gi, '$1\\;\\text{и}\\;')
      : formula;
    return spaced.replaceAll('<', '&lt;');
  });
  for (const node of template.content.querySelectorAll('*')) {
    if (blocked.has(node.tagName.toUpperCase())) {
      node.remove();
      continue;
    }
    for (const attr of Array.from(node.attributes)) {
      if (/^(on|srcdoc|formaction)/i.test(attr.name) || (attr.name === 'style' &&
        (!isMathOGE(task) || /url\s*\(|expression\s*\(/i.test(attr.value)))) node.removeAttribute(attr.name);
      if (attr.name.startsWith('data-mathoge-')) node.removeAttribute(attr.name);
      if (['href', 'xlink:href', 'srcset'].includes(attr.name)) node.removeAttribute(attr.name);
      if (attr.name === 'src') {
        if (node.tagName === 'IMG') putFigure(node, attr.value, task);
        else node.removeAttribute(attr.name);
      }
    }
  }
  if (!isMathOGE(task)) {
    const existing = new Set(Array.from(template.content.querySelectorAll('img'), img => img.getAttribute('src')));
    for (const asset of task.assets || []) {
      const url = resourceURL(asset, task);
      if (!url || existing.has(url)) continue;
      const image = document.createElement('img');
      image.src = url;
      image.alt = 'Рисунок к заданию ' + task.id;
      template.content.append(image);
      existing.add(url);
    }
  }
  for (const img of template.content.querySelectorAll('img')) {
    img.loading = 'eager';
    img.referrerPolicy = 'no-referrer';
  }
  return template.content;
}

const usableImages = new Map();
function loadImage(url) {
  if (!usableImages.has(url)) {
    const promise = new Promise(resolve => {
      const image = new Image();
      const finish = ready => {
        clearTimeout(timeout);
        image.onload = null;
        image.onerror = null;
        resolve(ready);
      };
      const timeout = setTimeout(() => finish(false), 6000);
      image.onload = () => finish(image.naturalWidth > 0);
      image.onerror = () => finish(false);
      image.src = url;
    });
    usableImages.set(url, promise);
    promise.then(ready => { if (!ready) usableImages.delete(url); });
  }
  return usableImages.get(url);
}

export async function verifyFigures(task) {
  const markup = taskMarkup(task);
  try { await prepareFigures(markup); }
  catch { return false; }
  const urls = [...markup.querySelectorAll('img')].map(img => img.getAttribute('src'));
  if (!isMathOGE(task)) for (const asset of task.assets || []) urls.push(resourceURL(asset, task));
  const results = await Promise.all([...new Set(urls)].map(url => url ? loadImage(url) : false));
  return results.every(Boolean);
}

export function download(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
