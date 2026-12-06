import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTask, tasksForMode } from '../bank.js';
import { introSteps } from '../learning.js';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/[\\/]$/, '');
const { chromium, devices } = await import(process.env.SECTIONS_PLAYWRIGHT_MODULE || 'playwright');
const live = process.env.SECTIONS_TEST_URL;
const screenshots = process.env.SECTIONS_SCREEN_DIR;
const route = '/urock/game/sections/';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/favicon.ico') return res.writeHead(204).end();
  if (!path.startsWith(route)) return res.writeHead(404).end();
  try {
    const name = decodeURIComponent(path.slice(route.length)) || 'index.html';
    const filename = resolve(root, name);
    if (!filename.startsWith(root + sep)) return res.writeHead(404).end();
    const data = await readFile(filename);
    res.writeHead(200, { 'Content-Type': (mime[extname(name)] || 'text/plain') + '; charset=utf-8' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.SECTIONS_BROWSER_BIN || undefined,
  proxy: live && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
if (!live) await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = live || 'http://127.0.0.1:' + server.address().port + route;
const errors = [];
const given = 'circle.given:not(.point-hit)';

function track(page) {
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && !response.url().endsWith('favicon.ico')) errors.push(response.status() + ' ' + response.url());
  });
  page.on('requestfailed', request => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url() + ' ' + request.failure()?.errorText);
  });
}

async function open(page, mode, task = '01', params = {}) {
  const target = new URL(url);
  target.search = new URLSearchParams({ mode, task, ...params });
  await page.goto(target.href);
  await page.waitForSelector('#space ' + given);
}

async function waitCount(page, selector, count) {
  await page.waitForFunction(([selector, count]) => document.querySelectorAll(selector).length === count, [selector, count]);
}

const named = (container, name) => container.getByRole('button', { name, exact: true });
const metric = async (page, field) => Number(await page.locator('[data-progress="' + field + '"]').innerText());
const viewportOptions = { ignoreHTTPSErrors: process.env.SECTIONS_IGNORE_HTTPS_ERRORS === '1' };

async function setRange(page, point, value) {
  await page.getByLabel('Положение точки ' + point + ' на ребре').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, String(value));
}

async function setPrediction(page, id) {
  const { section } = loadTask(id);
  for (const [edge, hits] of Object.entries(section.edgeHits)) {
    const item = named(page.locator('#predict-edges'), edge);
    if ((await item.getAttribute('aria-pressed') === 'true') !== Boolean(hits.length)) await item.click();
  }
  for (const face of section.faces) {
    const item = named(page.locator('#predict-faces'), face.id);
    if ((await item.getAttribute('aria-pressed')) !== 'true') await item.click();
  }
  await page.locator('#predict-count').selectOption(String(section.polygon.length));
  await page.locator('#predict-shape').selectOption(section.shape);
}

async function aside(page, order) {
  await named(page.locator('#tool-picker'), 'Отрезок').click();
  for (const point of order) await named(page.locator('#tool-choices'), point).click();
}

async function desktop() {
  const context = await browser.newContext({
    ...viewportOptions, viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'],
  });
  await context.addInitScript(() => {
    if (!localStorage.getItem('urock-sections-v1')) {
      localStorage.setItem('urock-sections-v1', JSON.stringify({ completed: ['10', '11'], drafts: {} }));
    }
  });
  const page = await context.newPage();
  track(page);
  const el = id => page.locator('#' + id);
  const click = id => el(id).click();
  const layer = number => page.locator('.layer-button[data-layer="' + number + '"]').click();

  await open(page, 'explore');
  assert.match(await el('legacy-progress').innerText(), /2/);
  assert.equal(await metric(page, 'independent'), 0);
  assert.equal(await el('space').locator('canvas').count(), 1);
  const start = await el('space').locator(given).first().getAttribute('cx');
  const schoolStart = await el('school').locator(given).first().getAttribute('cx');
  const area = await el('space').boundingBox();
  await page.mouse.move(area.x + 45, area.y + 55);
  await page.mouse.down();
  await page.mouse.move(area.x + 138, area.y + 113, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction(([sel, x]) => document.querySelector(sel).getAttribute('cx') !== x, ['#space ' + given, start]);
  assert.equal(await el('school').locator(given).first().getAttribute('cx'), schoolStart);
  const drag = await el('school').locator('svg').evaluate(svg => {
    const vertex = svg.querySelector('circle.given:not(.point-hit)[data-entity="m"]');
    const edge = svg.querySelector('line.edge[data-entity="edge:B₁C₁"]');
    const box = svg.getBoundingClientRect();
    const read = (node, attr) => Number(node.getAttribute(attr));
    return [box.x + read(vertex, 'cx'), box.y + read(vertex, 'cy'),
      box.x + .72 * read(edge, 'x1') + .28 * read(edge, 'x2'),
      box.y + .72 * read(edge, 'y1') + .28 * read(edge, 'y2')];
  });
  await page.mouse.move(drag[0], drag[1]);
  await page.mouse.down();
  await page.mouse.move(drag[2], drag[3], { steps: 8 });
  await page.mouse.up();
  assert.equal(await page.getByLabel('Положение точки M на ребре').inputValue(), '28');
  await waitCount(page, 'circle.given.is-highlight:not(.point-hit)[data-entity="m"]', 2);
  await click('restore-points');
  await click('advance-layer-view');
  await waitCount(page, 'polygon.plane', 2);
  await waitCount(page, 'polygon.section', 0);
  await layer(3);
  await waitCount(page, '#school line.cut-line', 6);
  await layer(4);
  await waitCount(page, 'polygon.section', 2);
  assert.equal(await metric(page, 'explained'), 1);
  assert.equal(await metric(page, 'independent'), 0);
  await click('normal-view');
  assert.equal(await el('normal-view').getAttribute('aria-pressed'), 'true');
  await layer(5);
  await page.waitForFunction(() => document.querySelectorAll('#school circle.vertex').length < 8);
  const half = await el('school').locator('circle.vertex').count();
  await page.locator('[data-cut="-1"]').click();
  await waitCount(page, '#school circle.vertex', 8 - half);
  await page.locator('[data-cut="0"]').click();
  await waitCount(page, '#school circle.vertex', 8);
  console.log('Desktop / Explore: camera, synchronized drag, layers and clipping');

  await page.locator('[data-mode="intro"]').click();
  assert.equal(await el('assignment').isHidden(), true);
  assert.equal(await el('school-card').isHidden(), true);
  await waitCount(page, 'polygon.plane', 0);
  await named(el('lesson-answers'), 'Да').click();
  assert.match(await el('lesson-feedback').innerText(), /ещё раз/);
  assert.ok(await el('lesson-next').isDisabled());
  for (const [index, stage] of introSteps.entries()) {
    assert.match(await el('lesson-kind').innerText(), new RegExp('Шаг ' + (index + 1)));
    if (screenshots && index === 1) await page.screenshot({ path: join(screenshots, 'intro-desktop.png'), fullPage: true });
    await named(el('lesson-answers'), stage.question.answers[stage.question.correct]).click();
    assert.match(await el('lesson-feedback').innerText(), /Верно/);
    await click('lesson-next');
  }
  assert.equal(await el('visual-mode').isVisible(), true);
  assert.equal(await metric(page, 'independent'), 0);
  console.log('Desktop / Introduction: four questions and layer sequence');

  await open(page, 'predict');
  await el('predict-count').selectOption('3');
  await el('predict-shape').selectOption('triangle');
  await click('check-prediction');
  assert.match(await el('prediction-result').innerText(), /по разные стороны/);
  assert.equal(await metric(page, 'predicted'), 0);
  await click('hide-prediction');
  await waitCount(page, '#school polygon.section', 0);
  await setPrediction(page, '01');
  await click('check-prediction');
  assert.match(await el('prediction-result').innerText(), /Ответ уже был открыт/);
  assert.equal(await metric(page, 'predicted'), 0);
  await open(page, 'predict', '06');
  await setPrediction(page, '06');
  await click('check-prediction');
  assert.equal(await metric(page, 'predicted'), 1);
  console.log('Desktop / Prediction: wrong answer, reveal and successful first prediction');

  await open(page, 'basics');
  assert.equal(await el('task').inputValue(), '10');
  for (let i = 0; i < 3; i++) await click('guide-next');
  assert.equal(await metric(page, 'independent'), 0);
  assert.match(await el('task-status').innerText(), /Разбор просмотрен/);
  await named(el('lesson-presets'), 'Продление прямой').click();
  assert.equal(await el('task').inputValue(), '40');
  console.log('Desktop / Basics: appropriate task, guided construction and view-only credit');

  await open(page, 'trace', '40');
  assert.equal(await el('task').inputValue(), '28');
  assert.match(await el('mode-notice').innerText(), /40.*Самостоятельно/);
  const offered = await el('model').locator('option').evaluateAll(options => options.map(option => option.value));
  assert.deepEqual(offered, ['cube', 'box', 'prism', 'pyramid']);
  const eligible = tasksForMode('trace').map(item => item.id);
  for (const model of offered) {
    await el('model').selectOption(model);
    assert.ok(await el('task').locator('option').evaluateAll((options, allowed) =>
      options.length && options.every(option => allowed.includes(option.value)), eligible));
  }
  await named(el('lesson-presets'), 'След пересекает основание').click();
  for (let i = 0; i < 6; i++) await click('guide-next');
  assert.match(await el('guide-content').innerText(), /Проведите след/);
  await waitCount(page, '#school circle.aux-point:not(.point-hit)', 2);
  await named(el('lesson-presets'), 'След вне основания').click();
  for (let i = 0; i < 6; i++) await click('guide-next');
  assert.match(await el('guide-content').innerText(), /Весь след проходит вне основания/);
  await named(el('lesson-presets'), 'Параллельный случай').click();
  for (let i = 0; i < 2; i++) await click('guide-next');
  assert.match(await el('guide-content').innerText(), /следа на основании нет/);
  console.log('Desktop / Trace method: eligibility, external points and explained alternative');

  await named(el('lesson-presets'), 'Как возникает след').click();
  await waitCount(page, '#school polygon.plane', 0);
  await click('lesson-next');
  await waitCount(page, '#school polygon.plane', 1);
  await waitCount(page, '#school text.base-plane-label', 1);
  await waitCount(page, '#school line.trace', 0);
  await click('lesson-next');
  await waitCount(page, '#school line.trace-on-face', 1);
  await named(el('trace-cases'), 'Вне основания').click();
  await waitCount(page, '#school line.trace', 1);
  await waitCount(page, '#school line.trace-on-face', 0);
  assert.ok(await el('school').locator('svg').evaluate(svg => {
    const height = vid => Number(svg.querySelector('circle[data-entity="vertex:' + vid + '"]').getAttribute('cy'));
    const line = svg.querySelector('line.trace');
    return Math.min(Number(line.getAttribute('y1')), Number(line.getAttribute('y2'))) > Math.max(...['A', 'B', 'C', 'D'].map(height));
  }));
  assert.match(await el('lesson-description').innerText(), /за пределами грани/);
  if (screenshots) await page.screenshot({ path: join(screenshots, 'trace-comparison-desktop.png'), fullPage: true });
  await named(el('trace-cases'), 'Плоскости параллельны').click();
  await waitCount(page, '#school line.trace', 0);
  assert.match(await el('lesson-description').innerText(), /общей прямой нет/);
  await click('lesson-next');
  assert.equal(await el('guide').isVisible(), true);
  console.log('Desktop / Trace demonstration: both extended planes and three positions');

  await open(page, 'practice', '10');
  assert.match(await el('attempt-status').innerText(), /уже открывалась/);
  await click('reset-work');
  await aside(page, ['N', 'P', 'M', 'P', 'N', 'M']);
  assert.match(await el('work-message').innerText(), /Сечение построено/);
  assert.equal(await metric(page, 'independent'), 1);
  assert.equal(await metric(page, 'assisted'), 0);
  await open(page, 'practice', '11');
  await named(el('hint-picks'), 'Вопрос').click();
  await aside(page, ['M', 'P']);
  await click('undo');
  await page.reload();
  assert.match(await el('attempt-status').innerText(), /уже открывалась/);
  await aside(page, ['M', 'P', 'P', 'N', 'N', 'M']);
  assert.equal(await metric(page, 'assisted'), 1);
  assert.equal(await metric(page, 'independent'), 1);
  await open(page, 'practice', '37');
  await aside(page, ['M', 'P']);
  assert.match(await el('work-message').innerText(), /одной грани/);
  await waitCount(page, 'circle.given.is-error:not(.point-hit)', 4);
  for (const label of ['Подсветка', 'Действие']) {
    await named(el('hint-picks'), label).click();
    assert.ok(await el('hint-content').innerText());
  }
  const hint = named(el('hint-picks'), 'Показ шага');
  for (let i = 0; i < 30 && !(await hint.isDisabled()); i++) {
    await hint.click();
    await named(el('hint-content'), 'Выполнить показанный шаг').click();
  }
  assert.match(await el('work-message').innerText(), /Сечение построено/);
  await page.reload();
  assert.match(await el('work-message').innerText(), /Сечение построено/);
  assert.equal(await metric(page, 'assisted'), 2);
  assert.equal(await metric(page, 'independent'), 1);
  console.log('Desktop / Independent practice: two classifications, undo, reload and four hint levels');

  await open(page, 'teacher', '19');
  const edge = point => page.getByLabel('Ребро точки ' + point, { exact: true });
  for (const [label, value, t] of [['M', 'A₁B₁', 100], ['N', 'BC', 31], ['P', 'DD₁', 0]]) {
    await edge(label).selectOption(value);
    await setRange(page, label, t);
  }
  await click('share');
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(new URL(shared).searchParams.get('points'), 'A₁B₁:100,BC:31,DD₁:0');
  const receiver = await browser.newContext(viewportOptions);
  const replay = await receiver.newPage();
  track(replay);
  await replay.goto(shared);
  assert.equal(await replay.locator('#model').inputValue(), 'cube');
  assert.equal(await replay.getByLabel('Ребро точки M', { exact: true }).inputValue(), 'A₁B₁');
  assert.equal(await replay.getByLabel('Положение точки N на ребре').inputValue(), '31');
  assert.equal(await replay.getByLabel('Положение точки P на ребре').inputValue(), '0');
  await receiver.close();
  await layer(4);
  await click('toggle-answer');
  await waitCount(page, '#school polygon.section', 0);
  await click('toggle-answer');
  await click('toggle-guide');
  await click('guide-next');
  assert.match(await el('guide-content').innerText(), /Обоснование/);
  await click('fullscreen');
  assert.equal(await el('fullscreen').getAttribute('aria-pressed'), 'true');
  await click('fullscreen');
  await open(page, 'teacher', '19', { model: 'cube', points: 'AB:1,BC:20,DD₁:101' });
  assert.match(await el('mode-notice').innerText(), /прочитать не удалось/);
  console.log('Desktop / Teacher: portable positions, invalid URL, hide, guide and fullscreen');
  await context.close();
}

async function mobile() {
  const context = await browser.newContext({ ...devices['Pixel 7'], ...viewportOptions });
  const page = await context.newPage();
  track(page);
  const tap = id => page.locator('#' + id).tap();
  const row = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await open(page, 'explore');
  assert.ok(await row());
  const cdp = await context.newCDPSession(page);
  const space = page.locator('#space');
  await space.scrollIntoViewIfNeeded();
  const area = await space.boundingBox();
  const x = area.x + 34;
  const y = area.y + 49;
  const coord = () => space.locator(given).first().getAttribute('cx');
  const changed = old => page.waitForFunction(([selector, x]) => document.querySelector(selector).getAttribute('cx') !== x, ['#space ' + given, old]);
  const initial = await coord();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 47, y: y + 23, id: 0 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await changed(initial);
  const beforeZoom = await coord();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + 52, y: y + 30, id: 0 }, { x: x + 115, y: y + 50, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 29, y: y + 25, id: 0 }, { x: x + 155, y: y + 55, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await changed(beforeZoom);
  await tap('advance-layer-view');
  await waitCount(page, '#school polygon.plane', 1);

  await open(page, 'intro');
  assert.ok(await row());
  await named(page.locator('#lesson-answers'), 'Нет').tap();
  await tap('lesson-next');
  assert.match(await page.locator('#lesson-title').innerText(), /Плоскость/);
  if (screenshots) await page.screenshot({ path: join(screenshots, 'intro-mobile.png'), fullPage: true });

  await open(page, 'predict', '06');
  assert.ok(await row());
  await named(page.locator('#predict-edges'), 'CD').tap();
  assert.equal(await named(page.locator('#predict-edges'), 'CD').getAttribute('aria-pressed'), 'true');

  await open(page, 'basics', '10');
  assert.ok(await row());
  await tap('guide-forward-view');
  assert.match(await page.locator('#guide-status').innerText(), /1 из 3/);

  await open(page, 'trace', '28');
  assert.ok(await row());
  await named(page.locator('#lesson-presets'), 'След вне основания').tap();
  assert.equal(await page.locator('#task').inputValue(), '29');

  await open(page, 'trace-demo', '28', { case: 'outside' });
  assert.ok(await row());
  await tap('lesson-next');
  await tap('lesson-next');
  await waitCount(page, '#school line.trace', 1);
  await waitCount(page, '#school line.trace-on-face', 0);

  await open(page, 'practice', '10');
  assert.ok(await row());
  await named(page.locator('#tool-picker'), 'Отрезок').tap();
  await named(page.locator('#tool-choices'), 'M').tap();
  await named(page.locator('#tool-choices'), 'N').tap();
  assert.equal(await page.locator('#undo').isEnabled(), true);

  await open(page, 'teacher', '19', { model: 'cube', points: 'AA₁:10,BB₁:20,CC₁:30' });
  assert.ok(await row());
  assert.equal(await page.getByLabel('Положение точки P на ребре').inputValue(), '30');
  await tap('toggle-answer');
  assert.equal(await page.locator('#advance-layer-view').isDisabled(), true);
  console.log('Mobile / Pixel 7: all eight modes, tap controls, touch rotation, pinch and no horizontal overflow');
  await context.close();
}

try {
  console.log('Chromium ' + browser.version() + ' / ' + url);
  await desktop();
  await mobile();
  assert.deepEqual(errors, []);
  console.log('PASS: no JavaScript errors or failed app requests');
} finally {
  await browser.close();
  if (!live) server.close();
}
