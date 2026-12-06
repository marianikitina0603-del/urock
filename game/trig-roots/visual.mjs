import {coefficient, compareAngles, formatAngle, angle, q, shiftAngle, onCircle, fullTurns, trig} from './math.mjs';
import {renderFormula} from './formula.mjs';

const center = {x: 180, y: 157};
const radius = 101;
const pi = Math.PI;
const format = value => String(Math.round(value * 100) / 100);
const point = (r, a) => ({x: center.x + r * Math.cos(a * pi), y: center.y - r * Math.sin(a * pi)});
const coords = p => format(p.x) + ' ' + format(p.y);
const color = {blue: '#2056bd', purple: '#7544b2', orange: '#a64e05', green: '#15704d', red: '#b12d42',
  grey: '#52647f', axis: '#94a4bd', circle: '#627694', surface: '#ffffff'};
const clean = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const line = (a, b, stroke = color.axis, extra = '') =>
  '<path d="M' + coords(a) + ' L' + coords(b) + '" stroke="' + stroke + '" fill="none" ' + extra + '/>';
const circle = (p, r, fill, stroke = 'none', extra = '') =>
  '<circle cx="' + format(p.x) + '" cy="' + format(p.y) + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" ' + extra + '/>';
const text = (p, label, style = '') => '<text x="' + format(p.x) + '" y="' + format(p.y) +
  '" text-anchor="middle" fill="#334766" font-family="system-ui,sans-serif" ' + style + '>' + clean(label) + '</text>';

function angleLabel(at, value, className = '') {
  return '<foreignObject x="' + format(at.x - 60) + '" y="' + format(at.y - 14) +
    '" width="120" height="28" pointer-events="none"><div xmlns="http://www.w3.org/1999/xhtml" class="svg-angle ' +
    className + '">' + clean(formatAngle(value)) + '</div></foreignObject>';
}

function draw(svg, items) {
  svg.innerHTML = items.join('');
  for (const label of svg.querySelectorAll('.svg-angle')) renderFormula(label, label.textContent);
}

function marker(p, kind, included = true, status = '') {
  if (kind === 'cursor') return circle(p, 5, '#18375f', color.surface, 'stroke-width="1.5"');
  if (kind === 'bound') return circle(p, 4.5, included ? color.blue : color.surface, color.blue, 'stroke-width="2.2"');
  if (kind === 'target') {
    return '<path d="M' + coords({x: p.x, y: p.y - 7}) + ' l6 11 h-12 z" fill="#725084" stroke="white"/>';
  }
  if (status === 'wrong') {
    return '<path d="M' + coords({x: p.x - 4, y: p.y - 4}) + ' l8 8 m-8 0 l8 -8" fill="none" stroke="' +
      color.red + '" stroke-width="2.5"/>';
  }
  const tone = status === 'right' ? color.green : color.orange;
  if (status === 'right') return '<rect x="' + format(p.x - 4.5) + '" y="' + format(p.y - 4.5) +
    '" width="9" height="9" rx="1" fill="' + tone + '" stroke="white"/>';
  return '<path d="M' + coords({x: p.x, y: p.y - 6}) + ' l6 6 -6 6 -6 -6 z" fill="' + tone + '" stroke="white"/>';
}

function arc(r, left, right, stroke, width = 3, direction = 0) {
  if (Math.abs(right - left) < 1e-10) return '';
  const count = Math.ceil(Math.abs(right - left));
  const sweep = right > left ? 0 : 1;
  let path = 'M' + coords(point(r, left));
  for (let i = 1; i <= count; i++) {
    path += ' A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + coords(point(r, left + (right - left) * i / count));
  }
  return '<path d="' + path + '" fill="none" stroke="' + stroke + '" stroke-width="' + width +
    '" stroke-linecap="round"' + (direction ? ' marker-end="url(#' + (stroke === color.purple ? 'arrow-purple' : 'arrow-trace') + ')"' : '') + '/>';
}

export function splitBands(span) {
  const left = coefficient(span.left), right = coefficient(span.right);
  if (compareAngles(span.left, span.right) >= 0) return [];
  const bands = [];
  for (let k = Math.floor(left / 2); 2 * k < right && bands.length < 24; k++) {
    bands.push({k, left: Math.max(left, 2 * k), right: Math.min(right, 2 * (k + 1))});
  }
  return bands;
}

function projection(p, phase, fn) {
  const parts = [
    line(p, {x: p.x, y: center.y}, color.blue, 'stroke-dasharray="4 4"'),
    line(p, {x: center.x, y: p.y}, color.purple, 'stroke-dasharray="4 4"'),
  ];
  if (fn === 'tg' || fn === 'ctg') {
    const t = trig(fn, phase);
    if (t !== undefined) {
      const m = fn === 'tg' ? {x: center.x + radius, y: center.y - radius * t}
        : {x: center.x + radius * t, y: center.y - radius};
      const clipped = fn === 'tg' ? {...m, y: Math.min(293, Math.max(19, m.y))}
        : {...m, x: Math.min(343, Math.max(17, m.x))};
      const limits = fn === 'tg' ? [{x: m.x, y: 19}, {x: m.x, y: 293}]
        : [{x: 17, y: m.y}, {x: 343, y: m.y}];
      parts.push(line(...limits, color.orange, 'stroke-dasharray="2 4"'));
      if (clipped.x === m.x && clipped.y === m.y) {
        parts.push(line(center, m, color.orange, 'stroke-dasharray="5 3"'), circle(m, 3.5, color.orange));
      } else {
        const fraction = fn === 'tg' ? (clipped.y - center.y) / (m.y - center.y) : (clipped.x - center.x) / (m.x - center.x);
        parts.push(line(center, {x: center.x + (m.x - center.x) * fraction, y: center.y + (m.y - center.y) * fraction},
          color.orange, 'stroke-dasharray="5 3"'));
      }
    }
  }
  return parts.join('');
}

function equationGuide(fn, value) {
  if (value === undefined) return '';
  const shape = 'stroke-width="1.6" stroke-dasharray="6 4"';
  if (fn === 'sin' || fn === 'cos') {
    if (Math.abs(value) > 1.35) return '';
    const x = center.x + radius * value, y = center.y - radius * value;
    return fn === 'sin' ? line({x: 26, y}, {x: 334, y}, color.orange, shape) :
      line({x, y: 23}, {x, y: 292}, color.orange, shape);
  }
  const theta = fn === 'tg' ? Math.atan(value) / pi : Math.atan2(1, value) / pi;
  return line(point(radius + 23, theta), point(radius + 23, theta + 1), color.orange, shape);
}

export function renderCircle(svg, model) {
  const {cursor, span, bounds, marks, anchor, projections, fn, trace, guide} = model;
  const phase = coefficient(onCircle(cursor));
  const p = point(radius, phase);
  const defs = [
    ['arrow-purple', color.purple], ['arrow-trace', '#788dab'],
  ].map(([id, fill]) => '<marker id="' + id + '" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0l8 4-8 4z" fill="' + fill + '"/></marker>').join('');
  const items = ['<defs>' + defs + '</defs>', circle(center, radius, '#f7faff', color.circle, 'stroke-width="1.5"'),
    line({x: 25, y: center.y}, {x: 338, y: center.y}),
    line({x: center.x, y: 21}, {x: center.x, y: 293}),
    text({x: 330, y: center.y - 8}, projections ? 'cos' : '+', 'font-size="12"'),
    text({x: center.x + 14, y: 20}, projections ? 'sin' : '+', 'font-size="12"'),
  ];
  const axisLabels = [
    {value: angle(0), positive: {x: 254, y: 145}, negative: {x: 254, y: 170}},
    {value: angle(1, 2), positive: {x: 159, y: 82}, negative: {x: 203, y: 82}},
    {value: angle(1), positive: {x: 106, y: 145}, negative: {x: 106, y: 170}},
    {value: angle(3, 2), positive: {x: 159, y: 232}, negative: {x: 203, y: 232}},
  ];
  for (const {value, positive, negative} of axisLabels) {
    items.push(circle(point(radius, coefficient(value)), 2.6, color.circle), angleLabel(positive, value),
      angleLabel(negative, shiftAngle(value, q(-2)), 'angle-negative'));
  }
  for (const [index, label] of ['I', 'II', 'III', 'IV'].entries()) {
    const position = point(radius * .63, index / 2 + .25);
    items.push(text({...position, y: position.y + 4}, label, 'font-size="12" opacity=".75"'));
  }
  for (const a of [1/6, 1/4, 1/3, 2/3, 3/4, 5/6, 7/6, 5/4, 4/3, 5/3, 7/4, 11/6]) {
    items.push(line(point(radius - 3, a), point(radius + 3, a)));
  }
  if (trace) {
    const v = coefficient(cursor);
    const turns = fullTurns(cursor);
    if (turns) items.push(arc(radius - 10, 0, Math.sign(v) * 2, '#788dab', 1.8, 1));
    items.push(arc(radius - (turns ? 18 : 10), 0, v - Math.sign(v) * 2 * turns, '#788dab', 1.8, 1));
  }
  const bands = span ? splitBands(span) : [];
  const spacing = Math.min(7, 29 / Math.max(bands.length, 1));
  const lane = index => radius + 7 + index * spacing;
  bands.forEach((b, index) => items.push(arc(lane(index), b.left, b.right, color.purple, Math.min(3, spacing * .72), 1)));
  for (const [side, included, end] of bounds) {
    const a = coefficient(side);
    const index = end === 'left' ? 0 : bands.length - 1;
    const spread = bands.length === 1 && Math.abs(bands[0].right - bands[0].left - 2) < 1e-10 ? (end === 'left' ? -4 : 4) : 0;
    const r = bands.length ? lane(index) + spread : radius + 7;
    items.push(marker(point(r, a), 'bound', included));
  }
  if (guide !== undefined) items.push(equationGuide(fn, guide));
  if (projections) items.push(projection(p, phase, fn));
  if (anchor) items.push(marker(point(radius - 6, coefficient(anchor)), 'target'));
  const painted = [];
  for (const mark of marks) {
    const projected = coefficient(onCircle(mark.a));
    const previous = painted.filter(v => Math.abs(v - projected) < 1e-9).length;
    painted.push(projected);
    items.push(marker(point(radius - Math.min(previous, 5) * 8, projected), 'root', true, mark.status));
  }
  items.push(line(center, p, color.blue, 'stroke-width="1.8"'), marker(p, 'cursor'));
  draw(svg, items);
}

export function renderLine(svg, {limits, cursor, span, bounds, marks}) {
  const [min, max] = limits;
  const start = 25, end = 535, y = 52;
  const x = value => start + (value - min) / (max - min) * (end - start);
  const visible = value => value >= min - 1e-10 && value <= max + 1e-10;
  const parts = [line({x: start - 9, y}, {x: end + 9, y}), '<path d="M541 48l6 4-6 4" fill="none" stroke="#71819c"/>'];
  const spacing = max - min <= 3 ? .5 : max - min <= 8 ? 1 : max - min <= 18 ? 2 : 4;
  for (let tick = Math.ceil(min / spacing) * spacing; tick <= max; tick += spacing) {
    const px = x(tick);
    parts.push(line({x: px, y: y - 4}, {x: px, y: y + 6}),
      angleLabel({x: px, y: y + 25}, angle(tick * 2, 2), 'line-angle'));
  }
  if (span) parts.push(line({x: x(coefficient(span.left)), y}, {x: x(coefficient(span.right)), y},
    color.purple, 'stroke-width="5"'));
  for (const [boundary, included, side] of bounds) {
    const value = coefficient(boundary);
    if (!visible(value)) continue;
    const px = x(value);
    parts.push(marker({x: px, y}, 'bound', included),
      angleLabel({x: px, y: side === 'left' ? 13 : 33}, boundary, 'line-angle'));
  }
  for (const mark of marks) {
    const v = coefficient(mark.a);
    if (visible(v)) parts.push(marker({x: x(v), y: y - 10}, 'root', true, mark.status));
  }
  const px = x(coefficient(cursor));
  parts.push(line({x: px, y: y + 4}, {x: px, y: y + 15}, color.blue, 'stroke-width="2"'),
    marker({x: px, y}, 'cursor'));
  draw(svg, parts);
}

function svgPosition(event, inverse) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse);
}

export function pointerPhase(event, inverse) {
  const p = svgPosition(event, inverse);
  return Math.atan2(center.y - p.y, p.x - center.x) / pi;
}

export function pointerLine(event, inverse, [min, max]) {
  const {x} = svgPosition(event, inverse);
  return min + Math.max(0, Math.min(1, (x - 25) / 510)) * (max - min);
}
