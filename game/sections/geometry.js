// All model and construction coordinates use the same Cartesian space.
export const EPS = 1e-8;
export const NEAR = 1e-7;
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const scale = (a, k) => a.map(v => v * k);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
export const norm = a => Math.hypot(...a);
export const unit = a => scale(a, 1 / norm(a));
export const mix = (a, b, t) => add(a, scale(sub(b, a), t));
export const samePoint = (a, b) => norm(sub(a, b)) <= NEAR;
export const mean = points => scale(points.reduce(add, [0, 0, 0]), 1 / points.length);
export const signed = (plane, point) => dot(plane.n, point) - plane.d;
export const onPlane = (plane, point) => Math.abs(signed(plane, point)) <= NEAR;
export const lineThrough = (a, b) => ({ p: a, u: unit(sub(b, a)) });
export const onLine = (line, point) => norm(cross(sub(point, line.p), line.u)) <= NEAR;
export const linePoint = (line, t) => add(line.p, scale(line.u, t));
export const parallel = (a, b) => norm(cross(a, b)) <= EPS;

export function planeThrough(a, b, c) {
  const u = sub(b, a);
  const v = sub(c, a);
  if ([u, v, sub(c, b)].some(vec => norm(vec) <= NEAR)) return { kind: 'duplicate' };
  const normal = cross(unit(u), unit(v));
  if (norm(normal) <= EPS) return { kind: 'collinear' };
  const n = unit(normal);
  return { kind: 'plane', n, d: dot(n, a) };
}

export function planeIntersection(a, b) {
  const direction = cross(a.n, b.n);
  const square = dot(direction, direction);
  if (square <= EPS * EPS) {
    const same = Math.abs(a.d - Math.sign(dot(a.n, b.n)) * b.d) <= NEAR;
    return { kind: same ? 'coincident' : 'parallel' };
  }
  const offset = sub(scale(b.n, a.d), scale(a.n, b.d));
  return { kind: 'line', p: scale(cross(offset, direction), 1 / square), u: unit(direction) };
}

export function lineIntersection(a, b) {
  const direction = cross(a.u, b.u);
  const square = dot(direction, direction);
  if (square <= EPS * EPS) return { kind: onLine(a, b.p) ? 'coincident' : 'parallel' };
  const offset = sub(b.p, a.p);
  const t = dot(cross(offset, b.u), direction) / square;
  const s = dot(cross(offset, a.u), direction) / square;
  const p = linePoint(a, t);
  if (!samePoint(p, linePoint(b, s))) return { kind: 'skew' };
  return { kind: 'point', p, t, s };
}

export function segmentParameter(point, a, b) {
  const direction = sub(b, a);
  return dot(sub(point, a), direction) / dot(direction, direction);
}

export function onSegment(point, a, b) {
  if (samePoint(a, b)) return samePoint(a, point);
  const t = segmentParameter(point, a, b);
  return t >= -NEAR && t <= 1 + NEAR && samePoint(point, mix(a, b, t));
}

export function planeBasis(normal) {
  const axis = Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(axis, normal));
  return { u, v: cross(normal, u) };
}

function unique(points) {
  return points.filter((p, index) => points.findIndex(q => samePoint(p, q)) === index);
}

function buildModel(id, title, vertices, faces, edgeOrder) {
  const center = mean(Object.values(vertices));
  const model = { id, title, vertices, center, faces: [], edges: [] };
  model.edges = edgeOrder.map(names => {
    const [aName, bName] = names;
    const a = vertices[aName];
    const b = vertices[bName];
    return { id: names.join(''), names, a, b, line: lineThrough(a, b) };
  });
  model.faces = faces.map(names => {
    const verticesOnFace = names.map(name => vertices[name]);
    const plane = planeThrough(...verticesOnFace);
    if (signed(plane, center) > 0) {
      plane.n = scale(plane.n, -1);
      plane.d *= -1;
      verticesOnFace.reverse();
    }
    return {
      id: names.join(''), names, points: verticesOnFace, plane,
      edges: model.edges.filter(edge => edge.names.every(name => names.includes(name))),
    };
  });
  model.edgeById = Object.fromEntries(model.edges.map(edge => [edge.id, edge]));
  model.faceById = Object.fromEntries(model.faces.map(face => [face.id, face]));
  model.base = model.faces[0];
  model.radius = Math.max(...Object.values(vertices).map(p => norm(sub(p, center))));
  return model;
}

function boxVertices(x, y, z) {
  return {
    A: [-x, -y, -z], B: [x, -y, -z], C: [x, y, -z], D: [-x, y, -z],
    'A₁': [-x, -y, z], 'B₁': [x, -y, z], 'C₁': [x, y, z], 'D₁': [-x, y, z],
  };
}

const boxFaces = [
  ['A', 'B', 'C', 'D'], ['A₁', 'B₁', 'C₁', 'D₁'],
  ['A', 'B', 'B₁', 'A₁'], ['B', 'C', 'C₁', 'B₁'],
  ['C', 'D', 'D₁', 'C₁'], ['D', 'A', 'A₁', 'D₁'],
];
const boxEdges = [
  ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
  ['A₁', 'B₁'], ['B₁', 'C₁'], ['C₁', 'D₁'], ['D₁', 'A₁'],
  ['A', 'A₁'], ['B', 'B₁'], ['C', 'C₁'], ['D', 'D₁'],
];

export const models = {
  cube: buildModel('cube', 'Куб', boxVertices(1, 1, 1), boxFaces, boxEdges),
  box: buildModel('box', 'Прямоугольный параллелепипед',
    boxVertices(1.42, 0.93, 1.05), boxFaces, boxEdges),
  prism: buildModel('prism', 'Треугольная призма', {
    A: [-1.23, -0.83, -1], B: [1.23, -0.83, -1], C: [-0.08, 1.13, -1],
    'A₁': [-1.23, -0.83, 1], 'B₁': [1.23, -0.83, 1], 'C₁': [-0.08, 1.13, 1],
  }, [
    ['A', 'B', 'C'], ['A₁', 'B₁', 'C₁'], ['A', 'B', 'B₁', 'A₁'],
    ['B', 'C', 'C₁', 'B₁'], ['C', 'A', 'A₁', 'C₁'],
  ], [
    ['A', 'B'], ['B', 'C'], ['C', 'A'], ['A₁', 'B₁'], ['B₁', 'C₁'], ['C₁', 'A₁'],
    ['A', 'A₁'], ['B', 'B₁'], ['C', 'C₁'],
  ]),
  tetra: buildModel('tetra', 'Тетраэдр', {
    A: [-1.2, -0.7, -0.7], B: [1.2, -0.7, -0.7], C: [0, 1.38, -0.7],
    D: [0, 0, 1.26],
  }, [
    ['A', 'B', 'C'], ['A', 'B', 'D'], ['B', 'C', 'D'], ['C', 'A', 'D'],
  ], [
    ['A', 'B'], ['B', 'C'], ['C', 'A'], ['A', 'D'], ['B', 'D'], ['C', 'D'],
  ]),
  pyramid: buildModel('pyramid', 'Четырёхугольная пирамида', {
    A: [-1.13, -1.13, -0.82], B: [1.13, -1.13, -0.82],
    C: [1.13, 1.13, -0.82], D: [-1.13, 1.13, -0.82], S: [0, 0, 1.66],
  }, [
    ['A', 'B', 'C', 'D'], ['S', 'A', 'B'], ['S', 'B', 'C'], ['S', 'C', 'D'], ['S', 'D', 'A'],
  ], [
    ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['S', 'A'], ['S', 'B'], ['S', 'C'], ['S', 'D'],
  ]),
};

export function givenPoints(model, specifications) {
  return specifications.map(([edgeId, t], index) => {
    const edge = model.edgeById[edgeId];
    return { id: 'mnp'[index], label: 'MNP'[index], edgeId, t, p: mix(edge.a, edge.b, t) };
  });
}

export function insideFace(face, p) {
  if (!onPlane(face.plane, p)) return false;
  return face.points.every((a, i) => {
    const b = face.points[(i + 1) % face.points.length];
    return dot(cross(sub(b, a), sub(p, a)), face.plane.n) >= -NEAR;
  });
}

export function edgeIntersection(plane, edge) {
  const a = signed(plane, edge.a);
  const b = signed(plane, edge.b);
  if (Math.abs(a) <= EPS && Math.abs(b) <= EPS) return [edge.a, edge.b];
  if (Math.abs(a) <= EPS) return [edge.a];
  if (Math.abs(b) <= EPS) return [edge.b];
  if (a * b > 0) return [];
  return [mix(edge.a, edge.b, a / (a - b))];
}

export const shapeNames = {
  triangle: 'Треугольник',
  quadrilateral: 'Четырёхугольник без параллельных сторон',
  trapezoid: 'Трапеция (одна пара параллельных сторон)',
  parallelogram: 'Параллелограмм без прямых углов',
  rectangle: 'Прямоугольник (в том числе квадрат)',
  pentagon: 'Пятиугольник',
  hexagon: 'Шестиугольник',
};

function polygonShape(polygon) {
  if (polygon.length !== 4) return { 3: 'triangle', 5: 'pentagon', 6: 'hexagon' }[polygon.length];
  const directions = polygon.map((p, i) => unit(sub(polygon[(i + 1) % 4], p)));
  const pairs = Number(parallel(directions[0], directions[2])) + Number(parallel(directions[1], directions[3]));
  if (pairs === 2) return Math.abs(dot(directions[0], directions[1])) <= NEAR ? 'rectangle' : 'parallelogram';
  return pairs === 1 ? 'trapezoid' : 'quadrilateral';
}

export function sectionOf(model, points) {
  const plane = planeThrough(...points.map(point => point.p));
  if (plane.kind !== 'plane') return { kind: plane.kind };
  const edgeHits = Object.fromEntries(model.edges.map(edge => [edge.id, edgeIntersection(plane, edge)]));
  const polygon = unique(Object.values(edgeHits).flat());
  if (polygon.length < 3) return { kind: polygon.length === 2 ? 'edge' : 'point', plane, polygon, edgeHits };
  const center = mean(polygon);
  const { u, v } = planeBasis(plane.n);
  const angle = p => Math.atan2(dot(sub(p, center), v), dot(sub(p, center), u));
  polygon.sort((a, b) => angle(a) - angle(b));
  // Keep the side spanning a collinear intermediate hit, if tolerances merge adjacent hits.
  const ordered = polygon.filter((p, i) => !onSegment(
    p, polygon[(i + polygon.length - 1) % polygon.length], polygon[(i + 1) % polygon.length]
  ));
  if (ordered.length < 3) return { kind: 'edge', plane, polygon, edgeHits };
  const sides = ordered.map((a, i) => {
    const b = ordered[(i + 1) % ordered.length];
    return { a, b, faces: model.faces.filter(face => insideFace(face, a) && insideFace(face, b)) };
  });
  const coincidentFace = model.faces.find(face => planeIntersection(plane, face.plane).kind === 'coincident');
  return {
    kind: coincidentFace ? 'face' : 'polygon', plane, polygon: ordered, center, edgeHits, sides,
    coincidentFace, shape: polygonShape(ordered),
    faces: model.faces.filter(face => sides.some(side => side.faces.includes(face))),
  };
}

// Convex face clipped against one of the half-spaces of a section plane.
export function clipPolygon(points, plane, half) {
  const clipped = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const da = half * signed(plane, a);
    const db = half * signed(plane, b);
    if (da >= -EPS) clipped.push(a);
    if ((da > EPS && db < -EPS) || (da < -EPS && db > EPS)) clipped.push(mix(a, b, da / (da - db)));
  });
  return unique(clipped);
}

export function clipSegment(a, b, plane, half) {
  const da = half * signed(plane, a);
  const db = half * signed(plane, b);
  if (da >= -EPS && db >= -EPS) return [a, b];
  if (da < -EPS && db < -EPS) return null;
  const p = mix(a, b, da / (da - db));
  return da >= -EPS ? [a, p] : [p, b];
}
