import { models, givenPoints, sectionOf } from './geometry.js';
import { initialConstruction, tools } from './construction.js';
import { solutionPlan } from './solutions.js';

export const levels = [
  'Визуализация', 'Простые сечения', 'Параллельность', 'Метод следов', 'Комбинированные',
];

// Each pair gives an oriented edge and the fraction measured from its first vertex.
// The order M, N, P is part of the task. IDs stay stable in share links and saved work.
const records = [
  ['cube', 'Косой разрез куба', [['B₁C₁', .59], ['AB', .26], ['C₁D₁', .52]]],
  ['prism', 'Три боковых ребра', [['AA₁', .69], ['CC₁', .4], ['BB₁', .63]]],
  ['tetra', 'Угол у вершины A', [['CA', .59], ['AB', .26], ['AD', .52]]],
  ['pyramid', 'Наклон к основанию', [['DA', .44], ['BC', .41], ['SD', .38]]],
  ['box', 'От основания к верхней грани', [['D₁A₁', .74], ['A₁B₁', .68], ['DA', .67]]],
  ['cube', 'Срез вершины C', [['CC₁', .59], ['CD', .52], ['BC', .58]]],
  ['box', 'Разрез на одной высоте', [['AA₁', .45], ['BB₁', .45], ['DD₁', .45]]],
  ['pyramid', 'Плоскость у ребра SB', [['AB', .49], ['SB', .73], ['BC', .46]]],
  ['prism', 'Плоскость через два основания', [['B₁C₁', .59], ['AB', .26], ['C₁A₁', .52]]],

  ['cube', 'Замкните сечение у B', [['AB', .72], ['BB₁', .52], ['BC', .34]]],
  ['tetra', 'Переход через боковое ребро', [['AD', .57], ['BD', .66], ['CD', .29]]],
  ['pyramid', 'Сторона на основании', [['AB', .69], ['SA', .5], ['DA', .67]]],
  ['prism', 'Три соседние грани', [['AA₁', .52], ['C₁A₁', .72], ['A₁B₁', .69]]],
  ['tetra', 'От основания к вершине D', [['CA', .45], ['BC', .45], ['CD', .28]]],
  ['pyramid', 'Две стороны у вершины C', [['CD', .5], ['BC', .55], ['SC', .4]]],
  ['box', 'Общая вершина A₁', [['AA₁', .81], ['D₁A₁', .59], ['A₁B₁', .52]]],
  ['prism', 'Сторона на верхнем основании', [['CC₁', .54], ['C₁A₁', .4], ['B₁C₁', .37]]],
  ['tetra', 'Целое ребро в сечении', [['AB', 0], ['AB', 1], ['CD', .46]]],

  ['cube', 'Плоскость параллельна основанию', [['AA₁', .55], ['BB₁', .55], ['CC₁', .55]], 'parallelExample'],
  ['cube', 'Направление верхней стороны', [['D₁A₁', .62], ['DA', .25], ['B₁C₁', .42]]],
  ['box', 'Через противоположные рёбра', [['BC', .57], ['B₁C₁', .6], ['DA', .48]]],
  ['prism', 'Перенос стороны на второе основание', [['A₁B₁', .39], ['AB', .49], ['CA', .31]]],
  ['prism', 'Параллельные стороны в основаниях', [['CA', .42], ['A₁B₁', .44], ['C₁A₁', .42]]],
  ['cube', 'Направление на задней грани', [['CC₁', .55], ['DD₁', .44], ['BB₁', .39]]],
  ['box', 'От верхней грани к нижней', [['DA', .27], ['C₁D₁', .41], ['BC', .73]]],
  ['cube', 'Прямая через нижнюю точку', [['BC', .5], ['AA₁', .4], ['BB₁', .53]]],
  ['prism', 'Направление в верхнем основании', [['C₁A₁', .62], ['CA', .25], ['B₁C₁', .42]]],

  ['cube', 'Две внешние точки следа', [['BB₁', .66], ['CC₁', .3], ['AA₁', .31]], 'crosses'],
  ['cube', 'След целиком вне основания', [['AA₁', .69], ['DD₁', .4], ['CC₁', .63]], 'outside'],
  ['prism', 'Продолжение стороны основания призмы', [['B₁C₁', .33], ['CC₁', .73], ['AA₁', .48]], 'outside'],
  ['pyramid', 'След пересекает основание пирамиды', [['SC', .48], ['SB', .74], ['SD', .6]], 'crosses'],
  ['pyramid', 'Точка на продолжении основания', [['SA', .57], ['SB', .66], ['SD', .29]], 'outside'],
  ['box', 'След у противоположной грани', [['DD₁', .75], ['AA₁', .53], ['BB₁', .26]], 'outside'],
  ['prism', 'След через боковые плоскости', [['C₁A₁', .51], ['BB₁', .6], ['AA₁', .37]], 'outside'],
  ['pyramid', 'По следу к новому ребру', [['SB', .74], ['SD', .71], ['SA', .44]], 'crosses'],
  ['cube', 'Перенос с внешней точки', [['CC₁', .32], ['B₁C₁', .71], ['DD₁', .58]], 'outside'],

  ['cube', 'Обход шести граней', [['BC', .48], ['BB₁', .7], ['DD₁', .44]]],
  ['box', 'Два перехода между параллельными гранями', [['DD₁', .41], ['DA', .5], ['BB₁', .3]]],
  ['prism', 'Переходы между основаниями', [['AA₁', .27], ['A₁B₁', .51], ['CA', .48]]],
  ['tetra', 'Два входа в плоскость грани', [['BD', .27], ['CA', .51], ['BC', .48]]],
  ['pyramid', 'Перенос через плоскость боковой грани', [['SA', .39], ['BC', .63], ['SD', .72]]],
  ['box', 'Внешний след и верхняя грань', [['CC₁', .7], ['BB₁', .3], ['AA₁', .68]], 'outside'],
  ['cube', 'С противоположного края', [['CC₁', .51], ['CD', .42], ['AA₁', .64]]],
  ['pyramid', 'След и переход через боковые рёбра', [['SB', .36], ['SA', .46], ['SC', .67]], 'crosses'],
  ['prism', 'От продолжения к видимой грани', [['C₁A₁', .39], ['BC', .63], ['CC₁', .72]]],
];

export const tasks = records.map(([modelId, title, specs, method], index) => {
  const level = Math.floor(index / 9) + 1;
  const id = String(index + 1).padStart(2, '0');
  const options = {
    connectFirst: level === 2,
    preferParallel: level === 3 || level === 5,
    ...(method === 'parallelExample' ? { parallelExample: true } : method ? { trace: method } : {}),
  };
  return { id, modelId, title, specs, level, options };
});

export const taskById = Object.fromEntries(tasks.map(task => [task.id, task]));
const loaded = new Map();

export function tasksForMode(mode) {
  if (mode === 'trace') return tasks.filter(task => task.options.trace || task.options.parallelExample);
  if (mode === 'basics') return tasks.filter(task => task.level === 2 || task.level === 3 || task.id === '40');
  return tasks;
}

export function loadTask(id) {
  if (!Object.hasOwn(taskById, id)) return null;
  if (!loaded.has(id)) {
    const task = taskById[id];
    const model = models[task.modelId];
    const given = givenPoints(model, task.specs);
    const section = sectionOf(model, given);
    const initial = initialConstruction(given);
    const plan = solutionPlan(model, section, initial, { ...task.options, requireTrace: Boolean(task.options.trace) });
    loaded.set(id, {
      ...task, model, given, section, plan,
      admissibleTools: Object.keys(tools).filter(tool => tool !== 'select'),
      hints: plan?.operations.map(item => item.info.question) || [],
      explanations: plan?.steps || [],
    });
  }
  return loaded.get(id);
}
