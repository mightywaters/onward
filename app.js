/* Onward — app logic. No accounts, no tracking: everything is saved only on this device. */
(() => {
'use strict';

/* ---------------- storage ---------------- */
const KEY = 'onward.v1';
const blank = () => ({
  onboarded: false,
  profile: { setting: '', dis: [], cause: '', age: 'adult', vet: false, zip: '' },
  done: {}, prio: {}, hidden: {}, custom: [],
  equip: [], team: [], meds: [], questions: [],
  prefs: { size: 'm', theme: 'dark', contrast: 'normal', motion: 'auto', scene: 'on', v2: 1 },
  showAll: false
});
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
S.profile = Object.assign(blank().profile, S.profile);
S.prefs = Object.assign(blank().prefs, S.prefs);
S.profile.dis = (S.profile.dis || []).filter(d => d !== 'vision' && d !== 'hearing');
S.pick = S.pick || {}; S.stepInfo = S.stepInfo || {};
if (!S.prefs.v2) { if (S.prefs.theme === 'auto') S.prefs.theme = 'dark'; S.prefs.v2 = 1; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = msg => { const l = $('#live'); l.textContent = ''; setTimeout(() => l.textContent = msg, 50); };
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
const telHref = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
const mapsHref = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const searchHref = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
function titleCase(s) {
  return String(s || '').toLowerCase().replace(/\b([a-z])([a-z']*)/g, (m, a, b) => a.toUpperCase() + b)
    .replace(/\b(Llc|Pllc|Pc|Pa|Md|Do|Lp|Inc|Ii|Iii|Iv|Upmc|Ssm|Va|Nyu|Uab|Pt|Ot|Cpo|Dme)\b/g, m => m.toUpperCase())
    .replace(/, ([A-Za-z]{2}) (\d{5})/, (m, st, z) => ', ' + st.toUpperCase() + ' ' + z);
}
function personName(full) {
  const s = String(full || '');
  if (s.includes(',')) { const [last, rest] = s.split(/,(.+)/); return titleCase((rest || '').trim() + ' ' + last.trim()); }
  return titleCase(s);
}
const fmtPhone = p => { const d = String(p || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}` : (p || ''); };
const miles = (a, b, c, d) => { const r = x => x * Math.PI / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 7917.6 * Math.asin(Math.sqrt(h)); };
const fmtMi = m => m < 10 ? m.toFixed(1) + ' mi' : Math.round(m) + ' mi';
const disLabel = id => (DISABILITIES.find(d => d.id === id) || {}).label || id;
const setLabel = id => (SETTINGS.find(s => s.id === id) || {}).label || 'Not set';


/* ---------------- line icons ---------------- */
const IC = {
  home:'<path d="M4 11.5 12 4.5l8 7V20h-5.5v-5.5h-5V20H4z"/>',
  pin:'<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  book:'<path d="M5 4.5h11.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h11.5"/>',
  list:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="m3.5 6.5 1.3 1.3L7 5.5M3.5 12l1.3 1.3L7 11"/><circle cx="5" cy="17.5" r=".6"/>',
  user:'<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  phone:'<path d="M6 3.5h3l1.6 4.6-2.1 1.3a11 11 0 0 0 6.1 6.1l1.3-2.1 4.6 1.6v3a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4 5.6a2 2 0 0 1 2-2.1z"/>',
  map:'<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chev:'<path d="m9.5 6 6 6-6 6"/>',
  back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  ext:'<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M17.5 14v4.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1H10"/>',
  alert:'<path d="M12 4 21 19.5H3z"/><path d="M12 10v4M12 16.8v.2"/>',
  pill:'<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/>',
  wheel:'<circle cx="10" cy="4.5" r="1.6"/><path d="M10 8v5h6l2.5 5.5"/><path d="M7.5 10.5a5.5 5.5 0 1 0 7.2 7.6"/>',
  hospital:'<path d="M4 20.5v-14L12 3l8 3.5v14M3 20.5h18"/><path d="M10 20.5v-4h4v4M12 8v4.5M9.75 10.25h4.5"/>',
  bed:'<path d="M3 18.5v-12M3 14h18v4.5M21 14v-1.5a3 3 0 0 0-3-3h-7.5V14"/><circle cx="6.8" cy="11.3" r="1.6"/>',
  building:'<path d="M5 20.5V4h9v16.5M14 9.5h5v11M3 20.5h18M8 7.5h3M8 11h3M8 14.5h3"/>',
  spark:'<path d="M13 3 5.5 13.5h5.5L10 21l8-11h-5.5z"/>',
  spine:'<rect x="8.5" y="3" width="7" height="3.5" rx="1.2"/><rect x="8.5" y="8.5" width="7" height="3.5" rx="1.2"/><rect x="8.5" y="14" width="7" height="3.5" rx="1.2"/><path d="M12 19.5v2"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
  heart:'<path d="M12 19.5s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.3c0 5.6-7.5 10.2-7.5 10.2z"/>',
  drop:'<path d="M12 3.5s6 6.3 6 10.8a6 6 0 0 1-12 0C6 9.8 12 3.5 12 3.5z"/>',
  case:'<rect x="3.5" y="7.5" width="17" height="12" rx="1.5"/><path d="M9 7.5V5.5h6v2M3.5 12.5h17"/>',
  lift:'<path d="M6.5 8v8M3.5 10v4M17.5 8v8M20.5 10v4M6.5 12h11"/>',
  bowl:'<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9.5 8c0-1.6 1.5-1.8 1.5-3.5M13.5 8c0-1.6 1.5-1.8 1.5-3.5"/>',
  people:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14.2a4.8 4.8 0 0 1 5 4.8"/>',
  chat:'<path d="M4.5 5.5h15v10.5H10l-5.5 4z"/>',
  door:'<path d="M6.5 20.5v-17h11v17M3.5 20.5h17M14 12.2v.3"/>',
  shirt:'<path d="M8.5 4 4 6.5l1.8 3.8 2.7-1v10.2h7V9.3l2.7 1L20 6.5 15.5 4a3.5 3.5 0 0 1-7 0z"/>',
  car:'<path d="M5 15.5 6.6 9.5h10.8l1.6 6M3.5 15.5h17v3.5h-17zM7 19v1.5M17 19v1.5"/>',
  scale:'<path d="M12 4v16M7.5 20h9M5 7.5h14"/><path d="m5 7.5-2.5 5.5a2.5 2.5 0 0 0 5 0zM19 7.5 16.5 13a2.5 2.5 0 0 0 5 0z"/>',
  landmark:'<path d="M3.5 9 12 4l8.5 5M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3.5 20h17"/>',
  flag:'<path d="M5.5 21V4h11l-2 4 2 4h-11"/>',
  shield:'<path d="M12 3.5 19 6v5.5c0 4.6-3 7.7-7 9-4-1.3-7-4.4-7-9V6z"/>',
  child:'<circle cx="12" cy="6" r="2.4"/><path d="M8 20.5l1-6.5-2.5-3M16 20.5l-1-6.5 2.5-3M9 14h6"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
  mic:'<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3"/>',
  print:'<path d="M7 8.5V3.5h10v5M7 17H4.5V10a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v7H17"/><path d="M7 14h10v6.5H7z"/>',
  share:'<path d="M12 3.5v11M8 7.5l4-4 4 4M5.5 12.5v7.5h13v-7.5"/>',
  cross:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  doc:'<path d="M6.5 3.5h8l4 4v13h-12z"/><path d="M14.5 3.5v4h4M9 12.5h6M9 16h6"/>',
  dollar:'<path d="M12 3.5v17M16 7.5h-5.5a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5H7.5"/>',
  hand:'<path d="M8.5 12.5V5.8a1.3 1.3 0 0 1 2.6 0v5.2M11.1 10V4.6a1.3 1.3 0 0 1 2.6 0V10M13.7 10.2V5.8a1.3 1.3 0 0 1 2.6 0v8.4a6.3 6.3 0 0 1-6.3 6.3 5.6 5.6 0 0 1-4.8-2.7L3.6 14a1.3 1.3 0 0 1 2.2-1.4l2.7 2.9"/>',
  question:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.7v.5M12 16.8v.2"/>',
  download:'<path d="M12 3.5v11M8 10.5l4 4 4-4M5.5 16.5v4h13v-4"/>',
  upload:'<path d="M12 14.5v-11M8 7.5l4-4 4 4M5.5 16.5v4h13v-4"/>',
  lifeline:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.8"/><path d="m6 6 3.3 3.3M18 6l-3.3 3.3M6 18l3.3-3.3M18 18l-3.3-3.3"/>',
  box:'<path d="M4 7.8 12 4l8 3.8v8.4L12 20l-8-3.8z"/><path d="M4 7.8 12 11.6l8-3.8M12 11.6V20"/>',
  dot:'<circle cx="12" cy="12" r="3"/>'
};
const ic = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[n] || IC.dot}</svg>`;
const EMO = { '🏥':'hospital','💪':'lift','🛏️':'bed','🏢':'building','🏠':'home','🏡':'people','♿':'wheel','🤸':'lift','🩺':'cross','🧠':'spark','🦴':'spine','⚡':'spark','🎯':'target','💧':'drop','🦽':'wheel','🦿':'hand','🏨':'hospital','💬':'chat','👪':'people','🤝':'people','💊':'pill','🥗':'bowl','✋':'hand','🎗️':'heart','🇺🇸':'flag','🏛️':'landmark','📍':'pin','🧾':'doc','💼':'case','🏋️':'lift','❤️':'heart','⚖️':'scale','🚪':'door','👕':'shirt','🚐':'car','🏀':'lift','🎖️':'shield','🧒':'child','🧓':'user' };
const icFor = e => ic(EMO[e] || 'dot');

/* ---------------- preferences ---------------- */
function applyPrefs() {
  const r = document.documentElement;
  r.dataset.size = S.prefs.size;
  r.dataset.theme = S.prefs.theme;
  r.dataset.contrast = S.prefs.contrast;
  if (S.prefs.motion === 'reduce') r.dataset.motion = 'reduce'; else delete r.dataset.motion;
  if (window.OnwardScene) OnwardScene.set({ enabled: S.prefs.scene !== 'off' });
}
applyPrefs();
const slot = document.getElementById('brandSlot'); if (slot && window.OnwardBrand) { slot.outerHTML = OnwardBrand.markHTML('bm-hd'); OnwardBrand.start(); }
$('#sizeBtn').addEventListener('click', () => {
  S.prefs.size = { m: 'l', l: 'xl', xl: 'm' }[S.prefs.size] || 'm'; save(); applyPrefs();
  toast({ m: 'Text size: normal', l: 'Text size: large', xl: 'Text size: extra large' }[S.prefs.size]);
});

/* alphabetical, ignoring a leading "The", "r/" or punctuation */
const sortKey = s => String(s || '').replace(/^(the\s+|r\/)/i, '').replace(/^[^a-z0-9]+/i, '').toLowerCase();
const byName = k => (a, b) => sortKey(a[k]).localeCompare(sortKey(b[k]), undefined, { numeric: true });

/* ---------------- relevance ---------------- */
/* my conditions plus related ones, so newer conditions still match the right resources */
function myDis() { const out = new Set(); (S.profile.dis || []).forEach(id => { out.add(id); ((DISABILITIES.find(d => d.id === id) || {}).f || []).forEach(x => out.add(x)); }); return [...out]; }
function disMatch(list) {
  const mine = myDis();
  if (S.showAll || !list || !mine.length || mine.includes('unsure')) return true;
  return list.some(d => mine.includes(d));
}
function relItem(it) {
  if (S.showAll) return true;
  if (it.vet && !S.profile.vet) return false;
  if (it.age && it.age !== S.profile.age) return false;
  return disMatch(it.d);
}
function relStep(st) {
  if (st.vet && !S.profile.vet) return false;
  if (st.age && st.age !== S.profile.age) return false;
  if (st.s && S.profile.setting && !st.s.includes(S.profile.setting)) return false;
  if (st.acc && S.profile.cause === 'illness') return false;
  if (st.d && S.profile.dis.length && !S.profile.dis.includes('unsure') && !st.d.some(d => myDis().includes(d))) return false;
  return true;
}
function mySteps() {
  const base = STEPS.filter(relStep).map(s => Object.assign({}, s));
  const all = base.concat(S.custom.map(c => Object.assign({ custom: true }, c)));
  const order = { now: 0, soon: 1, later: 2 };
  return all.filter(s => !S.hidden[s.id]).map(s => { s.p = S.prio[s.id] || s.p; s.done = !!S.done[s.id]; return s; })
    .sort((a, b) => (a.done - b.done) || (order[a.p] - order[b.p]));
}

/* ---------------- zip codes & distance ---------------- */
const zipFiles = {};
let zip3idx = null;
const loadDigit = d => zipFiles[d] || (zipFiles[d] = fetch('zips' + d + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }));
const loadIdx = () => zip3idx ? Promise.resolve(zip3idx) : fetch('zip3index.json').then(r => r.json()).then(j => zip3idx = j);
async function lookupZip(z) {
  if (!/^\d{5}$/.test(z)) return null;
  const f = await loadDigit(z[0]);
  return f[z] || null;
}
async function zipPatterns(lat, lng, R) {
  const idx = await loadIdx();
  const cands = Object.keys(idx).filter(p => miles(lat, lng, idx[p][0], idx[p][1]) - idx[p][2] <= R);
  if (R >= 50) return cands.map(p => p + '*');
  const digits = [...new Set(cands.map(p => p[0]))];
  const files = await Promise.all(digits.map(loadDigit));
  const all = Object.assign({}, ...files);
  const out = [];
  for (const p of cands) {
    const zs = Object.keys(all).filter(z => z.startsWith(p));
    const inside = zs.filter(z => miles(lat, lng, all[z][0], all[z][1]) <= R);
    if (!inside.length) continue;
    if (inside.length === zs.length) { out.push(p + '*'); continue; }
    const by4 = {};
    zs.forEach(z => { (by4[z.slice(0, 4)] = by4[z.slice(0, 4)] || []).push(z); });
    for (const p4 in by4) {
      const ins = by4[p4].filter(z => inside.includes(z));
      if (!ins.length) continue;
      if (ins.length === by4[p4].length) out.push(p4 + '*'); else ins.forEach(z => out.push(z + '*'));
    }
  }
  return out;
}
async function zipCoordsFor(zips) {
  const need = [...new Set(zips.map(z => z[0]))];
  const files = await Promise.all(need.map(d => loadDigit(d).catch(() => ({}))));
  return Object.assign({}, ...files);
}

/* ---------------- provider registry search (NLM Clinical Tables / NPPES) ---------------- */
const API = 'https://clinicaltables.nlm.nih.gov/api/';
async function registryQuery(kind, codes, patterns) {
  const chunks = [];
  for (let i = 0; i < patterns.length; i += 90) chunks.push(patterns.slice(i, i + 90));
  const tax = codes.map(c => 'licenses.taxonomy.code:' + c).join(' OR ');
  const reqs = chunks.map(ch => {
    const q = '(' + ch.map(p => 'addr_practice.zip:' + p).join(' OR ') + ') AND (' + tax + ')';
    const url = API + 'npi_' + kind + '/v3/search?terms=US&sf=addr_practice.country&count=500&df=NPI,name.full,provider_type,addr_practice.full,addr_practice.phone,addr_practice.zip&q=' + encodeURIComponent(q);
    return fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  });
  const res = await Promise.all(reqs);
  const rows = [];
  res.forEach(j => (j[3] || []).forEach(r => rows.push({ npi: r[0], name: r[1], type: r[2], addr: r[3], phone: r[4], zip: String(r[5] || '').slice(0, 5) })));
  return rows;
}
async function searchCare(cat, zip, onProgress) {
  const me = await lookupZip(zip);
  if (!me) throw new Error('zip');
  const radii = [5, 10, 25, 50, 100, 200].filter(r => r >= (cat.startR || 10));
  let found = [], usedR = radii[0];
  for (const R of radii) {
    usedR = R;
    onProgress && onProgress(`Searching within ${R} miles…`);
    const pats = await zipPatterns(me[0], me[1], R);
    if (!pats.length) continue;
    const rows = await registryQuery(cat.kind, cat.codes, pats);
    const coords = await zipCoordsFor(rows.map(r => r.zip).filter(Boolean));
    const seen = new Set();
    found = [];
    rows.forEach(r => {
      const c = coords[r.zip]; if (!c) return;
      const key = cat.kind === 'org' ? (r.name + '|' + r.addr).toLowerCase() : r.npi;
      if (seen.has(key)) return; seen.add(key);
      const dmi = miles(me[0], me[1], c[0], c[1]);
      if (dmi <= R) found.push(Object.assign(r, { mi: dmi, kind: cat.kind }));
    });
    if (found.length >= 12) break;
  }
  found.sort((a, b) => a.mi - b.mi);
  return { me, R: usedR, results: found.slice(0, 40) };
}

/* ---------------- voice input (where supported) ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const NUMW = { zero: 0, oh: 0, o: 0, one: 1, two: 2, to: 2, too: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
function micButton(targetId, digits) {
  if (!SR) return '';
  return `<button type="button" class="iconbtn" data-mic="${targetId}" data-digits="${digits ? 1 : 0}" aria-label="Speak instead of typing">${ic('mic')}</button>`;
}
function wireMics(root) {
  root.querySelectorAll('[data-mic]').forEach(b => b.addEventListener('click', () => {
    const inp = document.getElementById(b.dataset.mic); if (!inp || !SR) return;
    const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
    b.classList.add('rec'); say('Listening');
    rec.onresult = e => {
      let t = e.results[0][0].transcript;
      if (b.dataset.digits === '1') t = t.toLowerCase().split(/[\s-]+/).map(w => (w in NUMW ? NUMW[w] : w)).join('').replace(/\D/g, '').slice(0, 5);
      inp.value = t; inp.dispatchEvent(new Event('input')); inp.focus();
    };
    rec.onend = () => { b.innerHTML = ic('mic'); b.classList.remove('rec'); };
    rec.onerror = () => { b.innerHTML = ic('mic'); b.classList.remove('rec'); toast('Could not hear that. Please try again.'); };
    rec.start();
  }));
}

/* ---------------- shared bits ---------------- */
const back = (href, label) => `<p class="back no-print"><a class="btn secondary small" href="${href}">${ic('back')}${esc(label || 'Back')}</a></p>`;
function emergencyBanner() {
  const sci = S.profile.dis.includes('sci');
  return `<div class="banner" role="note"><span class="ico" aria-hidden="true">${ic('alert')}</span><div>
    <b>In danger? Call <a href="tel:911">911</a>.</b> In crisis? Call or text <a href="tel:988">988</a>.
    ${sci ? '<br><a href="#/urgent">Spinal cord injury warning signs (autonomic dysreflexia)</a>' : '<br><a href="#/urgent">Urgent help and warning signs</a>'}
  </div></div>`;
}
function resultCard(r, catId) {
  const nm = catId === 'idv' ? personName(r.name) : titleCase(r.name);
  const addr = titleCase(r.addr);
  const id = 'r' + r.npi;
  return `<article class="card result">
    <h3>${esc(nm)}</h3>
    <div class="meta"><span class="dist">${fmtMi(r.mi)}</span>&ensp;${esc(r.type)}</div>
    <p>${esc(addr)}${r.phone ? '<br>' + esc(fmtPhone(r.phone)) : ''}</p>
    <div class="acts">
      ${r.phone ? `<a class="btn small" href="${telHref(r.phone)}">${ic('phone')}Call</a>` : ''}
      <a class="btn small secondary" href="${mapsHref(nm + ', ' + addr)}" target="_blank" rel="noopener">${ic('map')}Directions</a>
      <button class="btn small secondary" data-save="${esc(id)}">${ic('plus')}Save to care team</button>
    </div></article>`;
}

/* ---------------- views ---------------- */
const V = {};

/* ----- Setup / onboarding ----- */
V.setup = (step) => {
  step = +step || 1;
  const total = 5, p = S.profile;
  const nav = (canNext = true) => `<div class="inputrow" style="margin-top:18px">
      ${step > 1 ? `<a class="btn secondary" href="#/setup/${step - 1}">${ic('back')}Back</a>` : ''}
      <a class="btn" style="flex:1" href="${step < total ? '#/setup/' + (step + 1) : '#/done'}">${step < total ? 'Next' : 'Finish'}</a>
    </div>
    <p style="text-align:center;margin-top:12px"><a href="${step < total ? '#/setup/' + (step + 1) : '#/done'}">Skip this question</a></p>`;
  let body = '';
  if (step === 1) {
    body = `<h1>Where are you right now?</h1><p class="muted">Your next steps are different in each place. You can change this any time.</p>
      <div class="list" role="group" aria-label="Where are you">${SETTINGS.map(s => `<button class="choice" data-setting="${s.id}" aria-pressed="${p.setting === s.id}"><span class="ico" aria-hidden="true">${icFor(s.icon)}</span>${esc(s.label)}</button>`).join('')}</div>`;
  } else if (step === 2) {
    body = `<h1>What is your disability?</h1><p class="muted">Pick all that apply. We'll show only what fits. Choose "Not sure yet" to see everything.</p>
      <div class="chips" role="group" aria-label="Disability">${DISABILITIES.map(d => `<button class="chip" data-dis="${d.id}" aria-pressed="${p.dis.includes(d.id)}">${esc(d.label)}</button>`).join('')}</div>`;
  } else if (step === 3) {
    body = `<h1>How did it happen?</h1><p class="muted">This helps with things like legal deadlines. It is optional.</p>
      <div class="list" role="group">${[['accident', 'car', 'An accident or injury'], ['illness', 'cross', 'An illness or diagnosis'], ['none', 'dot', "I'd rather not say"]].map(c => `<button class="choice" data-cause="${c[0]}" aria-pressed="${p.cause === c[0]}"><span class="ico" aria-hidden="true">${ic(c[1])}</span>${c[2]}</button>`).join('')}</div>`;
  } else if (step === 4) {
    body = `<h1>A little about you</h1>
      <h2>Age</h2><div class="list" role="group" aria-label="Age">${[['adult', '18 to 64'], ['kid', 'Under 18 (I am a parent or guardian)'], ['senior', '65 or older']].map(a => `<button class="choice" data-age="${a[0]}" aria-pressed="${p.age === a[0]}">${a[1]}</button>`).join('')}</div>
      <h2 style="margin-top:18px">Are you a military veteran?</h2><div class="list" role="group" aria-label="Veteran">
      <button class="choice" data-vet="1" aria-pressed="${p.vet}">Yes</button><button class="choice" data-vet="0" aria-pressed="${!p.vet}">No</button></div>`;
  } else {
    body = `<h1>What is your zip code?</h1><p class="muted">Used only on this phone to find care near you. Use the zip where you'll live after discharge, or where you are now.</p>
      <label class="field" for="zipIn">Zip code</label>
      <div class="inputrow"><input id="zipIn" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]*" value="${esc(p.zip)}">${micButton('zipIn', true)}</div>
      <p id="zipMsg" class="muted" aria-live="polite"></p>`;
  }
  main.innerHTML = `<p class="muted">Question ${step} of ${total}</p><div class="progress" aria-hidden="true"><i style="width:${step / total * 100}%"></i></div><div style="height:16px"></div>${body}${nav()}`;
  main.querySelectorAll('[data-setting]').forEach(b => b.onclick = () => { p.setting = b.dataset.setting; save(); location.hash = '#/setup/2'; });
  main.querySelectorAll('[data-dis]').forEach(b => b.onclick = () => {
    const id = b.dataset.dis, i = p.dis.indexOf(id);
    if (i >= 0) p.dis.splice(i, 1); else p.dis.push(id);
    b.setAttribute('aria-pressed', i < 0); save();
  });
  main.querySelectorAll('[data-cause]').forEach(b => b.onclick = () => { p.cause = b.dataset.cause; save(); location.hash = '#/setup/4'; });
  main.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { p.age = b.dataset.age; save(); main.querySelectorAll('[data-age]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  main.querySelectorAll('[data-vet]').forEach(b => b.onclick = () => { p.vet = b.dataset.vet === '1'; save(); main.querySelectorAll('[data-vet]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const zi = $('#zipIn');
  if (zi) {
    const check = async () => {
      const v = zi.value.replace(/\D/g, '').slice(0, 5); zi.value = v;
      if (v.length === 5) { const z = await lookupZip(v).catch(() => null); $('#zipMsg').textContent = z ? `${z[2]}, ${z[3]}` : 'We could not find that zip code.'; if (z) { p.zip = v; save(); } }
      else $('#zipMsg').textContent = '';
    };
    zi.addEventListener('input', check); check(); wireMics(main);
  }
};
V.done = () => { S.onboarded = true; save(); location.hash = '#/home'; };

/* ----- Welcome ----- */
V.welcome = () => {
  main.innerHTML = `<section class="hero">
    
    <h1>A new road. You don't have to map it alone.</h1>
    <p class="lede">For adults who are newly disabled wheelchair users, and the people helping them. Find care near you, see only what fits your situation, and keep track of what comes next.</p>
    <div class="grow" aria-hidden="true"></div>
    <div class="ctas">
    <a class="btn block" href="#/setup/1">Get started</a>
    <div style="height:10px"></div>
    <button class="btn secondary block" id="skipAll">Look around first</button>
    <p class="muted" style="margin-top:14px;font-size:.92rem;text-align:center">Five short questions. No account. Your answers stay on this device.</p>
    </div>
  </section>`;
  $('#skipAll').onclick = () => { S.onboarded = true; save(); location.hash = '#/home'; };
  if (window.OnwardBrand) OnwardBrand.start();
  const placeHorizon = () => { const l = main.querySelector('.lede'); if (l && window.OnwardScene) OnwardScene.set({ horizonPx: l.getBoundingClientRect().bottom + 70 }); };
  requestAnimationFrame(placeHorizon); window.addEventListener('resize', placeHorizon);
  if (document.fonts) document.fonts.ready.then(placeHorizon);
};

/* ----- Home ----- */
V.home = () => {
  const steps = mySteps(), open = steps.filter(s => !s.done), doneN = steps.length - open.length;
  const next = open.slice(0, 3);
  const p = S.profile;
  const tiles = [
    ['#/appts', 'doc', 'Appointments & doctor notes'], ['#/timeline', 'list', 'My timeline'], ['#/map', 'spark', 'How it all connects'],
    ['#/care', 'pin', 'Find care near me'], ['#/resources', 'book', 'Resources for me'], ['#/plan/steps', 'list', 'My next steps'],
    ['#/plan/equip', 'box', 'My equipment'], ['#/board', 'chat', 'Community board'], ['#/plan/team', 'people', 'My care team'], ['#/meds', 'pill', 'Look up a medicine'],
    ['#/resources/community', 'wheel', 'Wheelchair community'], ['#/resources/national', 'doc', 'Benefits & money'], ['#/resources/work', 'case', 'Work & recovery'],
    ['#/resources/activity', 'lift', 'Exercise'], ['#/resources/nervepain', 'spark', 'Nerve pain'], ['#/resources/uti', 'drop', 'Bladder & UTIs'],
    ['#/resources/weight', 'bowl', 'Weight & nutrition'], ['#/resources/sexual', 'heart', 'Sexual health'], ['#/urgent', 'alert', 'Urgent help']
  ];
  main.innerHTML = `
    <div class="page-h"><h1>One thing at a time.</h1>
    <p class="profile-line"><span>${esc(setLabel(p.setting))}</span>${p.dis.length ? '<span>' + esc(p.dis.map(disLabel).join(', ')) + '</span>' : ''}${p.zip ? '<span>' + esc(p.zip) + '</span>' : ''}<a href="#/settings">Edit</a></p></div>
    <section aria-labelledby="nextH" style="margin-top:8px">
      <h2 id="nextH">Your next steps</h2>
      <div class="progress" role="progressbar" aria-label="Steps done" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${doneN}"><i style="width:${steps.length ? doneN / steps.length * 100 : 0}%"></i></div>
      <p class="muted">${doneN} of ${steps.length} done</p>
      <div class="stack" style="margin:14px 0">${next.map(s => stepRow(s).replace('class="card step', 'class="card step compact')).join('') || '<p class="muted" style="padding:14px 18px;margin:0">All caught up.</p>'}</div>
      <a class="btn secondary block" href="#/plan/steps">See my whole plan</a>
    </section>
    <h2 style="margin-top:26px">Go to</h2>
    <nav class="dir" aria-label="Sections">${tiles.map(t => `<a href="${t[0]}"${t[1] === 'alert' ? ' class="urgent"' : ''}><span class="ico" aria-hidden="true">${ic(t[1])}</span>${t[2]}<span class="chev" aria-hidden="true">${ic('chev')}</span></a>`).join('')}</nav>
    <p class="foot">Onward shares information, not medical or legal advice. Always check with your care team. Provider listings come from the national NPI registry and are not endorsements — call to confirm.</p>`;
  wireSteps(main);
};

/* ----- Urgent ----- */
V.urgent = () => {
  const sci = S.profile.dis.includes('sci') || S.showAll || !S.profile.dis.length;
  main.innerHTML = back('#/home', 'Home') + `<h1>Urgent help</h1>
    <div class="list">
      <a class="row-btn" href="tel:911"><span class="ico">${ic('alert')}</span><span class="txt"><b>Call 911</b><span>Emergency: trouble breathing, chest pain, a fall with injury, signs of stroke.</span></span></a>
      <a class="row-btn" href="tel:988"><span class="ico">${ic('lifeline')}</span><span class="txt"><b>Call or text 988</b><span>Suicide & Crisis Lifeline — any time, for you or someone you love.</span></span></a>
      <a class="row-btn" href="tel:18002221222"><span class="ico">${ic('phone')}</span><span class="txt"><b>Poison Control: 1-800-222-1222</b><span>Took too much medicine or the wrong one.</span></span></a>
      <a class="row-btn" href="tel:18006624357"><span class="ico">${ic('people')}</span><span class="txt"><b>SAMHSA Helpline: 1-800-662-4357</b><span>Free, confidential help for alcohol or drug use, 24/7.</span></span></a>
    </div>
    ${sci ? `<section class="card" style="margin-top:16px"><h2>Spinal cord injury at T6 or above: autonomic dysreflexia</h2>
      <p>A sudden pounding headache, flushed or sweaty skin above the injury, stuffy nose, or a sudden rise in blood pressure can be <b>autonomic dysreflexia</b> — a medical emergency.</p>
      <p>Common first steps your care team may teach you: sit up and lower the legs, loosen anything tight, and check for a full bladder or blocked catheter, bowel problems, or skin pressure. <b>If it does not go away quickly, call 911</b> and tell them you have a spinal cord injury.</p>
      <p><a href="https://msktc.org/sci/factsheets/autonomic-dysreflexia" target="_blank" rel="noopener">Read the full fact sheet (MSKTC)${ic('ext')}</a></p>
      <p class="muted">Ask your doctor for a wallet card to show emergency staff.</p></section>` : ''}
    <section class="card"><h2>Call your doctor soon if you notice</h2>
      <p>A red or dark spot on the skin that doesn't fade, fever or cloudy/bad-smelling urine, new weakness or numbness, a swollen, warm or painful leg, or feeling very hopeless.</p></section>`;
};

/* ----- Find care ----- */
V.care = (id) => {
  if (id) return V.careCat(id);
  const all = CARE.slice().sort(byName('title'));
  const fit = all.filter(c => !c.d || disMatch(c.d)), more = all.filter(c => c.d && !disMatch(c.d));
  const rowC = c => `<a class="row-btn" href="#/care/${c.id}"><span class="ico" aria-hidden="true">${icFor(c.icon)}</span><span class="txt"><b>${esc(c.title)}</b><span>${esc(c.desc)}</span></span><span class="chev" aria-hidden="true">${ic('chev')}</span></a>`;
  main.innerHTML = `<h1>Find care near you</h1>
    ${zipBox()}
    ${more.length ? '<h2 style="margin-top:18px">For your situation (A–Z)</h2>' : ''}
    <div class="list">${fit.map(rowC).join('')}</div>
    ${more.length ? `<h2 style="margin-top:22px">Other kinds of care (A–Z)</h2><div class="list">${more.map(rowC).join('')}</div>` : ''}
    <p class="foot">Listings come from the national NPI provider registry (CMS, via the National Library of Medicine). Registry details can be out of date, so call before you go. For quality ratings, use <a href="https://www.medicare.gov/care-compare/" target="_blank" rel="noopener">Medicare Care Compare</a>.</p>`;
  wireZipBox();
};
function zipBox() {
  return `<div class="card"><label class="field" for="careZip">Search near zip code</label>
    <div class="inputrow"><input id="careZip" type="text" inputmode="numeric" maxlength="5" pattern="[0-9]*" autocomplete="postal-code" value="${esc(S.profile.zip)}">${micButton('careZip', true)}</div>
    <p id="careZipMsg" class="muted" aria-live="polite"></p></div>`;
}
function wireZipBox() {
  const zi = $('#careZip'); if (!zi) return;
  const check = async () => {
    const v = zi.value.replace(/\D/g, '').slice(0, 5); zi.value = v;
    if (v.length === 5) { const z = await lookupZip(v).catch(() => null); $('#careZipMsg').textContent = z ? `Near ${z[2]}, ${z[3]}` : 'We could not find that zip code.'; if (z && v !== S.profile.zip) { S.profile.zip = v; save(); } }
    else $('#careZipMsg').textContent = 'Enter a 5-digit zip code.';
  };
  zi.addEventListener('input', check); check(); wireMics(main);
}
V.careCat = async (id) => {
  const cat = CARE.find(c => c.id === id); if (!cat) return V.care();
  const zip = S.profile.zip;
  main.innerHTML = back('#/care', 'All care types') + `<h1>${esc(cat.title)}</h1><p class="muted">${esc(cat.desc)}</p>${zipBox()}<div id="careOut"></div>`;
  wireZipBox();
  $('#careZip').addEventListener('change', () => V.careCat(id));
  $('#careZip').addEventListener('input', e => { if (e.target.value.length === 5) setTimeout(() => { if (location.hash === '#/care/' + id) V.careCat(id); }, 400); });
  const out = $('#careOut');
  if (!/^\d{5}$/.test(zip)) { out.innerHTML = '<p>Enter your zip code above to search.</p>'; return; }
  let curatedHTML = '';
  const me = await lookupZip(zip).catch(() => null);
  if (cat.curated && me) {
    const list = SCIMS.map(s => Object.assign({ mi: miles(me[0], me[1], s.ll[0], s.ll[1]) }, s)).sort((a, b) => a.mi - b.mi);
    curatedHTML = `<section aria-labelledby="scimsH"><h2 id="scimsH">SCI Model System centers (closest first)</h2>
      <p class="muted">14 centers chosen by the federal government for expert spinal cord injury care and research (2026 list). Many people travel to one for rehab or yearly check-ups.</p>
      ${list.slice(0, 5).map(s => `<article class="card result"><h3>${esc(s.n)}</h3><div class="meta"><span class="dist">${fmtMi(s.mi)}</span>&ensp;${esc(s.c)}</div>
        <div class="acts">${s.ph ? `<a class="btn small" href="${telHref(s.ph)}">${ic('phone')}${esc(s.ph)}</a>` : ''}<a class="btn small secondary" href="${esc(s.w)}" target="_blank" rel="noopener">Website${ic('ext')}</a>
        <button class="btn small secondary" data-savec="${esc(s.n)}|${esc(s.ph)}">${ic('plus')}Save</button></div></article>`).join('')}
      <details class="card"><summary>Show all 14 centers</summary>${list.slice(5).map(s => `<p><b>${esc(s.n)}</b><br>${fmtMi(s.mi)} · ${esc(s.c)} ${s.ph ? '· <a href="' + telHref(s.ph) + '">' + esc(s.ph) + '</a>' : ''} · <a href="${esc(s.w)}" target="_blank" rel="noopener">Website</a></p>`).join('')}</details>
      ${S.profile.vet ? '<p><a class="btn secondary block" href="https://www.sci.va.gov" target="_blank" rel="noopener">Veterans: VA Spinal Cord Injury centers ' + ic('ext') + '</a></p>' : ''}
      <h2 style="margin-top:20px">Spinal cord injury doctors near you</h2></section>`;
  }
  out.innerHTML = curatedHTML + `<p id="careStatus" role="status"><span class="spinner" aria-hidden="true"></span> Searching…</p><div id="careList"></div>`;
  wireSave(out, []);
  try {
    const res = await searchCare(cat, zip, m => { const s = $('#careStatus'); if (s) s.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + esc(m); });
    if (location.hash !== '#/care/' + id) return;
    const st = $('#careStatus');
    if (!res.results.length) { st.textContent = `No listings found within ${res.R} miles.`; }
    else { st.textContent = `${res.results.length} closest within ${res.R} miles of ${res.me[2]}, ${res.me[3]}.`; say(st.textContent); }
    $('#careList').innerHTML = res.results.map(r => resultCard(r, cat.kind === 'org' ? 'org' : 'idv')).join('') + moreLinks(cat, res.me);
    wireSave($('#careList'), res.results);
  } catch (e) {
    const st = $('#careStatus');
    if (st) st.innerHTML = e.message === 'zip' ? 'We could not find that zip code.' : 'The search service did not answer. Check your connection, or try the links below.';
    const z = await lookupZip(zip).catch(() => null);
    $('#careList').innerHTML = moreLinks(cat, z);
  }
};
function moreLinks(cat, me) {
  const where = me ? `${me[2]}, ${me[3]} ${S.profile.zip}` : S.profile.zip;
  const q = (cat.maps || cat.title) + ' near ' + where;
  return `<section class="card"><h2>Also try</h2><div class="list">
    <a class="row-btn" href="${mapsHref(q)}" target="_blank" rel="noopener"><span class="ico">${ic('map')}</span><span class="txt"><b>Search Google Maps</b><span>${esc(q)}</span></span><span class="chev">${ic('ext')}</span></a>
    <a class="row-btn" href="https://www.medicare.gov/care-compare/" target="_blank" rel="noopener"><span class="ico">${ic('target')}</span><span class="txt"><b>Medicare Care Compare</b><span>Quality ratings for doctors, rehab hospitals, nursing homes and home health.</span></span><span class="chev">${ic('ext')}</span></a>
  </div></section>`;
}
function wireSave(root, results) {
  root.querySelectorAll('[data-save]').forEach(b => b.onclick = () => {
    const r = results.find(x => 'r' + x.npi === b.dataset.save); if (!r) return;
    const nm = r.kind === 'idv' ? personName(r.name) : titleCase(r.name);
    S.team.push({ id: uid(), name: nm, role: r.type, phone: fmtPhone(r.phone), notes: titleCase(r.addr) }); save();
    b.textContent = 'Saved'; b.disabled = true; toast('Saved to My care team');
  });
  root.querySelectorAll('[data-savec]').forEach(b => b.onclick = () => {
    const [n, ph] = b.dataset.savec.split('|'); S.team.push({ id: uid(), name: n, role: 'SCI Model System center', phone: ph, notes: '' }); save();
    b.textContent = 'Saved'; b.disabled = true; toast('Saved to My care team');
  });
}

/* ----- Resources ----- */
function visibleCats() {
  return RESOURCES.filter(c => {
    if (S.showAll) return true;
    if (c.vetOnly && !S.profile.vet) return false;
    if (c.ageOnly && c.ageOnly !== S.profile.age) return false;
    return c.items.some(relItem);
  });
}
function showAllToggle() {
  return `<div class="card toggle"><div><b>Show everything</b><br><span class="muted">${S.showAll ? 'Showing all resources.' : S.profile.dis.length ? 'Showing what fits: ' + esc(S.profile.dis.map(disLabel).join(', ')) : 'Pick your disability under "Me" to narrow this list.'}</span></div>
    <button class="chip" id="allTog" aria-pressed="${S.showAll}">${S.showAll ? 'On' : 'Off'}</button></div>`;
}
function wireAllToggle(rerender) { const b = $('#allTog'); if (b) b.onclick = () => { S.showAll = !S.showAll; save(); rerender(); }; }
V.resources = (cat) => {
  if (cat) return V.resCat(cat);
  const cats = visibleCats().slice().sort(byName('title'));
  main.innerHTML = `<h1>Resources for you</h1>${showAllToggle()}
    <div class="list">${cats.map(c => { const n = c.items.filter(relItem).length; return `<a class="row-btn" href="#/resources/${c.cat}"><span class="ico" aria-hidden="true">${icFor(c.icon)}</span><span class="txt"><b>${esc(c.title)}</b><span>${n} resource${n === 1 ? '' : 's'}</span></span><span class="chev" aria-hidden="true">${ic('chev')}</span></a>`; }).join('')}
    <a class="row-btn" href="#/meds"><span class="ico" aria-hidden="true">${ic('search')}</span><span class="txt"><b>Look up a medicine</b><span>Plain-language guides to your prescriptions</span></span><span class="chev">${ic('chev')}</span></a></div>`;
  wireAllToggle(() => V.resources());
};
V.resCat = async (catId) => {
  const c = RESOURCES.find(r => r.cat === catId); if (!c) return V.resources();
  const z = S.profile.zip ? await lookupZip(S.profile.zip).catch(() => null) : null;
  const place = z ? `${z[2]} ${z[3]}` : '';
  const items = c.items.filter(relItem).slice().sort(byName('t'));
  main.innerHTML = back('#/resources', 'All resources') + `<h1>${esc(c.title)}</h1>
    ${c.local && !place ? '<p class="banner" style="border-color:var(--brand)">Add your zip code under "Me" to search near you.</p>' : ''}
    ${showAllToggle()}
    <div class="list">${items.map(it => {
      const href = it.u || searchHref(it.q + (place ? ' ' + place : ''));
      const sub = it.u ? '' : (place ? `<em>Searches near ${esc(place)}</em><br>` : '');
      return `<article class="card"><h3>${esc(it.t)}</h3><p>${sub}${esc(it.x)}</p><div class="acts">
        ${href.startsWith('#') ? `<a class="btn small" href="${esc(href)}">Open${ic('chev')}</a>` : `<a class="btn small" href="${esc(href)}" target="_blank" rel="noopener">${it.u ? 'Open website' : 'Search'}${ic('ext')}</a>`}
        ${it.ph ? `<a class="btn small secondary" href="${telHref(it.ph)}">${ic('phone')}${esc(it.ph)}</a>` : ''}</div></article>`;
    }).join('') || '<p>Nothing here fits your profile. Turn on "Show everything" to see all.</p>'}</div>`;
  wireAllToggle(() => V.resCat(catId));
};

/* ----- Medicines ----- */
V.meds = () => {
  main.innerHTML = back('#/resources', 'Resources') + `<h1>Look up a medicine</h1>
    <p class="muted">Type the name on your bottle. You'll get a plain-language guide from MedlinePlus (National Library of Medicine).</p>
    <label class="field" for="medIn">Medicine name</label>
    <div class="inputrow"><input id="medIn" type="search" autocomplete="off" autocapitalize="off" spellcheck="false">${micButton('medIn', false)}</div>
    <p class="muted" style="margin-top:12px">Common after a new diagnosis:</p>
    <div class="chips">${COMMON_MEDS.map(m => `<button class="chip" data-med="${m}">${m}</button>`).join('')}</div>
    <div id="medList" class="list" style="margin-top:16px" aria-live="polite"></div>
    <div id="medInfo"></div>
    <p class="foot">This is general information. Ask your pharmacist or doctor about your own doses, side effects and interactions.</p>`;
  const inp = $('#medIn'); let t;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => medSuggest(inp.value), 300); });
  main.querySelectorAll('[data-med]').forEach(b => b.onclick = () => { inp.value = b.dataset.med; medSuggest(b.dataset.med); });
  wireMics(main);
};
async function medSuggest(q) {
  q = q.trim(); const box = $('#medList'); $('#medInfo').innerHTML = '';
  if (q.length < 3) { box.innerHTML = ''; return; }
  box.innerHTML = '<p><span class="spinner"></span> Looking…</p>';
  try {
    const r = await fetch(API + 'rxterms/v3/search?maxList=8&ef=STRENGTHS_AND_FORMS,RXCUIS&terms=' + encodeURIComponent(q)).then(x => x.json());
    const names = r[1] || [], ex = r[2] || {};
    if (!names.length) { box.innerHTML = `<p>No match. Check the spelling, or <a href="${medlineSearch(q)}" target="_blank" rel="noopener">search MedlinePlus</a></p>`; return; }
    box.innerHTML = names.map((n, i) => `<button class="row-btn" data-mi="${i}"><span class="ico">${ic('pill')}</span><span class="txt"><b>${esc(n)}</b><span>${esc((ex.STRENGTHS_AND_FORMS && ex.STRENGTHS_AND_FORMS[i] || []).slice(0, 4).join(', '))}</span></span><span class="chev">${ic('chev')}</span></button>`).join('');
    box.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { const i = +b.dataset.mi; medInfo(names[i], (ex.RXCUIS && ex.RXCUIS[i] || [])[0]); });
  } catch (e) {
    box.innerHTML = `<p>The lookup service didn't answer. <a href="${medlineSearch(q)}" target="_blank" rel="noopener">Search MedlinePlus instead</a></p>`;
  }
}
const medlineSearch = q => 'https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&v%3Asources=medlineplus-bundle&query=' + encodeURIComponent(q);
async function medInfo(name, rxcui) {
  const box = $('#medInfo'); const base = name.replace(/\s*\(.*\)\s*/, ' ').trim();
  box.innerHTML = `<div class="card"><p><span class="spinner"></span> Getting the guide for ${esc(base)}…</p></div>`;
  let links = [];
  try {
    if (rxcui) {
      const d = await fetch('https://connect.medlineplus.gov/service?mainSearchCriteria.v.cs=2.16.840.1.113883.6.88&mainSearchCriteria.v.c=' + encodeURIComponent(rxcui) + '&knowledgeResponseType=application/json').then(r => r.json());
      links = ((d.feed && d.feed.entry) || []).map(e => ({ t: e.title && e.title._value, u: e.link && e.link[0] && e.link[0].href, s: e.summary && e.summary._value }));
    }
  } catch (e) {}
  const sum = links[0] && links[0].s ? links[0].s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500) : '';
  box.innerHTML = `<article class="card"><h2>${esc(base)}</h2>
    ${sum ? `<p>${esc(sum)}${sum.length >= 500 ? '…' : ''}</p>` : ''}
    <div class="list">
      ${links.filter(l => l.u).slice(0, 3).map(l => `<a class="row-btn" href="${esc(l.u)}" target="_blank" rel="noopener"><span class="ico">${ic('book')}</span><span class="txt"><b>${esc(l.t || 'MedlinePlus guide')}</b><span>Plain-language guide: uses, how to take it, side effects</span></span><span class="chev">${ic('ext')}</span></a>`).join('') ||
        `<a class="row-btn" href="${medlineSearch(base)}" target="_blank" rel="noopener"><span class="ico">${ic('book')}</span><span class="txt"><b>Find it on MedlinePlus</b><span>Plain-language guides</span></span><span class="chev">${ic('ext')}</span></a>`}
      <a class="row-btn" href="https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(base)}" target="_blank" rel="noopener"><span class="ico">${ic('doc')}</span><span class="txt"><b>Official label (DailyMed)</b><span>Full prescribing details and patient leaflet</span></span><span class="chev">${ic('ext')}</span></a>
      <a class="row-btn" href="https://www.needymeds.org" target="_blank" rel="noopener"><span class="ico">${ic('dollar')}</span><span class="txt"><b>Help paying for it (NeedyMeds)</b><span>Coupons and assistance programs</span></span><span class="chev">${ic('ext')}</span></a>
    </div>
    <p style="margin-top:12px"><button class="btn block" id="saveMed">${ic('plus')}Add to My medicines</button></p></article>`;
  $('#saveMed').onclick = () => { S.meds.push({ id: uid(), name: base, notes: '' }); save(); $('#saveMed').textContent = 'Added'; $('#saveMed').disabled = true; toast('Added to My medicines'); };
  box.scrollIntoView({ block: 'start' });
}

/* ----- My plan ----- */
const PRI = { now: 'Now', soon: 'Soon', later: 'Later' };
function stepRow(s) {
  return `<div class="card step ${s.done ? 'done' : ''}" data-step="${esc(s.id)}">
    <button class="check" role="checkbox" aria-checked="${s.done}" aria-label="Done: ${esc(s.t)}">${s.done ? ic('check') : ''}</button>
    <div class="body"><span class="pill p-${s.p}">${PRI[s.p]}</span><br><b>${esc(s.t)}</b>${s.x ? `<p class="muted">${esc(s.x)}</p>` : ''}
      <div class="actions">
        <button class="btn small secondary" data-cycle aria-label="Change priority, now ${PRI[s.p]}">Priority: ${PRI[s.p]}</button>
        <button class="btn small secondary" data-hide>${s.custom ? 'Delete' : 'Not for me'}</button>
      </div></div></div>`;
}
function wireSteps(root, rerender) {
  rerender = rerender || (() => route());
  root.querySelectorAll('[data-step]').forEach(el => {
    const id = el.dataset.step;
    el.querySelector('.check').onclick = () => { S.done[id] = !S.done[id]; if (!S.done[id]) delete S.done[id]; save(); say(S.done[id] ? 'Marked done' : 'Marked not done'); rerender(); };
    el.querySelector('[data-cycle]').onclick = () => {
      const cur = (myStepsById()[id] || {}).p || 'soon'; S.prio[id] = { now: 'soon', soon: 'later', later: 'now' }[cur];
      const c = S.custom.find(x => x.id === id); if (c) c.p = S.prio[id];
      save(); say('Priority ' + PRI[S.prio[id]]); rerender();
    };
    el.querySelector('[data-hide]').onclick = () => {
      const ci = S.custom.findIndex(x => x.id === id);
      if (ci >= 0) S.custom.splice(ci, 1); else S.hidden[id] = true;
      save(); toast('Removed from your plan'); rerender();
    };
  });
}
const myStepsById = () => Object.fromEntries(mySteps().map(s => [s.id, s]));
/* two clear groups: medical care & setup vs. learning, rights & everyday life */
const MED = new Set(['dx','seating','emerg','counsel','nerve','move','function','sex','diet','drive','annual','h-pmr','h-choose','h-auth','h-family','a-train','a-dme','a-homeeval','a-dc','s-acute','n-therapy','o-follow','o-therapy','o-care','o-mods','als-clinic','ms-dmt','amp-pros','tbi-neuro','stroke-speech']);
const GROUPS = {
  med: ['Medical care & setup', 'Doctors, therapy, equipment, and getting your care and home set up.'],
  life: ['Learn, rights & everyday life', 'What to learn, your rights, benefits, money, paperwork, family and work.']
};
const grpOf = s => s.custom ? (s.g || 'life') : (MED.has(s.id) ? 'med' : 'life');
const CK_STATUS = [['todo', 'To do'], ['doing', 'Working on it'], ['waiting', 'Waiting to hear back'], ['done', 'Done']];
const info = id => (S.stepInfo[id] = S.stepInfo[id] || {});
let planSub = null, ckFilter = 'todo';
V.plan = (tab) => {
  tab = tab || 'steps';
  const tabs = [['steps', 'Checklist'], ['appts', 'Appointments'], ['equip', 'Equipment'], ['team', 'Care team'], ['meds', 'Medicines'], ['qs', 'Questions']];
  main.innerHTML = `<h1>My plan</h1>
    <div class="tabs" role="tablist">${tabs.map(t => `<a class="chip" role="tab" aria-selected="${t[0] === tab}" href="${t[0] === 'appts' ? '#/appts' : '#/plan/' + t[0]}">${t[1]}</a>`).join('')}</div>
    <div id="planBody"></div>
    <div class="inputrow no-print" style="margin-top:12px"><a class="btn secondary" style="flex:1" href="#/print">${ic('print')}Print or save as PDF</a><button class="btn secondary" style="flex:1" id="sharePlan">${ic('share')}Share</button></div>`;
  $('#sharePlan').onclick = sharePlan;
  const fns = { steps: planSteps, equip: planEquip, team: planTeam, meds: planMeds, qs: planQs };
  (fns[tab] || planSteps)();
};
function pickRow(s) {
  const on = !!S.pick[s.id];
  return `<div class="card step pickrow ${on ? 'picked' : ''}" data-pick="${esc(s.id)}">
    <button class="check" role="checkbox" aria-checked="${on}" aria-label="Important to me: ${esc(s.t)}">${on ? ic('check') : ''}</button>
    <div class="body"><span class="pill p-${s.p}">${PRI[s.p]}</span>${s.done ? ' <span class="muted" style="font-size:.85rem">· Done</span>' : ''}<b>${esc(s.t)}</b>${s.x ? `<p class="muted">${esc(s.x)}</p>` : ''}
      <div class="actions"><button class="btn small secondary" data-pk>${on ? ic('check') + 'In my checklist' : ic('plus') + 'Add to my checklist'}</button><button class="btn small secondary" data-hide>${s.custom ? 'Delete' : 'Not for me'}</button></div></div></div>`;
}
const fmtD = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
function ckSummary(s) {
  const i = S.stepInfo[s.id] || {}; const st = s.done ? 'done' : (i.status || 'todo');
  return [CK_STATUS.find(x => x[0] === st)[1], i.due && 'Due ' + fmtD(i.due), i.who && 'Helping: ' + i.who, i.contact && i.contact, i.ref && 'Ref ' + i.ref].filter(Boolean).join(' · ');
}
function ckRow(s) {
  const i = S.stepInfo[s.id] || {}, st = s.done ? 'done' : (i.status || 'todo'), k = 'ck_' + s.id.replace(/[^a-z0-9]/gi, '');
  const f = (key, label, type = 'text', extra = '') => `<label class="field" for="${k}_${key}">${label}</label><input id="${k}_${key}" type="${type}" data-ik="${key}" value="${esc(i[key] || '')}" ${extra}>`;
  return `<article class="card ck ${s.done ? 'done' : ''}" data-ck="${esc(s.id)}">
    <div class="step">
      <button class="check" role="checkbox" aria-checked="${s.done}" aria-label="Done: ${esc(s.t)}">${s.done ? ic('check') : ''}</button>
      <details class="ck-d" ${i.open ? 'open' : ''}><summary><span class="pill p-${s.p}">${PRI[s.p]}</span><b>${esc(s.t)}</b><span class="ck-sum">${esc(ckSummary(s))}</span><span class="ck-hint">${ic('chev')}Tap to fill in</span></summary>
        <div class="ck-form">
          ${s.x ? `<p class="muted" style="margin-top:0">${esc(s.x)}</p>` : ''}
          <p class="field" style="margin-bottom:6px">Status</p>
          <div class="seg" role="group" aria-label="Status">${CK_STATUS.map(x => `<button class="chip" data-cs="${x[0]}" aria-pressed="${st === x[0]}">${x[1]}</button>`).join('')}</div>
          <div class="appt-grid" style="margin-top:12px"><div>${f('due', 'Do by', 'date')}</div><div>${f('who', "Who's helping")}</div></div>
          <div class="appt-grid"><div>${f('contact', 'Who to contact')}</div><div>${f('phone', 'Phone', 'tel', 'inputmode="tel"')}</div></div>
          ${f('ref', 'Reference, case or confirmation number')}
          <label class="field" for="${k}_notes">Notes</label><textarea id="${k}_notes" data-ik="notes" placeholder="What happened, what they said, what's next">${esc(i.notes || '')}</textarea>
          <div class="inputrow" style="margin:6px 0 4px">${micButton(k + '_notes', false)}</div>
          <div class="actions">
            ${i.phone ? `<a class="btn small" href="tel:${esc(i.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}Call</a>` : ''}
            <button class="btn small secondary" data-cycle>Priority: ${PRI[s.p]}</button>
            <button class="btn small secondary" data-unpick>Remove from checklist</button>
          </div>
        </div></details>
    </div></article>`;
}
function planSteps() {
  const body = $('#planBody'); const all = mySteps();
  const picked = all.filter(s => S.pick[s.id]);
  if (!planSub) planSub = picked.length ? 'mine' : 'med';
  const subs = [['mine', 'My checklist', picked.length], ['med', GROUPS.med[0], all.filter(s => grpOf(s) === 'med').length], ['life', GROUPS.life[0], all.filter(s => grpOf(s) === 'life').length]];
  const hiddenN = Object.keys(S.hidden).length;
  let html = `<div class="tabs subtabs" role="tablist" aria-label="Checklist sections">${subs.map(x => `<button class="chip" role="tab" data-sub="${x[0]}" aria-selected="${planSub === x[0]}">${x[1]} (${x[2]})</button>`).join('')}</div>`;
  if (planSub === 'mine') {
    const todo = picked.filter(s => !s.done), done = picked.filter(s => s.done);
    const show = ckFilter === 'done' ? done : todo;
    html += `<p class="muted">Your chosen tasks in one place. Tap a task to fill in dates, contacts and notes. Tap the box when it's done.</p>
      ${picked.length ? `<div class="chips" role="group" aria-label="Show"><button class="chip" data-ckf="todo" aria-pressed="${ckFilter === 'todo'}">To do (${todo.length})</button><button class="chip" data-ckf="done" aria-pressed="${ckFilter === 'done'}">Done (${done.length})</button></div>` : ''}
      ${['med', 'life'].map(g => { const L = show.filter(s => grpOf(s) === g); return L.length ? `<h2 class="ck-h">${GROUPS[g][0]}</h2><div class="list">${L.map(ckRow).join('')}</div>` : ''; }).join('')}
      ${!picked.length ? `<div class="card"><p style="margin-top:0"><b>Your checklist is empty.</b></p><p class="muted">Open <b>${GROUPS.med[0]}</b> or <b>${GROUPS.life[0]}</b> and check the tasks that matter to you. They'll gather here.</p><div class="list"><button class="btn block" data-go="med">See ${GROUPS.med[0]}</button><button class="btn secondary block" data-go="life">See ${GROUPS.life[0]}</button></div></div>` : (!show.length ? `<p class="muted">${ckFilter === 'done' ? 'Nothing finished yet.' : 'Everything on your checklist is done.'}</p>` : '')}
      <details class="card no-print"><summary>Add my own task</summary>
        <label class="field" for="newStep">What do you need to do?</label><input id="newStep" type="text">
        <p class="field" style="margin-top:12px">Which list?</p><div class="seg">${['med', 'life'].map(g => `<button class="chip" data-ng="${g}" aria-pressed="${g === 'med'}">${GROUPS[g][0]}</button>`).join('')}</div>
        <p class="field" style="margin-top:12px">Priority</p><div class="seg">${['now', 'soon', 'later'].map(p => `<button class="chip" data-np="${p}" aria-pressed="${p === 'soon'}">${PRI[p]}</button>`).join('')}</div>
        <p style="margin-top:12px"><button class="btn block" id="addStep">Add task</button></p></details>`;
  } else {
    const g = planSub, L = all.filter(s => grpOf(s) === g), notYet = L.filter(s => !S.pick[s.id]);
    html += `<p class="muted">${GROUPS[g][1]} Steps for: ${esc(setLabel(S.profile.setting))}. Check what's important to you and it moves into <b>My checklist</b>.</p>
      ${notYet.length ? `<p><button class="btn secondary small" id="pickAll">${ic('plus')}Add all ${notYet.length} to my checklist</button></p>` : ''}
      ${['now', 'soon', 'later'].map(p => { const P = L.filter(s => s.p === p); return P.length ? `<h2 class="ck-h">${PRI[p]}</h2><div class="stack">${P.map(pickRow).join('')}</div>` : ''; }).join('')}
      ${hiddenN ? `<p><button class="btn secondary small" id="unhide">Bring back ${hiddenN} hidden step${hiddenN > 1 ? 's' : ''}</button></p>` : ''}`;
  }
  body.innerHTML = html;
  body.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { planSub = b.dataset.sub; planSteps(); say(b.textContent); });
  body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { planSub = b.dataset.go; planSteps(); });
  body.querySelectorAll('[data-ckf]').forEach(b => b.onclick = () => { ckFilter = b.dataset.ckf; planSteps(); });
  const pa = $('#pickAll'); if (pa) pa.onclick = () => { all.filter(s => grpOf(s) === planSub).forEach(s => S.pick[s.id] = true); save(); toast('Added to My checklist'); planSteps(); };
  const u = $('#unhide'); if (u) u.onclick = () => { S.hidden = {}; save(); planSteps(); };
  body.querySelectorAll('[data-pick]').forEach(el => {
    const id = el.dataset.pick;
    const tog = () => { if (S.pick[id]) delete S.pick[id]; else S.pick[id] = true; save(); say(S.pick[id] ? 'Added to My checklist' : 'Removed from My checklist'); planSteps(); };
    el.querySelector('.check').onclick = tog; el.querySelector('[data-pk]').onclick = tog;
    el.querySelector('[data-hide]').onclick = () => { const ci = S.custom.findIndex(x => x.id === id); if (ci >= 0) S.custom.splice(ci, 1); else S.hidden[id] = true; delete S.pick[id]; save(); toast('Removed from your plan'); planSteps(); };
  });
  body.querySelectorAll('[data-ck]').forEach(el => {
    const id = el.dataset.ck, I = info(id);
    el.querySelector('.check').onclick = () => { S.done[id] = !S.done[id]; if (!S.done[id]) { delete S.done[id]; if (I.status === 'done') I.status = 'todo'; } else I.status = 'done'; save(); say(S.done[id] ? 'Marked done' : 'Marked not done'); planSteps(); };
    const d = el.querySelector('details'); d.addEventListener('toggle', () => { I.open = d.open; save(); });
    el.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { I.status = b.dataset.cs; if (I.status === 'done') S.done[id] = true; else delete S.done[id]; save(); say('Status: ' + b.textContent); planSteps(); });
    el.querySelectorAll('[data-ik]').forEach(i => i.addEventListener('change', () => { I[i.dataset.ik] = i.value.trim(); save(); const sm = el.querySelector('.ck-sum'); if (sm) sm.textContent = ckSummary(Object.assign({ id }, myStepsById()[id])); if (i.dataset.ik === 'phone') planSteps(); }));
    el.querySelector('[data-cycle]').onclick = () => { const cur = (myStepsById()[id] || {}).p || 'soon'; S.prio[id] = { now: 'soon', soon: 'later', later: 'now' }[cur]; const c = S.custom.find(x => x.id === id); if (c) c.p = S.prio[id]; save(); say('Priority ' + PRI[S.prio[id]]); planSteps(); };
    el.querySelector('[data-unpick]').onclick = () => { delete S.pick[id]; save(); toast('Removed from My checklist'); planSteps(); };
  });
  let np = 'soon', ng = 'med';
  body.querySelectorAll('[data-np]').forEach(b => b.onclick = () => { np = b.dataset.np; body.querySelectorAll('[data-np]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  body.querySelectorAll('[data-ng]').forEach(b => b.onclick = () => { ng = b.dataset.ng; body.querySelectorAll('[data-ng]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const add = $('#addStep'); if (add) add.onclick = () => { const v = $('#newStep').value.trim(); if (!v) return; const id = 'c' + uid(); S.custom.push({ id, t: v, p: np, g: ng }); S.pick[id] = true; save(); toast('Task added'); planSteps(); };
  wireMics(body);
}
const EQS = [['need', 'Need'], ['ordered', 'Ordered'], ['have', 'Have it'], ['denied', 'Denied – appeal']];
function planEquip() {
  const body = $('#planBody');
  const have = new Set(S.equip.map(e => e.n.toLowerCase()));
  const sugg = EQUIP.filter(e => disMatch(e.d) && !have.has(e.n.toLowerCase())).sort(byName('n'));
  const counts = Object.fromEntries(EQS.map(s => [s[0], S.equip.filter(e => e.status === s[0]).length]));
  body.innerHTML = `<p class="muted">Track what you have, what you need, and what's been ordered or denied. Denials can be appealed — ask your doctor for a letter of medical necessity.</p>
    ${S.equip.length ? `<p><b>${counts.need}</b> needed, <b>${counts.ordered}</b> ordered, <b>${counts.have}</b> have, <b>${counts.denied}</b> denied</p>` : ''}
    <div class="list">${S.equip.map(e => `<article class="card" data-eq="${e.id}"><h3>${esc(e.n)}</h3>
      <div class="seg" role="group" aria-label="Status">${EQS.map(s => `<button class="chip" data-st="${s[0]}" aria-pressed="${e.status === s[0]}">${s[1]}</button>`).join('')}</div>
      <details><summary>Supplier, dates & notes</summary>
        <label class="field" for="v${e.id}">Supplier & phone</label><input id="v${e.id}" type="text" data-k="vendor" value="${esc(e.vendor || '')}">
        <label class="field" for="d${e.id}" style="margin-top:10px">Date ordered or next reorder</label><input id="d${e.id}" type="date" data-k="date" value="${esc(e.date || '')}">
        <label class="field" for="n${e.id}" style="margin-top:10px">Notes</label><textarea id="n${e.id}" data-k="notes">${esc(e.notes || '')}</textarea>
      </details>
      <p class="no-print"><button class="btn small secondary" data-del>Remove</button></p></article>`).join('')}</div>
    <section class="card no-print"><h2>Add equipment</h2>
      ${sugg.length ? `<p class="muted">Often needed for your situation — tap to add:</p><div class="chips">${sugg.map(e => `<button class="chip" data-add="${esc(e.n)}">${esc(e.n)}</button>`).join('')}</div>` : ''}
      <label class="field" for="eqNew" style="margin-top:14px">Something else</label>
      <div class="inputrow"><input id="eqNew" type="text"><button class="btn" id="eqAdd">Add</button></div></section>`;
  const add = n => { S.equip.push({ id: uid(), n, status: 'need' }); save(); toast('Added: ' + n); planEquip(); };
  body.querySelectorAll('[data-add]').forEach(b => b.onclick = () => add(b.dataset.add));
  $('#eqAdd').onclick = () => { const v = $('#eqNew').value.trim(); if (v) add(v); };
  body.querySelectorAll('[data-eq]').forEach(el => {
    const e = S.equip.find(x => x.id === el.dataset.eq);
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { e.status = b.dataset.st; save(); el.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', x === b)); say('Status ' + b.textContent); });
    el.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { e[i.dataset.k] = i.value; save(); });
    el.querySelector('[data-del]').onclick = () => { S.equip = S.equip.filter(x => x !== e); save(); planEquip(); };
  });
}
function planTeam() {
  const body = $('#planBody');
  body.innerHTML = `<p class="muted">Everyone helping with your care, in one place. Tip: save people straight from "Find care".</p>
    <div class="list">${S.team.map(t => `<article class="card" data-tm="${t.id}"><h3>${esc(t.name)}</h3><p class="muted">${esc(t.role || '')}</p>
      ${t.notes ? `<p>${esc(t.notes)}</p>` : ''}
      <div class="acts">${t.phone ? `<a class="btn small" href="${telHref(t.phone)}">${ic('phone')}${esc(t.phone)}</a>` : ''}<button class="btn small secondary" data-del>Remove</button></div></article>`).join('') || '<p>No one saved yet.</p>'}</div>
    <section class="card no-print"><h2>Add a person</h2>
      <label class="field" for="tmN">Name</label><input id="tmN" type="text">
      <label class="field" for="tmR" style="margin-top:10px">Role (doctor, case manager, therapist, supplier…)</label><input id="tmR" type="text">
      <label class="field" for="tmP" style="margin-top:10px">Phone</label><input id="tmP" type="tel" inputmode="tel">
      <label class="field" for="tmX" style="margin-top:10px">Notes</label><input id="tmX" type="text">
      <p style="margin-top:12px"><button class="btn block" id="tmAdd">Add person</button></p></section>`;
  $('#tmAdd').onclick = () => { const n = $('#tmN').value.trim(); if (!n) return; S.team.push({ id: uid(), name: n, role: $('#tmR').value.trim(), phone: $('#tmP').value.trim(), notes: $('#tmX').value.trim() }); save(); toast('Added'); planTeam(); };
  body.querySelectorAll('[data-tm]').forEach(el => el.querySelector('[data-del]').onclick = () => { S.team = S.team.filter(x => x.id !== el.dataset.tm); save(); planTeam(); });
}
function planMeds() {
  const body = $('#planBody');
  body.innerHTML = `<p class="muted">Your medicine list — useful at every appointment and in an emergency.</p>
    <div class="list">${S.meds.map(m => `<article class="card" data-md="${m.id}"><h3>${esc(m.name)}</h3>
      <label class="field" for="mn${m.id}">Dose, time, and what it's for</label><input id="mn${m.id}" type="text" value="${esc(m.notes || '')}">
      <div class="acts" style="margin-top:10px"><a class="btn small secondary" href="${medlineSearch(m.name)}" target="_blank" rel="noopener">Read about it${ic('ext')}</a><button class="btn small secondary" data-del>Remove</button></div></article>`).join('') || '<p>No medicines yet.</p>'}</div>
    <p class="no-print"><a class="btn block" href="#/meds">${ic('plus')}Look up and add a medicine</a></p>
    <details class="card no-print"><summary>Add by name only</summary><div class="inputrow"><input id="mdN" type="text" aria-label="Medicine name"><button class="btn" id="mdAdd">Add</button></div></details>`;
  body.querySelectorAll('[data-md]').forEach(el => {
    const m = S.meds.find(x => x.id === el.dataset.md);
    el.querySelector('input').onchange = e => { m.notes = e.target.value; save(); };
    el.querySelector('[data-del]').onclick = () => { S.meds = S.meds.filter(x => x !== m); save(); planMeds(); };
  });
  $('#mdAdd').onclick = () => { const v = $('#mdN').value.trim(); if (v) { S.meds.push({ id: uid(), name: v, notes: '' }); save(); planMeds(); } };
}
function planQs() {
  const body = $('#planBody');
  const pre = (QUESTIONS[S.profile.setting] || QUESTIONS.home).filter(q => !S.questions.some(x => x.q === q));
  body.innerHTML = `<p class="muted">Write questions down as you think of them, then bring this list to your next appointment.</p>
    <div class="list">${S.questions.map(q => `<article class="card step ${q.done ? 'done' : ''}" data-q="${q.id}">
      <button class="check" role="checkbox" aria-checked="${!!q.done}" aria-label="Answered">${q.done ? ic('check') : ''}</button>
      <div class="body"><b>${esc(q.q)}</b><label class="sr" for="qa${q.id}">Answer</label><textarea id="qa${q.id}" placeholder="Answer / notes" style="margin-top:8px;min-height:70px">${esc(q.a || '')}</textarea>
      <div class="actions"><button class="btn small secondary" data-del>Remove</button></div></div></article>`).join('')}</div>
    <section class="card no-print"><h2>Add a question</h2>
      ${pre.length ? `<p class="muted">Suggested:</p><div class="chips">${pre.map(q => `<button class="chip" data-pq="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
      <label class="field" for="qNew" style="margin-top:12px">My question</label><div class="inputrow"><input id="qNew" type="text">${micButton('qNew', false)}<button class="btn" id="qAdd">Add</button></div></section>`;
  const add = q => { S.questions.push({ id: uid(), q, a: '', done: false }); save(); planQs(); };
  body.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => add(b.dataset.pq));
  $('#qAdd').onclick = () => { const v = $('#qNew').value.trim(); if (v) add(v); };
  body.querySelectorAll('[data-q]').forEach(el => {
    const q = S.questions.find(x => x.id === el.dataset.q);
    el.querySelector('.check').onclick = () => { q.done = !q.done; save(); planQs(); };
    el.querySelector('textarea').onchange = e => { q.a = e.target.value; save(); };
    el.querySelector('[data-del]').onclick = () => { S.questions = S.questions.filter(x => x !== q); save(); planQs(); };
  });
  wireMics(body);
}
function planText() {
  const p = S.profile, st = mySteps().filter(s => !s.done);
  return [
    'MY ONWARD PLAN', `Where: ${setLabel(p.setting)}`, p.dis.length ? 'Disability: ' + p.dis.map(disLabel).join(', ') : '', '',
    ...['med', 'life'].flatMap(g => { const L = st.filter(s => grpOf(s) === g && (S.pick[s.id] || !Object.keys(S.pick).length)); return L.length ? [GROUPS[g][0].toUpperCase(), ...L.map(s => { const i = S.stepInfo[s.id] || {}; return `[${PRI[s.p]}] ${s.t}` + [i.due && 'do by ' + i.due, i.who && 'helping: ' + i.who, i.contact && 'contact: ' + i.contact, i.phone, i.ref && 'ref ' + i.ref].filter(Boolean).map(x => '\n    ' + x).join('') + (i.notes ? '\n    Notes: ' + i.notes : ''); }), ''] : []; }),
    S.equip.length ? 'EQUIPMENT' : '', ...S.equip.map(e => `${e.n} — ${(EQS.find(x => x[0] === e.status) || [, ''])[1]}${e.vendor ? ' (' + e.vendor + ')' : ''}`), '',
    S.team.length ? 'CARE TEAM' : '', ...S.team.map(t => `${t.name}${t.role ? ', ' + t.role : ''}${t.phone ? ' — ' + t.phone : ''}`), '',
    S.meds.length ? 'MEDICINES' : '', ...S.meds.map(m => `${m.name}${m.notes ? ' — ' + m.notes : ''}`), '',
    S.questions.filter(q => !q.done).length ? 'QUESTIONS' : '', ...S.questions.filter(q => !q.done).map(q => '• ' + q.q)
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
}
async function sharePlan() {
  const text = planText();
  if (navigator.share) { try { await navigator.share({ title: 'My Onward plan', text }); return; } catch (e) { return; } }
  try { await navigator.clipboard.writeText(text); toast('Plan copied — paste it into a message or email'); } catch (e) { toast('Sharing is not available here'); }
}
V.print = () => {
  main.innerHTML = back('#/plan', 'My plan') + `<p class="no-print"><button class="btn block" onclick="window.print()">${ic('print')}Print or save as PDF</button></p>
    <pre style="white-space:pre-wrap;font:inherit" class="card">${esc(planText())}</pre>`;
};

/* ----- Me / settings ----- */
V.settings = () => {
  const p = S.profile, pr = S.prefs;
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(o => `<button class="chip" data-pref="${k}" data-val="${o[0]}" aria-pressed="${pr[k] === o[0]}">${o[1]}</button>`).join('')}</div>`;
  main.innerHTML = `<h1>Me</h1>
    <section class="card"><h2>My situation</h2>
      <p><b>Where I am:</b> ${esc(setLabel(p.setting))}<br><b>Disability:</b> ${esc(p.dis.map(disLabel).join(', ') || 'Not set')}<br><b>Age:</b> ${({ adult: '18–64', kid: 'Under 18', senior: '65+' })[p.age]}${p.vet ? ' · Veteran' : ''}<br><b>Zip:</b> ${esc(p.zip || 'Not set')}</p>
      <div class="list"><a class="btn secondary block" href="#/setup/1">Change where I am</a><a class="btn secondary block" href="#/setup/2">Change disability</a><a class="btn secondary block" href="#/setup/4">Change age or veteran status</a><a class="btn secondary block" href="#/setup/5">Change zip code</a></div></section>
    <section class="card"><h2>Easier to use</h2>
      <p><b>Text size</b></p>${seg('size', [['m', 'Normal'], ['l', 'Large'], ['xl', 'Extra large']])}
      <p style="margin-top:14px"><b>Colors</b></p>${seg('theme', [['dark', 'Night'], ['light', 'Day'], ['auto', 'Match my phone']])}
      <p style="margin-top:14px"><b>Moving background</b></p>${seg('scene', [['on', 'On'], ['off', 'Off']])}
      <p style="margin-top:14px"><b>Contrast</b></p>${seg('contrast', [['normal', 'Normal'], ['high', 'High contrast']])}
      <p style="margin-top:14px"><b>Motion</b></p>${seg('motion', [['auto', 'Match my phone'], ['reduce', 'Reduce motion']])}
      <p class="muted" style="margin-top:14px">Tip: your phone's Voice Control, Switch Control (iPhone) or Voice Access (Android) work throughout this app. The microphone buttons let you speak instead of type where your browser allows it.</p></section>
    <section class="card"><h2>Your information</h2>
      <p class="muted">Everything is saved only on this device. Make a backup to move it to a new phone.</p>
      <div class="list"><button class="btn secondary block" id="exp">Save a backup file</button>
        <label class="btn secondary block" for="imp">Restore from backup<input id="imp" type="file" accept="application/json,.json" class="sr"></label>
        <a class="btn secondary block" href="#/print">${ic('print')}Print my plan</a>
        <button class="btn secondary block" id="reset" style="border-color:var(--now);color:var(--now)">Erase everything</button></div></section>
    <section class="card"><h2>About Onward</h2>
      <p>Onward shares information, not medical, legal or financial advice. Provider listings come from the national NPI registry (CMS, via the National Library of Medicine) and are not endorsements. Medicine guides come from MedlinePlus. Always confirm with your care team.</p>
      <div class="list"><a class="btn secondary block" href="install.html">${ic('download')}Add Onward to your home screen</a><button class="btn secondary block" id="shareApp">${ic('share')}Share Onward with someone</button></div></section>`;
  main.querySelectorAll('[data-pref]').forEach(b => b.onclick = () => { S.prefs[b.dataset.pref] = b.dataset.val; save(); applyPrefs(); V.settings(); });
  $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'onward-backup.json'; a.click(); };
  $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const d = JSON.parse(t); if (!d.profile) throw 0; localStorage.setItem(KEY, JSON.stringify(d)); location.reload(); }).catch(() => toast('That file is not an Onward backup')); };
  $('#reset').onclick = () => { if (confirm('Erase everything in Onward on this device? This cannot be undone.')) { localStorage.removeItem(KEY); location.hash = ''; location.reload(); } };
  $('#shareApp').onclick = async () => { const url = 'https://mightywaters.github.io/onward/'; if (navigator.share) { try { await navigator.share({ title: 'Onward', url }); } catch (e) {} } else { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { toast(url); } } };
};

window.OnwardApp = { V, esc, ic, S, save, toast, say, micButton, wireMics, back, disLabel, route: () => route() };

/* ---------------- router ---------------- */
function route() {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const h = location.hash.replace(/^#\/?/, '');
  const [view, arg] = h.split('/');
  if (window.OnwardScene) OnwardScene.set({ mode: (!S.onboarded && !['setup', 'done', 'urgent'].includes(view)) || view === 'welcome' ? 'hero' : 'page' });
  if (!S.onboarded && !['setup', 'done', 'welcome', 'urgent'].includes(view)) { V.welcome(); markNav(''); return; }
  const fn = V[view] || V.home;
  fn(arg);
  markNav(view || 'home');
  window.scrollTo(0, 0);
}
function markNav(view) {
  const map = { home: 'home', care: 'care', careCat: 'care', resources: 'resources', meds: 'resources', plan: 'plan', print: 'plan', board: 'board', post: 'board', newpost: 'board', faq: 'board', map: 'home', timeline: 'plan', appts: 'plan', appt: 'plan', doctors: 'plan', doctor: 'plan' };
  const me = document.getElementById('meBtn'); if (me) { if (view === 'settings' || view === 'setup') me.setAttribute('aria-current', 'page'); else me.removeAttribute('aria-current'); }
  document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === map[view]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const titles = { care: 'Find care', resources: 'Resources', plan: 'My plan', settings: 'Me', meds: 'Medicine lookup', urgent: 'Urgent help', board: 'Community board', faq: 'Questions & answers', post: 'Community board', newpost: 'Ask or share', map: 'Everything is connected', timeline: 'My timeline', appts: 'Appointments', appt: 'Appointment notes', doctors: 'My doctors', doctor: 'Doctor' };
  document.title = (titles[view] ? titles[view] + ' — ' : '') + 'Onward';
}
window.addEventListener('hashchange', () => { route(); main.focus({ preventScroll: true }); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else setTimeout(route);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
