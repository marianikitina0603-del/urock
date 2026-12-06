import { models, givenPoints, sectionOf, planeIntersection, dot, sub, linePoint } from './geometry.js';
import { initialConstruction } from './construction.js';

const cube = models.cube;
const question = (text, answers, correct, reason) => ({ text, answers, correct, reason });

export const introSteps = [
  {
    title: 'Три точки на рёбрах',
    text: 'Найдите синие точки M, N и P. Поверните куб мышью или пальцем и проследите, на каких рёбрах они закреплены.',
    layer: 1,
    question: question('Лежат ли отмеченные точки на одной прямой?',
      ['Да', 'Нет'], 1, 'M и N лежат на одной боковой грани. Прямая MN лежит в плоскости этой грани, а P находится вне неё.'),
  },
  {
    title: 'Плоскость через M, N и P',
    text: 'Три точки, которые не лежат на одной прямой, задают одну плоскость σ. Посмотрите, как она проходит сквозь куб.',
    layer: 2,
    question: question('Где заканчивается плоскость σ?',
      ['На гранях куба', 'Она бесконечна'], 1, 'Голубой участок изображает часть плоскости. Сама плоскость продолжается за его краями.'),
  },
  {
    title: 'Где плоскость выходит из куба',
    text: 'Зелёный пунктир показывает отрезки, по которым плоскость пересекает грани куба. Найдите ещё одну точку на ребре.',
    layer: 3,
    question: question('Кроме AA₁, BB₁ и CC₁, на каком ребре лежит вершина сечения?',
      ['На AB', 'На DD₁'], 1, 'Концы ребра DD₁ находятся по разные стороны от σ. У этого ребра и плоскости ровно одна общая точка.'),
  },
  {
    title: 'Многоугольник сечения',
    text: 'Вся закрашенная зелёная область принадлежит одновременно плоскости и кубу. Поверните модель и сравните её со школьным чертежом.',
    layer: 4,
    question: question('Что меняется при повороте модели?',
      ['Вид сечения на экране', 'Стороны и углы самого сечения'], 0,
      'Многогранник и плоскость поворачиваются вместе. Длины сторон и углы сечения сохраняются.'),
  },
];

function cubeSection(specs) {
  const given = givenPoints(cube, specs);
  return { model: cube, section: sectionOf(cube, given), state: initialConstruction(given) };
}

export const introScene = cubeSection([['AA₁', .35], ['BB₁', .55], ['CC₁', .68]]);

const lateralSpecs = heights => heights.map((height, index) => [['AA₁', 'BB₁', 'CC₁'][index], height]);
const traceDefinitions = [
  ['inside', 'Через основание', [.25, .75, .25],
    'Прямая ℓ пересекает грань ABCD по отрезку. Этот отрезок является стороной сечения, а след продолжается в обе стороны.'],
  ['outside', 'Вне основания', [.20, .20, .75],
    'У σ и α есть общая прямая ℓ. Она проходит за пределами грани ABCD, поэтому на основании стороны сечения нет.'],
  ['parallel', 'Плоскости параллельны', [.55, .55, .55],
    'Три точки лежат на одинаковой положительной высоте над основанием. Плоскость σ параллельна α, поэтому общей прямой нет.'],
];

export const traceCases = traceDefinitions.map(([id, title, heights, result]) => {
  const scene = cubeSection(lateralSpecs(heights));
  const intersection = planeIntersection(scene.section.plane, cube.base.plane);
  const baseSide = scene.section.sides.find(side => side.faces.includes(cube.base));
  const anchor = intersection.kind === 'line'
    ? linePoint(intersection, dot(sub(cube.center, intersection.p), intersection.u))
    : null;
  return { id, title, result, ...scene, intersection, baseSide, anchor };
});

export const traceIntro = [
  { title: 'Основание куба', text: 'Грань ABCD ограничена четырьмя рёбрами. Она лежит в плоскости основания α.' },
  { title: 'Две плоскости', text: 'Продлите основание мысленно во все стороны. Оранжевый участок изображает α, голубой — секущую плоскость σ. Обе плоскости бесконечны.' },
  { title: 'Есть ли общий след?' },
];
