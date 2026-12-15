'use strict';
const KEY = 'urock.panda-four-seasons.v1',
  initial = () => ({
    version: 1,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    last: null,
    slots: {},
  });
const own = (a, k) => Object.hasOwn(a, k),
  isObj = (a) => !!a && typeof a === 'object' && !Array.isArray(a);
const blank = () => ({ draft: {}, tries: [], help: 0, mark: false, done: false, skip: false });
function fresh(k) {
  return {
    k,
    screen: 'map',
    season: bank[route(k)[0]].season,
    stage: route(k)[0],
    pages: {},
    tests: {},
    stamps: [],
    layout: 0,
    plan: 0,
    gift: false,
    extra: '',
  };
}
function integer(x) {
  return (
    typeof x === 'string' &&
    /^\d+([.,]0+)?$/.test(x.trim()) &&
    Number.isSafeInteger(Number(x.replace(',', '.')))
  );
}
function evaluate(t, d) {
  return t.fields.map(({ key }, i) => {
    let v = d[i];
    if (Array.isArray(key)) {
      const extra = (v || []).filter((n) => !key.includes(n)),
        missing = key.filter((n) => !(v || []).includes(n));
      return (
        [missing.length ? 'Пропущены варианты' : '', extra.length ? 'Есть лишние варианты' : '']
          .filter(Boolean)
          .join(' и ') || 'ok'
      );
    }
    if (typeof key === 'number')
      return !integer(v)
        ? 'Впиши целое число'
        : Number(v.replace(',', '.')) === key
          ? 'ok'
          : 'Проверь расчёт';
    return key === v ? 'ok' : 'Проверь выбор';
  });
}
function valid(a) {
  const check = (b) => {
    if (!b) throw Error('Неверные данные сохранения');
  };
  check(
    isObj(a) &&
      a.version === 1 &&
      typeof a.motion === 'boolean' &&
      isObj(a.slots) &&
      (a.last === null || own(a.slots, a.last)),
  );
  for (let [k, u] of Object.entries(a.slots)) {
    check(
      own(routes, k) && isObj(u) && k === u.k && ['map', 'lab', 'task', 'album', 'finish'].includes(u.screen),
    );
    check(
      !u.extra ||
        (typeof u.extra === 'string' &&
          own(bank, u.extra) &&
          (u.extra === 'O8' || u.extra.startsWith('R') || u.pages?.[u.extra]?.skip)),
    );
    const order = route(k),
      ss = [...new Set(order.map((id) => bank[id].season))];
    check(
      order.includes(u.stage) &&
        ss.includes(u.season) &&
        bank[u.stage].season === u.season &&
        isObj(u.pages) &&
        isObj(u.tests),
    );
    check([0, 1].includes(u.layout) && [0, 4, 6].includes(u.plan) && typeof u.gift === 'boolean');
    check(
      Array.isArray(u.stamps) &&
        u.stamps.every((n, i) => ss[i] === n && ss.includes(n)) &&
        ((!u.gift && u.screen !== 'finish') || (ss.length === 4 && u.stamps.length === 4)),
    );
    for (let [id, r] of Object.entries(u.pages)) {
      check(
        own(bank, id) &&
          (order.includes(id) || id === 'O8' || id.startsWith('R')) &&
          isObj(r) &&
          ['mark', 'skip', 'done'].every((n) => typeof r[n] === 'boolean') &&
          Number.isInteger(r.help) &&
          r.help >= 0 &&
          r.help <= 5 &&
          Array.isArray(r.tries),
      );
      const draft = (d) => {
        check(isObj(d));
        for (let [n, v] of Object.entries(d)) {
          let f = bank[id].fields[n];
          check(
            /^\d+$/.test(n) &&
              f &&
              (Array.isArray(f.key)
                ? Array.isArray(v) && new Set(v).size === v.length && v.every((x) => places.includes(x))
                : typeof v === 'string' && v.length <= 40 && (!f.options || f.options.includes(v))),
          );
        }
      };
      draft(r.draft);
      for (let t of r.tries) {
        draft(t.d);
        check(
          Number.isInteger(t.h) &&
            t.h >= 0 &&
            t.h <= r.help &&
            t.ok === evaluate(bank[id], t.d).every((y) => y === 'ok'),
        );
      }
      check(!r.mark || (r.tries.length && JSON.stringify(r.tries.at(-1).d) === JSON.stringify(r.draft)));
      check(!r.done || r.tries.at(-1)?.ok);
      check(!r.flowered || typeof r.flowered === 'boolean');
    }
    for (let [n, t] of Object.entries(u.tests)) {
      const l = labs[t.mode];
      check(
        l &&
          String(l.s) === n &&
          Number.isInteger(t.mode) &&
          l.xs.includes(t.x) &&
          (!t.compare || t.probes.length === 2) &&
          new Set(t.probes).size === t.probes.length &&
          Array.isArray(t.probes) &&
          t.probes.length <= 2 &&
          t.probes.every((v) => l.xs.includes(v)) &&
          [0, 1, 2].includes(t.calc) &&
          typeof t.compare === 'boolean',
      );
    }
    check(
      u.stamps.every((n) =>
        order.filter((id) => bank[id].season === n).every((id) => u.pages[id]?.done || u.pages[id]?.skip),
      ),
    );
    check(u.screen !== 'album' || u.stamps.includes(u.season));
  }
  return a;
}
let db = initial(),
  volatile = false;
function storageIssue(msg) {
  volatile = true;
  document.getElementById('warn').textContent =
    msg + ' Игра работает в памяти. Скачай сохранение в настройках.';
}
try {
  const raw = localStorage.getItem(KEY);
  if (raw !== null) {
    try {
      db = valid(JSON.parse(raw));
    } catch {
      try {
        localStorage.setItem(KEY + '.backup.' + Date.now(), raw);
      } catch {}
      storageIssue('Не удалось прочитать запись. Оригинал сохранён.');
    }
  }
} catch {
  storageIssue('Память браузера недоступна.');
}
function save() {
  if (s && view === 'game') s.extra = extra;
  if (!volatile)
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      storageIssue('Не удалось сохранить изменения.');
    }
}
let s = db.slots[db.last],
  view = 'home',
  mobile = 'work',
  extra = '',
  bookTab = 'notes',
  anim = false;
const ids = () => route(s.k),
  current = () => extra || s.stage,
  record = (id) => (s.pages[id] ??= blank()),
  good = (r) => r.mark && r.tries.at(-1)?.ok;
function test(n = s.season) {
  const mode = [0, 1, 2, 5][n];
  return (s.tests[n] ??= { mode, x: labs[mode].xs[0], probes: [], compare: false, calc: 0 });
}
function activate(k) {
  db.last = k;
  s = db.slots[k] ??= fresh(k);
  view = 'game';
  mobile = 'work';
  extra = s.extra || '';
  save();
}
function seed(id) {
  const r = s.pages[id];
  return !!(r && bank[id].repeat && (r.help === 5 || r.tries.some((t) => !t.ok)));
}
function errors(id, r) {
  return [
    ...new Set(
      r.tries
        .flatMap((t) => evaluate(bank[id], t.d).map((v, i) => (v === 'ok' ? null : bank[id].fields[i].kind)))
        .filter(Boolean),
    ),
  ];
}
function results() {
  const order = ids(),
    done = order.filter((i) => s.pages[i]?.done),
    unseen = main.filter((i) => !s.pages[i]?.tries.length);
  const line = (id) => {
    const r = s.pages[id] || blank(),
      t = r.tries[0];
    return (
      id +
      ' · ' +
      bank[id].title +
      ' — ' +
      (r.skip ? 'отложено. ' : '') +
      (t
        ? (t.ok ? 'с первой попытки' : 'первая попытка с ошибкой') +
          (t.h ? ' с помощью' : ' самостоятельно') +
          '. Попыток ' +
          r.tries.length +
          '. ' +
          (r.done ? (t.ok ? 'Готово' : 'Исправлено') : good(r) ? 'Верно, план ещё не применён' : 'В работе')
        : 'без попытки') +
      '. Подсказка ' +
      r.help +
      '/5' +
      (r.help === 5 ? ' (просмотрен разбор)' : '') +
      (errors(id, r).length ? '. Ошибки — ' + errors(id, r).join(', ') : '') +
      (seed(id)
        ? '. Аналог ' +
          bank[id].repeat +
          (r.flowered
            ? ' решён самостоятельно'
            : s.pages[bank[id].repeat]?.done
              ? ' пройден, самостоятельное решение не подтверждено'
              : ' ещё не решён')
        : '')
    );
  };
  const further = Object.keys(s.pages).filter((i) => !order.includes(i));
  return [
    'Сад четырёх сезонов · ' + routes[s.k],
    'Завершены сезоны — ' + (s.stamps.map((n) => seasons[n]).join(', ') || 'пока нет'),
    'Решено ' + done.length + ' из ' + order.length + ' заданий маршрута.',
    '',
    ...order.map(line),
    '',
    'Дополнительно и по аналогии',
    ...further.map(line),
    '',
    'Без самостоятельной проверки в этом прохождении',
    ...main
      .filter((id) => unseen.includes(id) || s.pages[id].tries[0].h)
      .map((i) => i + ' · ' + bank[i].title),
    '',
    'Один верный ответ не подтверждает устойчивый навык.',
  ].join('\n');
}
