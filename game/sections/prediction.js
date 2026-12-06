import { shapeNames } from './geometry.js';

const shapeReasons = {
  triangle: 'Три вершины образуют три стороны.',
  quadrilateral: 'У четырёх сторон нет ни одной пары параллельных противоположных сторон.',
  trapezoid: 'Из двух пар противоположных сторон параллельна ровно одна.',
  parallelogram: 'Обе пары противоположных сторон параллельны. Соседние стороны не образуют прямого угла.',
  rectangle: 'Соседние стороны перпендикулярны, а противоположные параллельны.',
  pentagon: 'Пять вершин образуют пять сторон при обходе сечения.',
  hexagon: 'Шесть вершин образуют шесть сторон при обходе сечения.',
};

function compare(actual, selected) {
  const missing = actual.filter(id => !selected.has(id));
  const extra = [...selected].filter(id => !actual.includes(id));
  return { missing, extra, correct: !missing.length && !extra.length };
}

export function checkPrediction(model, section, prediction) {
  const edges = compare(model.edges.filter(edge => section.edgeHits[edge.id].length).map(edge => edge.id), prediction.edges);
  const faces = compare(section.faces.map(face => face.id), prediction.faces);
  const count = Number(prediction.count) === section.polygon.length;
  const shape = prediction.shape === section.shape;
  const details = [];
  for (const id of edges.extra) {
    details.push('Ребро ' + id + ' лежит целиком по одну сторону от плоскости σ. На нём нет общей точки.');
  }
  for (const id of edges.missing) {
    const [point, other] = section.edgeHits[id];
    const vertex = model.edgeById[id].names.find(name => model.vertices[name] === point);
    details.push(other ? 'Оба конца ребра ' + id + ' лежат в σ, поэтому всё ребро принадлежит плоскости.' :
      vertex ? 'Вершина ' + vertex + ' лежит в σ. Она общая для ребра ' + id + ' и плоскости.' :
        'Концы ребра ' + id + ' лежат по разные стороны от σ, поэтому оно пересекает плоскость.');
  }
  for (const id of faces.extra) {
    const touches = model.faceById[id].edges.some(edge => section.edgeHits[edge.id].length);
    details.push('Грань ' + id + (touches ? ' касается σ в одной точке. Стороны сечения на ней нет.' :
      ' целиком лежит по одну сторону от σ. Плоскость её не пересекает.'));
  }
  for (const id of faces.missing) {
    const face = model.faceById[id];
    const crossed = face.edges.filter(edge => section.edgeHits[edge.id].length).map(edge => edge.id);
    details.push('На грани ' + id + ' точки на рёбрах ' + crossed.join(', ') + ' дают отрезок пересечения.');
  }
  if (!count) details.push('Число вершин при обходе границы равно ' + section.polygon.length + '. Совпадающие точки считаются один раз.');
  if (!shape) details.push(shapeNames[section.shape] + '. ' + shapeReasons[section.shape]);
  return { edges, faces, count, shape, details, correct: edges.correct && faces.correct && count && shape };
}
