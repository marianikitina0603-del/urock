import { decimal, endpoints, lt, mul, numeric, rational, sub } from './math.mjs';

const NS = 'http://www.w3.org/2000/svg';
const ZERO = rational(0n);
export const MONOCHROME_INK = '#176b66';

export function svgNode(name, attrs = {}, contents) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (contents !== undefined) node.textContent = contents;
  return node;
}

function bounds(points) {
  const [[x, y]] = points;
  const low = [x, y], high = [x, y];
  for (const point of points) {
    point.forEach((value, axis) => {
      if (lt(value, low[axis])) low[axis] = value;
      if (lt(high[axis], value)) high[axis] = value;
    });
  }
  return { low, high };
}

function fitted(lines, width, height, includeOrigin, margin = 55) {
  const points = lines.flatMap(endpoints);
  if (!points.length) points.push([rational(-2n), rational(-2n)], [rational(2n), rational(2n)]);
  const frame = ({ low, high }) => {
    const [dx, dy] = high.map((value, axis) => numeric(sub(value, low[axis])));
    return { anchor: low, x: dx / 2, y: dy / 2,
      scale: Math.min((width - 2 * margin) / dx, (height - 2 * margin) / dy) };
  };
  const drawing = frame(bounds(points));
  if (!includeOrigin) return drawing;
  const withOrigin = frame(bounds([...points, [ZERO, ZERO]]));
  return withOrigin.scale >= drawing.scale / 2 ? withOrigin : drawing;
}

function niceStep(target) {
  const exponent = Math.floor(Math.log10(target)) - 1;
  const base = 10 ** exponent;
  const factor = BigInt([10, 20, 25, 50, 100].find(value => value * base >= target) ?? 100);
  return exponent >= 0 ? rational(factor * 10n ** BigInt(exponent))
    : rational(factor, 10n ** BigInt(-exponent));
}

function tickStep(target, preferred) {
  if (!preferred) return niceStep(target);
  const numberOfSteps = target / numeric(preferred);
  // When the exact lattice is much finer than the viewport, keep the guide lines readable.
  if (preferred.d > 100n && numberOfSteps > 8) return niceStep(target);
  const factor = 2n ** BigInt(Math.max(0, Math.ceil(Math.log2(numberOfSteps))));
  return mul(rational(factor), preferred);
}

function preferredStep(lines) {
  let denominator = 1n;
  for (const value of lines.flatMap(line => endpoints(line).flat())) {
    denominator = rational(denominator, value.d).n * value.d;
    if (denominator > 1000000000n) return null;
  }
  return rational(1n, denominator);
}

function* ticksBetween(min, max, anchor, step) {
  const n = anchor.n * step.d, d = anchor.d * step.n;
  const preceding = n / d - (n % d < 0n ? 1n : 0n);
  const offset = numeric(sub(mul(step, rational(preceding)), anchor));
  const spacing = numeric(step);
  const last = Math.floor((max - offset) / spacing);
  for (let i = Math.ceil((min - offset) / spacing); i <= last; i++) {
    yield [offset + i * spacing, preceding + BigInt(i)];
  }
}

export function drawGraph(svg, lines, visible, options = {}) {
  const { width, height, camera, grid = true, labels = true, colored = false, preferred, stroke = 3.4 } = options;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const px = x => width / 2 + (x - camera.x) * camera.scale;
  const py = y => height / 2 - (y - camera.y) * camera.scale;
  const children = [svgNode('rect', { width, height, fill: '#fffefa' })];
  const rule = (x1, y1, x2, y2, color, size, extra = {}) => svgNode('line',
    { x1, y1, x2, y2, stroke: color, 'stroke-width': size, ...extra });
  if (grid) {
    const minX = camera.x - width / (2 * camera.scale), maxX = camera.x + width / (2 * camera.scale);
    const minY = camera.y - height / (2 * camera.scale), maxY = camera.y + height / (2 * camera.scale);
    const step = tickStep(10 / camera.scale, preferred);
    const major = tickStep(40 / camera.scale, step);
    const [anchorX, anchorY] = camera.anchor;
    const zeroX = px(-numeric(anchorX)), zeroY = py(-numeric(anchorY));
    const inX = zeroX >= 0 && zeroX <= width;
    const inY = zeroY >= 0 && zeroY <= height;
    const font = { fill: '#4d6170', 'font-size': 12, 'font-family': 'system-ui, sans-serif',
      'paint-order': 'stroke', stroke: '#fffefa', 'stroke-width': 3 };
    const gridGroup = svgNode('g');
    const ticks = svgNode('g');
    const xLabelY = !inY ? height - 11 : zeroY > height - 23 ? zeroY - 11 : Math.max(18, zeroY + 17);
    const yLabelX = !inX ? 9 : zeroX < 42 ? zeroX + 8 : zeroX - 8;
    for (const [position] of ticksBetween(minX, maxX, anchorX, step)) {
      const x = px(position);
      gridGroup.append(rule(x, 0, x, height, '#dce6e6', 1));
    }
    for (const [position] of ticksBetween(minY, maxY, anchorY, step)) {
      const y = py(position);
      gridGroup.append(rule(0, y, width, y, '#dce6e6', 1));
    }
    children.push(gridGroup);
    if (inX) {
      children.push(rule(zeroX, height, zeroX, 15, '#586c7a', 1.5));
      children.push(svgNode('path', { d: `M ${zeroX - 4} 21 L ${zeroX} 13 L ${zeroX + 4} 21`,
        fill: 'none', stroke: '#586c7a', 'stroke-width': 1.5 }));
      children.push(svgNode('text', { ...font, x: zeroX > width - 18 ? zeroX - 15 : zeroX + 8, y: 17 }, 'y'));
    }
    if (inY) {
      children.push(rule(0, zeroY, width - 16, zeroY, '#586c7a', 1.5));
      children.push(svgNode('path', { d: `M ${width - 22} ${zeroY - 4} L ${width - 14} ${zeroY} L ${width - 22} ${zeroY + 4}`,
        fill: 'none', stroke: '#586c7a', 'stroke-width': 1.5 }));
      children.push(svgNode('text', { ...font, x: width - 17, y: zeroY < 20 ? zeroY + 16 : zeroY - 7 }, 'x'));
    }
    if (labels) {
      for (const [position, index] of ticksBetween(minX, maxX, anchorX, major)) {
        const x = px(position);
        if (x < 19 || x > width - 24 || (index === 0n && inY)) continue;
        if (inY) ticks.append(rule(x, zeroY - 3, x, zeroY + 3, '#586c7a', 1));
        ticks.append(svgNode('text', { ...font, x, y: xLabelY, 'text-anchor': 'middle' }, decimal(mul(major, rational(index)))));
      }
      for (const [position, index] of ticksBetween(minY, maxY, anchorY, major)) {
        const y = py(position);
        if (y < 27 || y > height - 23 || (index === 0n && inX) || (!inY && y > height - 25)) continue;
        if (inX) ticks.append(rule(zeroX - 3, y, zeroX + 3, y, '#586c7a', 1));
        ticks.append(svgNode('text', { ...font, x: yLabelX, y: y + 4,
          'text-anchor': inX && zeroX >= 42 ? 'end' : 'start' }, decimal(mul(major, rational(index)))));
      }
      if (inX && inY) ticks.append(svgNode('text', { ...font, x: yLabelX, y: xLabelY,
        'text-anchor': zeroX >= 42 ? 'end' : 'start' }, '0'));
      children.push(ticks);
    }
  }
  const drawing = svgNode('g', { class: 'drawing' });
  for (const index of visible) {
    const line = lines[index];
    const [[ax, ay], [bx, by]] = endpoints(line).map(point =>
      point.map((value, axis) => numeric(sub(value, camera.anchor[axis]))));
    drawing.append(rule(px(ax), py(ay), px(bx), py(by), colored ? line.color : MONOCHROME_INK, stroke, {
      'stroke-linecap': 'round', 'data-segment': index,
    }));
  }
  children.push(drawing);
  svg.replaceChildren(...children);
}

export function createBoard(svg) {
  let assignment = null, camera, initialScale, start;
  let visible = [], grid = true, labels = true, colored = false;
  let width = 720, height = 500, preferred;
  const redraw = () => {
    if (!assignment) return;
    drawGraph(svg, assignment.lines, visible, { width, height, camera, grid, labels, colored, preferred });
  };
  function fit() {
    if (!assignment) return;
    camera = fitted(assignment.lines, width, height, true, width < 440 ? 38 : 55);
    initialScale = camera.scale;
    redraw();
  }
  new ResizeObserver(([entry]) => {
    const previousWidth = width, previousHeight = height;
    width = Math.max(180, entry.contentRect.width);
    height = Math.max(180, entry.contentRect.height);
    if (!camera || Math.abs(previousWidth - width) > 1 || Math.abs(previousHeight - height) > 1) fit();
    else redraw();
  }).observe(svg);

  const zoom = (factor, x = width / 2, y = height / 2) => {
    if (!camera) return;
    const next = camera.scale * factor;
    if (next < initialScale / 250 || next > initialScale * 250) return;
    const anchorX = camera.x + (x - width / 2) / camera.scale;
    const anchorY = camera.y - (y - height / 2) / camera.scale;
    camera = { ...camera, scale: next, x: anchorX - (x - width / 2) / next, y: anchorY + (y - height / 2) / next };
    redraw();
  };
  svg.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !camera || start) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY, camera };
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener('pointermove', event => {
    if (start?.id !== event.pointerId) return;
    camera = { ...start.camera, x: start.camera.x - (event.clientX - start.x) / start.camera.scale,
      y: start.camera.y + (event.clientY - start.y) / start.camera.scale };
    redraw();
  });
  svg.addEventListener('lostpointercapture', event => { if (start?.id === event.pointerId) start = null; });
  svg.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = svg.getBoundingClientRect();
    zoom(event.deltaY > 0 ? 0.85 : 1.18, event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  svg.addEventListener('keydown', event => {
    if (!camera) return;
    if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(0.8);
    else if (event.key === 'Home') fit();
    else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      camera.x += ({ ArrowLeft: -30, ArrowRight: 30 }[event.key] ?? 0) / camera.scale;
      camera.y += ({ ArrowUp: 30, ArrowDown: -30 }[event.key] ?? 0) / camera.scale;
      redraw();
    } else return;
    event.preventDefault();
  });
  return { set(next, indices) {
    const reframe = !assignment || assignment.id !== next.id;
    assignment = next;
    visible = indices;
    if (reframe) {
      preferred = preferredStep(next.lines);
      fit();
    } else redraw();
  }, style(options) {
    ({ grid, labels, colored } = { grid, labels, colored, ...options });
    redraw();
  }, fit, zoom };
}

export function answerSvg(assignment, { grid = false, colored = true, blank = false, width = 920, height = 680 } = {}) {
  const svg = svgNode('svg', { width, height, role: 'img', 'aria-label': blank ? 'Координатная плоскость' : assignment.title });
  drawGraph(svg, assignment.lines, blank ? [] : assignment.lines.keys(), { width, height, grid, colored, stroke: 4.5, preferred: grid ? preferredStep(assignment.lines) : null,
    camera: fitted(assignment.lines, width, height, grid, 50) });
  svg.prepend(svgNode('title', {}, blank ? 'Координатная плоскость' : assignment.title));
  return svg;
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportDrawing(assignment, format, colored) {
  const svg = answerSvg(assignment, { colored });
  const xml = new XMLSerializer().serializeToString(svg);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  if (format === 'svg') return download(blob, `${assignment.id}.svg`);
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1840;
    canvas.height = 1360;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('Не удалось создать PNG.');
    download(png, `${assignment.id}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
