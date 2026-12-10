const add = ([x, y], [u, v]) => [x + u, y + v];
const sub = ([x, y], [u, v]) => [x - u, y - v];
const scale = ([x, y], k) => [x * k, y * k];
const magnitude = a => Math.hypot(...a);
const unit = a => scale(a, 1 / (magnitude(a) || 1));
const midpoint = (a, b) => scale(add(a, b), .5);
const radians = angle => angle * Math.PI / 180;

function fromBase(length, B) {
  const A = [0, 0], D = [length, 0];
  const M = midpoint(A, D), C = sub(D, B);
  return { A, B, C, M, D };
}

export function fromSides(u, v, length, side = 1) {
  if (!(u > 0 && v > 0 && Math.abs(u - v) < length && length < u + v)) return null;
  const q = (u ** 2 + length ** 2 - v ** 2) / (2 * length);
  const r = Math.sqrt(u ** 2 - q ** 2);
  return fromBase(length, [q, side * r]);
}

export function coordinates(spec, view = 0, side = 1) {
  switch (spec.kind) {
    case 'demo':
      return { A: [-2.2, 7], B: [-5, 0], C: [5, 0], M: [0, 0], D: [2.2, -7] };
    case 'first':
      return { A: [0, 7], B: [-5, 0], C: [5, 0], M: [0, 0], D: [0, -7] };
    case 'sides':
    case 'double':
      return fromSides(spec.u, spec.v, spec.length ?? spec.lengths[view], side);
    case 'isosceles': {
      const angle = radians(view === 1 ? spec.angle : (spec.general ?? spec.angle));
      return fromBase(14, [14 * Math.cos(angle), 14 * Math.sin(angle)]);
    }
    case 'angles': {
      const [a, d] = spec.angles.map(radians);
      const length = 14;
      const u = length * Math.sin(d) / Math.sin(a + d);
      return fromBase(length, [u * Math.cos(a), u * Math.sin(a)]);
    }
    case 'height': {
      const t = view ? 7 : 2;
      return { A: [t, 7], B: [-5, 0], C: [5, 0], M: [0, 0], D: [-t, -7], H: [t, 0] };
    }
    case 'twins':
      return fromSides(8, 11, 12, side);
    default:
      return null;
  }
}

function projection(points, width, height, margin = 31, commonScale = Infinity) {
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const factor = Math.min(commonScale, (width - 2 * margin) / (maxX - minX || 1), (height - 2 * margin) / (maxY - minY || 1));
  return ([x, y]) => [width / 2 + (x - (minX + maxX) / 2) * factor, height / 2 - (y - (minY + maxY) / 2) * factor];
}

const fmt = point => point.map(value => value.toFixed(2)).join(',');
const line = (a, b, cls) => `<path class="${cls}" d="M${fmt(a)} L${fmt(b)}"/>`;
const poly = (points, cls) => `<polygon class="${cls}" points="${points.map(fmt).join(' ')}"/>`;
const text = (point, label, cls = 'vertex-label') =>
  `<text class="${cls}" x="${point[0]}" y="${point[1]}">${label}</text>`;

function equalTicks(a, b, count) {
  const direction = unit(sub(b, a)), normal = [-direction[1], direction[0]];
  return Array.from({ length: count }, (_, i) => {
    const center = add(midpoint(a, b), scale(direction, 5 * (i - (count - 1) / 2)));
    return line(add(center, scale(normal, -5)), add(center, scale(normal, 5)), 'tick');
  }).join('');
}

function parallelArrows(a, b, count) {
  const direction = unit(sub(b, a)), normal = [-direction[1], direction[0]];
  return Array.from({ length: count }, (_, i) => {
    const tip = add(a, scale(sub(b, a), .72 + .055 * i));
    const base = sub(tip, scale(direction, 6));
    return `<path class="parallel-mark" d="M${fmt(add(base, scale(normal, 3.5)))} L${fmt(tip)} L${fmt(sub(base, scale(normal, 3.5)))}"/>`;
  }).join('');
}

function arc(vertex, first, second, radius, cls = 'angle-mark') {
  const u = unit(sub(first, vertex)), v = unit(sub(second, vertex));
  const sweep = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
  const a = add(vertex, scale(u, radius)), b = add(vertex, scale(v, radius));
  return `<path class="${cls}" d="M${fmt(a)} A${radius},${radius} 0 0 ${sweep} ${fmt(b)}"/>`;
}

function square(vertex, first, second) {
  const u = scale(unit(sub(first, vertex)), 10), v = scale(unit(sub(second, vertex)), 10);
  return `<path class="angle-mark" d="M${fmt(add(vertex, u))} L${fmt(add(add(vertex, u), v))} L${fmt(add(vertex, v))}"/>`;
}

function distanceLabel(a, b, label, center) {
  const direction = unit(sub(b, a)), normal = [-direction[1], direction[0]];
  const mid = midpoint(a, b);
  const offset = magnitude(sub(add(mid, normal), center)) > magnitude(sub(sub(mid, normal), center)) ? 14 : -14;
  return text(add(mid, scale(normal, offset)), label, 'measure');
}

function normalDraw(p, task, options, prime) {
  const { A, B, C, D, M, H } = p;
  const { build, view, scan, auxiliary, tutorial } = options;
  const first = task.id === 'M01' || tutorial !== undefined;
  const midpointShown = !first || build >= 1 || tutorial >= 0;
  const medianShown = !first || build >= 1 || tutorial >= 1;
  const dShown = build >= 2 || tutorial >= 2;
  const figure = build >= 3 || tutorial >= 3;
  const transfer = scan || tutorial >= 5;
  const center = scale(add(add(A, B), C), 1 / 3);
  const closure = figure ? midpoint(center, scale(add(add(D, B), C), 1 / 3)) : center;
  const lengthMarks = task.id === 'M04' || task.id === 'M10';
  let markup = '';
  if (figure) markup += poly([A, B, D], tutorial === 6 ? 'second emphasized' : 'second');
  markup += poly([A, B, C], 'original');
  if (figure) markup += line(B, D, 'other-edge') + line(C, D, 'other-edge');
  if (tutorial === 6 && figure) markup += line(A, B, 'other-edge');
  if (medianShown) markup += line(A, M, 'median');
  if (dShown) markup += line(M, D, 'extension');
  else if (options.target === 'D') markup += line(M, add(M, scale(sub(D, M), 1.07)), 'guide');
  if (midpointShown) markup += equalTicks(B, M, 1) + equalTicks(M, C, 1);
  if (dShown) markup += equalTicks(A, M, 2) + equalTicks(M, D, 2);
  if (figure && transfer && !lengthMarks && !['M03', 'M07', 'M08'].includes(task.id)) {
    markup += equalTicks(A, B, 3) + equalTicks(D, C, 3) + equalTicks(A, C, 4) + equalTicks(B, D, 4);
  }
  if (figure && (task.id === 'M02' && scan || tutorial >= 5)) {
    markup += parallelArrows(A, B, 1) + parallelArrows(C, D, 1) +
      parallelArrows(A, C, 2) + parallelArrows(B, D, 2);
  }
  if (tutorial === 4) {
    markup += poly([A, B, M], 'proof-region') + poly([D, C, M], 'proof-region');
    markup += poly([A, C, M], 'proof-region alternate') + poly([D, B, M], 'proof-region alternate');
    markup += arc(M, A, B, 11) + arc(M, D, C, 11) + arc(M, A, C, 17) + arc(M, D, B, 17);
  }
  if (H) {
    const onLine = Math.min(B[0], C[0]) < H[0] && H[0] < Math.max(B[0], C[0]);
    if (!onLine) markup += line(H[0] > C[0] ? C : B, H, 'guide');
    markup += line(A, H, 'altitude') + square(H, A, B) + distanceLabel(A, H, 'h', center);
  }
  if (auxiliary === 'height') {
    const b = coordinates(task.diagramSpec, view).B, c = coordinates(task.diagramSpec, view).C;
    const a = coordinates(task.diagramSpec, view).A, ab = sub(a, b), bc = sub(c, b);
    const t = (ab[0] * bc[0] + ab[1] * bc[1]) / magnitude(bc) ** 2;
    const foot = add(B, scale(sub(C, B), t));
    markup += line(A, foot, 'altitude') + square(foot, A, C);
    if (t > 1 || t < 0) markup += line(t > 1 ? C : B, foot, 'guide');
    markup += text(add(foot, [8, 13]), 'H');
  } else if (auxiliary === 'bisector') {
    const a = magnitude(sub(A, B)), b = magnitude(sub(A, C));
    const foot = add(B, scale(sub(C, B), a / (a + b)));
    markup += line(A, foot, 'altitude') + text(add(foot, [5, 14]), 'K');
  }
  if (task.id === 'M03') {
    markup += square(A, B, M);
    if (scan && figure) markup += line(B, D, 'verified');
  }
  if (task.id === 'M04') markup += arc(A, B, C, 30);
  if (task.id === 'R03' || task.id === 'M10' && view === 1) {
    markup += arc(A, B, M, 22);
    if (task.id === 'R03') markup += arc(A, M, C, 29);
    const label = task.id === 'R03' ? '40°' : '36°';
    markup += text(add(A, scale(unit(add(unit(sub(B, A)), unit(sub(M, A)))), 38)), label, 'measure');
    if (task.id === 'R03') markup += text(add(A, scale(unit(add(unit(sub(M, A)), unit(sub(C, A)))), 43)), '65°', 'measure');
  }
  if (lengthMarks && figure && scan) {
    markup += equalTicks(A, B, 3) + equalTicks(A, D, 3);
    markup += arc(B, A, D, 15) + arc(D, A, B, 15);
  }
  const visible = { A, B, C };
  if (midpointShown) visible.M = M;
  if (dShown) visible.D = D;
  if (H) visible.H = H;
  for (const [label, point] of Object.entries(visible)) {
    let delta = scale(unit(sub(point, closure)), 15);
    if (label === 'M') {
      const normal = unit(sub(C, B));
      delta = scale([-normal[1], normal[0]], 19);
      if (task.id === 'M04' || H && H[0] > M[0] && delta[1] < 0) delta = scale(delta, -1);
    }
    if (label === 'H') delta = [8, 16];
    markup += `<circle class="vertex ${label === 'M' ? 'portal-node' : label === 'D' ? 'second-node' : ''}" cx="${point[0]}" cy="${point[1]}" r="${label === 'M' ? 5 : 3.5}"/>`;
    markup += text(add(point, delta), label + prime);
  }
  const given = {
    M01: midpointShown ? [[A, M, '7'], [B, M, '5']] : [],
    M02: [[A, B, '9'], [A, C, '12']],
    M03: [[A, B, '8'], [A, C, '17']],
    M06: [[A, B, '10'], [A, C, '17'], [A, M, '10,5']],
    M08: [[A, B, '10'], [A, C, '14'], view ? [A, M, '8'] : [B, C, '12']],
    M09: [[A, B, '13'], [A, C, '15'], [A, M, '7']],
  };
  if (tutorial === undefined) {
    for (const [a, b, value] of given[task.id] ?? []) {
      markup += distanceLabel(a, b, value, a === A && b === M ? B : center);
    }
    if (task.id === 'M04') markup += text(add(A, scale(unit(add(unit(sub(B, A)), unit(sub(C, A)))), 45)), '115°', 'measure');
  }
  return markup;
}

function reverseDraw(p, task, options) {
  const { A, B, C, D, M } = p;
  const { build, radii } = options;
  if (!build) return text([210, 156], 'Выберите длину основания AD', 'measure');
  let result = line(A, D, 'median') + text(add(A, [-10, 14]), 'A') + text(add(D, [10, 14]), 'D');
  if (radii && build < 2) {
    const positive = B, negative = [B[0], 2 * A[1] - B[1]];
    const sketchArc = (center, point) => {
      const ray = sub(point, center), angle = Math.atan2(ray[1], ray[0]), radius = magnitude(ray);
      const end = delta => add(center, scale([Math.cos(angle + delta), Math.sin(angle + delta)], radius));
      return `<path class="guide" d="M${fmt(end(-.32))} A${radius},${radius} 0 0 1 ${fmt(end(.32))}"/>`;
    };
    for (const point of [positive, negative]) result += sketchArc(A, point) + sketchArc(D, point);
  }
  if (build >= 2) {
    result += poly([A, B, D], 'second') + line(A, D, 'median') +
      text(add(B, [0, B[1] < A[1] ? -12 : 14]), 'B');
  }
  if (build >= 3) {
    const labelOffset = [0, B[1] < A[1] ? -17 : 17];
    result += equalTicks(A, M, 2) + equalTicks(M, D, 2) +
      `<circle class="vertex portal-node" cx="${M[0]}" cy="${M[1]}" r="5"/>` + text(add(M, labelOffset), 'M');
    if (options.target === 'C') result += line(M, add(M, scale(sub(C, M), 1.13)), 'guide');
  }
  if (build >= 4) {
    result += text(add(C, [0, C[1] < A[1] ? -12 : 14]), 'C');
    result += `<circle class="vertex" cx="${C[0]}" cy="${C[1]}" r="3.5"/>`;
  }
  if (build >= 5) result += poly([A, B, C], 'original') + equalTicks(B, M, 1) + equalTicks(M, C, 1);
  for (const [a, b, value, center] of [[A, D, task.diagramSpec.length, B], [A, B, task.diagramSpec.u, D], [D, B, task.diagramSpec.v, A]].slice(0, build >= 2 ? 3 : 1)) {
    result += distanceLabel(a, b, value, center);
  }
  return result;
}

function scaleDraw(spec, options) {
  const values = spec.values;
  const factor = 285 / (values[0] + values[1]);
  let markup = '';
  for (const [i, value] of values.entries()) {
    const start = [64, 48 + i * 49], end = [64 + value * factor, start[1]];
    markup += line(start, end, ['original', 'other-edge', 'median'][i]);
    markup += line(add(start, [0, -6]), add(start, [0, 6]), 'tick') + line(add(end, [0, -6]), add(end, [0, 6]), 'tick');
    markup += text([37, start[1]], String(value), 'measure');
  }
  if (options.rangeFeedback) {
    markup += line([63, 180], [353, 180], 'guide') + text([208, 204], '|b − c| < 2m < b + c', 'measure');
    markup += text([64, 223], 'разность', 'measure') + text([344, 223], 'сумма', 'measure');
  } else if (values[2] === values[0] + values[1]) {
    const middle = 64 + values[0] * factor;
    markup += line([64, 189], [middle, 189], 'original') + line([middle, 189], [349, 189], 'other-edge');
    markup += line([middle, 183], [middle, 195], 'tick') + text([207, 220], 'Граница допустимости', 'measure');
  }
  return { markup, height: 245 };
}

export function diagram(task, options) {
  const { view, side } = options;
  const spec = task.diagramSpec;
  if (spec.kind === 'scale') return scaleDraw(spec, options);
  const points = coordinates(spec, view, side);
  if (!points) return { markup: '', height: 305 };
  if (spec.kind === 'twins') {
    const theta = radians(160);
    const cosine = Math.cos(theta), sine = Math.sin(theta);
    const mirror = Object.fromEntries(Object.entries(points).map(([key, [x, y]]) =>
      [key, [x * cosine - y * sine, x * sine + y * cosine]]));
    const span = (shape, axis) => {
      const values = Object.values(shape).map(point => point[axis]);
      return Math.max(...values) - Math.min(...values);
    };
    const shared = Math.min(...[points, mirror].map(shape => Math.min(162 / span(shape, 0), 194 / span(shape, 1))));
    const left = projection(Object.values(points), 210, 250, 22, shared);
    const right = projection(Object.values(mirror), 210, 250, 22, shared);
    const project = (shape, fn) => Object.fromEntries(Object.entries(shape).map(([key, point]) => [key, fn(point)]));
    return { markup: normalDraw(project(points, left), task, options, '') +
      `<g transform="translate(210)">${normalDraw(project(mirror, right), task, options, '′')}</g>`, height: 250 };
  }
  const height = 305;
  const visiblePoints = Object.entries(points).filter(([key]) =>
    key !== 'D' || ['first', 'demo'].includes(spec.kind) || options.build >= 2 || options.target === 'D' || options.tutorial >= 2 ||
      task.interactionType === 'reverse');
  // Keep the frame fixed throughout a construction so target positions do not jump.
  const extent = ['build', 'explore'].includes(task.interactionType) ? Object.values(points) : visiblePoints.map(([, point]) => point);
  const project = projection(extent, 420, height, 38);
  const p = Object.fromEntries(Object.entries(points).map(([key, point]) => [key, project(point)]));
  const markup = task.interactionType === 'reverse' ? reverseDraw(p, task, options) : normalDraw(p, task, options, '');
  return { markup, height, points: { ...p, Bmirror: [p.B[0], 2 * p.A[1] - p.B[1]] } };
}
