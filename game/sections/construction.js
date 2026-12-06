import {
  NEAR, dot, samePoint, onPlane, insideFace, onSegment, onLine, signed, edgeIntersection,
  lineThrough, lineIntersection, planeThrough, planeIntersection, parallel, segmentParameter,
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
  extend: { label: 'Продлить ребро', icon: '⇢', prompt: 'Выберите ребро, через концы которого проходит нужная прямая.', inputs: ['edge'] },
  intersect: { label: 'Пересечение', icon: '⊗', prompt: 'Выберите два объекта: прямые, отрезки или рёбра. Хотя бы один из них должен лежать в секущей плоскости.', inputs: ['linear', 'linear'] },
  parallel: { label: 'Параллельная', icon: '∥', prompt: 'Выберите прямую секущей плоскости, затем точку, через которую нужно провести параллельную.', inputs: ['linear', 'point'] },
};

export function initialConstruction(given) {
  const plane = planeThrough(...given.map(point => point.p));
  return { points: given.map(point => ({ ...point, type: 'point', given: true })), plane, lines: [], actions: [] };
}

export function entityAt(model, state, id) {
  if (!id) return null;
  if (id.startsWith('edge:')) {
    const edge = model.edgeById[id.slice(5)];
    return edge && { ...edge, id, label: edge.id, type: 'edge', domain: [edge.a, edge.b],
      section: Boolean(provenBy(state, edge.line)) };
  }
  if (id.startsWith('face:')) {
    const face = model.faceById[id.slice(5)];
    return face && { ...face, id, label: face.id, type: 'face' };
  }
  if (id.startsWith('vertex:')) {
    const label = id.slice(7);
    return { type: 'vertex', id, label, p: model.vertices[label] };
  }
  const object = state.points.find(point => point.id === id) || state.lines.find(line => line.id === id);
  if (object?.type === 'extension' && !object.section) return { ...object, section: Boolean(provenBy(state, object.line)) };
  return object;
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

function provenBy(state, line) {
  const first = state.points.find(point => onLine(line, point.p));
  const second = first && state.points.find(point => !samePoint(first.p, point.p) && onLine(line, point.p));
  return second ? [first, second] : null;
}

function isBaseTrace(model, state, faces) {
  return faces.includes(model.base) && state.plane.kind === 'plane' &&
    planeIntersection(state.plane, model.base.plane).kind === 'line';
}

function addLine(state, action, line, details, info) {
  const found = state.lines.find(item => {
    if (item.type !== details.type) return false;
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

function intersectObjects(a, b) {
  const hit = lineIntersection(a.line, b.line);
  if (hit.kind !== 'coincident' || !a.domain || !b.domain) return hit;
  const commonEnds = [...a.domain, ...b.domain].filter(p => onSegment(p, ...a.domain) && onSegment(p, ...b.domain));
  if (!commonEnds.length) return { kind: 'disjoint' };
  if (commonEnds.every(p => samePoint(p, commonEnds[0]))) return { kind: 'point', p: commonEnds[0] };
  return hit;
}

function pointUse(model, state, p, edge) {
  if (edge) {
    const vertex = state.plane.kind === 'plane' && edgeIntersection(state.plane, edge).some(hit => samePoint(hit, p));
    return (vertex ? 'Это вершина сечения на ребре ' : 'Это точка сечения на ребре ') + edge.id +
      '. Её можно использовать при построении в обеих плоскостях смежных граней.';
  }
  const face = model.faces.find(face => insideFace(face, p));
  if (face) return 'Точка лежит внутри грани ' + face.id + ' и принадлежит сечению. Вершина сечения на ней не образуется.';
  if (model.faces.every(face => signed(face.plane, p) <= NEAR)) {
    return 'Точка лежит внутри многогранника и принадлежит внутренней области сечения.';
  }
  return 'Точка лежит вне многогранника. Она помогает построить прямую в общей плоскости.';
}

export function describe(model, entity) {
  if (!entity) return '';
  if (entity.p) {
    const edges = model.edges.filter(edge => onSegment(entity.p, edge.a, edge.b));
    const faces = model.faces.filter(face => insideFace(face, entity.p));
    const extended = model.faces.filter(face => !faces.includes(face) && onPlane(face.plane, entity.p));
    const parts = [entity.type === 'vertex' ? 'Вершина ' + entity.label : 'Точка ' + entity.label + ' ∈ σ'];
    if (edges.length) parts.push((edges.length === 1 ? 'на ребре ' : 'на рёбрах ') + edges.map(edge => edge.id).join(', '));
    if (faces.length) parts.push((faces.length === 1 ? 'на грани ' : 'на гранях ') + namesOf(faces));
    if (extended.length) parts.push('вне граней, но в содержащих их плоскостях ' + namesOf(extended));
    return parts.join(' · ') + '.';
  }
  if (entity.type === 'face') return 'Грань ' + entity.label + ' ограничена рёбрами ' + entity.edges.map(edge => edge.id).join(', ') + '.';
  if (entity.type === 'edge') {
    const faces = model.faces.filter(face => face.edges.some(edge => edgeRef(edge.id) === entity.id));
    return 'Ребро ' + entity.label + ' общее для граней ' + namesOf(faces) + '.';
  }
  return (entity.type === 'side' ? 'Отрезок ' + entity.label : 'Прямая ' + entity.symbol) +
    (entity.section ? ' лежит в секущей плоскости σ.' : ' проходит через концы ребра.');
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
        why: 'Точки ' + a.label + ' и ' + b.label + ' лежат в σ и на выпуклой грани ' + face.id +
          '. Весь отрезок между ними принадлежит и плоскости, и грани.',
        where: label + ' ⊂ σ. Отрезок лежит на грани ' + face.id + '.',
        next: 'У точки на ребре можно перейти на соседнюю грань и продолжить границу сечения.',
        question: 'Какая грань содержит обе отмеченные точки?',
        focus: [faceRef(face.id), a.id, b.id],
      });
    }
    const faces = sectionLineFaces(model, line);
    const isTrace = isBaseTrace(model, state, faces);
    const face = isTrace ? model.base : faces[0];
    return addLine(state, action, line, { label, type: isTrace ? 'trace' : 'line', section: true, face: face?.id }, {
      what: 'Проведите прямую ' + label + '.',
      why: 'Если две точки принадлежат плоскости, прямая через эти точки целиком принадлежит этой плоскости.',
      where: 'Прямая ' + label + ' лежит в σ' + (faces.length ? ' и в ' +
        (faces.length > 1 ? 'плоскостях ' : 'плоскости ') + namesOf(faces) : '') + '.',
      next: isTrace ? 'Этот след можно пересечь с прямыми рёбер основания.' :
        'Ищите пересечение прямой с ребром или с его продолжением.',
      question: 'Какую прямую в секущей плоскости можно провести через отмеченные точки?',
      focus: [...(face ? [faceRef(face.id)] : []), a.id, b.id],
    });
  }

  if (action.tool === 'extend') {
    const faces = model.faces.filter(face => face.edges.some(edge => edgeRef(edge.id) === a.id));
    const proof = provenBy(state, a.line);
    return addLine(state, action, a.line, { label: 'пр. ' + a.label, type: 'extension', section: Boolean(proof), source: a.id }, {
      what: 'Продлите ребро ' + a.label + ' в обе стороны.',
      why: 'Концы ребра принадлежат двум плоскостям граней. Вся прямая через них принадлежит обеим плоскостям.',
      where: 'Прямая ' + a.label + ' лежит в плоскостях ' + namesOf(faces) + '.' +
        (proof ? ' Она также лежит в σ, поскольку содержит точки ' + proof.map(point => point.label).join(' и ') + ' из σ.' : ''),
      next: 'На продолжении можно найти общую точку за пределами ребра.',
      question: 'Через какое общее ребро проходит прямая пересечения двух нужных плоскостей?',
      focus: [a.id, ...faces.map(face => faceRef(face.id))],
    });
  }

  if (action.tool === 'intersect') {
    const hit = intersectObjects(a, b);
    if (hit.kind === 'parallel') return failure('Опорные прямые параллельны. Общей точки нет. Возьмите другую прямую в нужной плоскости или используйте параллельный перенос.');
    if (hit.kind === 'coincident') return failure('Выбранные объекты имеют общий отрезок или общую прямую. Нужна единственная общая точка.');
    if (hit.kind === 'disjoint') return failure('Отрезки лежат на одной прямой, но между ними есть промежуток. Общей точки нет.');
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
    const faces = model.faces.filter(face => onPlane(face.plane, hit.p));
    const vertex = Object.entries(model.vertices).find(([, p]) => samePoint(p, hit.p))?.[0];
    const known = state.points.find(point => samePoint(point.p, hit.p));
    const index = state.points.filter(point => !point.given && !point.vertex).length;
    const label = known?.label || vertex || pointLabels[index] || 'K' + subscript(index - pointLabels.length + 1);
    const point = known || { id: 'point:' + state.points.length, label, p: hit.p, type: 'point', vertex };
    const info = {
      what: 'Отметьте общую точку ' + label + ' объектов «' + a.label + '» и «' + b.label + '».',
      why: 'Точка ' + label + ' принадлежит объекту «' + cutting.label + '», который лежит в σ. Она также принадлежит объекту «' + other.label + '».',
      where: 'Точка ' + label + ' лежит в σ' + (faces.length ? ' и в ' + (faces.length > 1 ? 'плоскостях ' : 'плоскости ') + namesOf(faces) : '') + '.',
      next: pointUse(model, state, hit.p, edge),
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
  return addLine(state, action, line, { label, type: isBaseTrace(model, state, targetFaces) ? 'trace' : 'line',
    section: true, face: face?.id }, {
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

