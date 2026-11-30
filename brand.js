/* Onward wordmark (#29): sunrise "nward" with a wheelchair-wheel O, under a dotted map route.
   A person in a wheelchair rolls along the route to the pin. Calm loop; still when motion is reduced. */
(() => {
'use strict';
const rad = d => d * Math.PI / 180;
function wheelSVG() {
  let sp = '';
  for (let i = 0; i < 24; i++) { const a = i * 15, s = i % 2 ? 28 : -28; sp += `<line x1="${(50 + 6 * Math.cos(rad(a))).toFixed(1)}" y1="${(50 + 6 * Math.sin(rad(a))).toFixed(1)}" x2="${(50 + 31 * Math.cos(rad(a + s))).toFixed(1)}" y2="${(50 + 31 * Math.sin(rad(a + s))).toFixed(1)}"/>`; }
  return `<svg class="bm-o" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41.5" fill="none" stroke="var(--bm-tire)" stroke-width="8"/><circle cx="50" cy="50" r="36.5" fill="none" stroke="var(--bm-rim)" stroke-width="2.6"/><circle cx="50" cy="50" r="31.5" fill="none" stroke="var(--bm-rim)" stroke-width="1.8"/><g stroke="var(--bm-rim)" stroke-width=".9" opacity=".85">${sp}</g><circle cx="50" cy="50" r="7" fill="#FF6B57"/><circle cx="50" cy="50" r="2.4" fill="var(--paper)"/></svg>`;
}
const ROUTE = 'M14 70 C 79 4, 162 8, 223 32 S 316 56, 338 36';
/* side view: person in a wheelchair facing right; origin at the ground under the big wheel */
const RIDER = `<g class="bm-rider" fill="none" stroke="var(--bm-rider)" stroke-linecap="round" stroke-linejoin="round">
  <g class="bm-spin"><circle cx="0" cy="-8" r="8" stroke-width="2.4"/><path d="M-5.6 -13.6 L5.6 -2.4 M5.6 -13.6 L-5.6 -2.4" stroke-width="1.1"/></g>
  <circle cx="12.5" cy="-2" r="2" stroke-width="1.8"/>
  <path d="M-3.2 -19 L-1.8 -10 L8.6 -10 L12.5 -2" stroke-width="2.2"/>
  <path d="M0.6 -12 L9.3 -12.4 L11 -4.6 L13.6 -4.6" stroke-width="2.8"/>
  <path d="M0.6 -12 L-0.2 -23" stroke-width="3"/>
  <path class="bm-arm" d="M-0.2 -21 L4.4 -15.5 L-4.6 -13.2" stroke-width="2.4"/>
  <circle cx="0.2" cy="-27.4" r="3.4" fill="var(--bm-rider)" stroke="none"/>
</g>`;
function markHTML(cls = '', opt = {}) {
  return `<span class="brandmark ${cls}" role="img" aria-label="Onward">
    <svg class="bm-route" viewBox="0 0 360 80" aria-hidden="true">
      <defs><linearGradient id="bmg${cls}" gradientUnits="userSpaceOnUse" x1="0" x2="360" y1="0" y2="0"><stop offset="0" stop-color="var(--bm-a)"/><stop offset=".55" stop-color="var(--bm-b)"/><stop offset="1" stop-color="var(--bm-c)"/></linearGradient></defs>
      <path class="bm-path" d="${ROUTE}" fill="none" stroke="url(#bmg${cls})" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <circle cx="14" cy="70" r="7" fill="none" stroke="var(--bm-a)" stroke-width="4"/>
      <g transform="translate(338 40)"><path d="M0 -26 C -8 -26 -12 -20 -12 -15 C -12 -6 0 4 0 4 C 0 4 12 -6 12 -15 C 12 -20 8 -26 0 -26 Z" fill="var(--bm-pin)"/><circle cx="0" cy="-15" r="4" fill="var(--paper)"/></g>
      ${opt.rider === false ? '' : RIDER}
    </svg>
    <span class="bm-word">${wheelSVG()}<span class="bm-text">nward</span></span>
  </span>`;
}
window.OnwardBrand = { markHTML };

/* animation */
const reduce = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function place(svg, k, now) {
  const p = svg.querySelector('.bm-path'), r = svg.querySelector('.bm-rider'); if (!p || !r) return;
  const L = p.getTotalLength(), a = p.getPointAtLength(L * k), b = p.getPointAtLength(Math.min(L, L * k + 2));
  const ang = Math.max(-25, Math.min(25, Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI));
  r.setAttribute('transform', `translate(${a.x.toFixed(1)} ${(a.y - 1).toFixed(1)}) rotate(${ang.toFixed(1)}) scale(1.05)`);
  const spin = r.querySelector('.bm-spin'); if (spin) spin.setAttribute('transform', `rotate(${(L * k * 7) % 360} 0 -8)`);
  const arm = r.querySelector('.bm-arm'); if (arm) arm.setAttribute('transform', `rotate(${Math.sin(now / 520) * 10} -0.2 -21)`);
}
const CYCLE = 18000, TRAVEL = 14000;
/* keep the rider well inside the route: never parked on the start ring or under the pin */
const K0 = .16, K1 = .84, KSTILL = .62;
const along = t => K0 + (K1 - K0) * ease(t);
function frame(now) {
  const marks = document.querySelectorAll('.brandmark svg.bm-route');
  const still = reduce();
  marks.forEach(svg => {
    const r = svg.querySelector('.bm-rider'); if (!r) return;
    if (still) { place(svg, KSTILL, 0); r.style.opacity = 1; return; }
    const t = now % CYCLE, lap = Math.floor(now / CYCLE);
    if (r.dataset.lap !== String(lap)) { r.dataset.lap = lap; const C = window.OnwardRiderColors ? OnwardRiderColors() : null; if (C) r.style.setProperty('--bm-rider', C[lap % C.length]); }
    if (t < TRAVEL) { place(svg, along(t / TRAVEL), now); r.style.opacity = t < 600 ? t / 600 : 1; }
    else { place(svg, K1, now); r.style.opacity = Math.max(0, 1 - (t - TRAVEL) / 1400); }
  });
  if (!still && !document.hidden) requestAnimationFrame(frame);
}
let running = false;
const start = () => { if (!running || reduce()) { running = !reduce(); requestAnimationFrame(frame); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { running = false; start(); } });
new MutationObserver(() => { running = false; start(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
window.OnwardBrand.start = () => { running = false; start(); };
})();
