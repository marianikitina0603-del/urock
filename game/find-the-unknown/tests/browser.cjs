const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = process.env.GAME_URL || 'http://localhost:8768/urock/game/find-the-unknown/';
const ids = '6.10 7.3 8.31 9.10 10.18 11.3 12.6 13.10 14.11 15.7 16.1 18.7';
const store = 'urock.find-the-unknown.v1.';
const progress = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), store + 'session');
const storedObject = (page, id) => page.waitForFunction(([key, object]) =>
  JSON.parse(localStorage.getItem(key)).objects[object], [store + 'session', id]);

async function browserPage(browser, device = {}) {
  const page = await browser.newPage({viewport: {width: 1350, height: 980}, ...device});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://marianikitina0603-del.github.io/mathoge/**', route => route.abort());
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.goto(base);
  return {page, errors};
}

async function setup(page, options) {
  await page.locator('#settings summary').click();
  if (options.location) await page.locator(`[name=location][value=${options.location}]`).check();
  if (options.check) await page.locator('[name=check]').selectOption(options.check);
  if (options.ids) {
    await page.locator('[name=mode]').selectOption('manual');
    await page.locator('[name=manual]').fill(options.ids);
    for (const check of await page.locator('#levels input').all()) await check.check();
  }
  if (options.seed) {
    await page.locator('[name=distribution]').selectOption('fixed');
    await page.locator('[name=seed]').fill(options.seed);
    await page.locator('[name=avoid]').uncheck();
  }
}
async function start(page) {
  await page.locator('#start').click();
  await page.locator('#game').waitFor();
}
async function chooseTool(page, action) {
  const name = ['light', 'uv', 'magnify', 'wipe'].includes(action) ? action : 'hand';
  const selector = page.locator(`#tools [data-tool=${name}]`);
  if (await selector.getAttribute('aria-pressed') !== 'true') await selector.click();
}
async function interact(page, prop, {drag = false, touch = false} = {}) {
  await chooseTool(page, prop.action);
  const target = page.locator(`.object[data-id="${prop.id}"]`);
  if (drag) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 31, box.y + box.height / 2 + 5, {steps: 6});
    await page.mouse.up();
  } else if (touch) await target.tap({timeout: 4000});
  else if (['light', 'uv', 'magnify'].includes(prop.action)) {
    await target.hover({timeout: 4000});
    await page.waitForTimeout(300);
  } else await target.click({timeout: 4000});
}

async function checkToolEffects(page, room) {
  const surface = room.objects.find(prop => prop.action === 'uv');
  const target = page.locator(`.object[data-id="${surface.id}"]`);
  const beam = page.locator('.beam');
  const cache = room.caches.find(item => item.object === surface.id);
  const marker = page.locator(`.carrier[data-cache="${cache.id}"]`);

  for (const [tool, background] of [
    ['magnify', /^url\(/],
    ['uv', /^radial-gradient\(/],
    ['magnify', /^url\(/],
    ['light', /^radial-gradient\(/],
    ['magnify', /^url\(/],
    ['wipe', /^none$/]
  ]) {
    await chooseTool(page, tool);
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    // The revealed UV card can cover the point we're aiming at.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    assert.match(await beam.evaluate(element => getComputedStyle(element).backgroundImage), background, tool);
    assert.equal(await marker.isVisible(), tool === 'uv', tool);
  }
}

async function visitRoom(browser, name, check) {
  const {page, errors} = await browserPage(browser, {viewport: {width: 1920, height: 900}});
  const room = JSON.parse(await fs.readFile(path.join(__dirname, '../locations', name + '.json')));
  await setup(page, {location: name, check, ids, seed: 'all-caches'});
  await start(page);
  const layout = await page.locator('#viewport').evaluate(viewport => {
    const scene = viewport.querySelector('#scene').getBoundingClientRect();
    return {
      width: scene.width,
      height: scene.height,
      availableWidth: viewport.clientWidth,
      canScrollDown: viewport.scrollHeight > viewport.clientHeight,
      canScrollSideways: viewport.scrollWidth > viewport.clientWidth
    };
  });
  assert(Math.abs(layout.width - layout.availableWidth) <= 1, 'Room fills the viewport width');
  assert(Math.abs(layout.width / layout.height - room.width / room.height) < .001, 'Room keeps its proportions');
  assert(layout.canScrollDown && !layout.canScrollSideways, 'Wide layout scrolls vertically');
  assert.equal((await progress(page)).sourceRevision.length, 40);
  const properties = new Map(room.objects.map(prop => [prop.id, prop]));
  const state = await progress(page);
  assert.equal(Object.keys(state.placements).length, 12);
  for (const cache of room.caches) {
    if (cache.after) await interact(page, properties.get(cache.after), {drag: cache.after === 'chair'});
    await interact(page, properties.get(cache.object));
    await page.waitForFunction(([key, id]) => JSON.parse(localStorage.getItem(key)).findings[id], [store + 'session', cache.id], {timeout: 5000});
  }
  assert.equal((await progress(page)).config.location, name);
  assert.equal(Object.keys((await progress(page)).findings).length, 12);
  await checkToolEffects(page, room);
  const extras = room.objects.filter(prop => !room.caches.some(cache => [cache.object, cache.after].includes(prop.id)));
  for (const prop of extras) {
    await interact(page, prop);
    await storedObject(page, prop.id);
    assert.equal((await progress(page)).objects[prop.id], true);
  }
  const distractor = extras[0];
  assert.equal(Object.keys((await progress(page)).findings).length, 12);
  await page.reload();
  await page.locator('#game').waitFor();
  assert.equal(Object.keys((await progress(page)).findings).length, 12);
  assert.equal((await progress(page)).objects[distractor.id], true);

  for (const id of ['6.10','7.3','8.31','11.3','13.10','15.7','18.7','9.10']) {
    await page.locator('#open-log').click();
    await page.locator('#log-list button').filter({hasText: `· ${id} ·`}).click();
    const copy = page.locator('#task-copy');
    if (id === '6.10') assert((await copy.locator('.mfrac').count()) >= 2);
    if (id === '7.3') assert.equal(await copy.locator('svg').count(), 1);
    if (['8.31','11.3','13.10','15.7','18.7','9.10'].includes(id)) {
      await copy.locator('mjx-container').first().waitFor();
      assert.equal(await copy.locator('[data-mjx-error]').count(), 0);
    }
    if (id === '8.31') assert.equal(await copy.locator('math mtext').textContent(), 'и');
    if (['11.3','13.10','15.7','18.7'].includes(id)) {
      const figure = copy.locator('img[src^="data:"]');
      await figure.evaluate(img => img.decode());
      const src = await figure.getAttribute('src');
      assert.match(src, /^data:image\/(svg\+xml|png);base64,/);
      if (process.env.MATHOGE_CHECKOUT) {
        const originalPath = await figure.getAttribute('data-mathoge-path');
        const original = await fs.readFile(path.join(process.env.MATHOGE_CHECKOUT, originalPath));
        assert.deepEqual(Buffer.from(src.split(',')[1], 'base64'), original);
      }
    }
    if (id === '9.10') {
      await page.locator('#answer').fill('999');
      await page.locator('#check-answer').click();
      if (check === 'teacher') {
        await page.locator('#teacher-wrong').click();
      } else if (check === 'instant') {
        assert.match(await page.locator('#answer-status').innerText(), /не совпал/);
      }
      await page.locator('#answer').fill('0');
      await page.locator('#check-answer').click();
      if (check === 'teacher') await page.locator('#teacher-correct').click();
      if (check !== 'deferred') assert.match(await page.locator('#answer-status').innerText(), /Верно/);
    }
    await page.locator('[data-close=task]').last().click();
  }
  await page.locator('#open-report').click();
  await page.locator('#confirm-end').click();
  await page.locator('#export-json').waitFor();
  const finished = await progress(page);
  assert(finished.ended);
  const [cacheId] = Object.entries(finished.placements).find(([,task]) => task.id === '9.10');
  assert.equal(finished.attempts[cacheId].length, 2);
  assert.equal(finished.findings[cacheId].result, 'solved');
  for (const format of ['json', 'text']) {
    const download = page.waitForEvent('download');
    await page.locator('#export-' + format).click();
    assert.match((await download).suggestedFilename(), /find-the-unknown-result/);
  }
  assert.deepEqual(errors, []);
  await page.close();
  return Object.values(state.placements).map(task => task.id);
}

async function round(browser, seed, settings = {}) {
  const {page, errors} = await browserPage(browser, settings.device);
  await setup(page, {seed});
  if (settings.deficit) {
    await page.locator('[name=mode]').selectOption('numbers');
    for (const checked of await page.locator('#numbers input').all()) await checked.uncheck();
    await page.locator('#numbers input[value="6"]').check();
    await page.locator('#start').click();
    await page.waitForFunction(() => document.getElementById('bank-status').textContent.includes('доступно 2'));
    assert.equal(await page.locator('#game').isHidden(), true);
    await page.close();
    return;
  }
  await start(page);
  const session = await progress(page);
  assert.equal(Object.keys(session.placements).length, 8);
  assert(Object.values(session.placements).every(task => task.meta.level >= 4));
  assert(Object.values(session.placements).every(task => task.meta.status === 'checked'));
  assert.equal(new Set(Object.values(session.placements).map(task => task.number)).size, 8);
  for (let i=0;i<3;i++) await page.locator('#hint').click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).hints === 3, store + 'session');
  assert.equal((await progress(page)).hints, 3);
  await page.locator('.object.is-hinted').waitFor();
  if (settings.device) {
    await page.locator('#zoom').tap();
    assert.equal(await page.locator('#zoom').getAttribute('aria-pressed'), 'true');
    await swipeFromObject(page);
    const before = (await progress(page)).placements;
    await interact(page, {id: 'upper', action: 'slide'}, {touch: true});
    await storedObject(page, 'upper');
    assert.equal((await progress(page)).objects.upper, true);
    assert.deepEqual((await progress(page)).placements, before);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  }
  const room = JSON.parse(await fs.readFile(path.join(__dirname, '../locations/study.json')));
  const empty = room.caches.find(cache => !session.placements[cache.id]);
  if (empty.after) await interact(page, room.objects.find(prop => prop.id === empty.after), {touch: Boolean(settings.device)});
  await interact(page, room.objects.find(prop => prop.id === empty.object), {touch: Boolean(settings.device)});
  await page.waitForFunction(([key, id]) => JSON.parse(localStorage.getItem(key)).findings[id], [store + 'session', empty.id]);
  assert.equal((await progress(page)).findings[empty.id].result, 'empty');
  assert.equal(await page.locator('#task').isVisible(), false);
  if (!settings.device) {
    const note = page.locator('#note-' + empty.id);
    assert(!await note.isVisible());
    await page.locator(`[data-note=${empty.id}]`).click();
    assert(await note.isVisible());
  }
  assert.deepEqual(errors, []);
  await page.close();
  return Object.fromEntries(Object.entries(session.placements).map(([k,t]) => [k,t.id]));
}

async function customRound(browser) {
  const {page, errors} = await browserPage(browser);
  await setup(page, {check:'teacher', seed:'custom-1'});
  await page.locator('[name=bank]').selectOption('custom');
  await page.locator('[name=count]').fill('2');
  await page.locator('[name=empty]').uncheck();
  await page.route('https://example.test/figures/*.svg', route => route.fulfill({
    contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><circle cx="6" cy="6" r="5"/></svg>'
  }));
  const task = {id:'test.1',class:6,subject:'Математика',topic:'Тест',source:'Сборник преподавателя',solution:'Решение преподавателя.',
    text:'Найдите площади фигур на рисунке.',answer:'2;3',answerType:'multiple',difficulty:{level:4},assets:['https://example.test/figures/a.svg']};
  await page.locator('#custom-bank').setInputFiles({name:'bank.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify({
    name:'Проверка', tasks: [task,{...task,id:'test.2',answer:'4;6',assets:['https://example.test/figures/b.svg']}]
  }))});
  await page.waitForFunction(() => document.getElementById('bank-status').textContent.includes('Загружен'));
  await start(page);
  const s = await progress(page);
  assert.equal(Object.keys(s.placements).length, 2);
  assert(Object.values(s.placements).every(task => task.number === null && task.class === 6 && task.source === 'Сборник преподавателя'));
  const room = JSON.parse(await fs.readFile(path.join(__dirname,'../locations/study.json')));
  const vacant = room.caches.find(cache => !s.placements[cache.id] && !cache.after);
  await page.locator(`.object[data-id=${vacant.object}]`).press('Enter');
  await page.locator('#teacher-search summary').click();
  await page.locator('#teacher-open-cache').click();
  await page.locator('#task').waitFor();
  await page.locator('#answer').fill('2;3');
  await page.locator('#check-answer').click();
  await page.locator('[data-close=task]').last().click();
  await page.locator('#open-report').click();
  await page.locator('#confirm-end').click();
  await page.getByText('Ответ ученика — 2;3').waitFor();
  assert.match(await page.locator('#report-body').innerText(), /Тайников осмотрено: 2/);
  assert.match(await page.locator('#report-body').innerText(), /Открыто преподавателем: 1/);
  assert(await page.locator('#next-session').isDisabled());
  await page.reload();
  await page.locator('#resume').click();
  await page.getByText('Открыть условие и ключ').click();
  await page.getByText('Решение преподавателя.').waitFor();
  await page.locator('#report-body').getByRole('button', {name:'Засчитать ответ'}).click();
  await page.waitForFunction(() => document.getElementById('report-body').textContent.includes('Решено: 1'));
  assert(await page.locator('#next-session').isEnabled());
  const history = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), store + 'history');
  assert(history.some(row => row.sessionId === s.id && row.result === 'solved'));
  assert.deepEqual(errors, []);
  await page.close();
}

async function swipeFromObject(page) {
  const point = await page.evaluate(() => {
    const viewport = document.getElementById('viewport');
    viewport.scrollLeft = 0;
    const bounds = viewport.getBoundingClientRect();
    const x = innerWidth - 45;
    for (let y = Math.max(12, Math.ceil(bounds.top) + 12); y < Math.min(innerHeight, bounds.bottom) - 12; y += 5) {
      if (document.elementFromPoint(x, y)?.closest('.object')) return {x, y};
    }
  });
  assert(point);
  const connection = await page.context().newCDPSession(page);
  await connection.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[point]});
  for (let step = 1; step <= 10; step++) {
    await connection.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:point.x - 20 * step, y:point.y}]});
  }
  await connection.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  await page.waitForFunction(() => document.getElementById('viewport').scrollLeft > 50);
  await connection.detach();
}

async function independentTabs(browser) {
  const context = await browser.newContext();
  try {
    const first = await context.newPage();
    await first.goto(base);
    await setup(first, {seed:'old-tab', ids:'9.10'});
    await start(first);
    const initial = await progress(first);
    const second = await context.newPage();
    await second.goto(base);
    await second.locator('#options').click();
    await second.locator('#settings').evaluate(el => {el.open = true;});
    await second.locator('[name=location][value=kitchen]').check();
    await second.locator('[name=seed]').fill('new-tab');
    await start(second);
    const latest = await progress(second);
    assert.notEqual(latest.id, initial.id);
    assert.equal(latest.config.location, 'kitchen');
    await first.locator('#hint').evaluate(button => {if (!button.hidden) button.click();});
    await first.getByText(/Разминка обновилась в другой вкладке/).waitFor();
    assert.equal((await progress(second)).id, latest.id);
  } finally { await context.close(); }
}

async function resetDifficulty(browser) {
  const {page} = await browserPage(browser);
  await setup(page, {});
  const difficulty = page.getByRole('combobox', {name:'Сложность 6.10', exact:true});
  const row = page.getByRole('row').filter({has:difficulty});
  await page.locator('#inspect-bank').click();
  await difficulty.selectOption('1');
  assert.equal(await row.locator('td').nth(1).innerText(), '1');
  await page.locator('[data-close=bank-inspector]').click();
  await page.reload();
  await setup(page, {});
  await page.locator('#inspect-bank').click();
  assert.equal(await difficulty.inputValue(), '1');
  await difficulty.selectOption('');
  assert.equal(await row.locator('td').nth(1).innerText(), '5');
  await page.close();
}

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox']});
  try {
    const study = await visitRoom(browser, 'study', 'instant');
    const kitchen = await visitRoom(browser, 'kitchen', 'deferred');
    assert.deepEqual(study, kitchen);
    const a = await round(browser, 'same-layout');
    assert.deepEqual(a, await round(browser, 'same-layout'));
    assert.notDeepEqual(a, await round(browser, 'another-layout', {device: devices['Pixel 7']}));
    await round(browser, 'deficit', {deficit: true});
    await customRound(browser);
    await independentTabs(browser);
    await resetDifficulty(browser);
    console.log('Both rooms, 24 caches, 3 answer modes, original figures, repeatable seeds, mobile touch, reports and alternate banks passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
