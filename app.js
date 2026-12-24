const $ = (s) => document.querySelector(s);
const GESTURE = { tap: 'Chạm', doubletap: 'Chạm đúp', longpress: 'Giữ', 'swipe-left': 'Vuốt trái', 'swipe-right': 'Vuốt phải', 'swipe-up': 'Vuốt lên', 'swipe-down': 'Vuốt xuống', back: 'Nút back', drag: 'Giữ và kéo' };
const W = 195, H = 422, GX = 170, GY = 90;
const view = { x: 20, y: 20, k: 0.35 };
const pos = new Map();
let data, byId, theme = 'light', selected = null, size = [0, 0];

const src = (id) => `shots/${theme}/${id}.webp`;
const outOf = (id) => data.links.filter((l) => l.from === id);
const into = (id) => data.links.filter((l) => l.to === id && l.from !== id);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const svg = (tag, attrs) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};
const applyView = () => { $('#board').style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };

const COLS = 12;
const NAMES = {
  auth: 'Đăng nhập nhanh', 'auth-login': 'Đăng nhập', 'auth-forgot': 'Quên mật khẩu', 'auth-register': 'Đăng ký', onboard: 'Thiết lập ban đầu', tour: 'Hướng dẫn từng bước',
  day: 'Lịch ngày', calendar: 'Chọn ngày', week: 'Tuần', month: 'Tháng', task: 'Chi tiết việc', create: 'Tạo việc', focus: 'Tập trung', dashboard: 'Tổng quan',
  search: 'Tìm kiếm', explore: 'Khám phá', pack: 'Gói nếp', feed: 'Bảng tin', profile: 'Hồ sơ', quick: 'Tác vụ nhanh', custom: 'Tùy biến', layout: 'Ba bố cục', accent: '6 màu nhấn', ai: 'Nếp AI',
};

/** Screens of one feature sit in one block, named after that feature. */
function family(id) {
  const [a, b] = id.split('-');
  if (a === 'auth') return ['login', 'forgot', 'register'].includes(b) ? `auth-${b}` : 'auth';
  if (['basic', 'minimal', 'full'].includes(b)) return 'layout';
  if (a === 'dash' || a === 'wrapped') return 'dashboard';
  if (a === 'ai') return 'ai';
  if (b === 'accent') return 'accent';
  if (id.startsWith('day-calendar')) return 'calendar';
  return a;
}

/** Each group is a band of feature blocks, placed left to right and wrapped at COLS screens. */
function layout() {
  const cw = W + 70, rh = H + 70;
  let top = 0;
  const heads = [];
  for (const group of [...new Set(data.screens.map((s) => s.group))]) {
    const blocks = new Map(); // not Map.groupBy: older Safari lacks it
    for (const s of data.screens.filter((s) => s.group === group)) blocks.set(family(s.id), [...(blocks.get(family(s.id)) ?? []), s]);
    heads.push(['h2', data.groups?.[group] ?? group, 0, top]);
    top += 80;
    let col = 0, rows = 0;
    for (const [key, screens] of blocks) {
      const width = Math.min(screens.length, COLS);
      if (col && col + width > COLS) { top += rows * rh + 40; col = 0; rows = 0; }
      const x = col * cw + (col ? 40 : 0);
      heads.push(['h3', NAMES[key] ?? key, x, top]);
      screens.forEach((s, i) => pos.set(s.id, [x + (i % COLS) * cw, top + 40 + Math.floor(i / COLS) * rh]));
      rows = Math.max(rows, Math.ceil(screens.length / COLS));
      col += width + 1;
    }
    top += rows * rh + 160;
  }
  size = [COLS * cw + 40, top];
  return heads;
}

function build() {
  const board = $('#board');
  board.querySelectorAll('figure, h2, h3').forEach((n) => n.remove());
  for (const [tag, name, x, y] of layout()) board.append(Object.assign(el(tag, { textContent: name }), { style: `left:${x}px;top:${y}px` }));
  const [w, h] = data.size;
  for (const screen of data.screens) {
    const [x, y] = pos.get(screen.id);
    const fig = el('figure');
    fig.dataset.id = screen.id;
    fig.style.cssText = `left:${x}px;top:${y}px`;
    const frame = el('div', { className: 'screen' });
    // Only the main screens have a dark capture; the rest fall back to light.
    frame.append(el('img', { alt: screen.title, onerror: (e) => { e.target.onerror = null; e.target.src = `shots/light/${screen.id}.webp`; }, src: src(screen.id) }));
    outOf(screen.id).forEach((link, i) => {
      if (!link.rect) return;
      const [rx, ry, rw, rh] = link.rect;
      const spot = el('div', { className: 'spot', title: `${GESTURE[link.gesture]} “${link.label}” → ${byId.get(link.to)?.title}` });
      spot.style.cssText = `left:${(rx / w) * 100}%;top:${(ry / h) * 100}%;width:${(rw / w) * 100}%;height:${(rh / h) * 100}%`;
      spot.append(el('b', { textContent: i + 1 }));
      spot.dataset.to = link.to;
      frame.append(spot);
    });
    fig.append(frame, el('figcaption', { textContent: screen.title }));
    board.append(fig);
  }
  wire();
  if (selected) select(selected, false);
}

/** One arrow per link, from the tapped area to the edge of the screen it opens. */
function wire() {
  const wires = $('#wires');
  wires.replaceChildren();
  const defs = svg('defs', {});
  for (const [id, color] of [['tip', '#2aa8e0'], ['tip-on', '#e8590c'], ['tip-in', '#2b8a3e']]) {
    const marker = svg('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 14, markerHeight: 14, markerUnits: 'userSpaceOnUse', orient: 'auto' });
    marker.append(svg('path', { d: 'M0 0L10 5L0 10z', style: `fill:${color};stroke:none;marker-end:none` }));
    defs.append(marker);
  }
  wires.append(defs);
  const k = W / data.size[0];
  const arriving = new Map();
  for (const link of data.links) {
    const a = pos.get(link.from), b = pos.get(link.to);
    if (!a || !b || !link.rect || link.from === link.to) continue;
    const [rx, ry, rw, rh] = link.rect;
    const forward = b[0] > a[0], same = b[0] === a[0];
    const x1 = a[0] + (forward || same ? rx + rw : rx) * k, y1 = a[1] + (ry + rh / 2) * k;
    const x2 = forward ? b[0] : b[0] + W;
    // Spread arrival points so arrows into one screen do not pile up on a single spot.
    const n = arriving.get(link.to) ?? 0;
    arriving.set(link.to, n + 1);
    const y2 = b[1] + 40 + (n % 12) * 30;
    const bend = Math.max(90, Math.abs(x2 - x1) / 2);
    const c1 = x1 + (forward || same ? bend : -bend), c2 = x2 + (forward ? -bend : bend);
    const path = svg('path', { d: `M${x1} ${y1} C${c1} ${y1} ${c2} ${y2} ${x2} ${y2}` });
    path.dataset.from = link.from;
    path.dataset.to = link.to;
    // Arrows between features stay hidden until one of their screens is picked, to keep the overview clean.
    path.classList.toggle('far', family(link.from) !== family(link.to));
    wires.append(path);
  }
}

/** Highlight one screen: orange arrows (numbered like its areas) lead out, green ones lead in. */
function select(id, move = true) {
  selected = id;
  if (location.hash !== `#${id ?? ''}`) history.replaceState(null, '', id ? `#${id}` : location.pathname);
  const out = id ? outOf(id) : [], back = id ? into(id) : [];
  $('#map').classList.toggle('focused', !!id);
  for (const fig of document.querySelectorAll('figure')) {
    fig.classList.toggle('on', fig.dataset.id === id);
    fig.classList.toggle('near', [...out.map((l) => l.to), ...back.map((l) => l.from)].includes(fig.dataset.id));
  }
  $('#wires').querySelectorAll(':scope > g').forEach((g) => g.remove());
  for (const path of $('#wires').querySelectorAll(':scope > path')) {
    const on = path.dataset.from === id, coming = !on && path.dataset.to === id;
    path.classList.toggle('on', on);
    path.classList.toggle('in', coming);
    if (on || coming) $('#wires').append(path); // draw above the faint ones
  }
  for (const a of document.querySelectorAll('#list a')) a.setAttribute('aria-current', a.hash === `#${id}`);
  $('#panel').hidden = !id;
  if (!id) return;
  // Number each arrow where it arrives, matching the number on the tapped area.
  out.forEach((link, i) => {
    const path = [...$('#wires').querySelectorAll(':scope > path.on')].filter((p) => p.dataset.to === link.to)[out.slice(0, i).filter((l) => l.to === link.to && l.rect).length];
    if (!path || !link.rect) return;
    const at = path.getPointAtLength(Math.max(0, path.getTotalLength() - 28));
    const g = svg('g', {});
    g.append(svg('circle', { cx: at.x, cy: at.y, r: 11 }), Object.assign(svg('text', { x: at.x, y: at.y + 5 }), { textContent: i + 1 }));
    $('#wires').append(g);
  });
  const screen = byId.get(id);
  $('#title').textContent = screen.title;
  $('#note').textContent = screen.note;
  const item = (text, target) => {
    const li = el('li');
    const a = el('a', { textContent: byId.get(target)?.title ?? target });
    a.onclick = () => select(target);
    li.append(text, a);
    return li;
  };
  $('#out').replaceChildren(...out.map((l) => item(`${GESTURE[l.gesture]} “${l.label}” → `, l.to)));
  $('#in').replaceChildren(...back.map((l) => item(`${GESTURE[l.gesture]} “${l.label}” từ `, l.from)));
  if (move) focusOn([id, ...out.map((l) => l.to)]);
}

/** Pan and zoom so these screens are all in view. */
function focusOn(ids) {
  const points = ids.map((i) => pos.get(i)).filter(Boolean);
  const x0 = Math.min(...points.map((p) => p[0])), y0 = Math.min(...points.map((p) => p[1]));
  const x1 = Math.max(...points.map((p) => p[0] + W)), y1 = Math.max(...points.map((p) => p[1] + H + 40));
  fit(x0, y0, x1, y1);
}

function fit(x0, y0, x1, y1) {
  const box = $('#map').getBoundingClientRect();
  view.k = Math.min(1.4, (box.width - 60) / (x1 - x0), (box.height - 60) / (y1 - y0));
  view.x = box.width / 2 - ((x0 + x1) / 2) * view.k;
  view.y = box.height / 2 - ((y0 + y1) / 2) * view.k;
  applyView();
}

function zoom(factor, mx, my) {
  const k = Math.min(3, Math.max(0.04, view.k * factor));
  view.x = mx - ((mx - view.x) * k) / view.k;
  view.y = my - ((my - view.y) * k) / view.k;
  view.k = k;
  applyView();
}

// Drag to pan, two fingers or the wheel to zoom, a still press selects.
const pointers = new Map();
let travelled = 0, pressed = null;
$('#map').onpointerdown = (e) => {
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) { travelled = 0; pressed = e.target; }
};
window.addEventListener('pointermove', (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const dx = e.clientX - last[0], dy = e.clientY - last[1];
  const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
  if (other) {
    const box = $('#map').getBoundingClientRect();
    zoom(Math.hypot(e.clientX - other[0], e.clientY - other[1]) / Math.hypot(last[0] - other[0], last[1] - other[1]),
      (e.clientX + other[0]) / 2 - box.left, (e.clientY + other[1]) / 2 - box.top);
  } else {
    view.x += dx;
    view.y += dy;
    applyView();
  }
  travelled += Math.abs(dx) + Math.abs(dy);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
});
window.addEventListener('pointercancel', (e) => pointers.delete(e.pointerId));
window.addEventListener('pointerup', (e) => {
  if (!pointers.delete(e.pointerId) || pointers.size || travelled > 6 || !pressed) return;
  const spot = pressed.closest('.spot'), fig = pressed.closest('figure');
  // A marked area jumps to the screen it opens; the rest of a screen selects that screen.
  if (spot && ($('#board').classList.contains('hints') || fig.classList.contains('on'))) select(spot.dataset.to);
  else select(fig?.dataset.id ?? null, false);
});
$('#map').addEventListener('wheel', (e) => {
  e.preventDefault();
  const box = $('#map').getBoundingClientRect();
  zoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - box.left, e.clientY - box.top);
}, { passive: false });

$('#theme').onclick = (e) => {
  if (!e.target.dataset.v) return;
  theme = e.target.dataset.v;
  for (const b of $('#theme').children) b.setAttribute('aria-pressed', b === e.target);
  for (const fig of document.querySelectorAll('figure')) {
    const img = fig.querySelector('img'), id = fig.dataset.id;
    img.onerror = () => { img.onerror = null; img.src = `shots/light/${id}.webp`; };
    img.src = src(id);
  }
};
$('#hints').onchange = (e) => $('#board').classList.toggle('hints', e.target.checked);
$('#links').onchange = (e) => $('#wires').classList.toggle('off', !e.target.checked);
$('#fit').onclick = () => { select(null); fit(0, 0, ...size); };
$('#close').onclick = () => select(null);

fetch('manifest.json', { cache: 'no-cache' }).then((r) => r.json()).then((json) => {
  data = json;
  byId = new Map(data.screens.map((s) => [s.id, s]));
  $('#board').classList.add('hints');
  $('#count').textContent = `${data.screens.length} màn hình · ${data.links.length} liên kết`;
  let group = null;
  for (const s of data.screens) {
    if (s.group !== group) {
      group = s.group;
      $('#list').append(el('h2', { textContent: data.groups?.[group] ?? group }));
    }
    const a = el('a', { href: `#${s.id}`, textContent: s.title });
    a.onclick = (e) => { e.preventDefault(); select(s.id); };
    $('#list').append(a);
  }
  const wanted = location.hash.slice(1);
  build();
  if (byId.has(wanted)) select(wanted);
  else fit(0, 0, ...size);
});
