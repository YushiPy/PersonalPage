// Fig. 1: a live Touring Polygons instance, solved with the convex solver from the visualizer.

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 600;
const H = 440;
const PAD = 14;

const svg = document.getElementById('hero-svg');
const polyLayer = document.getElementById('hero-polys');
const contactLayer = document.getElementById('hero-contacts');
const pathEl = document.getElementById('hero-path');
const readout = document.getElementById('hero-readout');
const hint = document.getElementById('drag-hint');
const handles = { s: document.getElementById('handle-s'), t: document.getElementById('handle-t') };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  s: [46, 380],
  t: [560, 58],
  polygons: [
    [[150, 90], [215, 70], [240, 130], [180, 160]],
    [[110, 260], [170, 230], [205, 290], [150, 330], [105, 305]],
    [[290, 170], [345, 150], [370, 215], [310, 235]],
    [[300, 330], [370, 300], [395, 360], [330, 385]],
    [[430, 120], [500, 110], [510, 175], [450, 190]],
    [[460, 270], [530, 250], [545, 320], [480, 340]],
  ],
};

let solve = null;

function el(name, attrs) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

const fmt = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

function centroid(poly) {
  const n = poly.length;
  return poly.reduce(([ax, ay], [x, y]) => [ax + x / n, ay + y / n], [0, 0]);
}

function drawPolygons() {
  polyLayer.replaceChildren();
  state.polygons.forEach((poly, i) => {
    polyLayer.append(el('polygon', { class: 'poly', points: fmt(poly) }));
    const [cx, cy] = centroid(poly);
    const label = el('text', { class: 'poly-label', x: cx, y: cy + 4, 'text-anchor': 'middle' });
    label.textContent = `P${i + 1}`;
    polyLayer.append(label);
  });
}

function placeHandles() {
  for (const key of ['s', 't']) {
    const [x, y] = state[key];
    handles[key].setAttribute('transform', `translate(${x} ${y})`);
    handles[key].setAttribute('aria-valuetext', `x ${Math.round(x)}, y ${Math.round(y)}`);
  }
  const [sx, sy] = state.s;
  hint.setAttribute('x', sx + 14);
  hint.setAttribute('y', sy + 24);
}

// The solver works with y pointing up; the SVG has y pointing down.
const flip = ([x, y]) => [x, -y];

function update({ animate = false } = {}) {
  placeHandles();
  if (!solve) return;

  let path;
  const t0 = performance.now();
  try {
    path = solve(flip(state.s), flip(state.t), state.polygons.map((p) => p.map(flip)), true)
      .map((v) => [v.x, -v.y]);
  } catch (_) {
    return; // keep the last valid path
  }
  const ms = performance.now() - t0;

  pathEl.setAttribute('points', fmt(path));

  contactLayer.replaceChildren();
  path.slice(1, -1).forEach(([x, y]) => contactLayer.append(el('circle', { class: 'contact-pt', cx: x, cy: y, r: 3.5 })));

  let length = 0;
  for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  readout.innerHTML = `length <b>${length.toFixed(1)}</b> · k = ${state.polygons.length} · ${ms < 1 ? '<1' : ms.toFixed(1)} ms`;

  if (animate && !reduceMotion) {
    const total = pathEl.getTotalLength();
    pathEl.style.transition = 'none';
    pathEl.style.strokeDasharray = total;
    pathEl.style.strokeDashoffset = total;
    pathEl.getBoundingClientRect();
    pathEl.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.45,.05,.25,1)';
    pathEl.style.strokeDashoffset = 0;
    pathEl.addEventListener('transitionend', () => {
      pathEl.style.strokeDasharray = '';
      pathEl.style.strokeDashoffset = '';
    }, { once: true });
  }
}

// Random instance: one convex polygon per jittered grid cell, so they never overlap.
function randomPolygon(cx, cy, rx, ry) {
  const n = 4 + Math.floor(Math.random() * 3);
  const rot = Math.random() * Math.PI * 2;
  const angles = Array.from({ length: n }, () => Math.random() * Math.PI * 2).sort((a, b) => a - b);
  // avoid slivers: enforce a minimum angular gap
  for (let i = 1; i < n; i++) angles[i] = Math.max(angles[i], angles[i - 1] + 0.7);
  return angles.filter((a) => a < Math.PI * 2 - 0.3).map((a) => [cx + rx * Math.cos(a + rot), cy + ry * Math.sin(a + rot)]);
}

function shuffleInstance() {
  const cols = 4;
  const rows = 3;
  const x0 = 80, x1 = 520, y0 = 30, y1 = 410;
  const cw = (x1 - x0) / cols;
  const ch = (y1 - y0) / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  cells.sort(() => Math.random() - 0.5);

  const k = 5 + Math.floor(Math.random() * 3);
  state.polygons = cells.slice(0, k).map(([c, r]) => {
    const rx = cw * (0.3 + Math.random() * 0.12);
    const ry = ch * (0.28 + Math.random() * 0.1);
    const cx = x0 + cw * (c + 0.5) + (Math.random() - 0.5) * (cw / 2 - rx);
    const cy = y0 + ch * (r + 0.5) + (Math.random() - 0.5) * (ch / 2 - ry);
    let poly = randomPolygon(cx, cy, rx, ry);
    if (poly.length < 3) poly = randomPolygon(cx, cy, rx, ry);
    return poly.length >= 3 ? poly : [[cx - rx, cy], [cx, cy - ry], [cx + rx, cy + ry]];
  });

  // Visit roughly from s towards t, with a little noise, so the tour reads as a route.
  const [sx, sy] = state.s;
  const dx = state.t[0] - sx;
  const dy = state.t[1] - sy;
  const along = (poly) => {
    const [cx, cy] = centroid(poly);
    return ((cx - sx) * dx + (cy - sy) * dy) / Math.hypot(dx, dy) + (Math.random() - 0.5) * 110;
  };
  state.polygons = state.polygons.map((poly) => [along(poly), poly]).sort((a, b) => a[0] - b[0]).map(([, poly]) => poly);

  drawPolygons();
  update({ animate: true });
}

// Dragging
function toSvgPoint(evt) {
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [Math.min(W - PAD, Math.max(PAD, p.x)), Math.min(H - PAD, Math.max(PAD, p.y))];
}

let frame = 0;
function scheduleUpdate() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; update(); });
}

function interacted() {
  hint.classList.add('is-hidden');
}

for (const key of ['s', 't']) {
  const handle = handles[key];
  handle.style.touchAction = 'none';

  handle.addEventListener('pointerdown', (evt) => {
    evt.preventDefault();
    handle.setPointerCapture(evt.pointerId);
    handle.classList.add('is-dragging');
    interacted();
  });
  handle.addEventListener('pointermove', (evt) => {
    if (!handle.hasPointerCapture(evt.pointerId)) return;
    state[key] = toSvgPoint(evt);
    scheduleUpdate();
  });
  const end = (evt) => {
    if (handle.hasPointerCapture(evt.pointerId)) handle.releasePointerCapture(evt.pointerId);
    handle.classList.remove('is-dragging');
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);

  handle.addEventListener('keydown', (evt) => {
    const step = evt.shiftKey ? 30 : 10;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[evt.key];
    if (!d) return;
    evt.preventDefault();
    const [x, y] = state[key];
    state[key] = [Math.min(W - PAD, Math.max(PAD, x + d[0])), Math.min(H - PAD, Math.max(PAD, y + d[1]))];
    interacted();
    update();
  });
}

document.getElementById('hero-shuffle').addEventListener('click', () => {
  interacted();
  shuffleInstance();
});

// Polygons and handles render even if the solver can't load (e.g. opened from file://).
drawPolygons();
placeHandles();

try {
  ({ tppSolveConvex: solve } = await import('../Visualizer/js/tpp.js'));
  update({ animate: true });
} catch (_) {
  readout.textContent = 'solver unavailable offline';
}
