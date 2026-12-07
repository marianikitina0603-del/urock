import { endpoints, numeric } from './math.mjs';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#176b66';

export function svgNode(name, attrs = {}, contents) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (contents !== undefined) node.textContent = contents;
  return node;
}

const geometry = line => endpoints(line).map(p => p.map(numeric));

function bounds(lines, includeOrigin) {
  const points = lines.flatMap(geometry);
  if (includeOrigin || !points.length) points.push([0, 0]);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function fitted(lines, width, height, includeOrigin, margin = 55) {
  const [left, bottom, right, top] = bounds(lines, includeOrigin);
  const x = (left + right) / 2, y = (bottom + top) / 2;
  const scale = Math.min((width - 2 * margin) / Math.max(right - left, 1),
    (height - 2 * margin) / Math.max(top - bottom, 1));
  return { x, y, scale };
}

function niceStep(target) {
  const power = 10 ** Math.floor(Math.log10(target));
  return [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= target);
}

function tickStep(target, preferred) {
  if (!preferred) return niceStep(target);
  return preferred * 2 ** Math.max(0, Math.ceil(Math.log2(target / preferred)));
}

function preferredStep(lines) {
  const denominators = lines.flatMap(line => endpoints(line).flat().map(value => value.d));
  const common = [1n, 2n, 4n, 5n, 10n, 20n, 25n, 50n, 100n]
    .find(size => denominators.every(denominator => size % denominator === 0n));
  return common ? 1 / Number(common) : null;
}

function axisText(n, step) {
  const precision = Math.min(8, Math.max(0, Math.ceil(-Math.log10(step)) + 1));
  return Number(n.toFixed(precision)).toLocaleString('ru-RU', { useGrouping: false, maximumFractionDigits: 8 }).replace('-', '−');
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
    const zeroX = px(0), zeroY = py(0);
    const inX = zeroX >= 0 && zeroX <= width;
    const inY = zeroY >= 0 && zeroY <= height;
    const font = { fill: '#4d6170', 'font-size': 12, 'font-family': 'system-ui, sans-serif',
      'paint-order': 'stroke', stroke: '#fffefa', 'stroke-width': 3 };
    const gridGroup = svgNode('g');
    const ticks = svgNode('g');
    const xLabelY = !inY ? height - 11 : zeroY > height - 23 ? zeroY - 11 : Math.max(18, zeroY + 17);
    const yLabelX = !inX ? 9 : zeroX < 42 ? zeroX + 8 : zeroX - 8;
    for (let i = Math.ceil(minX / step); i <= Math.floor(maxX / step); i++) {
      const x = px(i * step);
      gridGroup.append(rule(x, 0, x, height, '#dce6e6', 1));
    }
    for (let i = Math.ceil(minY / step); i <= Math.floor(maxY / step); i++) {
      const y = py(i * step);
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
      for (let i = Math.ceil(minX / major); i <= Math.floor(maxX / major); i++) {
        const x = px(i * major);
        if (x < 19 || x > width - 24 || (!i && inY)) continue;
        if (inY) ticks.append(rule(x, zeroY - 3, x, zeroY + 3, '#586c7a', 1));
        ticks.append(svgNode('text', { ...font, x, y: xLabelY, 'text-anchor': 'middle' }, axisText(i * major, major)));
      }
      for (let i = Math.ceil(minY / major); i <= Math.floor(maxY / major); i++) {
        const y = py(i * major);
        if (y < 27 || y > height - 23 || (!i && inX) || (!inY && y > height - 25)) continue;
        if (inX) ticks.append(rule(zeroX - 3, y, zeroX + 3, y, '#586c7a', 1));
        ticks.append(svgNode('text', { ...font, x: yLabelX, y: y + 4,
          'text-anchor': inX && zeroX >= 42 ? 'end' : 'start' }, axisText(i * major, major)));
      }
      if (inX && inY) ticks.append(svgNode('text', { ...font, x: yLabelX, y: xLabelY,
        'text-anchor': zeroX >= 42 ? 'end' : 'start' }, '0'));
      children.push(ticks);
    }
  }
  const drawing = svgNode('g', { class: 'drawing' });
  for (const index of visible) {
    const line = lines[index];
    const [[ax, ay], [bx, by]] = geometry(line);
    drawing.append(rule(px(ax), py(ay), px(bx), py(by), colored ? line.color : INK, stroke, {
      'stroke-linecap': 'round', 'data-segment': index,
    }));
  }
  children.push(drawing);
  svg.replaceChildren(...children);
}

export function createBoard(svg) {
  let assignment = null, camera, start;
  let visible = [], grid = true, labels = true, colored = false;
  let width = 720, height = 500, preferred;
  const redraw = () => {
    if (!assignment) return;
    drawGraph(svg, assignment.lines, visible, { width, height, camera, grid, labels, colored, preferred });
  };
  function fit() {
    if (!assignment) return;
    camera = fitted(assignment.lines, width, height, true, width < 440 ? 38 : 55);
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
    if (next < 0.002 || next > 10000) return;
    const anchorX = camera.x + (x - width / 2) / camera.scale;
    const anchorY = camera.y - (y - height / 2) / camera.scale;
    camera = { scale: next, x: anchorX - (x - width / 2) / next, y: anchorY + (y - height / 2) / next };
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
