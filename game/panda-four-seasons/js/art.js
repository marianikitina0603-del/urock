'use strict';
const assets =
  's0 s1 s2 s3 apple basket bear bed bowl can clip desk flowers gift hare joy mouse read snail wave winter'.split(
    ' ',
  );
const url = (n) => 'assets/' + n + '.webp',
  img = (n, cl = '', style = '', alt = '') =>
    '<img draggable="false" alt="' + alt + '" class="' + cl + '" style="' + style + '" src="' + url(n) + '">';
const repeatHTML = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  row = (n, item) => repeatHTML(n, () => img(item));
const icons = {
  book: 'M12 6Q6 2 2 5V20Q6 17 12 21Q18 17 22 20V5Q18 2 12 6V21',
  leaf: 'M3 21Q8 12 16 8M6 17C0 4 15 6 21 2C22 14 15 22 6 17Z',
  gear: 'M3 6H21M3 12H21M3 18H21M8 3V9M16 9V15M10 15V21',
  lock: 'M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14V17',
  arrow: 'M3 12H21M14 5L21 12L14 19',
  back: 'M21 12H3M10 5L3 12L10 19',
  close: 'M5 5L19 19M5 19L19 5',
  lamp: 'M9 18H15M10 21H14M9 15C9 12 5 12 5 8A7 7 0 0 1 19 8C19 12 15 12 15 15Z',
  map: 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22',
  check: 'M3 12L9 18L21 5',
  home: 'M2 11L12 2L22 11M5 9V21H19V9M10 21V14H14V21',
};
const icon = (k) =>
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[k] +
  '"/></svg>';
function mound(n) {
  let i = 0,
    h = '',
    width = Math.min(8, Math.ceil(Math.sqrt(2 * n)));
  for (let j = 0; i < n; j++) {
    const m = Math.min(n - i, Math.max(1, width - j));
    for (let col = 0; col < m; col++, i++)
      h += img(
        'apple',
        'fruit',
        'z-index:' +
          (10 - j) +
          ';bottom:' +
          (5 + j * 3.1) +
          '%;left:' +
          (39 + (col - (m - 1) / 2) * 3.25) +
          '%;transform:rotate(' +
          (((i * 37) % 41) - 20) +
          'deg)',
      );
  }
  return h;
}
function scene(n, style = '', pose = 'read') {
  const home = style === 'hero',
    fin = style === 'final',
    count = home ? 1 : 1 + s.stamps.reduce((v, k) => v + [5, 8, 10, 11][k], 0);
  const solved = home ? 0 : ids().filter((id) => bank[id].season === n && s.pages[id]?.done).length;
  let decor = '';
  if (!home && !fin) {
    if (n < 2 && solved)
      decor = repeatHTML(Math.min(solved, 4), (i) =>
        img(
          n ? 'flowers' : 'bed',
          'orn',
          'width:' +
            (n ? 8 : 10) +
            '%;bottom:' +
            (n ? 32 + (i % 2) * 4 : 26 + (s.layout ? Math.floor(i / 2) * 10 : (i % 2) * 2)) +
            '%;left:' +
            (n ? 42 + i * 7 : 34 + (s.layout ? (i % 2) * 13 + Math.floor(i / 2) * 3 : i * 9)) +
            '%',
        ),
      );
    if (n === 2 && solved)
      decor = repeatHTML(Math.min(solved, 4), (i) =>
        img('basket', 'orn', 'left:' + (39 + 8 * i) + '%;bottom:32%;width:9%'),
      );
    if (n === 3 && s.plan)
      decor = repeatHTML(s.plan, (i) =>
        img('desk', 'orn', 'left:' + (30 + i * 7.7) + '%;width:8%;bottom:32%'),
      );
  }
  const t = gardenTime(n, home);
  return (
    '<div class="scene ' +
    style +
    (anim ? ' giving' : '') +
    '">' +
    img('s' + n, 'backdrop', '', 'Сад. ' + seasons[n]) +
    atmosphere(n, t) +
    decor +
    dozing(n, home, t) +
    mound(count) +
    img(pose, 'panda', '', 'Пандочка') +
    (fin && s.gift ? img('apple', 'last', '', 'Последнее яблочко') : '') +
    dreamCloud(n, t) +
    '</div>'
  );
}
// The garden is rendered again on every probe. Keep the same phase across redraws.
const weather = {
  dreamSeconds: 9,
  petals: 11,
  gnats: 3,
  leaves: 6,
  snowFar: 17,
  snowNear: 9,
  flyBy: 31,
  appleInterval: 17,
  surprise: 83,
  firstSurprise: 24,
};
let skyId = 0,
  seasonClock = { season: -1, start: 0 };
function gardenTime(season, home) {
  const name = home ? 'cover' : season;
  const now = performance.now() / 1000;
  if (seasonClock.season !== name) seasonClock = { season: name, start: now };
  return db.motion ? now - seasonClock.start : 0;
}
function mathInk(expr) {
  const fraction = (a, b) => '<span class="quotient"><span>' + a + '</span><span>' + b + '</span></span>';
  return expr
    .replace(/[abex]/g, (ch) => '<em>' + ch + '</em>')
    .replace('¾', fraction(3, 4))
    .replace('⅛', fraction(1, 8))
    .replace(/²/g, '<sup>2</sup>')
    .replace('³', '<sup>3</sup>')
    .replace('₂', '<sub>2</sub>');
}
function thought(n, index) {
  const expr = dreams[n][index],
    grad = 'cream-' + ++skyId;
  return `<span class="thought" data-fit="${expr.length >= 13 ? 'long' : expr.length >= 9 ? 'middle' : 'short'}">
    <svg class="puff" viewBox="0 0 220 124" preserveAspectRatio="none" focusable="false" aria-hidden="true">
     <defs>
      <radialGradient id="${grad}" cx="46%" cy="39%" r="67%">
       <stop stop-color="#fffef9"/><stop offset=".68" stop-color="#fffdf3"/>
       <stop offset=".91" stop-color="#faf2dd"/><stop offset="1" stop-color="#fffaf1"/>
      </radialGradient>
     </defs>
     <path fill="url(#${grad})" stroke="#fffdf2" stroke-opacity=".62" stroke-width="2.6"
      d="M27 89 C-2 86 -2 48 26 44 C23 26 44 14 62 22 C73 4 99 0 117 15 C135 4 160 11 167 28 C187 21 205 36 201 53 C225 64 216 93 192 94 C184 112 163 115 148 107 C137 123 107 124 94 111 C75 122 54 117 49 105 C37 106 29 99 27 89Z"/>
     <g fill="none" stroke="#fff" stroke-linecap="round" opacity=".8" stroke-width="3">
      <path d="M34 40 Q38 25 57 29 M72 23 Q88 9 104 16 M174 34 Q188 34 192 46"/>
     </g>
    </svg>
    <span class="formula">${mathInk(expr)}</span></span>
    <span class="bubble b1"></span><span class="bubble b2"></span><span class="bubble b3"></span>`;
}
function dreamCloud(n, t) {
  const period = weather.dreamSeconds,
    elapsed = t + 1.85,
    idx = Math.floor(elapsed / period) % dreams[n].length;
  return `<div class="dream" data-n="${n}" data-index="${idx}" aria-hidden="true" style="animation-duration:${period}s;animation-delay:-${elapsed % period}s">${thought(n, idx)}</div>`;
}
document.addEventListener('animationiteration', (e) => {
  if (e.animationName !== 'dream' || !db.motion || !e.target.isConnected) return;
  const el = e.target,
    n = +el.dataset.n,
    idx = (+el.dataset.index + 1) % dreams[n].length;
  el.dataset.index = idx;
  el.innerHTML = thought(n, idx);
});
function loopStyle(t, period, offset = 0) {
  return `animation-duration:${period}s;animation-delay:-${(t + period + offset) % period}s`;
}
function atmosphere(n, t) {
  const outer = (name, body) => '<div aria-hidden="true" class="weather ' + name + '">' + body + '</div>';
  function flurry(count, type, near = false) {
    return repeatHTML(count, (i) => {
      const seed = i + (near ? 20 : 0),
        winter = n === 3;
      const period = (winter ? (near ? 8 : 11) : n === 0 ? 10 : 14) + ((seed * 11) % 6) * 0.81;
      const left = winter ? (seed * 37 + 9) % 100 : (i * 37 + 4) % (n === 0 ? 66 : 76);
      const sz = winter ? (near ? 0.63 : 0.28) + (i % 4) * 0.095 : (n === 0 ? 1.27 : 1.75) + (i % 3) * 0.26;
      const stop = i % 3 === 0 ? 58 : i % 3 === 1 ? 52 : 44;
      const drift = (seed % 2 ? -1 : 1) * (3 + ((seed * 13) % 8));
      return `<span class="${type}" style="left:${left}%;width:${sz}cqw;--to:${stop}cqw;--sway:${drift}cqw;--spin:${seed * 33}deg;${loopStyle(t, period, (seed * 0.618 + 0.26) * period)}"></span>`;
    });
  }
  if (n === 0) return outer('blossoms', flurry(weather.petals, 'petal'));
  if (n === 1)
    return outer(
      'meadow',
      repeatHTML(
        weather.gnats,
        (i) => `<span class="fly fly${i % 3}" style="${loopStyle(t, 8 + i * 2, i * 3)}"></span>`,
      ),
    );
  if (n === 2)
    return outer(
      'harvest',
      flurry(weather.leaves, 'maple') +
        img('apple', 'drop normalDrop', loopStyle(t, weather.appleInterval, weather.appleInterval - 5)),
    );
  return (
    outer('distant', flurry(weather.snowFar, 'snowflake')) +
    outer('closeSnow', flurry(weather.snowNear, 'snowflake', true))
  );
}
function dozing(n, home, t) {
  const sprite = n === 3 ? 'winter' : 'bear';
  if (home || n === 0 || n === 3) return img(sprite, 'bear', loopStyle(t, 5), 'Спящий Мишка');
  const summer = n === 1,
    cycle = summer ? weather.flyBy : weather.surprise;
  const timing = loopStyle(t, cycle, cycle - (summer ? 8 : weather.firstSurprise));
  const visitor = summer
    ? '<span class="fly visitor" style="' + timing + '"></span>'
    : img('apple', 'drop surprise', timing);
  return `<div class="nap ${summer ? 'buzz' : 'bonk'}" style="${loopStyle(t, 5)}">
  ${img(sprite, 'bear', '', 'Спящий Мишка')}${img(sprite, 'ear', timing)}
  </div><div class="weather visitorLayer" aria-hidden="true">${visitor}</div>`;
}
function grid(n, x, ready = n) {
  return (
    '<div class="rug" style="--cols:' +
    x +
    '">' +
    repeatHTML(n, (i) => '<i class="' + (i >= ready ? 'left' : '') + '"></i>') +
    '</div>'
  );
}
function bins(n, qty, last = qty) {
  return (
    '<div class="bins">' +
    repeatHTML(n, (i) => '<span>' + img('basket') + '<b>' + (i === n - 1 ? last : qty) + '</b></span>') +
    '</div>'
  );
}
function sample(l, x) {
  const y = l.fn(x);
  if (!l.s)
    return (
      '<div class="beds">' + repeatHTML(x, () => '<span>' + img('bed') + '<em>♦ ♦ ♦</em></span>') + '</div>'
    );
  if (l.s === 1) return '<div class="team">' + row(x, 'mouse') + '</div>' + grid(24, x);
  if (l.s === 2) return bins(l === labs[4] ? 4 : x, l === labs[2] ? 6 : l === labs[3] ? y : x);
  return (
    '<div class="team">' +
    row(x, 'desk') +
    '</div>' +
    grid(12, x) +
    '<div>12 подарков</div>' +
    '<div>' +
    'Зажимы, шт. — ' +
    2 * x +
    ' ' +
    (2 * x <= 8 ? '✓' : '×') +
    ' · ' +
    y +
    ' мин ' +
    (y <= 4 ? '✓' : '×') +
    '</div>'
  );
}
function pairsRows(id) {
  const config = { Z2: [18, 6, 0], Z3: [18, 6, 2], Z4: [12, 6, 0], R8: [24, 4, 0] }[id];
  return (
    '<table class="planReview"><thead><tr><th>Рабочие места</th><th>Зажимы, шт.</th><th>Время, мин</th><th>План</th></tr></thead><tbody>' +
    places
      .map((x) => {
        const p = plans(x, ...config);
        return (
          '<tr class="' +
          (p.fit ? 'fit' : '') +
          '"><th>' +
          x +
          '</th><td>' +
          p.c +
          (p.clips ? ' ✓' : ' ×') +
          '</td><td>' +
          (config[2] ? '2 + ' + 24 / x + ' = ' : '') +
          p.t +
          (p.time ? ' ✓' : ' ×') +
          '</td><td>' +
          (p.fit ? 'Подходит' : 'Нет') +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table>'
  );
}
function sketch(id, show) {
  const t = bank[id],
    pic = (html, caption) => '<div class="pic">' + html + '</div><strong>' + caption + '</strong>';
  if (id === 'L3' || id === 'R6')
    return pic(
      '<span>' +
        img('mouse') +
        img('can') +
        '</span><span>' +
        img('mouse') +
        img('can') +
        '</span><span class="waiting">' +
        row(id === 'L3' ? 1 : 2, 'mouse') +
        '</span>',
      show ? 'Одновременно можно пользоваться только двумя лейками' : 'Сколько помощников смогут поливать?',
    );
  if (id === 'R10') return pic(img('snail') + img('hare'), 'Полли — 3 лейки/ч · Тимоша — 7 леек/ч');
  if (id === 'L4')
    return (
      pic(img('snail') + img('hare'), 'Полли — 2 лейки/ч · Тимоша — 6 леек/ч') +
      (show ? grid(24, 8) + 'За час приносят 8 леек' : '')
    );
  if (['Z2', 'Z3', 'Z4', 'R8'].includes(id))
    return show ? pairsRows(id) : pic(img('desk') + row(3, 'clip'), 'На одно рабочее место нужны 3 зажима');
  const stack = (obj, values, description) =>
    '<div class="stack">' +
    values.map((v) => '<span>' + img(obj) + v + '</span>').join('') +
    '</div>' +
    description;
  if (show)
    switch (id) {
      case 'V2':
        return stack('can', ['3 → 18 л', '1 → 6 л', '5 → 30 л'], 'На одну грядку идут 6 литров');
      case 'V3':
        return stack('bed', ['4 → 32', '1 → 8', '7 → 56'], 'Пакетики → семена');
      case 'V4':
        return stack('bed', ['3 → 15', '9 → 45'], 'Число участков и расход выросли втрое');
      case 'V5':
        return stack(
          'can',
          ['6 + 2 мерки', '12 + 2 мерки'],
          'К воде для полива добавляем 2 мерки про запас один раз',
        );
      case 'L2':
        return grid(24, 6) + '6 помощников × 4 часа';
      case 'O6':
        return stack('basket', ['1 → 25', '2 → 20', '3 → 15'], 'Корзины → остаток на дереве');
      case 'O7':
        return (
          table([
            ['x', 2, 4],
            ['y', 16, 8],
            ['xy', 32, 32],
          ]) +
          'Обе пары согласуются с обратной пропорциональностью. Можно ли сделать вывод для всех допустимых значений x?'
        );
      case 'O8':
        return (
          table([
            ['Корзины', 2, 3, 4],
            ['Осталось', 16, 12, 8],
            ['Произведение', 32, 36, 32],
          ]) + 'Для трёх корзин произведение отличается от двух остальных.'
        );
      case 'Z1':
        return stack('flowers', ['6 → 12', '9 → 18'], 'Кусты → маты');

      case 'L1':
        return grid(24, 3) + '3 помощника × 8 минут';
      case 'L5':
        return grid(24, 4, 20) + '20 полос укрыто · 4 ещё впереди';
      case 'O5':
        return bins(2, 6, 1) + '7 яблок · 2 корзины';
      case 'O1':
        return bins(4, 6) + '4 корзины по 6 яблок';
      case 'O2':
        return bins(2, 12) + bins(4, 6) + 'Один запас · два способа разделить';
      case 'O3':
        return bins(4, 6) + pic(img('bowl') + row(4, 'apple'), 'Миска одна на весь заказ');
      case 'O4':
        return 'Подготовка · 2 мин' + grid(24, 4) + 'Сортировка · 4 помощника × 6 мин';
      case 'V1':
        return sample(labs[0], 2) + '2 грядки · 6 мерок';
    }
  if (!show)
    switch (id) {
      case 'L1':
        return grid(24, 6) + '24 полосы нужно распределить поровну между помощниками';
      case 'L5':
        return grid(24, 4, 0) + '24 полосы · 4 помощника';
      case 'V1':
        return pic(img('bed') + img('can'), 'На каждую грядку идёт одинаковое количество воды');
      case 'O1':
      case 'O2':
      case 'O3':
        return (
          pic(row(2, 'basket') + (id === 'O3' ? img('bowl') : ''), 'Первый заказ') +
          pic(row(4, 'basket') + (id === 'O3' ? img('bowl') : ''), 'Второй заказ')
        );
      case 'O5':
        return pic(img('basket'), 'Вместимость — 6 яблок');
    }
  const iconsById = {
    V3: 'bed',
    V4: 'bed',
    O3: 'bowl',
    O4: 'desk',
    Z1: 'flowers',
    R1: 'can',
    R2: 'mouse',
    R3: 'basket',
    R4: 'bowl',
    R5: 'desk',
    R7: 'basket',
    R9: 'apple',
    R11: 'basket',
  };
  return pic(
    img(iconsById[id] || ['can', 'mouse', 'basket', 'desk'][t.season]),
    show ? t.formula : 'Запиши свои ответы и проверь их',
  );
}
