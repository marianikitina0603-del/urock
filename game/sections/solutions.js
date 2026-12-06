import {
  samePoint, onPlane, onSegment, onLine, sub, norm, lineThrough, lineIntersection,
  planeIntersection, parallel,
} from './geometry.js';
import {
  initialConstruction, perform, edgeRef, faceRef, containsSide, isComplete,
} from './construction.js';

const operation = (tool, ...ids) => ({ tool, ids });
const knownAt = (state, p) => state.points.find(point => samePoint(point.p, p));

function session(model, section, initial, method = 'faces') {
  return {
    model, section, method, state: initial, steps: [], operations: [],
    add(action, show = true) {
      const result = perform(model, this.state, action);
      if (!result.ok) return null;
      this.state = result.state;
      if (result.added) {
        this.operations.push({ action, info: result.info, entity: result.entity });
        if (show) this.stage(result.info, { emphasis: [result.entity.id] });
      }
      return result.entity;
    },
    stage(info, options = {}) {
      this.steps.push({ ...info, ...options, state: this.state });
    },
  };
}

function edgeFor(model, line, point) {
  return model.edges.find(edge => {
    if (!onSegment(point, edge.a, edge.b)) return false;
    const hit = lineIntersection(line, edge.line);
    return hit.kind === 'point' && samePoint(point, hit.p);
  });
}

function missingVertices(work) {
  return work.section.polygon.filter(p => !knownAt(work.state, p));
}

function findIntersections(work, missing) {
  for (const point of missing) {
    for (const item of work.state.lines) {
      if (!item.section || (item.domain && !onSegment(point, ...item.domain)) || !onLine(item.line, point)) continue;
      const edge = edgeFor(work.model, item.line, point);
      if (edge && work.add(operation('intersect', item.id, edgeRef(edge.id)))) return true;
    }
  }
  return false;
}

function useParallel(work, missing) {
  for (const target of work.model.faces) {
    const notions = work.state.points.filter(point => onPlane(target.plane, point.p));
    for (const source of work.model.faces) {
      if (source === target || !parallel(source.plane.n, target.plane.n)) continue;
      const reference = planeIntersection(work.section.plane, source.plane);
      if (reference.kind !== 'line') continue;
      for (const point of notions) {
        const shifted = { p: point.p, u: reference.u };
        if (!missing.some(p => onLine(shifted, p) && edgeFor(work.model, shifted, p))) continue;
        const existing = work.state.lines.find(line => line.section &&
          parallel(line.line.u, reference.u) && onLine(reference, line.line.p));
        if (existing && work.add(operation('parallel', existing.id, point.id))) return true;
        const pair = work.state.points.filter(p => onLine(reference, p.p)).slice(0, 2);
        if (pair.length < 2) continue;
        const referenceLine = work.add(operation('line', pair[0].id, pair[1].id));
        if (referenceLine && work.add(operation('parallel', referenceLine.id, point.id))) return true;
      }
    }
  }
  return false;
}

function useKnownPair(work, missing) {
  const { points } = work.state;
  for (let i = 0; i < points.length; i++) {
    for (const b of points.slice(i + 1)) {
      const a = points[i];
      if (samePoint(a.p, b.p)) continue;
      const line = lineThrough(a.p, b.p);
      if (!missing.some(p => onLine(line, p) && edgeFor(work.model, line, p))) continue;
      if (work.add(operation('line', a.id, b.id))) return true;
    }
  }
  return false;
}

function useExtendedEdge(work, missing) {
  const { model, section } = work;
  for (const source of model.faces) {
    const supporting = planeIntersection(section.plane, source.plane);
    if (supporting.kind !== 'line') continue;
    const points = work.state.points.filter(point => onLine(supporting, point.p));
    const proven = work.state.lines.find(line => line.section && !line.domain &&
      parallel(line.line.u, supporting.u) && onLine(supporting, line.line.p));
    if (points.length < 2 && !proven) continue;
    for (const edge of source.edges) {
      const hit = lineIntersection(supporting, edge.line);
      if (hit.kind !== 'point' || onSegment(hit.p, edge.a, edge.b) || knownAt(work.state, hit.p) ||
        norm(sub(hit.p, model.center)) > model.radius * 4.1) continue;
      const next = model.faces.find(face => face !== source && face.edges.includes(edge));
      const nextPoint = work.state.points.find(point => {
        if (!onPlane(next.plane, point.p)) return false;
        const line = lineThrough(hit.p, point.p);
        return missing.some(p => onLine(line, p) && edgeFor(model, line, p));
      });
      if (!nextPoint) continue;
      const line = proven || work.add(operation('line', points[0].id, points[1].id));
      const support = work.add(operation('extend', edgeRef(edge.id)));
      const auxiliary = work.add(operation('intersect', line.id, support.id));
      if (auxiliary && work.add(operation('line', auxiliary.id, nextPoint.id))) return true;
    }
  }
  return false;
}

function closeBoundary(work, availableOnly = false) {
  for (const side of work.section.sides) {
    const a = knownAt(work.state, side.a);
    const b = knownAt(work.state, side.b);
    if (containsSide(work.state, side)) continue;
    if ((!a || !b) && availableOnly) continue;
    if (!a || !b || !work.add(operation('segment', a.id, b.id))) return false;
  }
  return true;
}

function byFaces(work, preferParallel = false, connectFirst = false) {
  if (connectFirst) closeBoundary(work, true);
  for (let i = 0; i < 16; i++) {
    const missing = missingVertices(work);
    if (!missing.length) return closeBoundary(work);
    if (findIntersections(work, missing)) continue;
    if (preferParallel && useParallel(work, missing)) continue;
    if (useKnownPair(work, missing)) continue;
    if (!preferParallel && useParallel(work, missing)) continue;
    if (useExtendedEdge(work, missing)) continue;
    return false;
  }
  return false;
}

function traceSources(model, given) {
  const candidates = [];
  for (let i = 0; i < given.length; i++) {
    for (const b of given.slice(i + 1)) {
      const a = given[i];
      const line = lineThrough(a.p, b.p);
      for (const face of model.faces.slice(1)) {
        if (!onPlane(face.plane, a.p) || !onPlane(face.plane, b.p)) continue;
        for (const edge of model.base.edges.filter(edge => face.edges.includes(edge))) {
          const hit = lineIntersection(line, edge.line);
          if (hit.kind !== 'point' || onSegment(hit.p, edge.a, edge.b)) continue;
          if (norm(sub(hit.p, model.center)) > model.radius * 4.1) continue;
          candidates.push({ a, b, face, edge, p: hit.p });
        }
      }
    }
  }
  return candidates;
}

function traceTargets(model, section, state, first, second, outside) {
  const trace = lineThrough(first.p, second.p);
  return model.base.edges.filter(edge => edge !== first.edge && edge !== second.edge).flatMap(edge => {
    const hit = lineIntersection(trace, edge.line);
    if (hit.kind !== 'point' || knownAt(state, hit.p) || norm(sub(hit.p, model.center)) > model.radius * 4.1) {
      return [];
    }
    if (!outside && onSegment(hit.p, edge.a, edge.b)) return [{ edge, p: hit.p }];
    if (!outside) return [];
    const face = model.faces.slice(1).find(face => face.edges.includes(edge));
    const point = state.points.find(point => onPlane(face.plane, point.p) &&
      section.polygon.some(p => !knownAt(state, p) && onLine(lineThrough(point.p, hit.p), p) &&
        edgeFor(model, lineThrough(point.p, hit.p), p)));
    return point ? [{ edge, p: hit.p, face, point }] : [];
  });
}

function tryTrace(model, section, initial, first, second, target, outside) {
  const work = session(model, section, initial, 'trace');
  const base = model.base.id;
  const firstText = first.a.label + ' и ' + first.b.label;
  const faces = [first.face.id, base];
  work.stage({
    what: 'Найдите ' + firstText + ' на грани ' + first.face.id + '.',
    why: 'Обе точки заданы на рёбрах этой грани. Они принадлежат грани и секущей плоскости σ.',
    where: 'Точки ' + firstText + ' лежат в σ и в плоскости ' + first.face.id + '.',
    next: 'Две различные общие точки задают прямую, которая лежит в обеих плоскостях.',
    focus: [first.a.id, first.b.id, faceRef(first.face.id)],
  });
  const firstLineStep = work.steps.length;
  const line = work.add(operation('line', first.a.id, first.b.id));
  if (!line) return null;
  if (work.steps[firstLineStep]) work.steps[firstLineStep].previewLine = { id: line.id, domain: [first.a.p, first.b.p] };
  const extended = work.add(operation('extend', edgeRef(first.edge.id)), false);
  if (!extended) return null;
  work.stage({
    what: 'Покажите прямые ' + line.label + ' и ' + first.edge.id + ' за пределами грани ' + first.face.id + '.',
    why: 'Ребро — отрезок. Через его концы проходит прямая, которая целиком лежит в плоскостях обеих смежных граней.',
    where: 'Прямая ' + first.edge.id + ' лежит в плоскостях ' + first.face.id + ' и ' + base + '.',
    next: 'Теперь можно искать пересечение с ' + line.label + ' за пределами грани.',
    focus: [line.id, extended.id, edgeRef(first.edge.id)],
  }, { extensions: faces });
  const k = work.add(operation('intersect', line.id, extended.id), false);
  if (!k) return null;
  work.stage({
    what: 'Обозначьте через ' + k.label + ' точку пересечения прямых ' + line.label + ' и ' + first.edge.id + '.',
    why: 'Прямые лежат в одной плоскости ' + first.face.id + ' и пересекаются за пределами грани.',
    where: k.label + ' ∈ σ, так как лежит на ' + line.label + '. ' + k.label + ' лежит в плоскости ' + base +
      ', так как принадлежит прямой ' + first.edge.id + '.',
    next: 'Для следа нужна ещё одна общая точка σ и плоскости основания.',
    focus: [k.id, line.id, extended.id],
  }, { extensions: faces });

  const secondLine = work.add(operation('line', second.a.id, second.b.id), false);
  const secondEdge = work.add(operation('extend', edgeRef(second.edge.id)), false);
  if (!secondLine || !secondEdge) return null;
  const l = work.add(operation('intersect', secondLine.id, secondEdge.id), false);
  if (!l) return null;
  const extendedFaces = [...faces, second.face.id];
  work.stage({
    what: 'В плоскости грани ' + second.face.id + ' обозначьте через ' + l.label +
      ' точку пересечения прямых ' + secondLine.label + ' и ' + second.edge.id + '.',
    why: 'Через ' + second.a.label + ' и ' + second.b.label + ' проходит вторая прямая в σ. Пересеките её с продолжением ' + second.edge.id + '.',
    where: l.label + ' лежит на ' + secondLine.label + ' в σ и на ' + second.edge.id + ' в плоскости ' + base + '.',
    next: k.label + ' и ' + l.label + ' определяют линию пересечения двух плоскостей.',
    focus: [l.id, secondLine.id, secondEdge.id],
  }, { extensions: extendedFaces });
  const trace = work.add(operation('line', k.id, l.id), false);
  if (!trace) return null;
  work.stage({
    what: 'Проведите след ' + k.label + l.label + '.',
    why: 'Плоскости различны. Через их две общие точки проходит единственная прямая, общая для обеих плоскостей.',
    where: 'Прямая ' + k.label + l.label + ' — общая часть плоскостей σ и (' + base + ').',
    next: outside ? 'Весь след проходит вне основания. Используйте пересечение с продолжением ещё одного ребра.' :
      'След пересекает основание по отрезку. Этот отрезок является стороной сечения.',
    focus: [trace.id, k.id, l.id],
  }, { extensions: [base] });
  const boundary = outside ? work.add(operation('extend', edgeRef(target.edge.id)), false)?.id : edgeRef(target.edge.id);
  const point = boundary && work.add(operation('intersect', trace.id, boundary), false);
  if (!point) return null;
  work.stage({
    what: 'Отметьте общую точку ' + point.label + ' следа ' + trace.label +
      (outside ? ' и продолжения ребра ' : ' и ребра ') + target.edge.id + '.',
    why: 'След и прямая, проходящая через концы ребра, лежат в плоскости ' + base + '. Любая точка следа лежит в σ.',
    where: outside
      ? point.label + ' лежит вне многогранника, в σ и в плоскостях ' + base + ' и ' + target.face.id + '.'
      : point.label + ' лежит в σ и на ребре ' + target.edge.id + '. Это вершина сечения.',
    next: outside ? 'Соедините её прямой с точкой ' + target.point.label + ' в плоскости ' + target.face.id +
      '. Ищите выход этой прямой на ребро грани.' : 'Перейдите по этому ребру на соседнюю грань.',
    focus: [point.id, trace.id, boundary],
  }, { extensions: outside ? [base, target.face.id] : [base] });
  if (outside && !work.add(operation('line', point.id, target.point.id))) return null;
  if (!byFaces(work)) return null;
  return work;
}

function byTrace(model, section, initial, preference) {
  const given = initial.points.filter(point => point.given);
  const outside = !section.polygon.some(point => onPlane(model.base.plane, point));
  if ((preference === 'outside' && !outside) || (preference === 'crosses' && outside)) return null;
  if (planeIntersection(section.plane, model.base.plane).kind !== 'line') return null;
  const candidates = traceSources(model, given);
  for (let i = 0; i < candidates.length; i++) {
    const first = candidates[i];
    for (const second of candidates.slice(i + 1)) {
      if (first.face === second.face || samePoint(first.p, second.p)) continue;
      for (const target of traceTargets(model, section, initial, first, second, outside)) {
        const work = tryTrace(model, section, initial, first, second, target, outside);
        if (work) return work;
      }
    }
  }
  return null;
}

function whenParallel(model, section, initial) {
  if (planeIntersection(section.plane, model.base.plane).kind !== 'parallel') return null;
  const work = session(model, section, initial, 'parallel');
  const [a, b, c] = initial.points;
  const lateral = model.faces.slice(1).find(face => onPlane(face.plane, a.p) && onPlane(face.plane, b.p));
  const common = lateral && model.base.edges.find(edge => lateral.edges.includes(edge));
  if (!common || !parallel(common.line.u, lineThrough(a.p, b.p).u)) return null;
  const line = work.add(operation('line', a.id, b.id), false);
  const extension = work.add(operation('extend', edgeRef(common.id)), false);
  work.stage({
    what: 'Сравните направления ' + line.label + ' и ' + common.id + '.',
    why: 'Прямые лежат в плоскости ' + lateral.id + ' и параллельны. Как бы мы их ни продлевали, общей точки не будет.',
    where: line.label + ' лежит в σ. Прямая ' + common.id + ' лежит в плоскости основания.',
    next: 'Если только одна пара прямых параллельна, проверьте другое ребро или найдите вторую боковую прямую. Здесь нужно проверить положение самих плоскостей.',
    focus: [line.id, extension.id, faceRef(lateral.id)],
  }, { extensions: [lateral.id, model.base.id] });
  work.stage({
    what: 'Сравните σ и плоскость ' + model.base.id + '.',
    why: 'Точки ' + a.label + ', ' + b.label + ' и ' + c.label +
      ' находятся на одной положительной высоте над основанием и не лежат на одной прямой. Они задают плоскость, параллельную плоскости основания.',
    where: 'У разных параллельных плоскостей общих точек нет, поэтому следа на основании нет.',
    next: 'Постройте сечение по боковым граням. Прямые пересечения σ с двумя параллельными плоскостями боковых граней параллельны.',
    focus: [faceRef(model.base.id), a.id, b.id, c.id],
  }, { extensions: [model.base.id], layer: 2 });
  return byFaces(work, true) ? work : null;
}

export function solutionPlan(model, section, initial, options = {}) {
  if (!section.sides?.length) return null;
  if (isComplete(initial, section)) return session(model, section, initial);
  if (options.parallelExample) {
    return whenParallel(model, section, initial);
  }
  if (options.trace) {
    const traced = byTrace(model, section, initial, options.trace);
    if (traced || options.requireTrace) return traced;
  }
  const work = session(model, section, initial);
  return byFaces(work, options.preferParallel, options.connectFirst) ? work : null;
}

export function analyticGuide(model, section, state) {
  if (!section.plane) return [];
  return [
    { state, layer: 2, what: 'Покажите секущую плоскость σ.',
      why: 'Три различные неколлинеарные точки однозначно задают плоскость.',
      where: 'Нормаль к σ перпендикулярна векторам MN и MP.',
      next: 'Проверьте, как σ пересекает рёбра многогранника.' },
    { state, layer: 3, what: 'Найдите пересечения σ с рёбрами.',
      why: 'Если концы ребра лежат по разные стороны от σ, у ребра есть одна внутренняя общая точка с σ. Концы и целые рёбра тоже могут лежать в σ.',
      where: 'Найденные точки принадлежат рёбрам и плоскости σ.',
      next: 'Соедините точки на общих гранях в порядке обхода.' },
    { state, layer: 4, what: 'Выделите сечение.',
      why: 'Отрезок между любыми двумя точками пересечения лежит и в плоскости, и в выпуклом многограннике.',
      where: 'Сечение состоит из всех точек, которые принадлежат одновременно σ и многограннику.',
      next: 'Посмотрите вдоль нормали, чтобы увидеть истинную форму сечения.' },
  ];
}
