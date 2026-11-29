/* Onward — living background: wireframe hills, low-poly trees, a winding road toward the sun,
   and people in wheelchairs rolling through it. Pure canvas 2D, no libraries.
   Calm by design: 30 fps cap, pauses when hidden, a single still frame when motion is reduced. */
(() => {
'use strict';
const cv = document.createElement('canvas');
cv.id = 'scene'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');

let W = 0, H = 0, F = 0, HOR = 0, dpr = 1;
let enabled = true, still = false, running = false, last = 0, t = 0, mode = 'page';
let pal = {}, horizonPx = 0;

/* ---------- world ---------- */
const CAMH = 4.2, ZMAX = 64, XR = 26;
const road = z => 2.4 * Math.sin(z * 0.085 + 0.4) + z * 0.035 - 0.4;
const smooth = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function height(x, z) {
  let h = 0.95 * Math.sin(x * 0.33 + z * 0.11) + 0.6 * Math.sin(x * 0.12 - z * 0.07 + 1.3) + 0.35 * Math.sin(z * 0.21 + x * 0.47) + 0.7;
  const d = Math.abs(x - road(z));
  return h * (0.25 + 0.75 * smooth((d - 0.6) / 3.2));
}
const proj = (x, z, y) => [W / 2 + x * F / z, HOR + (CAMH - y) * F / z];

const ZROWS = []; for (let z = 2; z < ZMAX; z *= 1.075) ZROWS.push(z);
const XCOLS = []; for (let x = -XR; x <= XR; x += 1.3) XCOLS.push(x);
const zRowsAll = () => ZROWS;
/* ground height exactly as the grid line draws it (straight segments between grid points) */
function gridY(x, z) {
  const j = Math.max(0, Math.min(XCOLS.length - 2, Math.floor((x + XR) / 1.3)));
  const x0 = XCOLS[j], x1 = XCOLS[j + 1], k = (x - x0) / (x1 - x0);
  return height(x0, z) * (1 - k) + height(x1, z) * k;
}
function gridBilinear(x, z) {
  let i = 0; while (i < ZROWS.length - 2 && ZROWS[i + 1] < z) i++;
  const z0 = ZROWS[i], z1 = ZROWS[i + 1], kz = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
  return gridY(x, z0) * (1 - kz) + gridY(x, z1) * kz;
}
function groundAt(x, z) {
  const rc = road(z), d = Math.abs(x - rc), g = gridBilinear(x, z);
  if (d > 1.1) return g;
  const L = height(rc - 0.75, z), R = height(rc + 0.75, z), k = Math.max(0, Math.min(1, (x - (rc - 0.75)) / 1.5));
  const band = L * (1 - k) + R * k + 0.02;
  return d <= 0.75 ? band : band + (g - band) * smooth((d - 0.75) / 0.35);
}
/* seeded random so the scene is the same on every visit */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const trees = [];
for (let i = 0; i < 110; i++) {
  const z = 3 + rnd() * 56, x = (rnd() * 2 - 1) * (XR * 0.9) * (0.35 + z / ZMAX);
  if (Math.abs(x - road(z)) < 1.9) continue;
  trees.push({ x, z, h: 1.1 + rnd() * 1.6, kind: rnd() < 0.42 ? 'pine' : 'round', sides: 6 + Math.floor(rnd() * 3), tw: rnd() * 6.28 });
}
/* three riders wander the hills; two ride the road up and over the top of the hill, evenly spaced */
const ROAD_START = 3.0, ROAD_END = 48, ROAD_FADE = 38;
const riders = [];
for (let i = 0; i < 3; i++) riders.push({ roadie: false, z: [6, 10, 15][i], x: 0, th: rnd() * 6.283, v: 0.6, turn: 0, spin: rnd() * 6, dir: 1, a: 1 });
for (let i = 0; i < 2; i++) { const z = ROAD_START + i * (ROAD_END - ROAD_START) / 2; riders.push({ roadie: true, z, x: road(z), th: 1.4, v: 0.78, spin: rnd() * 6, dir: 1, a: 1 }); }
riders.forEach((r, i) => r.id = [0, 1, 2, 3, 4][i]);
const MIX = ['#5EEAB0', '#B8F25C', '#FFC145', '#FF5FB0', '#A77BFF', '#5CCBFF'];
const MIX_DAY = ['#16936A', '#5C8A12', '#B87A00', '#C9306F', '#6A3FD6', '#1D78C2'];
const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.1, p: rnd() * 6.28 }));

/* ---------- palette from CSS ---------- */
const hex = s => { s = s.trim(); if (s.startsWith('#')) { if (s.length === 4) s = '#' + [...s.slice(1)].map(c => c + c).join(''); return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); } return [255, 255, 255]; };
function readPalette() {
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n);
  pal = { sky1: g('--sky-1').trim() || '#0B1626', sky2: g('--sky-2').trim() || '#1C4C7A',
    l: [hex(g('--line-a') || '#5BA4E6'), hex(g('--line-b') || '#7FD1C6'), hex(g('--line-c') || '#F2C76E')],
    rider: g('--rider').trim() || '#FF6B57', sun: g('--sun').trim() || '#FBEFD3', road: g('--road').trim() || '#F6E7C4',
    stars: g('--stars').trim() === '1', alpha: parseFloat(g('--scene-alpha')) || 1 };
}
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
function colAt(sx, a) {
  const k = Math.max(0, Math.min(1, sx / W)), c = k < 0.5 ? mix(pal.l[0], pal.l[1], k * 2) : mix(pal.l[1], pal.l[2], (k - 0.5) * 2);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

/* ---------- drawing ---------- */
function size() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const portrait = H > W * 1.15;
  F = portrait ? W * 1.3 : Math.max(H, W * 0.75) * 0.95;
  HOR = H * (mode === 'hero' ? (portrait ? 0.54 : 0.52) : (portrait ? 0.34 : 0.36));
  if (mode === 'hero' && horizonPx) HOR = Math.min(H * 0.7, Math.max(HOR, horizonPx));
}
const zRows = ZROWS, xCols = XCOLS;

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, HOR + H * 0.1);
  g.addColorStop(0, pal.sky1); g.addColorStop(1, pal.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (pal.stars) for (const s of stars) {
    if (s.y * HOR > HOR - 10) continue;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.8 + s.p);
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(s.x * W, s.y * HOR, s.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const r = Math.max(22, Math.min(W, H) * 0.055), sx = W * 0.64, sy = mode === 'hero' ? HOR + r * 0.15 : HOR - Math.min(H * 0.11, 90);
  const glow = ctx.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 4.2);
  glow.addColorStop(0, 'rgba(255,230,176,.45)'); glow.addColorStop(1, 'rgba(255,230,176,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - r * 5, sy - r * 5, r * 10, r * 10);
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.fill();
}
function drawGrid() {
  ctx.lineWidth = 1;
  for (let i = zRows.length - 1; i >= 0; i--) {
    const z = zRows[i], a = 0.5 * (1 - z / ZMAX) + 0.06;
    ctx.beginPath();
    xCols.forEach((x, j) => { const [px, py] = proj(x, z, height(x, z)); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, colAt(0, a)); g.addColorStop(0.5, colAt(W / 2, a)); g.addColorStop(1, colAt(W, a));
    ctx.strokeStyle = g; ctx.stroke();
  }
  for (const x of xCols) {
    ctx.beginPath();
    zRows.forEach((z, j) => { const [px, py] = proj(x, z, height(x, z)); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    const [px] = proj(x, 8, 0);
    const g = ctx.createLinearGradient(0, HOR, 0, H);
    g.addColorStop(0, colAt(px, 0.05)); g.addColorStop(1, colAt(px, 0.3));
    ctx.strokeStyle = g; ctx.stroke();
  }
}
function drawRoad() {
  const L = [], R = [];
  for (let z = 2.8; z < ZMAX * 0.8; z *= 1.05) {
    const x = road(z), w = 0.75, y = height(x, z) + 0.02;
    L.push(proj(x - w, z, y)); R.push(proj(x + w, z, y));
  }
  ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath(); ctx.fillStyle = pal.road; ctx.globalAlpha = 0.9 * pal.alpha; ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath();
  for (let z = 2.8, i = 0; z < ZMAX * 0.8; z *= 1.05, i++) { const [x, y] = proj(road(z), z, height(road(z), z) + 0.03); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.setLineDash([7, 9]); ctx.strokeStyle = 'rgba(28,76,122,.45)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
}
function drawTree(tr) {
  const y0 = height(tr.x, tr.z), [bx, by] = proj(tr.x, tr.z, y0), s = F / tr.z;
  if (bx < -60 || bx > W + 60 || by < HOR - 5) return;
  const a = Math.min(0.95, 0.25 + 1.2 * (1 - tr.z / ZMAX)), h = tr.h * s, sway = Math.sin(t * 0.6 + tr.tw) * h * 0.01;
  ctx.lineWidth = Math.max(0.6, s * 0.018);
  ctx.strokeStyle = colAt(bx, a); ctx.fillStyle = colAt(bx, a * 0.14);
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + sway, by - h * 0.32); ctx.stroke();
  if (tr.kind === 'pine') {
    for (let k = 0; k < 2; k++) {
      const top = by - h * (0.95 - k * 0.22), base = by - h * (0.28 + k * 0.18), w = h * (0.34 - k * 0.08);
      ctx.beginPath(); ctx.moveTo(bx + sway, top); ctx.lineTo(bx + w, base); ctx.lineTo(bx - w, base); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + sway, top); ctx.lineTo(bx + w * 0.15, base); ctx.stroke();
    }
  } else {
    const cx = bx + sway, cy = by - h * 0.62, rx = h * 0.36, ry = h * 0.34, n = tr.sides;
    const pts = Array.from({ length: n }, (_, i) => { const an = (i / n) * 6.283 + tr.tw; return [cx + Math.cos(an) * rx, cy + Math.sin(an) * ry]; });
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); const c2 = [cx - rx * 0.15, cy - ry * 0.1];
    pts.forEach(([x, y], i) => { if (i % 2 === 0) { ctx.moveTo(c2[0], c2[1]); ctx.lineTo(x, y); } }); ctx.stroke();
  }
}
/* a person in a wheelchair, side view, facing dir (1 right / -1 left) */
function drawRider(r) {
  const x = r.x;
  const [bx, by] = proj(x, r.z, groundAt(x, r.z)), s = F / r.z;
  if (bx < -80 || bx > W + 80) return;
  const R = s * 0.26, dir = r.dir || 1, lw = Math.max(1.3, R * 0.16);
  const [ax, ay] = proj(x - 0.35, r.z, groundAt(x - 0.35, r.z)), [cx2, cy2] = proj(x + 0.35, r.z, groundAt(x + 0.35, r.z));
  const tilt = Math.max(-0.45, Math.min(0.45, Math.atan2(cy2 - ay, cx2 - ax)));
  if (r.a <= 0.01) return;
  const A = r.a;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); ctx.scale(dir, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const glow = (fn, w) => { ctx.beginPath(); fn(); ctx.globalAlpha = 0.22 * A; ctx.lineWidth = w * 3; ctx.stroke(); ctx.globalAlpha = A; ctx.lineWidth = w; ctx.stroke(); };
  const rc = pal.rider === 'mixed' ? (pal.stars ? MIX : MIX_DAY)[r.id % MIX.length] : pal.rider;
  ctx.strokeStyle = rc; ctx.fillStyle = rc;
  // chair: big wheel, caster, seat, back, footrest
  glow(() => {
    ctx.arc(0, -R, R, 0, 6.283);
    ctx.moveTo(R * 1.62 + R * 0.22, -R * 0.22); ctx.arc(R * 1.62, -R * 0.22, R * 0.22, 0, 6.283);
    ctx.moveTo(-R * 0.45, -R * 2.3); ctx.lineTo(-R * 0.25, -R * 1.25); ctx.lineTo(R * 1.05, -R * 1.25); ctx.lineTo(R * 1.62, -R * 0.22);
  }, lw);
  ctx.beginPath();
  for (let i = 0; i < 2; i++) { const an = r.spin + i * 1.571; ctx.moveTo(Math.cos(an) * R, -R + Math.sin(an) * R); ctx.lineTo(-Math.cos(an) * R, -R - Math.sin(an) * R); }
  ctx.globalAlpha = 0.7 * A; ctx.lineWidth = lw * 0.45; ctx.stroke(); ctx.globalAlpha = A;
  // person: thigh, shin, foot, torso, arm on the push rim, head
  const pa = -2.0 + Math.sin(r.spin * 0.9) * 0.4, hx = Math.cos(pa) * R * 0.86, hy = -R + Math.sin(pa) * R * 0.86;
  glow(() => {
    ctx.moveTo(R * 0.05, -R * 1.5); ctx.lineTo(R * 1.15, -R * 1.55); ctx.lineTo(R * 1.35, -R * 0.55); ctx.lineTo(R * 1.7, -R * 0.55);
    ctx.moveTo(R * 0.05, -R * 1.5); ctx.lineTo(-R * 0.05, -R * 2.85);
    ctx.moveTo(-R * 0.05, -R * 2.6); ctx.lineTo((hx - R * 0.05) / 2 + R * 0.35, (hy - R * 2.6) / 2); ctx.lineTo(hx, hy);
  }, lw * 1.35);
  ctx.beginPath(); ctx.arc(R * 0.02, -R * 3.38, R * 0.42, 0, 6.283); ctx.fill();
  ctx.restore(); ctx.globalAlpha = 1;
}
const angTo = (from, to) => { let d = to - from; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return d; };
const scr = r => [W / 2 + r.x * F / r.z, HOR + CAMH * F / r.z];
function step(dt) {
  t += dt;
  for (const r of riders) {
    const before = W / 2 + r.x * F / r.z;
    if (r.roadie) {
      r.z += r.v * dt;
      if (r.z > ROAD_END) r.z = ROAD_START;                         // over the crest, then a new trip begins off-screen below
      r.x = road(r.z);
      r.a = r.z > ROAD_FADE ? Math.max(0, 1 - (r.z - ROAD_FADE) / (ROAD_END - ROAD_FADE)) : Math.min(1, (r.z - ROAD_START) / 1.2);
    } else {
      const vis = z => Math.max(0.6, (W / 2 - 30) * z / F);
      if (!r.placed) { r.placed = true; r.x = (r.id - 1) * vis(r.z) * 0.6; r.v = (0.8 + rnd() * 0.4) / 2; }
      if (r.wx === undefined || Math.hypot(r.wx - r.x, r.wz - r.z) < 0.9 || Math.random() < dt * 0.04) {
        r.wz = 4.5 + Math.pow(Math.random(), 1.4) * 15; const v = vis(r.wz) * 0.85; r.wx = (Math.random() * 2 - 1) * v;
      }
      let ax = r.wx - r.x, az = r.wz - r.z;
      const [sx, sy] = scr(r);
      for (const o of riders) {
        if (o === r || o.a < 0.2) continue;
        const dx = r.x - o.x, dz = r.z - o.z, d = Math.hypot(dx, dz);
        if (d < 3.2 && d > 0.001) { const k = (3.2 - d) * 1.6; ax += dx / d * k; az += dz / d * k; }
        const [ox, oy] = scr(o), sd = Math.hypot(sx - ox, sy - oy), need = 110;
        if (sd < need) { const k = (need - sd) / need * 4; ax += (sx >= ox ? 1 : -1) * k; az += (sy <= oy ? 1 : -1) * k * 0.6; if (r.wx !== undefined && Math.sign(r.wx - o.x) !== Math.sign(r.x - o.x)) r.wx = undefined; }
      }
      const want = Math.atan2(az, ax) + Math.sin(t * 0.7 + r.id * 3) * 0.25;
      r.th += angTo(r.th, want) * Math.min(1, dt * 2.2);
      r.x += Math.cos(r.th) * r.v * dt;
      r.z = Math.max(3.6, Math.min(22, r.z + Math.sin(r.th) * r.v * dt));
      r.a = 1;
      /* hard minimum gap on screen: slide sideways away from anyone too close */
      for (const o of riders) {
        if (o === r || o.a < 0.2) continue;
        const [px, py] = scr(r), [ox, oy] = scr(o), sd = Math.hypot(px - ox, py - oy), need = 120;
        if (sd < need) {
          const push = (need - sd) * 0.12, side = px === ox ? (r.id % 2 ? 1 : -1) : Math.sign(px - ox);
          r.x += side * push * r.z / F;
          if (Math.abs(py - oy) < need * .6) r.z += (py > oy ? -1 : 1) * push * 0.004 * r.z;
        }
      }
    }
    const after = W / 2 + r.x * F / r.z, dx = after - before;
    if (Math.abs(dx) > 0.04) r.dir = dx > 0 ? 1 : -1;
    r.spin += r.v * dt / 0.3;
  }
}
function frame() {
  ctx.clearRect(0, 0, W, H);
  drawSky(); drawGrid(); drawRoad();
  const items = trees.map(o => ({ z: o.z, d: () => drawTree(o) })).concat(riders.map(o => ({ z: o.z, d: () => drawRider(o) })));
  items.sort((a, b) => b.z - a.z).forEach(o => o.d());
}
function loop(now) {
  if (!running) return;
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  if (dt >= 1 / 31) { last = now; step(dt); frame(); }
  requestAnimationFrame(loop);
}
function start() {
  cv.style.display = enabled ? 'block' : 'none';
  if (!enabled) { running = false; return; }
  readPalette(); size();
  const reduce = document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  still = reduce;
  if (still || document.hidden) { running = false; t = 3; step(0); frame(); return; }
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
}
window.addEventListener('resize', () => { size(); if (!running && enabled) frame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else start(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', start);
window.__onwardRiders = riders;
window.OnwardRiderColors = () => (pal.stars ? MIX : MIX_DAY);
window.OnwardScene = {
  refresh: start,
  set(opts) { if ('enabled' in opts) enabled = opts.enabled; if ('horizonPx' in opts) horizonPx = opts.horizonPx; if (opts.mode && opts.mode !== mode) { mode = opts.mode; document.documentElement.dataset.scene = mode; } start(); }
};
start();
})();
