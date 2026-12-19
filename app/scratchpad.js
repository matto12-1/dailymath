import { h } from './ui.js?v=a428cdc251';

// Coordinates stay in CSS pixels. Replaying them after a resize keeps the writing's size.
export function scratchpadState() {
  const state = { strokes: [], active: null, penUsed: false };
  return {
    get strokes() { return state.strokes; },
    get penUsed() { return state.penUsed; },
    begin(id, type, x, y, pressure = .5, tool = 'pencil') {
      if (state.active || (type === 'touch' && state.penUsed)) return false;
      if (type === 'pen') state.penUsed = true;
      const stroke = { tool, points: [{ x, y, pressure }] };
      state.strokes.push(stroke);
      state.active = { id, stroke };
      return true;
    },
    move(id, x, y, pressure = .5) {
      if (state.active?.id !== id) return false;
      state.active.stroke.points.push({ x, y, pressure });
      return true;
    },
    end(id) {
      if (state.active?.id !== id) return false;
      state.active = null;
      return true;
    },
    clear() { state.strokes = []; state.active = null; },
    nextProblem() { state.strokes = []; state.active = null; state.penUsed = false; },
  };
}

export function scratchpad(root) {
  const memory = scratchpadState();
  let tool = 'pencil';
  const canvas = h('canvas', { class: 'scratchpad-canvas', 'aria-label': '연습장' });
  const title = h('h2', {}, '연습장');
  const pencil = h('button', { type: 'button', class: 'selected', onclick: () => select('pencil') }, '연필');
  const eraser = h('button', { type: 'button', onclick: () => select('eraser') }, '지우개');
  const clear = h('button', { type: 'button', onclick: () => { memory.clear(); redraw(); } }, '다 지우기');
  const close = h('button', { type: 'button', onclick: () => setOpen(false) }, '닫기');
  const panel = h('aside', { class: 'scratchpad-panel paper-surface', hidden: true },
    h('div', { class: 'scratchpad-head' }, title, close),
    h('div', { class: 'scratchpad-tools' }, pencil, eraser, clear),
    h('div', { class: 'scratchpad-paper' }, canvas));
  const toggle = h('button', { type: 'button', class: 'link pill scratchpad-toggle', onclick: () => setOpen(panel.hidden), 'aria-expanded': 'false' },
    h('span', { 'aria-hidden': 'true', class: 'scratchpad-icon' }, '✎'), '연습장');

  function select(next) {
    tool = next;
    pencil.classList.toggle('selected', next === 'pencil');
    eraser.classList.toggle('selected', next === 'eraser');
  }
  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle('scratchpad-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) requestAnimationFrame(redraw);
  }
  function point(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, pressure: event.pointerType === 'pen' ? event.pressure || .5 : .5 };
  }
  function redraw() {
    if (panel.hidden || !canvas.isConnected) return;
    const box = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(box.width * ratio));
    const height = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const context = canvas.getContext('2d');
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, box.width, box.height);
    for (const stroke of memory.strokes) {
      context.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
      context.strokeStyle = '#3e3a38';
      context.fillStyle = '#3e3a38';
      context.lineCap = 'round';
      context.lineJoin = 'round';
      const points = stroke.points;
      if (points.length === 1) {
        const p = points[0], radius = (stroke.tool === 'eraser' ? 11 : 1.5 * (.65 + p.pressure * .7));
        context.beginPath(); context.arc(p.x, p.y, radius, 0, Math.PI * 2); context.fill();
      }
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        context.lineWidth = stroke.tool === 'eraser' ? 22 : 3 * (.65 + b.pressure * .7);
        context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
      }
    }
    context.globalCompositeOperation = 'source-over';
  }
  canvas.addEventListener('pointerdown', event => {
    const p = point(event);
    if (!memory.begin(event.pointerId, event.pointerType, p.x, p.y, p.pressure, tool)) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    redraw();
  });
  canvas.addEventListener('pointermove', event => {
    const p = point(event);
    if (memory.move(event.pointerId, p.x, p.y, p.pressure)) { event.preventDefault(); redraw(); }
  });
  const end = event => { memory.end(event.pointerId); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  const observer = new ResizeObserver(redraw);
  observer.observe(canvas);
  return { panel, toggle, nextProblem: () => { memory.nextProblem(); redraw(); }, cleanup: () => observer.disconnect() };
}
