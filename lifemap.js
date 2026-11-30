/* Onward — "Everything is connected": a network map of how a new disability touches every part of life.
   Inspired by network-graph editorial graphics: hubs, starburst lines, numbered index. Tap a hub to explore. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic } = A;
const main = document.getElementById('main');

const HUBS = [
  { id: 'medical', t: 'Medical', go: '#/care', x: 'Hospitals, rehab and the doctors who guide recovery.', s: ['Diagnosis', 'Hospital stay', 'Inpatient rehab', 'Specialists', 'Tests & imaging', 'Follow-up visits', 'Bladder & bowel care', 'Skin care'] },
  { id: 'pain', t: 'Pain', go: '#/resources/nervepain', x: 'Nerve pain, spasms and overuse pain affect sleep, mood and activity.', s: ['Nerve pain', 'Spasms', 'Shoulder pain', 'Pain doctor', 'Medicine', 'Sleep'] },
  { id: 'insurance', t: 'Health insurance', go: '#/resources/medicaid', x: 'Decides what care, equipment and therapy gets paid for.', s: ['Medicare', 'Medicaid', 'Private plan', 'Prior approvals', 'Denials & appeals', 'COBRA'] },
  { id: 'otherins', t: 'Insurance', go: '#/resources/legal', x: 'Disability, accident and life insurance can replace lost income.', s: ['Short-term disability', 'Long-term disability', 'Auto / accident claim', 'Life insurance', "Workers' comp"] },
  { id: 'money', t: 'Financial', go: '#/resources/national', x: 'Income often drops while costs rise. Benefits help close the gap.', s: ['SSDI', 'SSI', 'ABLE account', 'Bills & debt', 'Savings', 'Budget'] },
  { id: 'work', t: 'Work', go: '#/resources/work', x: 'Returning to work, school or a new career, with the right support.', s: ['Vocational rehab', 'Training', 'Accommodations', 'Ticket to Work', 'New career'] },
  { id: 'job', t: 'Impact on job', go: '#/resources/work', x: 'Leave, job protection and what to tell your employer.', s: ['FMLA leave', 'Telling HR', 'Job protection', 'Reduced hours', 'Benefits counseling'] },
  { id: 'dme', t: 'Equipment', go: '#/plan/equip', x: 'Durable medical equipment: the wheelchair and everything around it.', s: ['Wheelchair', 'Cushion', 'Shower chair', 'Hospital bed', 'Transfer board', 'Supplier', 'Repairs'] },
  { id: 'exercise', t: 'Exercise', go: '#/resources/activity', x: 'Staying strong protects your heart, weight, mood and shoulders.', s: ['PT / OT', 'Adaptive fitness', 'Strength', 'Weight', 'Adaptive sports'] },
  { id: 'family', t: 'Family', go: '#/resources/caregiver', x: 'Roles change for partners, kids and parents. Everyone adjusts.', s: ['Partner', 'Children', 'Parents', 'Caregiving', 'Respite', 'Family counseling'] },
  { id: 'social', t: 'Social', go: '#/resources/groups', x: 'Friendships, dating and getting out look different, and still matter.', s: ['Friends', 'Dating', 'Going out', 'Accessible places', 'Faith community'] },
  { id: 'isolation', t: 'Isolation', go: '#/resources/mental', x: 'Barriers and pain can cut people off. Connection is part of recovery.', s: ['Loneliness', 'Depression', 'Transportation', 'Counseling', '988'] },
  { id: 'community', t: 'Community', go: '#/resources/groups', x: 'People who have been there: mentors, support groups and advocacy.', s: ['Peer mentors', 'Support groups', 'Online groups', 'Advocacy', 'Events'] },
  { id: 'animals', t: 'Animals', go: '#/resources/community', x: 'Service dogs and pets bring help, routine and companionship.', s: ['Service dog', 'Pets', 'Therapy animals', 'Pet care help'] },
  { id: 'resources', t: 'Resources', go: '#/resources', x: 'Programs that connect the pieces: independent living, 211, advocates.', s: ['Independent living center', '211', 'Protection & advocacy', 'Assistive tech programs', 'Paratransit'] },
  { id: 'studies', t: 'Medical studies', go: '#/resources/condition', x: 'Research studies and clinical trials, plus what new science means for you.', s: ['Clinical trials', 'Model Systems', 'New treatments', 'Research news'] }
];
const LINKS = [['medical','pain'],['medical','insurance'],['medical','dme'],['medical','studies'],['medical','exercise'],['insurance','dme'],['insurance','money'],['insurance','job'],['otherins','money'],['money','work'],['money','family'],['money','dme'],['work','job'],['job','otherins'],['pain','isolation'],['pain','exercise'],['family','social'],['social','isolation'],['isolation','community'],['community','animals'],['animals','isolation'],['exercise','community'],['dme','exercise'],['resources','money'],['resources','community'],['resources','work'],['resources','studies'],['family','pain'],['social','community']];
const byId = Object.fromEntries(HUBS.map(h => [h.id, h]));
const near = id => LINKS.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);

/* deterministic layout */
let rs = 11; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const W = 1000, H = 1180;
function layout() {
  rs = 11;
  const P = HUBS.map((h, i) => { const a = i / HUBS.length * 6.283; return { x: W / 2 + Math.cos(a) * 330, y: H / 2 + Math.sin(a) * 400, vx: 0, vy: 0 }; });
  const idx = Object.fromEntries(HUBS.map((h, i) => [h.id, i]));
  for (let it = 0; it < 600; it++) {
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y, d2 = dx * dx + dy * dy + 1, f = 150000 / d2, d = Math.sqrt(d2);
      P[i].vx -= f * dx / d; P[i].vy -= f * dy / d; P[j].vx += f * dx / d; P[j].vy += f * dy / d;
    }
    for (const [a, b] of LINKS) { const p = P[idx[a]], q = P[idx[b]], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), f = (d - 280) * 0.02; p.vx += f * dx / d; p.vy += f * dy / d; q.vx -= f * dx / d; q.vy -= f * dy / d; }
    for (const p of P) { p.vx += (W / 2 - p.x) * 0.004; p.vy += (H / 2 - p.y) * 0.004; p.x += p.vx * 0.5; p.y += p.vy * 0.5; p.vx *= 0.6; p.vy *= 0.6; p.x = Math.max(120, Math.min(W - 120, p.x)); p.y = Math.max(110, Math.min(H - 110, p.y)); }
  }
  return P;
}
let POS = null;

function svgMap(sel) {
  POS = POS || layout(); rs = 29;
  const P = POS, idx = Object.fromEntries(HUBS.map((h, i) => [h.id, i]));
  const hot = sel ? new Set([sel, ...near(sel)]) : null;
  let bursts = '', tiles = '', hubs = '', edges = '', labels = ''; const placed = [];
  HUBS.forEach((h, i) => {
    const p = P[i], dim = hot && !hot.has(h.id) ? .18 : 1, on = sel === h.id;
    const away = Math.atan2(p.y - H / 2, p.x - W / 2);
    const nDots = 16 + h.s.length * 2;
    for (let k = 0; k < nDots; k++) {
      const a = away + (rnd() - .5) * 5.2, r = 50 + rnd() * 130, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      bursts += `<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}" class="lm-ray" style="opacity:${(on ? .7 : .32) * dim}"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.8 + rnd() * 2).toFixed(1)}" class="lm-dot" style="opacity:${.9 * dim}"/>`;
    }
    h.s.forEach((s, k) => {
      const a = away + (k - (h.s.length - 1) / 2) * 0.62 + (rnd() - .5) * .2, r = 95 + rnd() * 60, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, sz = 13 + rnd() * 8;
      tiles += `<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}" class="lm-ray lm-ray-s" style="opacity:${(on ? .9 : .45) * dim}"/><rect x="${(x - sz / 2).toFixed(0)}" y="${(y - sz * .38).toFixed(0)}" width="${sz.toFixed(0)}" height="${(sz * .76).toFixed(0)}" class="lm-tile" style="opacity:${dim}"><title>${esc(s)}</title></rect>`;
    });
    hubs += `<g class="lm-hub${on ? ' on' : ''}" data-hub="${h.id}" style="opacity:${dim}" tabindex="-1"><rect x="${p.x - 11}" y="${p.y - 11}" width="22" height="22"/><circle cx="${p.x}" cy="${p.y}" r="46" fill="transparent" stroke="none"/></g>`;
    const lw = h.t.length * 24.5 + 40, opts = [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, -2], [-1, -2], [1, 2], [-1, 2]];
    let best = null;
    for (const [sx, sy] of opts) {
      const x0 = sx > 0 ? p.x + 26 : sx < 0 ? p.x - 26 - lw : p.x - lw / 2, y0 = sy === -1 ? p.y - 54 : sy === 1 ? p.y + 16 : sy === -2 ? p.y - 100 : p.y + 62, box = [x0, y0, x0 + lw, y0 + 42];
      const out = box[0] < 6 || box[2] > W - 6;
      const hit = placed.some(q => !(box[2] < q[0] || box[0] > q[2] || box[3] < q[1] || box[1] > q[3])) || P.some((q, j) => j !== i && q.x > box[0] - 14 && q.x < box[2] + 14 && q.y > box[1] - 14 && q.y < box[3] + 14);
      const score = (out ? 10 : 0) + (hit ? 5 : 0) + (Math.abs(sy) === 2 ? .5 : 0) + (sx === 0 ? .3 : 0);
      if (!best || score < best.score) best = { score, sx, sy, box };
      if (score < .1) break;
    }
    placed.push(best.box);
    labels += `<text x="${best.sx > 0 ? p.x + 26 : best.sx < 0 ? p.x - 26 : p.x}" y="${({'-1': p.y - 20, '1': p.y + 50, '-2': p.y - 66, '2': p.y + 96})[best.sy]}" text-anchor="${best.sx > 0 ? 'start' : best.sx < 0 ? 'end' : 'middle'}" class="lm-label" style="opacity:${dim}" data-hub="${h.id}">${esc(h.t)}<tspan class="lm-n" dx="8" dy="-10">${h.s.length}</tspan></text>`;
  });
  for (const [a, b] of LINKS) {
    const p = P[idx[a]], q = P[idx[b]], lit = sel && (a === sel || b === sel);
    edges += `<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${q.x.toFixed(0)}" y2="${q.y.toFixed(0)}" class="lm-edge${lit ? ' lit' : ''}" style="opacity:${hot ? (lit ? 1 : .08) : .5}"/>`;
  }
  const cx = W / 2, cy = H / 2;
  const you = `<circle cx="${cx}" cy="${cy}" r="30" class="lm-you"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" class="lm-you-t">You</text>`;
  const spokes = HUBS.map((h, i) => `<line x1="${cx}" y1="${cy}" x2="${P[i].x.toFixed(0)}" y2="${P[i].y.toFixed(0)}" class="lm-spoke" style="opacity:${hot ? (hot.has(h.id) ? .5 : .05) : .22}"/>`).join('');
  return `<svg class="lm-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="A map of how a new disability connects to medical care, pain, insurance, money, work, family, community and more. Use the numbered list to explore each area.">
    <g class="lm-reveal">${spokes}${edges}${bursts}${tiles}</g>${you}${hubs}${labels}</svg>`;
}

let selected = null;
V.map = () => {
  main.innerHTML = `<div class="lm-wrap">
    <div class="page-h"><h1 class="lm-title">Everything is connected</h1>
    <p class="muted">A new disability touches every part of life, and each part pulls on the others. Tap any area to see what's inside and what it connects to.</p></div>
    <div class="lm-grid">
      <div class="lm-map" id="lmMap">${svgMap(selected)}</div>
      <aside class="lm-side">
        <div id="lmDetail" aria-live="polite">${detail(selected)}</div>
        <ol class="lm-index" aria-label="Areas of life">${HUBS.map((h, i) => `<li><button data-pick="${h.id}" aria-pressed="${selected === h.id}"><span>${esc(h.t)}</span><span class="lm-num">${String(i + 1).padStart(2, '0')}</span></button></li>`).join('')}</ol>
      </aside>
    </div></div>`;
  wire();
};
function detail(id) {
  if (!id) return `<div class="lm-card"><p class="lm-mono">16 areas · ${LINKS.length} connections</p><p>Pain can lead to isolation. Insurance decides equipment. Equipment shapes exercise, work and getting out. Start anywhere.</p></div>`;
  const h = byId[id], n = near(id);
  return `<div class="lm-card on"><p class="lm-mono">${String(HUBS.indexOf(h) + 1).padStart(2, '0')} / ${esc(h.t)}</p><h2>${esc(h.t)}</h2><p>${esc(h.x)}</p>
    <div class="chips lm-sub">${h.s.map(s => `<span class="lm-chip">${esc(s)}</span>`).join('')}</div>
    <p class="lm-mono" style="margin-top:14px">Connects to</p>
    <div class="chips">${n.map(k => `<button class="chip" data-pick="${k}">${esc(byId[k].t)}</button>`).join('')}</div>
    <a class="btn block" style="margin-top:16px" href="${h.go}">Go to ${esc(h.t)} help</a></div>`;
}
function pick(id) {
  selected = selected === id ? null : id;
  document.getElementById('lmMap').innerHTML = svgMap(selected);
  document.getElementById('lmDetail').innerHTML = detail(selected);
  document.querySelectorAll('.lm-index [data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === selected));
  wire(true);
  if (selected && innerWidth < 900) document.getElementById('lmDetail').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function wire(again) {
  main.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => pick(b.dataset.pick));
  main.querySelectorAll('.lm-svg [data-hub]').forEach(g => g.addEventListener('click', () => pick(g.dataset.hub)));
  if (again) document.querySelector('.lm-reveal')?.classList.add('done');
}
})();
