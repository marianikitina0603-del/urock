const tools = [
  ['hand', 'Рука', '✋', 'Нажимайте или перетаскивайте предметы, чтобы осмотреть их.'],
  ['light', 'Фонарик', '◉', 'Направьте луч в тёмную область.'],
  ['uv', 'УФ-фонарь', '✧', 'Проведите лучом над поверхностью.'],
  ['magnify', 'Лупа', '⌕', 'Наведите лупу на мелкую деталь.'],
  ['wipe', 'Салфетка', '▧', 'Проведите салфеткой по поверхности или коснитесь её.']
];

const instructions = {
  move: 'сдвинуть', slide: 'выдвинуть', open: 'открыть', fold: 'отогнуть',
  flip: 'перевернуть', remove: 'снять', lift: 'поднять', lid: 'снять крышку',
  uv: 'осветить УФ-фонарём', light: 'подсветить фонариком', magnify: 'осмотреть лупой',
  wipe: 'протереть салфеткой', toggle: 'включить или выключить', rotate: 'повернуть'
};
const instrumentFor = action => ['uv', 'light', 'magnify', 'wipe'].includes(action) ? action : 'hand';
const animatable = new Set(['move', 'slide', 'fold', 'open', 'lift', 'remove', 'lid']);

function node(tag, name, text) {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text) element.textContent = text;
  if (tag === 'button') element.type = 'button';
  return element;
}

function position(el, box, room) {
  const [x, y, w, h] = box;
  Object.assign(el.style, {left: x / room.width * 100 + '%', top: y / room.height * 100 + '%',
    width: w / room.width * 100 + '%', height: h / room.height * 100 + '%'});
}

export function createScene({root, toolPanel, location, session, onSave, onTask, onUpdate, onStatus}) {
  const background = new URL('../' + location.background, import.meta.url);
  const atlas = new URL('../' + location.sprites, import.meta.url);
  const version = new URL(import.meta.url).search;
  background.search = atlas.search = version;
  root.style.aspectRatio = `${location.width} / ${location.height}`;
  root.style.backgroundImage = `url("${background.href}")`;
  root.classList.toggle('no-motion', !session.config.motion);
  root.replaceChildren();
  toolPanel.replaceChildren();
  let activeTool = 'hand';
  let lastHover;
  let hoverTimer;
  let drag;
  let suppressedClick = false;
  let hintState = {id: null, level: 0};
  const items = new Map();
  const carriers = new Map();
  const jokes = new Map();
  const bindings = new AbortController();
  const {signal} = bindings;

  const effect = node('span', 'tool-effect');
  const beam = node('span', 'beam');
  beam.style.setProperty('--lens-image', `url("${background.href}")`);
  effect.append(beam);
  effect.hidden = true;

  function setTool(id) {
    activeTool = id;
    beam.dataset.tool = id;
    effect.hidden = true;
    clearTimeout(hoverTimer);
    lastHover = null;
    for (const marker of carriers.values()) if (marker.classList.contains('is-uv')) marker.hidden = true;
    for (const button of toolPanel.children) button.setAttribute('aria-pressed', String(button.dataset.tool === id));
    onStatus(tools.find(tool => tool[0] === id)[3]);
  }
  for (const [id, label, mark] of tools) {
    const button = node('button', 'button tool');
    button.dataset.tool = id;
    const icon = node('span', 'tool-mark', mark);
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon, document.createTextNode(label));
    button.addEventListener('click', () => setTool(id), {signal});
    toolPanel.append(button);
  }

  for (const prop of location.objects) {
    const button = node('button', 'object');
    button.dataset.id = prop.id;
    button.dataset.action = prop.action;
    if (prop.visual) button.dataset.visual = prop.visual;
    button.setAttribute('aria-label', `${prop.label}, ${instructions[prop.action]}`);
    position(button, prop.box, location);
    button.style.setProperty('--object-layer', prop.z);
    button.style.setProperty('--shift-x', prop.shift[0] / prop.box[2] * 100 + '%');
    button.style.setProperty('--shift-y', prop.shift[1] / prop.box[3] * 100 + '%');

    if (['open', 'slide', 'lid'].includes(prop.action)) button.append(node('span', 'interior'));
    if (prop.action === 'flip') button.append(node('span', 'reverse'));
    if (prop.appearance) button.append(node('span', 'added-art ' + prop.appearance));
    if (prop.sprite) {
      const [x, y, w, h] = prop.box;
      const art = node('span', 'prop-art');
      art.style.backgroundImage = `url("${prop.texture === 'background' ? background.href : atlas.href}")`;
      art.style.backgroundSize = `${100 * location.width / w}% ${100 * location.height / h}%`;
      art.style.backgroundPosition = `${100 * x / (location.width - w)}% ${100 * y / (location.height - h)}%`;
      if (prop.clip) {
        const surface = node('span', 'prop-surface');
        surface.style.clipPath = prop.clip;
        surface.append(art);
        button.append(surface);
      } else {
        button.append(art);
      }
    }
    const cache = location.caches.find(item => item.object === prop.id);
    button.addEventListener('click', event => {
      if (suppressedClick) {
        suppressedClick = false;
        return;
      }
      if (!event.detail || instrumentFor(prop.action) === activeTool) {
        if (!event.detail && activeTool !== instrumentFor(prop.action)) setTool(instrumentFor(prop.action));
        operate(prop, cache);
        if (instrumentFor(prop.action) !== 'hand') illuminate(button.getBoundingClientRect().x + button.clientWidth / 2,
          button.getBoundingClientRect().y + button.clientHeight / 2);
      } else {
        const tool = tools.find(item => item[0] === instrumentFor(prop.action));
        onStatus(`${prop.label} · ${tool[1]}`);
      }
    }, {signal});
    if (animatable.has(prop.action)) {
      button.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch' || activeTool !== 'hand' || session.objects[prop.id] || event.button > 0) return;
        drag = {target: button, id: event.pointerId, x: event.clientX, y: event.clientY, prop, cache};
        button.setPointerCapture(event.pointerId);
      }, {signal});
    }
    items.set(prop.id, button);
    root.append(button);
  }
  root.append(effect);

  function reveal(cache) {
    if (!cache || session.findings[cache.id]) return;
    if (session.placements[cache.id]) {
      session.findings[cache.id] = {result: 'found', time: new Date().toISOString()};
      onStatus(`Найдено: ${cache.carrier.toLowerCase()}. Откройте находку или продолжите поиск.`);
    } else {
      session.findings[cache.id] = {result: 'empty'};
      if (session.config.empty) onStatus('Тайник осмотрен.');
    }
  }

  function operate(prop, cache) {
    if (session.ended || (prop.after && !session.objects[prop.after])) return;
    if (session.objects[prop.id] && prop.action !== 'toggle' && prop.action !== 'rotate') {
      if (cache && session.placements[cache.id] && carriers.has(cache.id)) {
        const visible = carriers.get(cache.id);
        visible.hidden = false;
        onStatus('Откройте находку или вернитесь к ней через журнал.');
      }
      return;
    }
    session.objects[prop.id] = !session.objects[prop.id];
    reveal(cache);
    render();
    onSave();
    onUpdate();
  }

  function addMarker(cache, prop, found) {
    if (found.result === 'empty') return;
    const [x, y, w, h] = prop.box;
    const p = cache.anchor || [x + w * .5, y + h * .62];
    const mark = node('button', 'carrier');
    mark.style.left = 100 * p[0] / location.width + '%';
    mark.style.top = 100 * p[1] / location.height + '%';
    mark.setAttribute('aria-label', 'Открыть находку: ' + cache.carrier.toLowerCase());
    mark.title = cache.carrier;
    mark.dataset.cache = cache.id;
    mark.dataset.paper = cache.paper || 'slip';
    if (prop.action === 'uv') mark.classList.add('is-uv');
    if (found.result === 'solved') mark.classList.add('solved');
    mark.addEventListener('click', () => onTask(cache.id), {signal});
    if (prop.action === 'uv') mark.hidden = true;
    root.append(mark);
    carriers.set(cache.id, mark);
  }

  function addJoke(cache, prop) {
    if (!session.config.empty || !session.config.jokes || !location.emptyNotes?.length) return;
    const text = location.emptyNotes[(Number(cache.id.slice(-2)) - 1) % location.emptyNotes.length];
    if (!text) return;
    const [x, y, w, h] = prop.box;
    const [px, py] = cache.anchor || [x + w * .5, y + h * .62];
    const marker = node('button', 'carrier joke-marker');
    marker.dataset.note = cache.id;
    marker.dataset.paper = 'slip';
    marker.style.left = 100 * px / location.width + '%';
    marker.style.top = 100 * py / location.height + '%';
    marker.setAttribute('aria-label', 'Открыть шуточную записку');
    marker.setAttribute('aria-expanded', 'false');
    const note = node('p', 'scene-note', text);
    note.id = 'note-' + cache.id;
    note.hidden = true;
    note.style.left = Math.max(25, Math.min(75, 100 * px / location.width)) + '%';
    note.style.top = Math.max(12, Math.min(88, 100 * py / location.height - 8)) + '%';
    marker.setAttribute('aria-controls', note.id);
    marker.addEventListener('click', () => {
      const show = note.hidden;
      for (const [otherMarker, otherNote] of jokes.values()) {
        otherMarker.setAttribute('aria-expanded', 'false');
        otherNote.hidden = true;
      }
      note.hidden = !show;
      marker.setAttribute('aria-expanded', String(show));
    }, {signal});
    root.append(marker, note);
    jokes.set(cache.id, [marker, note]);
  }

  function render() {
    for (const prop of location.objects) {
      const button = items.get(prop.id);
      button.hidden = Boolean(prop.after && !session.objects[prop.after]);
      button.classList.toggle('done', Boolean(session.objects[prop.id]));
    }
    for (const cache of location.caches) {
      const found = session.findings[cache.id];
      if (!found) continue;
      if (found.result === 'empty') {
        if (!jokes.has(cache.id)) addJoke(cache, location.objects.find(prop => prop.id === cache.object));
        continue;
      }
      const current = carriers.get(cache.id);
      if (current) {
        if (found.result === 'solved') {
          current.classList.add('solved');
        }
      } else addMarker(cache, location.objects.find(prop => prop.id === cache.object), found);
    }
  }

  function illuminate(clientX, clientY) {
    if (activeTool === 'hand') return;
    const rect = root.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    beam.style.left = x + 'px';
    beam.style.top = y + 'px';
    effect.hidden = false;
    if (activeTool === 'magnify') {
      const zoom = 1.8;
      const radius = beam.clientWidth / 2;
      beam.style.setProperty('--lens-size', `${rect.width * zoom}px ${rect.height * zoom}px`);
      beam.style.setProperty('--lens-position', `${radius - x * zoom}px ${radius - y * zoom}px`);
    }
    for (const cache of location.caches) {
      const marker = carriers.get(cache.id);
      if (!marker?.classList.contains('is-uv')) continue;
      const prop = items.get(cache.object).getBoundingClientRect();
      marker.hidden = activeTool !== 'uv' ||
        Math.hypot(clientX - prop.left - prop.width / 2, clientY - prop.top - prop.height / 2) > beam.offsetWidth * .42;
    }
  }

  function aim(event) {
    if (activeTool === 'hand' || session.ended) return;
    illuminate(event.clientX, event.clientY);
    const button = event.target.closest('.object');
    const prop = button && location.objects.find(item => item.id === button.dataset.id);
    const next = prop?.action === activeTool && (activeTool !== 'wipe' || event.buttons || event.type === 'pointerdown') ? prop : null;
    if (next === lastHover) return;
    clearTimeout(hoverTimer);
    lastHover = next;
    if (next) hoverTimer = setTimeout(() => {
      operate(next, location.caches.find(cache => cache.object === next.id));
      illuminate(event.clientX, event.clientY);
    }, 255);
  }

  root.addEventListener('pointermove', event => {
    aim(event);
    if (!drag || drag.id !== event.pointerId) return;
    const art = drag.target.querySelector('.prop-art, .added-art');
    if (!art) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const distance = drag.prop.clip ? 10 : 52;
    const preview = value => Math.max(-distance, Math.min(distance, value * .56));
    art.style.transform = `translate(${preview(dx)}px,${preview(dy)}px)`;
  }, {signal});
  root.addEventListener('pointerdown', aim, {signal});
  root.addEventListener('pointerleave', () => {
    effect.hidden = true;
    clearTimeout(hoverTimer);
    lastHover = null;
    for (const marker of carriers.values()) if (marker.classList.contains('is-uv')) marker.hidden = true;
  }, {signal});
  for (const type of ['pointerup', 'pointercancel']) root.addEventListener(type, event => {
    if (type === 'pointercancel') {
      clearTimeout(hoverTimer);
      lastHover = null;
      effect.hidden = true;
    }
    if (!drag || drag.id !== event.pointerId) return;
    const {target, x, y, prop, cache} = drag;
    drag = null;
    target.querySelector('.prop-art, .added-art')?.style.removeProperty('transform');
    if (type === 'pointerup' && Math.hypot(event.clientX - x, event.clientY - y) > 10) {
      suppressedClick = true;
      setTimeout(() => { suppressedClick = false; }, 0);
      operate(prop, cache);
    }
  }, {signal});

  const nextHidden = () => location.caches.find(entry => session.placements[entry.id] && !session.findings[entry.id]);

  function hint() {
    const cache = nextHidden();
    if (!cache) { onStatus('Все карточки уже найдены. Откройте журнал, чтобы вернуться к ним.'); return; }
    if (hintState.id !== cache.id) hintState = {id: cache.id, level: 0};
    const level = Math.min(3, ++hintState.level);
    const next = cache.after && !session.objects[cache.after] ? cache.after : cache.object;
    const prop = location.objects.find(item => item.id === next);
    const message = level === 1 ? cache.region + '.' :
      `${prop.label}: ${instructions[prop.action]}.`;
    if (level === 3) {
      const target = items.get(next);
      target.scrollIntoView({block: 'nearest', inline: 'nearest'});
      target.classList.remove('is-hinted');
      requestAnimationFrame(() => target.classList.add('is-hinted'));
      setTimeout(() => target.classList.remove('is-hinted'), 2600);
    }
    session.hints++;
    onStatus(message);
    onSave();
  }

  function openNext() {
    if (session.ended) return;
    const cache = nextHidden();
    if (!cache) { onStatus('Все карточки уже найдены.'); return; }
    if (cache.after && !session.objects[cache.after]) {
      const before = location.objects.find(item => item.id === cache.after);
      operate(before, location.caches.find(entry => entry.object === cache.after));
    }
    operate(location.objects.find(item => item.id === cache.object), cache);
    if (session.findings[cache.id]) {
      session.teacherOpened = (session.teacherOpened || 0) + 1;
      onSave();
      onTask(cache.id);
    }
  }

  setTool('hand');
  render();
  return {hint, render, openNext, destroy() { clearTimeout(hoverTimer); bindings.abort(); }};
}
