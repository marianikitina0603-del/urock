let drawingId = 0;

export function escapeHtml(value = '') {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, char => entities[char]);
}

export function renderPlan(plan, { guides = false, compact = false, selected = '', locked = false } = {}) {
  const id = `drawing-${++drawingId}`;
  const margins = compact ? 35 : 48;
  const width = compact ? 300 : 560;
  const maxHeight = compact ? 165 : 345;
  const allPoints = plan.shapes.flatMap(zone => zone.points);
  for (const { axis, x1, x2, y1, y2, offset } of plan.dims) {
    const dx = axis === 'y' ? offset : 0;
    const dy = axis === 'x' ? offset : 0;
    allPoints.push([x1 + dx, y1 + dy], [x2 + dx, y2 + dy]);
  }
  const xValues = allPoints.map(point => point[0]);
  const yValues = allPoints.map(point => point[1]);
  const minX = Math.min(...xValues);
  const minY = Math.min(...yValues);
  const deltaX = Math.max(...xValues) - minX;
  const deltaY = Math.max(...yValues) - minY;
  const scale = Math.min((width - margins * 2) / deltaX, (maxHeight - margins) / deltaY);
  const height = Math.ceil(deltaY * scale) + margins * 2;
  const x = value => Math.round(((width - deltaX * scale) / 2 + (value - minX) * scale) * 100) / 100;
  const y = value => Math.round((margins + (value - minY) * scale) * 100) / 100;
  const path = (points, css) => `<polyline class="${css}" points="${points.map(point => point.join(',')).join(' ')}"/>`;
  const segment = (x1, y1, x2, y2, css) => `<line class="${css}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const label = (cx, cy, value, css, anchor = 'middle') => `<text class="${css}" x="${cx}" y="${cy}" text-anchor="${anchor}">${escapeHtml(value)}</text>`;
  const rightAngle = (cx, cy, a, b, size = 8) => path([
    [cx + a[0] * size, cy + a[1] * size],
    [cx + (a[0] + b[0]) * size, cy + (a[1] + b[1]) * size],
    [cx + b[0] * size, cy + b[1] * size],
  ], 'right-angle');
  function corner(points) {
    const [first, next] = points;
    const previous = points.at(-1);
    const a = [next[0] - first[0], next[1] - first[1]];
    const b = [previous[0] - first[0], previous[1] - first[1]];
    if (a[0] * b[0] + a[1] * b[1] !== 0) return '';
    const normalize = vector => vector.map(value => value / Math.hypot(...vector));
    return rightAngle(x(first[0]), y(first[1]), normalize(a), normalize(b));
  }
  function polygon(zone, css = '') {
    const points = zone.points.map(point => `${x(point[0])},${y(point[1])}`).join(' ');
    const hatch = zone.color === 'cut' ? ` fill="url(#${id}-hatch)"` : '';
    return `<polygon class="zone ${zone.color} ${css}" points="${points}"${hatch}/>`;
  }
  function dimension(dim) {
    const horizontal = dim.axis === 'x';
    const a = [x(dim.x1), y(dim.y1)];
    const b = [x(dim.x2), y(dim.y2)];
    const p = horizontal ? [a[0], y(dim.y1 + dim.offset)] : [x(dim.x1 + dim.offset), a[1]];
    const q = horizontal ? [b[0], p[1]] : [p[0], b[1]];
    return segment(...a, ...p, 'extension') + segment(...b, ...q, 'extension') + segment(...p, ...q, 'dimension')
      + [p, q].map(([cx, cy]) => segment(cx - 3, cy + 3, cx + 3, cy - 3, 'dimension')).join('')
      + (horizontal ? label((p[0] + q[0]) / 2, p[1] - 7, dim.label, 'dimension-label')
        : label(p[0] + Math.sign(dim.offset) * 7, (p[1] + q[1]) / 2 + 5, dim.label, 'dimension-label', dim.offset < 0 ? 'end' : 'start'));
  }
  function measured(mark) {
    const ax = x(mark.x1), ay = y(mark.y1), bx = x(mark.x2), by = y(mark.y2);
    const cx = (ax + bx) / 2, cy = (ay + by) / 2;
    let symbol = '';
    if (mark.right) {
      const [rx, ry, origin] = mark.right;
      const point = origin === 'start' ? [ax, ay] : origin === 'center' ? [cx, cy] : [bx, by];
      symbol = rightAngle(...point, [rx, 0], [0, ry]);
    }
    const side = mark.align ?? 1;
    const text = mark.label && (ax === bx ? label(cx + 9 * side, cy - (mark.right?.[2] === 'center' ? 16 : 0), mark.label, 'dimension-label', side < 0 ? 'end' : 'start')
      : label(cx + (side < 1 ? 18 : 0), cy - 9, mark.label, 'dimension-label'));
    return segment(ax, ay, bx, by, 'measure') + symbol + (text || '');
  }
  function candidate(mark) {
    const cx = x(mark.at[0]), cy = y(mark.at[1]);
    const active = selected === mark.key;
    const attrs = locked ? '' : `role="button" tabindex="0" data-line="${mark.key}" aria-label="Линия ${mark.mark}" aria-pressed="${active}"`;
    const points = [x(mark.x1), y(mark.y1), x(mark.x2), y(mark.y2)];
    return `<g class="candidate${active ? ' selected' : ''}" ${attrs}>${segment(...points, 'candidate-hit')}${segment(...points, 'candidate-line')}
      <circle cx="${cx}" cy="${cy}" r="10"/>${label(cx, cy + 4, mark.mark, 'candidate-label')}</g>`;
  }
  const guideLayer = plan.guides.map(item => item.points ? polygon(item, 'guide-shape') : segment(x(item.x1), y(item.y1), x(item.x2), y(item.y2), 'guide')).join('');
  return `<svg class="plan-svg${guides ? ' with-guides' : ''}" viewBox="0 0 ${width} ${height}" aria-labelledby="${id}-title"${plan.candidates ? '' : ' role="img"'}>
    <title id="${id}-title">${escapeHtml(plan.title)}</title>
    <defs><pattern id="${id}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V7" stroke="#7c8476" stroke-width="2" opacity=".55"/></pattern></defs>
    ${plan.shapes.map(shape => polygon(shape)).join('')}${guides ? guideLayer : ''}
    ${plan.shapes.filter(shape => shape.color !== 'site').map(shape => corner(shape.points)).join('')}
    ${plan.measures.map(measured).join('')}${plan.dims.map(dimension).join('')}
    ${plan.shapes.filter(shape => shape.label).map(shape => label(x(shape.at[0]), y(shape.at[1]) + 4, shape.label, 'shape-label')).join('')}
    ${(plan.candidates || []).map(candidate).join('')}
  </svg>`;
}
