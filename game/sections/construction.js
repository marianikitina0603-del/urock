import {
  NEAR, dot, samePoint, onPlane, insideFace, onSegment, onLine,
  lineThrough, lineIntersection, parallel, segmentParameter,
} from './geometry.js';

export const edgeRef = edge => 'edge:' + edge;
export const faceRef = face => 'face:' + face;
const pointLabels = ['K', 'L', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'H', 'I', 'J', 'Q', 'R'];
const lowerDigits = '₀₁₂₃₄₅₆₇₈₉';
const subscript = number => String(number).replace(/\d/g, digit => lowerDigits[digit]);
const namesOf = faces => faces.map(face => face.id).join(', ');

export const tools = {
  select: { label: 'Выбрать', icon: '↖', prompt: 'Выберите точку, ребро или грань, чтобы прочитать её обозначение.' },
  segment: { label: 'Отрезок', icon: '╱', prompt: 'Выберите две доказанные точки сечения на одной грани.', inputs: ['point', 'point'] },
  line: { label: 'Прямая', icon: '↗', prompt: 'Выберите две доказанные точки секущей плоскости.', inputs: ['point', 'point'] },
  extend: { label: 'Продлить ребро', icon: '⇢', prompt: 'Выберите ребро, содержащее нужную прямую.', inputs: ['edge'] },
  intersect: { label: 'Пересечение', icon: '⊗', prompt: 'Выберите две прямые, отрезка или ребра. Один из объектов должен лежать в секущей плоскости.', inputs: ['linear', 'linear'] },
  parallel: { label: 'Параллельная', icon: '∥', prompt: 'Выберите прямую секущей плоскости, затем точку, через которую нужно провести параллельную.', inputs: ['linear', 'point'] },
};

export function initialConstruction(given) {
  return { points: given.map(point => ({ ...point, type: 'point', given: true })), lines: [], actions: [] };
}

export function entityAt(model, state, id) {
  if (!id) return null;
  if (id.startsWith('edge:')) {
    const edge = model.edgeById[id.slice(5)];
    return edge && { ...edge, id, label: edge.id, type: 'edge', domain: [edge.a, edge.b], section: false };
  }
  if (id.startsWith('face:')) {
    const face = model.faceById[id.slice(5)];
    return face && { ...face, id, label: face.id, type: 'face' };
  }
  if (id.startsWith('vertex:')) {
    const label = id.slice(7);
    return { type: 'vertex', id, label, p: model.vertices[label] };
  }
  return state.points.find(point => point.id === id) || state.lines.find(line => line.id === id);
}

export function accepts(entity, kind) {
  return Boolean(entity && (kind === 'linear' ? entity.line : entity.type === kind));
}

function failure(message) {
  return { ok: false, message };
}

function done(state, action, entity, info, added = true) {
  const key = entity.type === 'point' ? 'points' : 'lines';
  return {
    ok: true, added, entity, info,
    state: added ? { ...state, [key]: [...state[key], entity], actions: [...state.actions, action] } : state,
  };
}

function sameLine(first, second) {
  return parallel(first.u, second.u) && onLine(first, second.p);
}

function addLine(state, action, line, details, info) {
  const found = state.lines.find(item => {
    if (item.section !== details.section || item.type !== details.type) return false;
    if (item.domain) return details.domain && item.domain.every(p => details.domain.some(q => samePoint(p, q)));
    return sameLine(item.line, line);
  });
  if (found) return done(state, action, found, info, false);
  const id = 'line:' + state.lines.length;
  const symbol = details.type === 'trace' ? 'ℓ' : 'l' + subscript(state.lines.length + 1);
  return done(state, action, { id, line, symbol, ...details }, info);
}

function sectionLineFaces(model, line) {
  return model.faces.filter(face => onPlane(face.plane, line.p) && Math.abs(dot(face.plane.n, line.u)) <= NEAR);
}

export function describe(model, entity) {
  if (!entity) return '';
  if (entity.p) {
    const edges = model.edges.filter(edge => onSegment(entity.p, edge.a, edge.b));
    const faces = model.faces.filter(face => insideFace(face, entity.p));
    const extended = model.faces.filter(face => !faces.includes(face) && onPlane(face.plane, entity.p));
    const parts = [entity.type === 'vertex' ? 'Вершина ' + entity.label : 'Точка ' + entity.label + ' ∈ σ'];
    if (edges.length) parts.push('на рёбрах ' + edges.map(edge => edge.id).join(', '));
    if (faces.length) parts.push('на гранях ' + namesOf(faces));
    if (extended.length) parts.push('в продолжениях плоскостей ' + namesOf(extended));
    return parts.join(' · ') + '.';
  }
  if (entity.type === 'face') return 'Грань ' + entity.label + ' ограничена рёбрами ' + entity.edges.map(edge => edge.id).join(', ') + '.';
  if (entity.type === 'edge') {
    const faces = model.faces.filter(face => face.edges.some(edge => edgeRef(edge.id) === entity.id));
    return 'Ребро ' + entity.label + ' общее для граней ' + namesOf(faces) + '.';
  }
  return entity.label + (entity.section ? ' лежит в секущей плоскости σ.' : ' проходит через концы ребра.');
}

export function perform(model, state, action) {
  const specification = tools[action.tool];
  if (!specification?.inputs || specification.inputs.length !== action.ids?.length) {
    return failure('Сначала выберите инструмент и нужные объекты.');
  }
  const inputs = action.ids.map(id => entityAt(model, state, id));
  if (inputs.some((entity, index) => !accepts(entity, specification.inputs[index]))) {
    return failure(specification.prompt);
  }
  const [a, b] = inputs;
  if (a.id === b?.id) return failure('Выберите два различных объекта.');

  if (action.tool === 'segment' || action.tool === 'line') {
    if (samePoint(a.p, b.p)) return failure('Точки совпадают. Через одну точку нельзя задать единственную прямую.');
    const line = lineThrough(a.p, b.p);
    const label = a.label + b.label;
    if (action.tool === 'segment') {
      const face = model.faces.find(face => insideFace(face, a.p) && insideFace(face, b.p));
      if (!face) return failure('Обе точки должны лежать на одной грани. Проверьте грани или используйте прямую для вспомогательного построения.');
      return addLine(state, action, line, { label, type: 'side', section: true, domain: [a.p, b.p], face: face.id }, {
        what: 'Постройте отрезок ' + label + ' на грани ' + face.id + '.',
        why: 'Точки ' + a.label + ' и ' + b.label + ' принадлежат σ и одной выпуклой грани. Весь отрезок между ними лежит на этой грани.',
        where: label + ' ⊂ σ. Отрезок лежит на грани ' + face.id + '.',
        next: 'У точки на ребре можно перейти на соседнюю грань и продолжить границу сечения.',
        question: 'Какая грань содержит обе отмеченные точки?',
        focus: [faceRef(face.id), a.id, b.id],
      });
    }
    const faces = sectionLineFaces(model, line);
    const isTrace = faces.includes(model.base);
    const face = isTrace ? model.base : faces[0];
    return addLine(state, action, line, { label, type: isTrace ? 'trace' : 'line', section: true, face: face?.id }, {
      what: 'Проведите прямую ' + label + '.',
      why: 'Если две точки принадлежат плоскости, прямая через эти точки целиком принадлежит этой плоскости.',
      where: 'Прямая ' + label + ' лежит в σ' + (face ? ' и в плоскости ' + face.id + '.' : '.'),
      next: isTrace ? 'Этот след можно пересечь с прямыми рёбер основания.' :
        'Ищите пересечение прямой с ребром или с его продолжением.',
      question: 'Какую прямую в секущей плоскости можно провести через отмеченные точки?',
      focus: [...(face ? [faceRef(face.id)] : []), a.id, b.id],
    });
  }

  if (action.tool === 'extend') {
    const faces = model.faces.filter(face => face.edges.some(edge => edgeRef(edge.id) === a.id));
    return addLine(state, action, a.line, { label: 'пр. ' + a.label, type: 'extension', section: false, source: a.id }, {
      what: 'Продлите ребро ' + a.label + ' в обе стороны.',
      why: 'Концы ребра принадлежат двум плоскостям граней. Вся прямая через них принадлежит обеим плоскостям.',
      where: 'Прямая ' + a.label + ' лежит в плоскостях ' + namesOf(faces) + '.',
      next: 'Внешняя точка пересечения помогает установить общую точку плоскостей.',
      question: 'Продолжение какого ребра входит сразу в обе нужные плоскости?',
      focus: [a.id, ...faces.map(face => faceRef(face.id))],
    });
  }

  if (action.tool === 'intersect') {
    const hit = lineIntersection(a.line, b.line);
    if (hit.kind === 'parallel') return failure('Прямые параллельны. Общей точки нет. Возьмите другую прямую в нужной плоскости или используйте параллельный перенос.');
    if (hit.kind === 'coincident') return failure('Прямые совпадают. Они имеют бесконечно много общих точек.');
    if (hit.kind === 'skew') return failure('Прямые скрещиваются. Их изображения могут пересекаться, но в пространстве общей точки нет.');
    for (const entity of inputs) {
      if (entity.domain && !onSegment(hit.p, ...entity.domain)) {
        return failure(entity.type === 'edge'
          ? 'Общая точка лежит за пределами ребра ' + entity.label + '. Сначала постройте продолжение ребра.'
          : 'Общая точка лежит за концом отрезка ' + entity.label + '. Постройте содержащую его прямую.');
      }
    }
    if (!a.section && !b.section) return failure('Для новой точки сечения нужна хотя бы одна прямая с доказанной принадлежностью плоскости σ.');
    const other = a.section ? b : a;
    const cutting = a.section ? a : b;
    const edge = model.edges.find(edge => onSegment(hit.p, edge.a, edge.b));
    const faces = sectionLineFaces(model, other.line);
    const vertex = Object.entries(model.vertices).find(([, p]) => samePoint(p, hit.p))?.[0];
    const known = state.points.find(point => samePoint(point.p, hit.p));
    const index = state.points.filter(point => !point.given && !point.vertex).length;
    const label = known?.label || vertex || pointLabels[index] || 'K' + subscript(index - pointLabels.length + 1);
    const point = known || { id: 'point:' + state.points.length, label, p: hit.p, type: 'point', vertex };
    const info = {
      what: 'Отметьте ' + label + ' в пересечении ' + a.label + ' и ' + b.label + '.',
      why: label + ' лежит на ' + cutting.label + ' ⊂ σ и на ' + other.label +
        (faces.length ? ', которая принадлежит ' + (faces.length > 1 ? 'плоскостям ' : 'плоскости ') + namesOf(faces) : '') + '.',
      where: label + ' ∈ σ' + (faces.length ? ' и принадлежит ' + (faces.length > 1 ? 'плоскостям ' : 'плоскости ') + namesOf(faces) : '') + '.',
      next: edge ? 'Это точка на ребре ' + edge.id + '. Используйте её в одной из соседних граней.' :
        'Точка вне рёбер помогает построить прямую в общей плоскости. В многоугольник сечения она не входит.',
      question: 'Какие две прямые дадут следующую общую точку?',
      focus: [a.id, b.id, ...(edge ? [edgeRef(edge.id)] : faces.map(face => faceRef(face.id)))],
    };
    return done(state, action, point, info, !known);
  }

  if (!a.section) return failure('Выберите направление уже построенной прямой секущей плоскости.');
  if (onLine(a.line, b.p)) return failure('Точка уже лежит на выбранной прямой. Через неё нельзя провести другую прямую в этом направлении.');
  const line = { p: b.p, u: a.line.u };
  const sourceFaces = sectionLineFaces(model, a.line);
  const targetFaces = sectionLineFaces(model, line);
  const opposite = targetFaces.find(face => sourceFaces.some(source =>
    source !== face && parallel(source.plane.n, face.plane.n)));
  const sourceFace = opposite && sourceFaces.find(face => parallel(face.plane.n, opposite.plane.n) && face !== opposite);
  const face = opposite || targetFaces[0];
  const label = 'через ' + b.label + ' ∥ ' + a.label;
  return addLine(state, action, line, { label, type: face === model.base ? 'trace' : 'line', section: true, face: face?.id }, {
    what: 'Через ' + b.label + ' проведите прямую, параллельную ' + a.label + '.',
    why: opposite
      ? 'Плоскость σ пересекает параллельные плоскости ' + sourceFace.id + ' и ' + opposite.id + ' по параллельным прямым.'
      : 'Прямая через точку σ, параллельная прямой в σ, целиком принадлежит σ.',
    where: 'Новая прямая лежит в σ' + (face ? ' и в плоскости ' + face.id : '') + '.',
    next: 'Пересеките новую прямую с нужным ребром, чтобы найти ещё одну точку сечения.',
    question: opposite ? 'С чем параллельна плоскость выделенной грани?' : 'Как перенести направление прямой в новую точку?',
    focus: [a.id, b.id, ...[sourceFace, face].filter(Boolean).map(item => faceRef(item.id))],
  });
}

export function containsSide(state, side) {
  const spans = state.lines.filter(line => line.type === 'side' && line.domain.every(p => onSegment(p, side.a, side.b)))
    .map(line => line.domain.map(p => segmentParameter(p, side.a, side.b)).sort((a, b) => a - b))
    .sort((a, b) => a[0] - b[0]);
  let end = 0;
  for (const [left, right] of spans) {
    if (left > end + NEAR) break;
    end = Math.max(end, right);
  }
  return end >= 1 - NEAR;
}

export function isComplete(state, section) {
  return Boolean(section.sides?.length && section.sides.every(side => containsSide(state, side)));
}

export function restoreConstruction(model, given, actions) {
  let state = initialConstruction(given);
  for (const action of Array.isArray(actions) ? actions.slice(0, 100) : []) {
    if (!action || typeof action.tool !== 'string' || !Array.isArray(action.ids) ||
      action.ids.some(id => typeof id !== 'string')) break;
    const result = perform(model, state, action);
    if (!result.ok || !result.added) break;
    state = result.state;
  }
  return state;
}

export function relatedHighlights(model, state, ids) {
  const result = new Set(ids);
  for (const id of ids) {
    const entity = entityAt(model, state, id);
    if (!entity) continue;
    if (entity.source) result.add(entity.source);
    if (entity.type === 'point') {
      for (const [name, p] of Object.entries(model.vertices)) {
        if (samePoint(entity.p, p)) result.add('vertex:' + name);
      }
    }
  }
  return result;
}

