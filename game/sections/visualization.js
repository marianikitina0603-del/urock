import * as THREE from './vendor/three.module.min.js';
import {
  EPS, add, sub, dot, cross, scale, unit, norm, mean, signed, planeBasis, onPlane, onSegment,
  clipPolygon, clipSegment,
} from './geometry.js';
import { edgeRef, faceRef } from './construction.js';

const svgNamespace = 'http://www.w3.org/2000/svg';
const schoolDirection = unit([.46, -1, .40]);
const startOrbit = { azimuth: -1.02, elevation: .54, zoom: 1, normal: false };
const color = { body: '#aac6e1', extension: '#ffb35b', plane: '#459bf4', section: '#22ab7a' };

function patch(points, normal, factor) {
  const center = mean(points);
  const { u, v } = planeBasis(normal);
  const project = axis => points.map(p => dot(sub(p, center), axis));
  const [xs, ys] = [project(u), project(v)];
  const lo = values => Math.min(...values) - factor;
  const hi = values => Math.max(...values) + factor;
  return [[lo(xs), lo(ys)], [hi(xs), lo(ys)], [hi(xs), hi(ys)], [lo(xs), hi(ys)]]
    .map(([x, y]) => add(center, add(scale(u, x), scale(v, y))));
}

export function makeScene(model, section, construction, settings) {
  const { layer, cut, faceOpacity, extensionIds, showHelpers, previewLine, comparison } = settings;
  const plane = section.plane;
  const bodyCut = layer >= 5 && section.kind === 'polygon' ? cut : 0;
  const faces = model.faces.map(face => ({
    id: faceRef(face.id), kind: 'body', normal: face.plane.n, label: face.id,
    points: bodyCut ? clipPolygon(face.points, plane, bodyCut) : face.points,
  })).filter(face => face.points.length >= 3);
  if (bodyCut) {
    faces.push({ id: 'cap', kind: 'section', normal: scale(plane.n, -bodyCut),
      points: section.polygon, label: 'Срез' });
  }
  const helpers = showHelpers ? construction.lines : construction.lines.filter(line => line.type === 'side');
  const onBodyEdge = point => model.edges.some(edge => onSegment(point.p, edge.a, edge.b));
  const displayedPoints = showHelpers ? construction.points : construction.points.filter(point => point.given ||
    onBodyEdge(point));
  const framePoints = [...Object.values(model.vertices), ...displayedPoints.map(point => point.p)];
  const frameCenter = [0, 1, 2].map(axis =>
    (Math.min(...framePoints.map(p => p[axis])) + Math.max(...framePoints.map(p => p[axis]))) / 2);
  const frameRadius = Math.max(model.radius, ...framePoints.map(point => norm(sub(point, frameCenter))));

  const panels = [...faces];
  if (layer >= 2 && plane) {
    const anchors = section.polygon?.length ? section.polygon.slice() : construction.points.map(point => point.p);
    const center = section.center || mean(anchors);
    if (comparison?.anchor) anchors.push(comparison.anchor);
    const { u, v } = planeBasis(plane.n);
    const span = Math.max(1.35 * model.radius, ...anchors.map(point => norm(sub(point, center)) + .35));
    const corners = [[-span, -span * .81], [span, -span * .81], [span, span * .81], [-span, span * .81]];
    panels.push({ id: 'sigma', kind: 'plane', normal: plane.n, label: 'σ',
      points: corners.map(([x, y]) => add(center, add(scale(u, x), scale(v, y)))) });
  }
  if (layer >= 4 && section.sides?.length && !bodyCut) {
    panels.push({ id: 'section', kind: 'section', normal: plane.n, points: section.polygon, label: 'Сечение' });
  }
  for (const id of extensionIds) {
    const face = model.faceById[id];
    if (!face) continue;
    const inPlane = displayedPoints.map(point => point.p).filter(point => onPlane(face.plane, point));
    if (face === model.base && comparison?.anchor) inPlane.push(comparison.anchor);
    panels.push({ id: 'extension:' + id, kind: 'extension', normal: face.plane.n,
      points: patch([...face.points, ...inPlane], face.plane.n, model.radius * .40), label: id });
  }
  const edges = model.edges.flatMap(edge => {
    const domain = bodyCut ? clipSegment(edge.a, edge.b, plane, bodyCut) : [edge.a, edge.b];
    if (!domain || norm(sub(...domain)) < EPS) return [];
    return [{ id: edgeRef(edge.id), label: edge.id, kind: 'edge', domain,
      normals: model.faces.filter(face => face.edges.includes(edge)).map(face => face.plane.n) }];
  });
  const sectionLines = layer >= 3 && section.sides ? section.sides.map((side, index) => ({
    id: 'section-side:' + index, label: 'Сторона сечения', kind: layer >= 4 ? 'side' : 'cut-line',
    domain: [side.a, side.b], normals: bodyCut ? [...side.faces.map(face => face.plane.n), scale(plane.n, -bodyCut)] :
      side.faces.map(face => face.plane.n),
  })) : [];
  const lines = [...edges, ...helpers.map(line => ({
    ...line, kind: line.type, domain: previewLine?.id === line.id ? previewLine.domain : line.domain,
    normals: line.face ? [model.faceById[line.face].plane.n] : null,
  })), ...sectionLines];
  if (comparison?.reveal && comparison.intersection.kind === 'line') {
    lines.push({ id: 'trace-demo', kind: 'trace', line: comparison.intersection, label: 'ℓ', pickable: false });
    if (comparison.baseSide) lines.push({ id: 'trace-base-side', kind: 'trace-on-face',
      domain: [comparison.baseSide.a, comparison.baseSide.b], label: 'Часть следа в основании' });
  }
  if (layer >= 3 && section.kind === 'face') {
    // The boundary remains drawable, while the interface explains that coincident planes have no unique line.
    panels.find(panel => panel.id === faceRef(section.coincidentFace.id)).coincident = true;
  }
  const points = Object.entries(model.vertices)
    .filter(([, p]) => !bodyCut || bodyCut * signed(plane, p) >= -EPS)
    .map(([label, p]) => ({ id: 'vertex:' + label, kind: 'vertex', label, p }));
  points.push(...displayedPoints.map(point => ({
    ...point, kind: point.given ? 'given' : onBodyEdge(point) ? 'found' : 'aux-point',
  })));
  if (layer >= 4 && section.sides?.length) {
    section.polygon.forEach((p, index) => {
      if (!displayedPoints.some(point => norm(sub(point.p, p)) <= 1e-7)) {
        points.push({ id: 'answer:' + index, kind: 'found', label: '', p });
      }
    });
  }
  return { model, section, panels, lines, points, faceOpacity, frameCenter, frameRadius,
    alpha: Boolean(comparison && layer >= 2) };
}

function element(tag, attributes = {}) {
  const node = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function svgShape(tag, item, attributes, hit) {
  const node = element(tag, { class: item.kind, ...attributes });
  if (hit && item.id) {
    node.dataset.entity = item.id;
    node.dataset.entityKind = hit;
    const title = element('title');
    title.textContent = item.label;
    node.append(title);
  }
  return node;
}

function paint(panel, direction, school, opacity) {
  if (panel.kind !== 'body') {
    return { color: color[panel.kind], opacity: { extension: .13, plane: .19, section: .34 }[panel.kind] };
  }
  const front = dot(panel.normal, direction) > 0;
  return { color: panel.normal[2] > .7 ? '#b9d8fa' : panel.normal[1] < -.7 ? '#9ebddb' : color.body,
    opacity: school ? opacity * (front ? .24 : .11) : front ? opacity : opacity ** 1.5 };
}

function sortedPanels(panels, direction) {
  return panels.slice().sort((a, b) => dot(mean(a.points), direction) - dot(mean(b.points), direction));
}

function webglUnderlay(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'webgl-underlay';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true }) ||
    canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!context) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  } catch {
    return null;
  }
  host.prepend(canvas);
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 200);
  let lastSize = [];
  function draw(panels, basis, center, ratio, width, height, faceOpacity) {
    if (context.isContextLost()) return false;
    if (width !== lastSize[0] || height !== lastSize[1]) {
      renderer.setSize(width, height, false);
      lastSize = [width, height];
    }
    camera.left = -width / (2 * ratio);
    camera.right = width / (2 * ratio);
    camera.top = height / (2 * ratio);
    camera.bottom = -height / (2 * ratio);
    camera.position.fromArray(add(center, scale(basis.direction, 32)));
    camera.up.fromArray(basis.up);
    camera.lookAt(...center);
    camera.updateProjectionMatrix();
    panels.forEach((panel, index) => {
      const style = paint(panel, basis.direction, false, faceOpacity);
      const vertices = [];
      for (let i = 1; i < panel.points.length - 1; i++) vertices.push(...panel.points[0], ...panel.points[i], ...panel.points[i + 1]);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      const opaque = style.opacity === 1;
      const material = new THREE.MeshBasicMaterial({ color: style.color, opacity: style.opacity, depthWrite: opaque,
        side: THREE.DoubleSide, transparent: !opaque });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = index;
      scene.add(mesh);
    });
    renderer.render(scene, camera);
    for (const mesh of [...scene.children]) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    return true;
  }
  return { draw };
}

function cameraBasis(orbit, section, school) {
  if (school) return { direction: schoolDirection, right: [1, .46, 0], up: [0, .40, 1] };
  const { azimuth, elevation } = orbit;
  let direction = [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
  if (orbit.normal && section.plane) {
    const normal = section.plane.n;
    direction = dot(direction, normal) < 0 ? scale(normal, -1) : normal;
  }
  const vertical = Math.abs(direction[2]) > .999 ? [0, 1, 0] : [0, 0, 1];
  const right = unit(cross(vertical, direction));
  return { direction, right, up: cross(direction, right) };
}

function vertexTextPosition(projected, item, center, occupied) {
  const [x, y] = projected;
  const [cx, cy] = center;
  const first = item.kind === 'vertex' ? [x + (x < cx ? -14 : 14), y + (y < cy ? -10 : 17)] : [x + 11, y - 10];
  const candidates = [first, [x + 14, y + 18], [x - 15, y - 11], [x - 15, y + 17], [x, y - 23], [x, y + 27]];
  const position = candidates.find(([x, y]) => occupied.every(([bx, by]) => Math.abs(x - bx) > 17 || Math.abs(y - by) > 15)) || first;
  occupied.push(position);
  return position;
}

export function createDiagram(host, settings) {
  const school = settings.school;
  const svg = element('svg', { class: 'diagram-svg', 'aria-hidden': 'true' });
  host.append(svg);
  const webgl = school ? null : webglUnderlay(host);
  let orbit = { ...startOrbit };
  let scene;
  let project;
  let width = 1;
  let height = 1;
  let frame = 0;
  const pointers = new Map();
  let gesture;
  let currentHover;

  function render() {
    if (!scene || width < 2 || height < 2) return;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const { section, panels, frameCenter, frameRadius, faceOpacity } = scene;
    const basis = cameraBasis(orbit, section, school);
    const ratio = Math.min(width, height) * (school ? .385 : .425) / frameRadius * (school ? 1 : orbit.zoom);
    project = p => {
      const relative = sub(p, frameCenter);
      return [width / 2 + ratio * dot(relative, basis.right), height / 2 - ratio * dot(relative, basis.up)];
    };
    const ordered = sortedPanels(panels, basis.direction);
    const hasWebgl = webgl?.draw(ordered, basis, frameCenter, ratio, width, height, faceOpacity);
    const fragment = document.createDocumentFragment();
    for (const panel of ordered) {
      const style = paint(panel, basis.direction, school, faceOpacity);
      const polygon = svgShape('polygon', panel, {
        points: panel.points.map(p => project(p).join(',')).join(' '),
        fill: hasWebgl ? 'transparent' : style.color, 'fill-opacity': hasWebgl ? 1 : style.opacity,
      }, panel.kind === 'body' ? 'face' : null);
      if (panel.coincident) polygon.classList.add('coincident-plane');
      fragment.append(polygon);
    }
    const lineOrder = ['edge', 'extension', 'cut-line', 'side', 'line', 'trace', 'trace-on-face'];
    const orderedLines = scene.lines.slice().sort((a, b) => lineOrder.indexOf(a.kind) - lineOrder.indexOf(b.kind));
    for (const item of orderedLines) {
      const mid = item.domain ? 0 : dot(sub(frameCenter, item.line.p), item.line.u);
      const length = Math.hypot(width, height) / ratio + frameRadius;
      const [a, b] = item.domain || [add(item.line.p, scale(item.line.u, mid - length)),
        add(item.line.p, scale(item.line.u, mid + length))];
      const [x1, y1] = project(a);
      const [x2, y2] = project(b);
      const hidden = item.normals && item.normals.every(normal => dot(normal, basis.direction) <= EPS);
      const attrib = { x1, y1, x2, y2 };
      const selectable = item.kind === 'edge' ? 'edge' : item.line && item.pickable !== false ? 'line' : null;
      const ink = svgShape('line', item, attrib, selectable);
      if (hidden) ink.classList.add('hidden-line');
      fragment.append(ink);
      if (selectable) {
        const hit = svgShape('line', item, attrib, selectable);
        hit.classList.add('line-hit');
        fragment.append(hit);
      }
    }
    const occupied = [];
    const positionText = new Map();
    for (const item of scene.points.slice().sort((a, b) => Number(b.kind === 'given') - Number(a.kind === 'given'))) {
      const projected = project(item.p);
      if (item.label) positionText.set(item.id, vertexTextPosition(projected, item, [width / 2, height / 2], occupied));
    }
    for (const item of scene.points) {
      const [x, y] = project(item.p);
      if (item.kind !== 'vertex') {
        const hit = svgShape('circle', item, { cx: x, cy: y, r: 12 }, 'point');
        hit.classList.add('point-hit');
        fragment.append(hit);
      }
      const point = svgShape('circle', item, { cx: x, cy: y, r: item.kind === 'vertex' ? 2.4 : 5.3 }, item.kind === 'vertex' ? 'vertex' : 'point');
      fragment.append(point);
      if (item.label) {
        const [tx, ty] = positionText.get(item.id);
        const label = svgShape('text', item, { x: tx, y: ty, 'text-anchor': 'middle' }, item.kind === 'vertex' ? 'vertex' : 'point');
        label.textContent = item.label;
        fragment.append(label);
      }
    }
    const labels = [['sigma', 'σ', 'sigma-label']];
    if (scene.alpha) labels.push(['extension:' + scene.model.base.id, 'α', 'base-plane-label']);
    for (const [id, letter, className] of labels) {
      const panel = panels.find(item => item.id === id);
      if (!panel) continue;
      const ranked = panel.points.map(project).sort((a, b) => a[1] - b[1]);
      const [x, y] = letter === 'α' ? ranked.at(-1) : ranked[0];
      const label = element('text', { x: Math.max(15, Math.min(width - 18, x + 7)),
        y: Math.max(19, Math.min(height - 9, y + (letter === 'α' ? -7 : 16))), class: className });
      label.textContent = letter;
      fragment.append(label);
    }
    const trace = scene.lines.find(line => line.kind === 'trace');
    if (trace) {
      const p = project(trace.line.p);
      const q = project(add(trace.line.p, trace.line.u));
      const t = Math.abs(q[0] - p[0]) > 5 ? (width * .20 - p[0]) / (q[0] - p[0]) : (height * .22 - p[1]) / (q[1] - p[1]);
      const [x, y] = project(add(trace.line.p, scale(trace.line.u, t)));
      if (Number.isFinite(y) && x > 12 && x < width - 18 && y > 16 && y < height - 12) {
        const label = element('text', { x: x + 7, y: y - 6, class: 'trace-label' });
        label.textContent = 'ℓ';
        fragment.append(label);
      }
    }
    svg.replaceChildren(fragment);
    settings.onPaint();
  }

  function drawSoon() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }

  new ResizeObserver(entries => {
    ({ width, height } = entries[0].contentRect);
    drawSoon();
  }).observe(host);

  function zoom(factor) {
    orbit.zoom = Math.max(.54, Math.min(3.2, orbit.zoom * factor));
    drawSoon();
  }

  function rotate(dx, dy) {
    orbit.normal = false;
    orbit.azimuth += dx;
    orbit.elevation = Math.max(-1.51, Math.min(1.51, orbit.elevation + dy));
    settings.onOrbit(false);
    drawSoon();
  }

  function hitAt(event) {
    return event.target.closest?.('[data-entity]')?.dataset.entity || null;
  }

  host.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !scene) return;
    const id = hitAt(event);
    const position = [event.clientX, event.clientY];
    pointers.set(event.pointerId, position);
    const edge = settings.dragEdge(id);
    if (pointers.size === 1) gesture = { id, edge, start: position, previous: position, moved: false };
    if (!school && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), moved: true };
    }
    host.setPointerCapture(event.pointerId);
  });

  host.addEventListener('pointermove', event => {
    const position = [event.clientX, event.clientY];
    if (!pointers.has(event.pointerId)) {
      const id = hitAt(event);
      if (event.pointerType === 'mouse' && id !== currentHover) {
        currentHover = id;
        settings.onHover(id);
      }
      return;
    }
    if (!gesture) return;
    pointers.set(event.pointerId, position);
    if (pointers.size === 2 && !school) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gesture.pinch > 0) zoom(distance / gesture.pinch);
      gesture.pinch = distance;
      return;
    }
    if (!gesture.start || !project) return;
    const [x, y] = position;
    gesture.moved ||= Math.hypot(x - gesture.start[0], y - gesture.start[1]) > 4;
    if (gesture.moved && gesture.edge) {
      const rect = svg.getBoundingClientRect();
      const [a, b] = [project(gesture.edge.a), project(gesture.edge.b)];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      if (dx * dx + dy * dy > 30) {
        const t = ((x - rect.left - a[0]) * dx + (y - rect.top - a[1]) * dy) / (dx * dx + dy * dy);
        settings.onDrag(gesture.id, Math.min(1, Math.max(0, t)));
      }
    } else if (gesture.moved && !school) {
      rotate((gesture.previous[0] - x) * .011, (y - gesture.previous[1]) * .009);
    }
    if (gesture.previous) gesture.previous = position;
  });

  function release(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (event.type === 'pointerup' && gesture && !gesture.moved && gesture.id) settings.onPick(gesture.id);
    if (!pointers.size) gesture = null;
  }
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);
  host.addEventListener('lostpointercapture', release);
  host.addEventListener('pointerleave', () => {
    currentHover = null;
    settings.onHover(null);
  });
  if (!school) {
    host.addEventListener('wheel', event => {
      event.preventDefault();
      zoom(Math.exp(-event.deltaY * .0014));
    }, { passive: false });
    host.addEventListener('keydown', event => {
      const delta = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[event.key];
      if (delta) {
        event.preventDefault();
        rotate(...delta);
      } else if (event.key === '+' || event.key === '-') {
        event.preventDefault();
        zoom(event.key === '+' ? 1.15 : 1 / 1.15);
      }
    });
  }
  return {
    update(next) { scene = next; drawSoon(); },
    zoom,
    reset() { orbit = { ...startOrbit }; drawSoon(); },
    lookNormal(enabled) { orbit.normal = enabled; drawSoon(); },
  };
}
