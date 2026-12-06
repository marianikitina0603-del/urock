import {
  angle, q, parseAngle, compareAngles, coefficient, onCircle, formatAngle, fullTurns, readValue,
  interval, formatInterval, solveTrig, series, rootsIn, mapFamilies, formatFamilies,
  transformInterval, formatSet, trig,
} from './math.mjs';

export const MODULES = [
  {title: 'Углы и обороты', topics: ['Отметьте угол от точки (1; 0). Положительное направление идёт против часовой стрелки, отрицательное — по часовой.',
    '180° = π. Каждые 360° = 2π возвращают точку на прежнее место.',
    'Числовая прямая различает углы, у которых совпадают точки на окружности. Соседние такие углы отличаются на 2π.']},
  {title: 'Табличные значения', topics: ['Координаты точки P на единичной окружности имеют вид (cos x; sin x). Горизонтальная проекция даёт косинус, вертикальная — синус.',
    'tg x = sin x / cos x, поэтому тангенс не определён при cos x = 0. Для ctg x = cos x / sin x исключаются точки с sin x = 0.',
    'Проверьте симметричные точки и знаки по четвертям. В задаче выбираются все различные точки за один оборот.']},
  {title: 'Простейшие уравнения', topics: ['Приравняйте нужную координату или отношение координат заданному числу. Найдите все подходящие точки.',
    'Обычная серия для одной точки повторяется через 2π. Для tg и ctg противоположные точки дают одно отношение, поэтому шаг равен π.',
    'У sin x = 0 и cos x = 0 две противоположные точки, поэтому их тоже можно объединить в серию с шагом π. Синус и косинус лежат от −1 до 1.']},
  {title: 'Промежутки', topics: ['Начните на левой границе числовой прямой и двигайтесь в сторону возрастания. Закрашенная граница входит в промежуток, пустая исключается.',
    'На окружности рост угла всегда соответствует движению против часовой стрелки, в том числе при отрицательных значениях.',
    'Если участок пересекает отметку, кратную 2π, движение продолжается на следующей дорожке. При длине ровно 2π концы видны в одной точке.']},
  {title: 'Отбор корней', topics: ['Прочитайте серии корней и поставьте границы промежутка. Просматривайте углы слева направо, учитывая соседние обороты.',
    'На одной точке окружности способны накопиться разные корни. На числовой прямой им соответствуют разные отметки.',
    'Для каждого конца проверьте скобку. Запишите корни по возрастанию и укажите каждый один раз.']},
  {title: 'Сложный аргумент', topics: ['При t = kx + b окружность относится к углу t. Каждую границу x сначала преобразуйте по этой формуле.',
    'При k < 0 порядок меняется. Переносите открытую или закрытую границу вместе с её значением.',
    'Отберите значения t, затем для каждого вычислите x = (t − b)/k и расставьте ответы по возрастанию x.']},
  {title: 'Задания ЕГЭ №13', topics: ['В части а) найдите все серии. Перед преобразованиями выпишите ограничения области определения, если они есть.',
    'Если произведение равно нулю, рассмотрите каждый множитель. Деление на множитель, который способен обратиться в ноль, теряет корни.',
    'В части б) отберите числа из всех допустимых серий. При совпадении серий или отдельных корней запишите каждый угол один раз.']},
];

export const errors = {
  direction: 'Направление вращения', quadrant: 'Четверть или положение на окружности',
  turn: 'Оборот', value: 'Значение функции или знак', missingSeries: 'Потерянная серия',
  missing: 'Пропущенный корень или точка', extra: 'Лишний корень или точка',
  boundary: 'Включение границы', duplicate: 'Повтор корня', transform: 'Преобразование промежутка',
  domain: 'Область определения', order: 'Порядок записи', bounds: 'Границы промежутка',
};

const A = parseAngle;
const I = (l, r, brackets = '[]') => interval(A(l), A(r), brackets[0] === '[', brackets[1] === ']');
const revolution = I('0', '2π', '[)');
const F = (base, n, d = 1) => series(A(base), q(n, d));
const directionOptions = ['Против часовой стрелки', 'По часовой стрелке', 'Точка не вращается'];
const quadrantOptions = ['I', 'II', 'III', 'IV', 'На оси'];
const quadrant = a => {
  const phase = coefficient(onCircle(a));
  return Number.isInteger(phase * 2) ? 'На оси' : quadrantOptions[Math.floor(phase * 2)];
};

function task(module, prompt, answer, explanation, hints, diagnoses, data = {}) {
  const list = BANK[module];
  list.push({id: (module + 1) + '.' + (list.length + 1), module, prompt, answer, explanation, hints, diagnoses, ...data});
}

export const BANK = MODULES.map(() => []);

for (const [source, kind, given] of [
  ['π/6', 'place'], ['−π/3', 'place'], ['5π/4', 'quadrant'], ['−π/2', 'direction'],
  ['3π/4', 'place', '135°'], ['7π/3', 'place'], ['−11π/6', 'place'], ['−7π/3', 'quadrant'],
  ['13π/2', 'turns'], ['−17π/6', 'turns'], ['25π/6', 'locate'], ['−13π/4', 'locate'],
  ['−11π/6', 'coincident', 'π/6'], ['19π/3', 'coincident', 'π/3'], ['−19π/4', 'locate'],
]) {
  const target = A(source), phase = onCircle(target), turns = fullTurns(target);
  const direction = directionOptions[coefficient(target) < 0 ? 1 : 0];
  const bandIndex = Math.floor(coefficient(target) / 2);
  const bandText = formatInterval(I(formatAngle(angle(2 * bandIndex)), formatAngle(angle(2 * bandIndex + 2)), '[)'));
  const prompt = {
    place: 'Отметьте угол ' + (given || source) + '.',
    quadrant: 'В какой четверти находится точка угла ' + source + '?',
    direction: 'В каком направлении нужно двигаться от 0, чтобы получить ' + source + '?',
    turns: 'Сколько полных оборотов от 0 содержит угол ' + source + '?',
    locate: 'На окружности показана точка ' + formatAngle(phase) + '. Какой угол из ' + bandText + ' ей соответствует?',
    coincident: 'Введите отличный от ' + given + ' угол из ' + bandText + ' с той же точкой на окружности.',
  }[kind];
  const answer = {quadrant: quadrant(target), direction, turns: String(turns)}[kind] ?? [target];
  const explanation = {
    quadrant: 'Точка совпадает с точкой угла ' + formatAngle(phase) + '. Её четверть — ' + answer + '.',
    direction: 'Знак угла отрицательный. Движение идёт по часовой стрелке.',
    turns: 'В абсолютном значении угла укладывается ' + turns + ' целых отрезка длиной 2π. Остаток не образует полного оборота.',
  }[kind] ?? 'Угол ' + source + ' соответствует точке ' + formatAngle(phase) + ' за один оборот. Чтобы получить его действительное значение, учтите сдвиг на целое число оборотов.';
  task(0, prompt, answer, explanation, [
    'Как знак угла связан с направлением движения от точки (1; 0)?',
    'Сопоставьте курсор на окружности с его отметкой на числовой прямой.',
    'Отделите целые обороты длиной 2π от оставшегося угла.',
    explanation,
  ], ['direction', 'quadrant', 'turn'], {kind: typeof answer === 'string' ? 'choice' : 'angles',
    choices: {quadrant: quadrantOptions, direction: directionOptions, turns: ['0', '1', '2', '3', '4']}[kind],
    choiceError: {quadrant: 'quadrant', direction: 'direction', turns: 'turn'}[kind], target,
    anchor: kind === 'locate' ? phase : undefined, lessonKind: kind});
}

for (const [fn, source, answer, choices] of [
  ['cos', '0', '1', ['0', '1', '−1']],
  ['sin', 'π/6', '1/2', ['1/2', '√2/2', '√3/2']],
  ['cos', '3π/4', '−√2/2', ['−√2/2', '√2/2', '−1/2']],
  ['sin', '7π/6', 'отрицательный', ['положительный', 'отрицательный', 'ноль']],
  ['tg', '5π/6', 'отрицательный', ['положительный', 'отрицательный', 'ноль']],
  ['tg', 'π/2', 'не определён', ['0', '1', 'не определён']],
  ['ctg', 'π', 'не определён', ['0', '−1', 'не определён']],
]) {
  const isSign = choices.includes('отрицательный');
  const formula = {sin: 'Вертикальная координата равна sin x.', cos: 'Горизонтальная координата равна cos x.',
    tg: 'Тангенс равен отношению y/x. При x = 0 он не определён.',
    ctg: 'Котангенс равен отношению x/y. При y = 0 он не определён.'}[fn];
  task(1, isSign ? 'Определите знак ' + fn + '(' + source + ').' : 'Найдите ' + fn + '(' + source + ').',
    answer, formula + ' Ответ — ' + answer + '.', ['Какая проекция или дробь нужна?',
      'Проследите проекции точки на оси.', formula, formula + ' Используйте точку угла ' + source + '.'],
    ['value', 'domain'], {kind: 'choice', choices, fn, anchor: A(source),
      choiceError: answer === 'не определён' ? 'domain' : 'value', lessonKind: 'value'});
}

const lineDescription = {sin: 'Горизонтальная прямая y = a', cos: 'Вертикальная прямая x = a',
  tg: 'Прямая y = ax', ctg: 'Прямая x = ay'};
for (const [fn, value] of [
  ['sin', '1/2'], ['cos', '√3/2'], ['sin', '−√2/2'], ['cos', '−1/2'],
  ['tg', '1'], ['ctg', '−√3'], ['tg', '−√3'], ['ctg', '0'],
]) {
  const families = solveTrig(fn, value), answer = rootsIn(families, revolution);
  const explanation = lineDescription[fn] + ' пересекает окружность в подходящих точках. Отметки на [0; 2π) — ' + formatSet(answer) + '.';
  task(1, 'Отметьте все точки, для которых ' + fn + ' x = ' + value + '.', answer, explanation,
    ['Как это условие связано с координатами точки?',
      'Сравните знаки координат в четвертях.',
      'Рассмотрите все точки пересечения прямой с окружностью.', explanation],
    ['extra', 'missing', 'duplicate', 'domain'], {kind: 'points', fn, value, families});
}

for (const [fn, value] of [
  ['sin', '0'], ['cos', '1'], ['sin', '−1'], ['cos', '0'], ['tg', '0'], ['ctg', '0'],
  ['cos', '−1'], ['sin', '1/2'], ['cos', '−√2/2'], ['tg', '−1'], ['ctg', '√3'],
  ['sin', '2'], ['cos', '−3/2'], ['sin', '1/3'], ['ctg', '2'],
]) {
  const families = solveTrig(fn, value);
  const explanation = (families.length
    ? lineDescription[fn] + ' определяет точки. '
    : 'Синус и косинус принимают значения только от −1 до 1. ') + formatFamilies(families) + '.';
  task(2, 'Решите уравнение ' + fn + ' x = ' + value + '.', families, explanation,
    ['Какие точки удовлетворяют уравнению на одном обороте?',
      'Проверьте координаты на осях и симметрию точек.',
      families.length ? 'Выберите представителя каждой серии и шаг, при котором решение повторяется.' : 'Сравните правую часть с диапазоном функции.',
      explanation],
    ['missingSeries', 'extra', 'domain'], {kind: 'series', fn, value, families});
}

for (const [l, r, brackets = '[]'] of [
  ['π/6', 'π/3'], ['π/6', 'π/2', '[)'], ['π/4', '5π/6', '(]'], ['π/3', '4π/3', '()'],
  ['−11π/6', '−3π/2'], ['−3π/4', '−π/6', '(]'], ['−π/3', 'π/3', '()'], ['−π/2', 'π', '[)'],
  ['7π/4', '9π/4'], ['3π/2', '7π/3', '(]'], ['0', '2π', '()'], ['−π/2', '3π/2', '[)'],
  ['π/2', '5π/2'], ['0', '5π/2', '(]'], ['−5π/2', '9π/4', '()'],
]) {
  const span = I(l, r, brackets);
  const explanation = 'Начните в ' + l + ' и двигайтесь по возрастанию до ' + r +
    '. Скобки в ' + formatInterval(span) + ' задают включение концов. При переходе через отметку, кратную 2π, дуга продолжается на следующей дорожке.';
  task(3, 'Постройте промежуток ' + formatInterval(span) + '.', span, explanation,
    ['Какой конец расположен левее на числовой прямой?', 'Сверьте углы границ по числовой прямой.',
      'Поставьте обе границы, выберите их включение и постройте дугу.', explanation],
    ['bounds', 'boundary', 'direction', 'turn'], {kind: 'interval', span});
}

function selection(module, equation, families, span, options = {}) {
  const {given = false, work, allowed, excluded, domainText, fn, value, transform} = options;
  const answer = rootsIn(families, span, allowed);
  const workingSpan = transform && transformInterval(span, transform.k, transform.b);
  const explanation = [
    work || formatFamilies(families) + '.',
    transform ? 'Промежуток для t — ' + formatInterval(workingSpan) +
      (transform.k[0] < 0 ? '. Порядок концов меняется вместе с их скобками.' : '.') : '',
    'После отбора на ' + formatInterval(span) + ' получаем ' + formatSet(answer) + '.',
  ].filter(Boolean).join(' ');
  task(module, equation, answer, explanation, [
    transform ? 'Какие значения принимает t на концах промежутка для x?' : (given ? 'Как переходят от одной точки серии к следующей?' : 'Какие серии получаются из уравнения?'),
    transform ? 'Сравните направление изменения x и t на двух прямых.' : 'Сверьте левую и правую границы по числовой прямой.',
    transform ? 'Отберите t на новом промежутке и вернитесь к x по формуле x = (t − b)/k.' :
      'Переберите представителей всех серий между границами и проверьте скобки.',
    explanation,
  ], ['turn', 'boundary', 'missingSeries', 'missing', 'extra', 'duplicate', 'order', ...(transform ? ['transform'] : []),
    ...(allowed ? ['domain'] : [])], {kind: 'selection', equation, families, span, given, work, allowed, excluded, domainText,
    fn, value, transform, workingSpan});
}

for (const [fn, value, l, r, brackets, given = true] of [
  ['sin', '−1', '3π/2', '3π', '[]'], ['cos', '−1/2', '−2π', '2π', '[]'],
  ['sin', '0', '0', '2π', '[]'], ['sin', '0', '0', '2π', '()'],
  ['tg', '1', '−π', 'π', '[]'], ['cos', '1', '−π/2', 'π/2', '()'],
  ['sin', '1', '0', 'π/3', '[]'], ['cos', '0', '−3π/2', 'π/2', '(]'],
  ['sin', '1/2', 'π/6', '5π/6', '[)'], ['tg', '0', '−4π', '3π', '(]'],
  ['ctg', '0', '−3π/2', '5π/2', '()'], ['cos', '−1', '−5π', '3π', '[]'],
  ['sin', '0', '−3π', '3π', '[)', false], ['cos', '√2/2', '−π', 'π', '()', false],
  ['tg', '−√3', '−π/3', '8π/3', '()', false], ['ctg', '1', '−2π', 'π', '(]', false],
  ['sin', '−√3/2', '−4π/3', '4π/3', '[]', false], ['cos', '2', '−2π', '3π', '[]', false],
  ['sin', '1/3', '0', '3π', '[)', false], ['cos', '−2/3', '−3π', '2π', '(]', false],
]) {
  selection(4, fn + ' x = ' + value, solveTrig(fn, value), I(l, r, brackets), {fn, value, given});
}

for (const [fn, value, k, shift, label, l, r, brackets] of [
  ['sin', '0', q(2), '0', '2x', '−π', 'π', '[]'],
  ['cos', '1', q(3), '0', '3x', '0', '2π', '[)'],
  ['tg', '1', q(1, 2), '0', 'x/2', '−2π', '2π', '[]'],
  ['sin', '1/2', q(1), 'π/6', 'x + π/6', '−π/2', 'π', '(]'],
  ['cos', '1/2', q(2), '−π/3', '2x − π/3', '−π/2', 'π', '[)'],
  ['sin', '1', q(2), '−π/3', '2x − π/3', '0', '2π', '[]'],
  ['sin', '1/2', q(-1), 'π/6', 'π/6 − x', '−2π/3', 'π', '[)'],
  ['cos', '−1', q(-2), 'π/3', 'π/3 − 2x', '−4π/3', '2π/3', '(]'],
  ['tg', '−1', q(-3, 2), 'π/4', 'π/4 − 3x/2', '−π', 'π', '[)'],
  ['cos', '2/3', q(-2), 'π/3', 'π/3 − 2x', '−π', 'π', '(]'],
]) {
  const b = A(shift).p, tFamilies = solveTrig(fn, value);
  selection(5, fn + '(' + label + ') = ' + value, mapFamilies(tFamilies, k, b), I(l, r, brackets),
    {fn, value, transform: {k, b, label, tFamilies}, work: 'Для t = ' + label + ': ' + formatFamilies(tFamilies) + '.'});
}

const close = (a, b) => Math.abs(a - b) < 1e-10;
const cosZeros = [F('π/2', 1)], sinZeros = [F('0', 1)];
const noCosZero = x => Math.abs(Math.cos(Math.PI * coefficient(x))) > 1e-12;
const noSinZero = x => Math.abs(Math.sin(Math.PI * coefficient(x))) > 1e-12;

for (const {equation, families, span, work, evaluate, allowed, excluded, domainText} of [
  {equation: 'sin x · (2cos x − 1) = 0', families: [F('0', 1), F('π/3', 2), F('−π/3', 2)],
    span: I('−π', '2π', '(]'), work: 'Рассмотрите оба множителя. Получаются sin x = 0 и cos x = 1/2.',
    evaluate: x => trig('sin', x) * (2 * trig('cos', x) - 1)},
  {equation: '2sin²x − 3sin x + 1 = 0', families: [F('π/2', 2), F('π/6', 2), F('5π/6', 2)],
    span: I('−π/2', '5π/2'), work: 'При y = sin x получаем (2y − 1)(y − 1) = 0. Обе ветви допустимы.',
    evaluate: x => 2 * trig('sin', x) ** 2 - 3 * trig('sin', x) + 1},
  {equation: 'cos 2x + cos x = 0', families: [F('π', 2), F('π/3', 2), F('−π/3', 2)],
    span: I('−2π', 'π', '[)'), work: 'Подставьте cos 2x = 2cos²x − 1. При y = cos x получаем (2y − 1)(y + 1) = 0.',
    evaluate: x => trig('cos', 2 * x) + trig('cos', x)},
  {equation: 'sin 2x − sin(−x) + 2cos(−x) + 1 = 0', families: [F('3π/2', 2), F('2π/3', 2), F('−2π/3', 2)],
    span: I('3π/2', '3π'), work: 'Учтите нечётность синуса и чётность косинуса. После формулы двойного угла выражение раскладывается на (sin x + 1)(2cos x + 1).',
    evaluate: x => trig('sin', 2 * x) - trig('sin', -x) + 2 * trig('cos', -x) + 1},
  {equation: '(sin 2x − sin x) / cos x = 0', families: [F('0', 1), F('π/3', 2), F('−π/3', 2)],
    span: I('−2π', 'π', '(]'), work: 'Сначала cos x ≠ 0. Числитель равен sin x(2cos x − 1). Все корни обоих множителей удовлетворяют ОДЗ.',
    evaluate: x => (trig('sin', 2 * x) - trig('sin', x)) / trig('cos', x), allowed: noCosZero, excluded: cosZeros, domainText: 'cos x ≠ 0'},
  {equation: 'cos²x + sin x = 1', families: [F('0', 1), F('π/2', 2)],
    span: I('−3π/2', '3π/2', '[]'), work: 'Замените cos²x на 1 − sin²x. После переноса получаем sin x(1 − sin x) = 0.',
    evaluate: x => trig('cos', x) ** 2 + trig('sin', x) - 1},
  {equation: '(cos 2x − 1) / sin x = 0', families: [],
    span: I('−2π', '2π'), work: 'ОДЗ требует sin x ≠ 0. Числитель равен −2sin²x, поэтому все его нули исключаются.',
    evaluate: x => (trig('cos', 2 * x) - 1) / trig('sin', x), allowed: noSinZero, excluded: sinZeros, domainText: 'sin x ≠ 0'},
  {equation: 'sin 2x · (cos x − 1) = 0', families: [F('0', 1, 2)],
    span: I('−2π', '5π/2', '[)'), work: 'Из sin 2x = 0 получаем x = πn/2. Углы x = 2πn из второго множителя уже входят в эту серию.',
    evaluate: x => trig('sin', 2 * x) * (trig('cos', x) - 1)},
  {equation: '2cos²x − cos x = sin²x + 1', families: [F('0', 2), ...solveTrig('cos', '−2/3')],
    span: I('−π', '2π', '[]'), work: 'Подставьте sin²x = 1 − cos²x. При y = cos x получается (3y + 2)(y − 1) = 0. Значение −2/3 даёт нетабличные корни.',
    evaluate: x => 2 * trig('cos', x) ** 2 - trig('cos', x) - trig('sin', x) ** 2 - 1},
  {equation: '(tg x − 1)(2sin²x − 1) = 0', families: [F('π/4', 1, 2)],
    span: I('−π', '9π/4', '(]'), work: 'ОДЗ требует cos x ≠ 0. Второй множитель даёт x = π/4 + πn/2 и включает все корни tg x = 1. Эти углы удовлетворяют ОДЗ.',
    evaluate: x => (trig('tg', x) - 1) * (2 * trig('sin', x) ** 2 - 1), allowed: noCosZero, excluded: cosZeros, domainText: 'cos x ≠ 0'},
]) {
  selection(6, equation, families, span, {work: work + ' ' + formatFamilies(families) + '.', allowed, excluded, domainText});
  BANK[6].at(-1).evaluate = evaluate;
}
