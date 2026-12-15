'use strict';
const $ = (q) => document.querySelector(q),
  root = $('#root'),
  pop = $('#pop'),
  esc = (v) =>
    String(v ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
const b = (act, label, cl = '', attrs = '') =>
    '<button type="button" class="' + cl + '" data-act="' + act + '" ' + attrs + '>' + label + '</button>',
  go = (act, label) => b(act, label + icon('arrow'), 'primary'),
  tag = (t) => '<span class="tag">' + t + '</span>',
  table = (t) =>
    '<table>' +
    t
      .map(
        (tr) =>
          '<tr>' + tr.map((v, i) => (i ? '<td>' + v + '</td>' : '<th>' + v + '</th>')).join('') + '</tr>',
      )
      .join('') +
    '</table>';
const brand = () => b('home', img('apple') + 'Пандочка', 'brand'),
  settings = () => b('prefs', icon('gear') + '<span>Настройки</span>', 'quiet', 'aria-label="Настройки"');
function head(map = false) {
  return (
    '<header>' +
    brand() +
    '<nav>' +
    (map ? b('map', icon('map') + 'Карта', 'quiet') : '') +
    b('book', icon('book') + 'Дневник', 'quiet') +
    settings() +
    '</nav></header>'
  );
}
function home() {
  return (
    '<header>' +
    brand() +
    '<nav>' +
    b('how', 'Как играть', 'quiet') +
    settings() +
    '</nav></header><section class="cover">' +
    scene(0, 'hero', 'gift') +
    '<article class="coverText">' +
    tag('Математика &nbsp; · &nbsp; 6 класс') +
    '<h1>Сад четырёх<br>сезонов</h1><p>Помоги Пандочке вырастить сад и&nbsp;оставь яблочки спящему Мишке.</p><div class="actions">' +
    (s ? go('resume', 'Продолжить') + b('start', 'Начать') : go('start', 'Начать')) +
    b('seasons', 'Выбрать сезон') +
    '</div>' +
    (s
      ? '<small>' +
        routes[s.k] +
        ' · ' +
        ids().filter((id) => s.pages[id]?.done).length +
        ' из ' +
        ids().length +
        '</small>'
      : '') +
    '</article></section><footer>UROCK &nbsp; • &nbsp; Прямая и обратная пропорциональность</footer>'
  );
}
function albumTiles() {
  return (
    '<div class="tiles">' +
    seasons
      .map((name, n) => {
        const list = ids().filter((i) => bank[i].season === n),
          done = s.stamps.includes(n),
          locked = !list.length || (s.k.length > 1 && n > s.stamps.length);
        return b(
          'season ' + n,
          img('s' + n) +
            (done ? '<i>' + icon('check') + '</i>' : '') +
            '<div><h3>' +
            name +
            '</h3>' +
            titles[n] +
            '<small>' +
            (locked
              ? icon('lock') + (list.length ? 'После прошлого сезона' : 'Другой маршрут')
              : done
                ? 'Открыть оттиск'
                : 'Решено ' + list.filter((id) => s.pages[id]?.done).length + ' из ' + list.length) +
            '</small></div>',
          'tile',
          locked ? 'disabled' : '',
        );
      })
      .join('') +
    '</div>'
  );
}
function mapView() {
  return (
    head() +
    '<section class="sheet center">' +
    tag(routes[s.k] + ' · ' + ids().length + ' ' + (ids().length === 21 ? 'этап' : 'этапов')) +
    '<h2>Карта года</h2>' +
    albumTiles() +
    '<div class="actions center">' +
    (s.stamps.length === 4
      ? go('finish', 'К яблоне')
      : s.screen !== 'map'
        ? go('resume', 'Продолжить')
        : '') +
    b('report', 'Результаты') +
    b('seasons', 'Выбрать сезон') +
    '</div></section>'
  );
}
const countFor = (n) => ids().filter((i) => bank[i].season === n);
function layout(left, right, n, pose = 'read') {
  return (
    head(true) +
    '<div class="tabs">' +
    b('tab work', 'Задание', mobile === 'work' ? 'on' : '') +
    b('tab garden', 'Сад и калька', mobile === 'garden' ? 'on' : '') +
    '</div><div class="spread ' +
    mobile +
    '"><div class="leftPage">' +
    scene(n, '', pose) +
    '<section class="trace">' +
    left +
    '</section></div><section class="sheet task">' +
    right +
    '</section></div>'
  );
}
function lockButtons(t) {
  return (
    '<div class="actions slim">' +
    [2, 3, 4]
      .map((k) => b('lock ' + k, (t.mode === k ? icon('lock') : '') + labs[k].lock, t.mode === k ? 'on' : ''))
      .join('') +
    '</div>'
  );
}
function calcButtons(t) {
  return (
    '<div class="actions slim">' +
    ['Сравнить на полосках', 'Разделить y на x', 'Умножить x на y']
      .map((l, i) => b('calc ' + i, l, t.calc === i ? 'on' : ''))
      .join('') +
    '</div>'
  );
}
function labTable(t) {
  const l = labs[t.mode],
    x = t.x;
  return (
    '<table class="live"><tr><th>' +
    l.x +
    ' · x</th>' +
    l.xs.map((v) => '<td>' + b('x ' + v, v, v === x ? 'on' : '') + '</td>').join('') +
    '</tr><tr><th>' +
    l.y +
    ' · y</th>' +
    l.xs.map((v) => '<td class="' + (v === x ? 'fit' : '') + '">' + l.fn(v) + '</td>').join('') +
    '</tr>' +
    (l.s === 3
      ? '<tr><th>Зажимы, шт.</th>' + l.xs.map((v) => '<td>' + 2 * v + '</td>').join('') + '</tr>'
      : '') +
    (t.calc
      ? '<tr><th>' +
        (t.calc === 1 ? 'Отношение y : x' : 'Произведение xy') +
        '</th>' +
        l.xs
          .map(
            (v) =>
              '<td>' +
              (t.calc === 1
                ? Number.isInteger(l.fn(v) / v)
                  ? l.fn(v) / v
                  : l.fn(v) + '/' + v
                : v * l.fn(v)) +
              '</td>',
          )
          .join('') +
        '</tr>'
      : '') +
    '</table>'
  );
}
function tape(t) {
  let l = labs[t.mode];
  return (
    '<div class="tape">' +
    [t.x, l.fn(t.x)]
      .map(
        (v, i) =>
          '<div><i style="width:' +
          (v / Math.max(...l.xs.map((x) => (i ? l.fn(x) : x)))) * 100 +
          '%"></i><b>' +
          (i ? l.y : l.x) +
          ' · ' +
          v +
          '</b></div>',
      )
      .join('') +
    '</div>'
  );
}
function traceLab(t) {
  const l = labs[t.mode],
    show = t.compare ? t.probes : [t.x];
  return (
    '<div class="samples">' +
    show
      .map(
        (x, i) =>
          '<div><strong>' +
          (t.compare ? (i ? 'Б' : 'А') + ' · ' : '') +
          l.x +
          ' — ' +
          x +
          '</strong>' +
          sample(l, x) +
          '<b>' +
          l.y +
          ' — ' +
          l.fn(x) +
          '</b></div>',
      )
      .join('') +
    '</div>'
  );
}
const tracingNote = 'Калька — рисунок-подсказка, на котором видно, как устроена задача.';
function storyHTML(t) {
  return t.story
    .split('\n\n')
    .map((text, i) => '<p class="' + (i ? 'ask' : 'given') + '">' + esc(text) + '</p>')
    .join('');
}
function lab() {
  const t = test(),
    l = labs[t.mode],
    ready = t.probes.length === 2;
  return layout(
    tag('Калька · ' + l.name) +
      traceLab(t) +
      '<div class="miniTrace">' +
      labTable(t) +
      b('tab work', 'Вернуться к исследованию') +
      '</div>',
    tag(seasons[l.s] + ' · Исследование') +
      '<h2>' +
      titles[l.s] +
      '</h2><p>' +
      l.rule +
      '</p><p class="axes">' +
      l.axes +
      '</p>' +
      (l.s === 2 ? lockButtons(t) : '<div class="fixed">' + icon('lock') + l.lock + '</div>') +
      '<p class="instruction">' +
      tracingNote +
      '</p><p class="instruction">Выбери одно число в первой строке таблицы. Посмотри, как изменились рисунок и числа. Нажми «Запомнить вариант А». Затем выбери другое число, запомни вариант Б и сравни результаты.</p>' +
      labTable(t) +
      calcButtons(t) +
      (t.calc ? '' : tape(t)) +
      '<div class="probes">' +
      [0, 1]
        .map(
          (i) =>
            '<div><b>' +
            (i ? 'Б' : 'А') +
            '</b> ' +
            (t.probes[i] ? t.probes[i] + ' → ' + l.fn(t.probes[i]) : 'Вариант ещё не выбран') +
            '</div>',
        )
        .join('') +
      '</div><div class="actions slim">' +
      (!ready
        ? b(
            'probe',
            'Запомнить вариант ' + (t.probes.length ? 'Б' : 'А'),
            'primary',
            t.probes.includes(t.x) ? 'disabled' : '',
          )
        : b('compare', 'Сравнить варианты', 'primary')) +
      (t.probes.length ? b('undo', 'Убрать последний вариант') : '') +
      '</div><div class="miniTrace">' +
      traceLab(t) +
      '</div>' +
      (t.compare ? '<p class="success">' + l.insight + '</p>' + go('orders', 'К заказам') : ''),
    l.s,
    'wave',
  );
}
function inputHTML(f, i, r) {
  let v = r.draft[i] ?? '',
    feedback = r.mark ? evaluate(bank[current()], r.draft)[i] : '',
    a = feedback === 'ok',
    set = Array.isArray(f.key);
  return (
    (current() === 'L2' && i === 2
      ? '<p class="wide unitNote" id="hourNote">Работу одного помощника за один час называют одним помощнико-часом.</p>'
      : '') +
    '<div class="field ' +
    (f.options ? 'wide' : '') +
    (feedback ? (a ? ' right' : ' wrong') : '') +
    '">' +
    (set
      ? '<span class="groupLabel" id="label' + i + '">' + esc(f.label) + '</span>'
      : '<label for="f' +
        i +
        '">' +
        (current() === 'O7' ? '<span class="cardNo">Карточка ' + (i + 1) + '</span>' : '') +
        esc(f.label) +
        '</label>') +
    (set
      ? '<div role="group" aria-labelledby="label' +
        i +
        '" class="checks">' +
        places
          .map(
            (n) =>
              '<label><input type="checkbox" data-field="' +
              i +
              '" value="' +
              n +
              '" ' +
              (v.includes?.(n) ? 'checked' : '') +
              '><span>' +
              n +
              '</span></label>',
          )
          .join('') +
        '</div>'
      : f.options
        ? '<div class="answerChoice"><span aria-hidden="true" class="selectedText">' +
          esc(answerLabel(v) || 'Выбери вариант') +
          '</span><select id="f' +
          i +
          '" data-field="' +
          i +
          '"' +
          (current() === 'L2' && i === 2 ? ' aria-describedby="hourNote"' : '') +
          '><option value="">Выбери вариант</option>' +
          f.options
            .map(
              (x) =>
                '<option value="' +
                esc(x) +
                '" ' +
                (x === v ? 'selected' : '') +
                '>' +
                esc(answerLabel(x)) +
                '</option>',
            )
            .join('') +
          '</select></div>'
        : '<input id="f' +
          i +
          '" data-field="' +
          i +
          '" value="' +
          esc(v) +
          '" inputmode="numeric" autocomplete="off" maxlength="24" placeholder="…">') +
    (feedback ? '<small>' + (a ? '✓ Верно' : feedback) + '</small>' : '') +
    '</div>'
  );
}
function hints(t, r) {
  const question =
    t.id === 'R9'
      ? 'Известно ли правило, по которому мы получаем y для любого допустимого x?'
      : t.id === 'O7'
        ? 'В каждой ли карточке есть условие, которое объясняет связь величин?'
        : t.id === 'O5' || t.id === 'R7'
          ? 'Если одно яблоко не поместилось, что понадобится?'
          : t.id === 'L4' || t.id === 'R10'
            ? 'Сколько леек друзья приносят за час, работая вместе?'
            : t.id === 'L3' || t.id === 'R6'
              ? 'У всех приглашённых есть лейка?'
              : (t.id[0] === 'Z' && t.id !== 'Z1') || t.id === 'R8'
                ? 'Какие два ограничения нужно учитывать при выборе числа рабочих мест?'
                : 'Что дано один раз для всего заказа, а что повторяется для каждого участника или предмета?';
  let suggestions = [question, t.rule, t.compare, t.formula, t.why];
  return (
    (r.help
      ? '<div class="hint">' +
        tag(r.help === 5 ? 'Разбор' : 'Подсказка ' + r.help + ' из 5') +
        '<p>' +
        suggestions[r.help - 1] +
        '</p></div>'
      : '') +
    (r.help < 5
      ? b(
          'hint',
          icon('lamp') + (r.help === 4 ? 'Показать разбор' : r.help ? 'Ещё подсказка' : 'Подсказка'),
          'light',
        )
      : '')
  );
}
function trouble(t, r) {
  const v = r.draft,
    id = t.id;
  if (id === 'L2' && v[2] !== 'В помощнико-часах')
    return 'Умножаем число помощников на время в часах. Из этих двух величин и составляется единица работы.';
  if (id === 'L3' && +v[0] === 4)
    return 'Ты разделил 12 на всех приглашённых. Посмотри, у скольких помощников есть лейки.';
  if (id === 'V1' && +v[0] !== 6)
    return 'Проверь вторую колонку. На одной грядке 3 мерки. Сколько таких порций нужно для двух грядок?';
  if (id === 'V4' && +v[2] === 30)
    return 'Ты нашёл, на сколько порций вырос расход. Для ответа «во сколько раз» раздели новый расход на прежний.';
  if (id === 'O3' && +v[1] === 32) return 'Удвоились только корзины. Миска для пирога осталась одна.';
  if (id === 'O4' && +v[1] === 7)
    return 'Четверо сортируют вдвое быстрее двоих. Что происходит с двумя минутами на подготовку?';
  if (id === 'O5' && +v[2] === 1) return 'Шесть яблок уже в корзине. В какую корзину положить седьмое?';
  if (id === 'O7' && v[3] === I)
    return 'Два одинаковых произведения — наблюдение. Что в условии гарантирует такое же произведение для остальных пар?';
  if (id === 'Z2' || id === 'Z3' || id === 'Z4' || id === 'R8')
    return 'Для каждого варианта проверь два условия: хватит ли зажимов и успеют ли помощники. Отметь все варианты, где выполнены оба условия.';
  return t.compare + ' ' + t.rule;
}
function orders() {
  const id = current(),
    t = bank[id],
    r = record(id),
    ok = good(r),
    list = countFor(s.season),
    n = t.season === -1 ? s.season : t.season,
    failed = r.mark && !ok;
  const label = extra
    ? id === 'O8'
      ? 'Дополнительная задача'
      : 'Повторение'
    : seasons[n] + ' &nbsp;·&nbsp; Заказ ' + (list.indexOf(id) + 1) + ' из ' + list.length;
  const viz = sketch(id, r.mark || r.help === 5),
    fields = t.fields.map((f, i) => inputHTML(f, i, r)).join('');
  let actions = ok
    ? id === 'Z2'
      ? '<p><b>Оба варианта подходят. Выбери, сколько рабочих мест мы оборудуем в саду: 4 или 6.</b></p><div class="actions">' +
        go('apply 4', '4 места') +
        go('apply 6', '6 мест') +
        '</div>'
      : go('apply', extra ? 'Записать в дневник' : 'Продолжить')
    : '<div class="actions"><button type="submit" class="primary">' +
      (failed ? 'Проверить ещё раз' : 'Проверить ответы') +
      icon('arrow') +
      '</button>' +
      (extra
        ? b('return', 'К дневнику', 'quiet')
        : !['V1', 'L1', 'O1', 'Z2'].includes(id)
          ? b('skip', 'Отложить', 'quiet')
          : '') +
      '</div>';
  let feedback = failed
    ? '<div class="mistake" role="status"><strong>Давай проверим ещё раз</strong><p>' +
      trouble(t, r) +
      '</p></div>'
    : ok
      ? '<div class="success" role="status"><b>Верно!</b><p>' + t.why + '</p></div>'
      : '';
  let right =
    tag(label) +
    '<h2>' +
    t.title +
    '</h2>' +
    storyHTML(t) +
    (t.table ? table(t.table)+'<p class="instruction">Впиши недостающие числа в поля под таблицей.</p>' : '') +
    '<form id="answer"><fieldset class="fields" ' +
    (ok ? 'disabled' : '') +
    '>' +
    fields +
    '</fieldset><p role="alert" id="inputError"></p>' +
    feedback +
    (r.mark ? '<div class="miniTrace">' + viz + '</div>' : '') +
    (ok ? '' : hints(t, r)) +
    actions +
    '</form>';
  if ((r.help === 5 || (ok && r.tries.length > 1)) && t.repeat)
    right += b(
      'extra ' + t.repeat,
      s.pages[t.repeat]?.done ? 'Посмотреть решённый аналог' : 'Решить похожую задачу',
      'quiet',
    );
  if (extra && ok) right += b('return', 'К дневнику', 'quiet');
  return layout(
    tag(r.mark ? 'Проверка ответов' : 'Калька · ' + id) +
      '<div class="sketch ' +
      (r.help >= 2 ? 'lit' : '') +
      '">' +
      viz +
      '</div>' +
      (r.help >= 2 ? '<p>' + t.rule + '</p>' : ''),
    right,
    n,
    ok ? 'joy' : failed ? 'wave' : 'read',
  );
}
function album(n) {
  const single = s.k.length === 1;
  return (
    head(true) +
    '<div class="spread album"><div>' +
    scene(n, '', 'joy') +
    '</div><div class="sheet">' +
    tag('Оттиск сада · ' + seasons[n]) +
    '<h2>' +
    ['Грядки готовы', 'Сад в цвету', 'Урожай собран', 'Мастерская открыта'][n] +
    '</h2><p>' +
    [
      'Каждая грядка получила свою порцию. Выбери, как расположить грядки в саду.',
      'У каждого помощника своё дело. Цветы напились воды, а Мишка всё спит.',
      'Яблоки разложены по корзинам. На ветках остались последние листья.',
      'Упакованные подарки ждут у домика. В окне уже горит свет.',
    ][n] +
    '</p>' +
    (n === 0
      ? '<div class="actions slim">' +
        ['В ряд', 'В два ряда'].map((l, i) => b('layout ' + i, l, s.layout === i ? 'on' : '')).join('') +
        '</div>'
      : '') +
    '<div class="present">' +
    img('apple') +
    'Подарок Мишке за сезон · +' +
    [5, 8, 10, 11][n] +
    '</div><div class="actions">' +
    (single
      ? go('report', 'Итоги сезона')
      : n === 3
        ? go('finish', 'К яблоне')
        : go('season ' + (n + 1), 'Дальше · ' + seasons[n + 1])) +
    b('home', 'Сохранить и выйти') +
    '</div></div></div>'
  );
}
function end() {
  return (
    '<div class="ending">' +
    (!s.gift
      ? '<div class="stamps">' +
        repeatHTML(4, (i) => img('s' + i, '', 'animation-delay:' + i * 0.2 + 's', seasons[i])) +
        '</div>'
      : '') +
    scene(3, 'final', s.gift ? 'joy' : 'gift') +
    '<h2>' +
    (s.gift ? 'Спасибо, что помог мне вырастить этот сад!' : 'Осталось одно красивое яблочко…') +
    '</h2><div class="actions center">' +
    (!s.gift ? go('gift', 'Подарить Мишке яблочко') : anim ? b('fast', 'Пропустить анимацию') : '') +
    b('book', 'Мой дневник') +
    b('report', 'Результаты') +
    b('map', 'Вернуться в сад') +
    '</div></div>'
  );
}
function render(up = false) {
  document.body.classList.toggle('still', !db.motion);
  root.innerHTML =
    view === 'home'
      ? home()
      : extra
        ? orders()
        : view === 'map' || s.screen === 'map'
          ? mapView()
          : s.screen === 'lab'
            ? lab()
            : s.screen === 'task'
              ? orders()
              : s.screen === 'album'
                ? album(s.season)
                : end();
  if (up) window.scrollTo(0, 0);
}
function modal(title, html) {
  pop.innerHTML =
    '<header><h3 id="popTitle">' +
    title +
    '</h3>' +
    b('close', icon('close'), 'quiet', 'aria-label="Закрыть"') +
    '</header>' +
    html;
  if (!pop.open) pop.showModal();
  pop.scrollTop = 0;
}
function prefs() {
  modal(
    'Настройки',
    '<label class="toggle"><input id="motion" type="checkbox" ' +
      (db.motion ? 'checked' : '') +
      '> Анимация сада и снов Мишки</label><p>Если убрать галочку, облачко останется неподвижным, а сезонные эффекты исчезнут. Прогресс хранится в этом браузере отдельно для каждого маршрута.</p><div class="actions">' +
      b('export', 'Скачать сохранение') +
      b('import', 'Загрузить JSON') +
      '</div>' +
      (s
        ? '<hr><p>Текущий маршрут — ' + routes[s.k] + '</p>' + b('reset', 'Сбросить этот маршрут', 'danger')
        : ''),
  );
}
let lookup = null;
function book() {
  const t = lookup !== null && s.tests[lookup] ? s.tests[lookup] : test(),
    attempted = Object.keys(s.pages).filter(
      (id) => s.pages[id].tries.length || s.pages[id].skip || s.pages[id].help,
    ),
    repeats = attempted.filter(
      (id) => bank[id].repeat && (errors(id, s.pages[id]).length || s.pages[id].help === 5),
    );
  let nav =
    '<div class="actions slim">' +
    [
      ['notes', 'Записи'],
      ['lab', 'Сравнить на полосках'],
      ['why', 'Лупа реальности'],
      ['seeds', 'Повторение'],
    ]
      .map(([k, l]) => b('booktab ' + k, l, bookTab === k ? 'on' : ''))
      .join('') +
    '</div>';
  let content = '';
  if (bookTab === 'lab')
    content =
      '<div class="bookshelf">' +
      seasons
        .map((name, i) => b('lookup ' + i, name, t === s.tests[i] ? 'on' : '', s.tests[i] ? '' : 'disabled'))
        .join('') +
      '</div><h4>' +
      labs[t.mode].name +
      '</h4><p class="axes">' +
      labs[t.mode].axes +
      '</p>' +
      labTable(t) +
      calcButtons(t) +
      tape(t) +
      traceLab({ ...t, compare: false });
  if (bookTab === 'why')
    content =
      '<p>Проверь, какое условие действительно дано в заказе.</p>' +
      [
        ['Одинаковая порция', 'Без общей добавки y = kx. При x > 0 отношение y : x постоянно.'],
        [
          'Делим один запас',
          'Всё делится поровну. При x > 0 произведение xy = C. Для работы нужны одинаковая скорость и инструменты у всех.',
        ],
        [
          'Границы правила',
          'Отдельно проверь подготовку, общий запас сверх нормы, разные скорости и остатки.',
        ],
        [
          'Хватает ли данных?',
          'Несколько совпадений не доказывают закон. Нужна причина постоянства. Контрпример может опровергнуть модель.',
        ],
      ]
        .map(([x, y]) => '<details><summary>' + x + '</summary>' + y + '</details>')
        .join('');
  if (bookTab === 'notes')
    content =
      '<p>Здесь сохраняются варианты из исследований и твои ответы.</p>' +
      Object.values(s.tests)
        .filter((v) => v.probes.length)
        .map(
          (v) =>
            '<p><b>' +
            seasons[labs[v.mode].s] +
            ' · ' +
            labs[v.mode].lock +
            '</b><br>' +
            labs[v.mode].x +
            ' → ' +
            labs[v.mode].y +
            ' &nbsp; ' +
            v.probes.map((x) => x + ' → ' + labs[v.mode].fn(x)).join(' / ') +
            '</p>',
        )
        .join('') +
      attempted
        .map((id) => {
          const t = bank[id],
            r = s.pages[id];
          return (
            '<details><summary>' +
            id +
            ' · ' +
            t.title +
            (r.done ? ' ✓' : r.skip ? ' · отложено' : ' · в работе') +
            '</summary>' +
            storyHTML(t) +
            r.tries
              .map(
                (a, i) =>
                  '<p>' +
                  (i + 1) +
                  '. ' +
                  (a.ok ? 'Верно' : 'Проверить') +
                  ' · ' +
                  t.fields.map((f, j) => f.label + ' — ' + esc(answerLabel(a.d[j]))).join(' / ') +
                  '</p>',
              )
              .join('') +
            (r.done || good(r) || r.help === 5 ? t.why : t.rule) +
            (r.skip ? b('extra ' + id, 'Вернуться к задаче') : '') +
            '</details>'
          );
        })
        .join('') +
      '<div class="actions">' +
      b('extra O8', 'Дополнительно · O8') +
      b('report', 'Результаты') +
      '</div>';
  if (bookTab === 'seeds')
    content =
      '<p>После ошибки здесь появляется семечко. Реши похожую задачу без подсказок, и оно станет цветком. Первая попытка останется в записях.</p>' +
      (repeats.length
        ? repeats
            .map((id) => {
              const rid = bank[id].repeat,
                r = s.pages[rid],
                flower = s.pages[id].flowered;
              return (
                '<div class="seed">' +
                (flower ? img('flowers') : icon('leaf')) +
                '<div><b>' +
                bank[id].title +
                '</b><br>' +
                (errors(id, s.pages[id]).join(', ') || 'Просмотр разбора') +
                '<br>' +
                (flower
                  ? 'Самостоятельно ✓'
                  : r?.done
                    ? 'С повтором или помощью'
                    : b('extra ' + rid, 'Задача ' + rid, 'light')) +
                '</div></div>'
              );
            })
            .join('')
        : '<p>Пока нет семечек для повторения.</p>');
  modal('Дневник Пандочки', nav + content);
}
function report() {
  modal(
    'Результаты',
    '<div class="actions">' +
      b('copy', 'Копировать') +
      b('text', 'Скачать TXT') +
      b('json', 'Отчёт JSON') +
      '</div><pre>' +
      esc(results()) +
      '</pre>',
  );
}
function download(name, data) {
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([data], { type: name.endsWith('txt') ? 'text/plain;charset=utf-8' : 'application/json' }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function openSeason(n) {
  if (s.stamps.includes(n)) {
    if (s.screen === 'album' && s.season === n) return;
    return modal(
      seasons[n] + ' · Оттиск',
      scene(n, '', 'joy') + '<p>' + titles[n] + '</p>' + b('book', 'Открыть дневник'),
    );
  }
  if (!countFor(n).length || (s.k.length > 1 && n > s.stamps.length)) return;
  if (s.season === n && s.screen !== 'map') return;
  s.season = n;
  s.stage = countFor(n)[0];
  s.screen = 'lab';
  test();
}
function advance(skipped, val) {
  const id = current(),
    r = record(id);
  if (!skipped && !good(r)) return;
  if (id === 'Z2') {
    if (![4, 6].includes(val)) return;
    s.plan = val;
  }
  r.skip = skipped;
  r.done = !skipped;
  if (extra && extra.startsWith('R') && r.tries.length === 1 && !r.help) {
    for (const key of Object.keys(s.pages))
      if (seed(key) && bank[key].repeat === extra) s.pages[key].flowered = true;
  }
  if (extra) {
    extra = '';
    save();
    render(true);
    bookTab = 'notes';
    book();
    return;
  }
  const list = countFor(s.season),
    next = list[list.indexOf(id) + 1];
  if (next) s.stage = next;
  else {
    if (!s.stamps.includes(s.season)) s.stamps.push(s.season);
    s.screen = 'album';
  }
  save();
  mobile = 'work';
  render(true);
}
function choose(k) {
  if (db.slots[k])
    return modal(
      routes[k],
      '<p>Сохранение уже есть. Продолжить с прежнего места?</p><div class="actions">' +
        go('open ' + k, 'Продолжить') +
        b('restart ' + k, 'Начать заново') +
        '</div>',
    );
  pop.close();
  activate(k);
  render(true);
}
let giftTimer;
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (
    !el ||
    !el.isConnected ||
    el.disabled ||
    (e.detail > 1 &&
      ['apply', 'skip', 'gift', 'orders', 'season', 'finish'].includes(el.dataset.act.split(' ')[0]))
  )
    return;
  const [a, v] = el.dataset.act.split(' '),
    n = Number(v);
  const small = ['calc', 'x', 'lock', 'probe', 'undo', 'compare', 'hint', 'layout'].includes(a);
  if (a === 'close') {
    lookup = null;
    return pop.close();
  }
  if (a === 'how')
    return modal(
      'Как играть',
      '<p>У Пандочки свой сад. Мишка спит под яблоней, а горка подарков растёт с каждым сезоном.</p><ol><li>Калька — рисунок-подсказка, на котором видно, как устроена задача. В первой строке таблицы по очереди выбери два разных числа. Запомни варианты А и Б и сравни их.</li><li>Прочитай заказ, введи числа и выбери ответы. Нажми «Проверить ответы». Если всё верно, продолжай работу в саду.</li><li>В дневнике можно сравнить величины на полосках, повторить задачу или открыть дополнительный заказ. Подсказки не отнимают яблок.</li></ol><p>На телефоне переключайся между заданием и садом. Из карты можно вернуться к текущему заказу. Для отдельного занятия выбери сезон на главном экране.</p>' +
        b('close', 'Понятно', 'primary'),
    );
  if (a === 'start' || a === 'seasons')
    return modal(
      a === 'start' ? 'Выбери маршрут' : 'Отдельное занятие',
      '<div class="choices">' +
        (a === 'start' ? ['main', 'short'] : 'VLOZ'.split(''))
          .map((k, i) =>
            b(
              'choose ' + k,
              (a === 'seasons' ? img('s' + i) : img(i ? 'flowers' : 'basket')) +
                '<span><b>' +
                routes[k] +
                '</b><small>' +
                route(k).length +
                ' ' +
                (k === 'main'
                  ? 'этап · 60–80 минут'
                  : k === 'short'
                    ? 'этапов · 30–40 минут'
                    : k === 'Z'
                      ? 'заказа'
                      : 'заказов') +
                (db.slots[k] ? ' · есть сохранение' : '') +
                '</small></span>' +
                icon('arrow'),
            ),
          )
          .join('') +
        '</div><p>' +
        (a === 'start'
          ? 'Время примерное. Можно прерваться в любой момент.'
          : 'У каждого сезона своё сохранение и отдельные результаты.') +
        '</p>',
    );
  if (a === 'prefs') return prefs();
  if (a === 'choose') return choose(v);
  if (a === 'reset' || a === 'restart') {
    let k = v || s.k;
    if (!confirm('Стереть прогресс маршрута «' + routes[k] + '» и начать заново?')) return;
    delete db.slots[k];
    activate(k);
    pop.close();
    render(true);
    return;
  }
  if (a === 'export') return download('panda-save.json', JSON.stringify(db));
  if (a === 'import') return $('#file').click();
  if (a === 'report') return report();
  if (a === 'text') return download('panda-results.txt', results());
  if (a === 'json')
    return download(
      'panda-results.json',
      JSON.stringify({ route: routes[s.k], summary: results(), progress: s }, null, 2),
    );
  if (a === 'copy') {
    try {
      await navigator.clipboard.writeText(results());
      el.textContent = 'Скопировано';
    } catch {
      const sel = getSelection();
      sel.selectAllChildren($('pre'));
      el.textContent = document.execCommand('copy') ? 'Скопировано' : 'Нажми Ctrl+C';
    }
    return;
  }
  if (a === 'lookup') {
    lookup = n;
    return book();
  }
  if (a === 'book' || a === 'booktab') {
    lookup = null;
    bookTab = v || 'notes';
    return book();
  }
  if (a === 'return') {
    extra = '';
    save();
    render();
    bookTab = 'notes';
    return book();
  }
  if (a === 'extra') {
    if (s.pages[v]?.done) return modal(bank[v].title, '<p>' + bank[v].why + '</p>' + b('book', 'К записям'));
    pop.close();
    extra = v;
    view = 'game';
    mobile = 'work';
    save();
    render(true);
    return;
  }
  if (a === 'tab') {
    mobile = v;
    render(true);
    return;
  }
  if (a === 'apply') return advance(false, n);
  if (a === 'skip') {
    if (confirm('Отложить этот заказ? К нему можно вернуться из записей дневника.')) advance(true);
    return;
  }
  if (a === 'open') {
    pop.close();
    activate(v);
  }
  if (a === 'home' || a === 'map' || a === 'resume' || a === 'season') {
    extra = '';
    view = a === 'home' ? 'home' : a === 'map' ? 'map' : 'game';
    mobile = 'work';
  }
  if (a === 'resume') extra = s.extra || '';
  if (a === 'season') {
    s.extra = '';
    openSeason(n);
    if (pop.open) return;
  }
  if (a === 'finish' && s.stamps.length === 4) {
    s.extra = '';
    s.screen = 'finish';
    s.season = 3;
    s.stage = ids().at(-1);
    view = 'game';
  }
  if (a === 'gift' && !s.gift) {
    s.gift = true;
    anim = db.motion;
    if (anim)
      giftTimer = setTimeout(() => {
        anim = false;
        if ($('.giving')) render();
      }, 1900);
  }
  if (a === 'fast') {
    clearTimeout(giftTimer);
    anim = false;
  }
  if (a === 'layout') s.layout = n;
  if (a === 'hint') record(current()).help = Math.min(5, record(current()).help + 1);
  if (['x', 'lock', 'probe', 'compare', 'undo', 'calc', 'orders'].includes(a)) {
    let t = pop.open && lookup !== null ? s.tests[lookup] : test();
    if (a === 'lock' && t.mode !== n) Object.assign(t, { mode: n, x: 1, compare: false, probes: [] });
    if (a === 'x') {
      t.x = n;
      if (!pop.open) t.compare = false;
    }
    if (a === 'probe' && t.probes.length < 2 && !t.probes.includes(t.x)) t.probes.push(t.x);
    if (a === 'undo') {
      t.probes.pop();
      t.compare = false;
    }
    if (a === 'compare') t.compare = t.probes.length === 2;
    if (a === 'calc') t.calc = n;
    if (a === 'orders' && t.compare) {
      s.screen = 'task';
      mobile = 'work';
    }
    if (pop.open) {
      save();
      return book();
    }
  }
  save();
  render(!small);
  if (small) {
    let target = root.querySelector('[data-act="' + el.dataset.act + '"]');
    if (target && !target.disabled) target.focus({ preventScroll: true });
    if (['hint', 'compare'].includes(a)) $('.task').lastElementChild.scrollIntoView({ block: 'nearest' });
  }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'motion') {
    db.motion = el.checked;
    save();
    render();
    return;
  }
  if (el.dataset.field === undefined) return;
  if (el.tagName === 'SELECT') el.previousElementSibling.textContent = el.selectedOptions[0].textContent;
  const r = record(current()),
    i = el.dataset.field;
  r.draft[i] =
    el.type === 'checkbox'
      ? [...root.querySelectorAll('input[type=checkbox]:checked')].map((c) => +c.value)
      : el.value;
  if (r.mark) {
    r.mark = false;
    root.querySelectorAll('.field').forEach((f) => {
      f.classList.remove('right', 'wrong');
      f.querySelector('small')?.remove();
    });
    $('.mistake')?.remove();
    $('.sketch').innerHTML = sketch(current(), r.help === 5);
    $('.miniTrace')?.remove();
  }
  $('#inputError').textContent = '';
  save();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id !== 'answer') return;
  const t = bank[current()],
    r = record(current());
  if (r.mark) return;
  const err = t.fields.findIndex((f, i) =>
    typeof f.key === 'number' ? !integer(r.draft[i]) : !r.draft[i]?.length,
  );
  if (err >= 0) {
    $('#inputError').textContent = 'Заполни все поля. Для расчётов нужны целые неотрицательные числа.';
    root.querySelector('[data-field="' + err + '"]')?.focus();
    return;
  }
  const ok = evaluate(t, r.draft).every((v) => v === 'ok');
  r.mark = true;
  r.tries.push({ ok, h: r.help, d: structuredClone(r.draft) });
  save();
  render();
  $('.task .success,.task .mistake')?.scrollIntoView({ block: 'nearest' });
});
$('#file').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = '';
  try {
    const parsed = valid(JSON.parse(await f.text()));
    if (
      Object.keys(db.slots).length &&
      !confirm('Заменить все текущие маршруты и настройки данными из файла?')
    )
      return;
    db = parsed;
    s = db.slots[db.last];
    view = 'home';
    extra = '';
    pop.close();
    save();
    render(true);
  } catch {
    alert('Файл не подходит или повреждён. Сохранения не изменились.');
  }
};
Promise.all(
  assets.map(
    (n) =>
      new Promise((resolve, reject) => {
        let i = new Image();
        i.onload = resolve;
        i.onerror = () => reject(n);
        i.src = url(n);
      }),
  ),
)
  .then(() => render())
  .catch((n) => {
    root.textContent = 'Не удалось открыть иллюстрацию ' + n + '. Проверь папку assets и обнови страницу.';
  });
