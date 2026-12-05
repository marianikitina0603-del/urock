import { escapeHtml as e } from './svg.js';

const sheetWidth = 640;
const sheetHeight = 480;

export function draftMarkup(job) {
  const open = job.scratch || job.scratchInk.length;
  return `<details class="panel scratch" ${open ? 'open' : ''}>
    <summary>Черновик в клетку</summary>
    <div class="draft-body">
      <div class="draft-toolbar">
        <div class="actions" role="group" aria-label="Режим черновика">
          <button type="button" class="button compact" data-draft-tool="pen" aria-pressed="false">Ручка</button>
          <button type="button" class="button compact" data-draft-tool="eraser" aria-pressed="false">Ластик</button>
          <button type="button" class="button compact" data-draft-tool="text" aria-pressed="false">Текст</button>
        </div>
        <div class="actions">
          <button type="button" class="button compact" data-draft-undo>Отменить штрих</button>
          <button type="button" class="button compact" data-draft-clear>Очистить рисунок</button>
          <button type="button" class="button compact" data-draft-expand>Развернуть</button>
        </div>
      </div>
      <div class="draft-paper">
        <canvas width="${sheetWidth * 2}" height="${sheetHeight * 2}" data-draft-canvas aria-label="Бумага в клетку для рукописных записей">Рукописный ввод недоступен. Переключитесь на текстовый режим.</canvas>
        <label class="sr-only" for="scratch">Текст черновика</label>
        <textarea id="scratch" maxlength="5000" rows="9" placeholder="Запишите вычисления или способ разбиения" hidden>${e(job.scratch)}</textarea>
      </div>
    </div>
    <dialog class="draft-dialog" aria-labelledby="draft-title">
      <div class="modal-head"><h2 id="draft-title">Черновик в клетку</h2><button type="button" class="button compact" data-draft-close>Свернуть</button></div>
    </dialog>
  </details>`;
}

export function mountDraft(root, job, save) {
  const body = root.querySelector('.draft-body');
  const dialog = root.querySelector('.draft-dialog');
  const expand = root.querySelector('[data-draft-expand]');
  const close = root.querySelector('[data-draft-close]');
  const canvas = root.querySelector('[data-draft-canvas]');
  const text = root.querySelector('textarea');
  const undo = root.querySelector('[data-draft-undo]');
  const clear = root.querySelector('[data-draft-clear]');
  const tools = [...root.querySelectorAll('[data-draft-tool]')];
  const context = canvas.getContext('2d');
  const history = job.scratchInk;
  let tool = context ? job.scratchTool ?? (job.scratch ? 'text' : 'pen') : 'text';
  let pointer = null;
  let stroke;

  function updateTools() {
    const textMode = tool === 'text';
    canvas.hidden = textMode;
    canvas.classList.toggle('erasing', tool === 'eraser');
    text.hidden = !textMode;
    undo.hidden = clear.hidden = textMode;
    undo.disabled = clear.disabled = history.length === 0;
    for (const button of tools) {
      button.setAttribute('aria-pressed', String(button.dataset.draftTool === tool));
      button.disabled = !context && button.dataset.draftTool !== 'text';
    }
  }
  function brush(erase) {
    context.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    context.strokeStyle = context.fillStyle = '#173b57';
    context.lineWidth = erase ? 22 : 3.2;
    context.lineCap = context.lineJoin = 'round';
  }
  function paint({ erase, points }, start = 0) {
    brush(erase);
    context.beginPath();
    if (points.length === 2) {
      context.arc(points[0], points[1], context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      return;
    }
    context.moveTo(points[start], points[start + 1]);
    for (let i = start + 2; i < points.length; i += 2) context.lineTo(points[i], points[i + 1]);
    context.stroke();
  }
  function redraw() {
    context.clearRect(0, 0, sheetWidth, sheetHeight);
    for (const item of history) paint(item);
  }
  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * sheetWidth / bounds.width;
    const y = (event.clientY - bounds.top) * sheetHeight / bounds.height;
    return [Math.round(Math.max(0, Math.min(sheetWidth, x))), Math.round(Math.max(0, Math.min(sheetHeight, y)))];
  }
  function append(event) {
    const [x, y] = point(event);
    const { points } = stroke;
    const start = points.length - 2;
    if (points[start] === x && points[start + 1] === y) return;
    points.push(x, y);
    paint(stroke, start);
  }
  function finish(event) {
    if (pointer !== event.pointerId) return;
    if (event.type === 'pointerup') append(event);
    history.push(stroke);
    pointer = null;
    stroke = null;
    updateTools();
    save();
  }

  if (context) {
    context.scale(2, 2);
    redraw();
  }
  updateTools();
  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || (tool === 'eraser' && !history.length)) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    stroke = { erase: tool === 'eraser', points: point(event) };
    paint(stroke);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) append(event);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, finish);

  // Some touch browsers suppress the compatibility click immediately after drawing.
  let buttonTap;
  root.addEventListener('touchstart', event => {
    const button = event.target.closest('button:not(:disabled)');
    const touch = event.touches[0];
    buttonTap = button && event.touches.length === 1 ? { button, touch } : null;
  }, { passive: true });
  root.addEventListener('touchcancel', () => { buttonTap = null; });
  root.addEventListener('touchend', event => {
    const tap = buttonTap;
    buttonTap = null;
    const touch = event.changedTouches[0];
    if (!tap || event.touches.length || touch.identifier !== tap.touch.identifier) return;
    if (Math.hypot(touch.clientX - tap.touch.clientX, touch.clientY - tap.touch.clientY) > 10) return;
    if (document.elementFromPoint(touch.clientX, touch.clientY)?.closest('button') !== tap.button) return;
    event.preventDefault();
    tap.button.click();
  }, { passive: false });

  for (const button of tools) button.addEventListener('click', () => {
    job.scratchTool = tool = button.dataset.draftTool;
    updateTools();
    if (tool === 'text') text.focus();
    save();
  });
  text.addEventListener('input', () => {
    job.scratch = text.value;
    save();
  });
  undo.addEventListener('click', () => {
    history.pop();
    redraw();
    updateTools();
    save();
  });
  clear.addEventListener('click', () => {
    if (!window.confirm('Очистить рукописные записи в этом деле?')) return;
    history.length = 0;
    redraw();
    updateTools();
    save();
  });
  expand.addEventListener('click', () => {
    dialog.append(body);
    expand.hidden = true;
    dialog.showModal();
    close.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.before(body);
    expand.hidden = false;
    expand.focus();
  });
}
