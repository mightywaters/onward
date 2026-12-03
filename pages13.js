/* Onward — the "#13" page format (Dec 2026).
   Full-width color blocks for the main choices, in five color pairs: deep blue + sand, sky + navy,
   sand + deep blue, navy + sky, pale blue + navy. Long lists are white rows (or the top 5 as blocks
   plus a "See all" block). Condensed capitals only for short titles (three words or fewer);
   questions and sentences stay in normal bold text. This file replaces the main screens. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, save, toast, say, micButton, wireMics, PAIRS, mySteps, info, setDone, grpOf, GROUPS, PRI, CK_STATUS, fmtD,
  lookupZip, searchCare, disMatch, relItem, visibleCats, wireAllToggle, moreLinks, wireSave, icFor, titleCase, personName, fmtMi, fmtPhone,
  telHref, mapsHref, searchHref, miles, setLabel, disLabel, uid, planQs, planEquip, planMeds, sharePlan, CORE, byName, addToTeam, ordered } = A;
const $ = s => document.querySelector(s);
const main = document.getElementById('main');

/* ---------- building blocks ---------- */
const TONES = { deep: 0, sky: 1, sand: 2, navy: 3, pale: 4 };
const pair = i => PAIRS[((i % PAIRS.length) + PAIRS.length) % PAIRS.length];
/* Charcoal & Curb Gold: every card is white; ONE card per screen is Curb Gold: the next step or the selected answer ('deep' or the first in a list). */
const GOLD = '#FFE674', INK = '#17171A';
const isGold = i => i === 'deep' || i === 0;
const pstyle = i => isGold(i) ? `background:${GOLD};color:${INK}` : `background:#FFFFFF;color:${INK}`;
/* capitals only for the five plan words; everything else is sentence case */
const isCap = t => ['Now', 'Soon', 'Later', 'Waiting', 'Done'].includes(String(t || '').trim());
const tcls = t => isCap(t) ? 'cap' : 'sen';
/* page title block */
function top13({ title, sub = '', back = null, tone = 'deep', h = 'h1' }) {
  title = String(title || ''); if (title && !/[.?!:)]$/.test(title) && title.split(/\s+/).length <= 5) title += '.';
  return `<header class="top13">${back ? `<a class="bk13" href="${back[0]}">${ic('back')}${esc(back[1])}</a>` : ''}<${h} class="${tcls(title)}">${esc(title)}</${h}>${sub ? `<p class="sub13">${sub}</p>` : ''}</header>`;
}
/* a color block. href or id (button). right: extra control (e.g. a Call button) */
function blk({ href = '', id = '', title, sub = '', i = 0, size = '', right = '', ext = false, pressed = null, data = '' }) {
  const inner = `<span class="bt"><span class="${tcls(title)}">${esc(title)}</span>${sub ? `<small>${sub}</small>` : ''}</span>`;
  const chev = `<span class="chev13" aria-hidden="true">${ic(ext ? 'ext' : 'chev')}</span>`;
  const cls = `blk13 ${size}${pressed ? ' on' : ''}${isGold(i) ? ' gold' : ''}`;
  const pr = pressed === null ? '' : ` aria-pressed="${pressed}"`;
  if (right) return `<div class="${cls}" style="${pstyle(i)}">${href ? `<a class="stretch" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>` : `<button class="stretch" ${id ? `id="${id}"` : ''} ${data}${pr}>${inner}</button>`}${right}</div>`;
  if (href) return `<a class="${cls}" style="${pstyle(i)}" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inner}${chev}</a>`;
  return `<button class="${cls}" style="${pstyle(i)}" ${id ? `id="${id}"` : ''} ${data}${pr}>${inner}${chev}</button>`;
}
/* a white row */
function row({ href = '', title, sub = '', lead = '', right = '', ext = false, data = '' }) {
  const t = `<b>${esc(title)}</b>${sub ? `<small>${sub}</small>` : ''}`;
  const link = href ? `<a class="stretch" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : `<span>${t}</span>`;
  return `<div class="row13" ${data}>${lead}<div class="rt">${link}</div>${right || (href ? `<span class="chev13" aria-hidden="true">${ic(ext ? 'ext' : 'chev')}</span>` : '')}</div>`;
}
const rows = (html, label = '') => `<div class="rows13"${label ? ` role="list" aria-label="${esc(label)}"` : ''}>${html}</div>`;
const letterRows = (items, keyFn, rowFn) => {
  let last = '', out = '';
  items.forEach(it => { const L = (keyFn(it).replace(/^(the\s+)/i, '')[0] || '#').toUpperCase(); if (L !== last) { out += `<div class="let13" aria-hidden="true">${esc(L)}</div>`; last = L; } out += rowFn(it); });
  return rows(out);
};
const callBtn = (ph, label) => ph ? `<a class="call13" href="${telHref(ph)}" aria-label="Call ${esc(label)}">${ic('phone')}</a>` : '';
const note = html => `<div class="note13">${html}</div>`;
A.ui13 = { top13, blk, row, rows, pstyle, isCap };

/* ---------- Welcome (page 1) ---------- */
V.welcome = () => {
  main.innerHTML = `<section class="hero13">
    <div class="hero13-top"><i class="band13" aria-hidden="true"></i>
      <h1><span class="h13a">A new road.</span><span class="h13s">You don't have to map it alone.</span></h1>
      <p class="h13p">For adults who are newly disabled wheelchair users. Answer a few short questions and get a personal plan of what to do next, care near you, and your care team in one place.</p>
    </div>
    ${blk({ href: '#/setup/1', title: 'Build my plan', sub: 'Five short questions', i: 'deep', size: 'xl' })}
    ${blk({ id: 'skipAll', title: "I've used Onward before", i: 'sand', size: 'xl', sub: 'Go straight to the app' })}
  </section>`;
  $('#skipAll').onclick = () => { S.onboarded = true; save(); location.hash = '#/plan'; };
};

/* ---------- Setup questions (page 2) ---------- */
const SET_SHORT = { hospital: ['Hospital', 'Still admitted after the injury or diagnosis'], acute: ['Acute rehab', 'Intensive inpatient rehab'], subacute: ['Subacute rehab', 'Rehab in a skilled nursing facility'], nursing: ['Nursing home', 'Living in a nursing facility'], home: ['Home', 'At my own home'], family: ['With family', "At a relative's or friend's home"] };
V.setup = (step) => {
  step = +step || 1;
  const total = 5, p = S.profile, nextHref = step < total ? '#/setup/' + (step + 1) : '#/done';
  const backTo = step > 1 ? ['#/setup/' + (step - 1), `Question ${step} of ${total}`] : [S.onboarded ? '#/settings' : '#/welcome', `Question 1 of ${total}`];
  let head = '', body = '';
  if (step === 1) {
    head = top13({ title: 'Where are you right now?', sub: 'What to do next is different in each place.', back: backTo, tone: 'navy' });
    body = `<div role="group" aria-label="Where are you">${SETTINGS.map(s => { const [t, d] = SET_SHORT[s.id] || [s.label, '']; const on = p.setting === s.id; return blk({ title: t, sub: esc(d), i: on ? 'deep' : 'pale', pressed: on, data: `data-setting="${s.id}"` }); }).join('')}</div>`;
  } else if (step === 2) {
    head = top13({ title: 'What is your disability?', sub: 'Pick all that apply. Choose "Not sure yet" to see everything.', back: backTo, tone: 'navy' });
    body = rows(DISABILITIES.map(d => { const on = p.dis.includes(d.id); return `<div class="row13 pick13"><button class="ck13 stretchb" role="checkbox" aria-checked="${on}" data-dis="${d.id}"><span class="box13" aria-hidden="true">${on ? ic('check') : ''}</span><b>${esc(d.label)}</b></button></div>`; }).join(''), 'Disability');
  } else if (step === 3) {
    head = top13({ title: 'A little about you', sub: 'Some programs depend on age or veteran status.', back: backTo, tone: 'navy' });
    body = `<h2 class="sec13">Age</h2><div role="group" aria-label="Age">${[['adult', '18 to 64', ''], ['kid', 'Under 18', 'I am a parent or guardian'], ['senior', '65 or older', '']].map(a => blk({ title: a[1], sub: a[2], i: p.age === a[0] ? 'deep' : 'pale', pressed: p.age === a[0], data: `data-age="${a[0]}"` })).join('')}</div>
      <h2 class="sec13">Are you a military veteran?</h2><div role="group" aria-label="Veteran">${blk({ title: 'Yes', i: p.vet ? 'deep' : 'pale', pressed: !!p.vet, data: 'data-vet="1"' })}${blk({ title: 'No', i: !p.vet ? 'deep' : 'pale', pressed: !p.vet, data: 'data-vet="0"' })}</div>`;
  } else if (step === 5) {
    head = top13({ title: 'What should we call you?', sub: 'Optional. Used only on this phone, in your greeting.', back: backTo, tone: 'navy' });
    body = `<div class="form13"><label class="field" for="nameIn">First name or nickname</label>
      <div class="inputrow"><input id="nameIn" type="text" autocomplete="given-name" maxlength="30" value="${esc(p.name || '')}">${micButton('nameIn', false)}</div>
      <p class="muted">Leave it blank to see just "Good morning."</p></div>`;
  } else {
    head = top13({ title: 'What is your zip code?', sub: 'Used only on this phone to find care near you.', back: backTo, tone: 'navy' });
    body = `<div class="form13"><label class="field" for="zipIn">Zip code</label>
      <div class="inputrow"><input id="zipIn" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" pattern="[0-9]*" value="${esc(p.zip)}">${micButton('zipIn', true)}</div>
      <p id="zipMsg" class="muted" aria-live="polite"></p><p class="muted">Use the zip where you'll live after discharge, or where you are now.</p></div>`;
  }
  main.innerHTML = head + `<div class="prog13" aria-hidden="true"><i style="width:${step / total * 100}%"></i></div>` + body +
    blk({ href: nextHref, title: step < total ? 'Next' : 'Finish', i: (step === 2 || step >= 4) ? 'deep' : 'navy', size: 'xl' }) +
    `<p class="skip13"><a href="${nextHref}">Skip this question</a></p>`;
  main.querySelectorAll('[data-setting]').forEach(b => b.onclick = () => { p.setting = b.dataset.setting; save(); location.hash = '#/setup/2'; });
  main.querySelectorAll('[data-dis]').forEach(b => b.onclick = () => {
    const id = b.dataset.dis, k = p.dis.indexOf(id);
    if (k >= 0) p.dis.splice(k, 1); else p.dis.push(id);
    save(); b.setAttribute('aria-checked', k < 0); b.querySelector('.box13').innerHTML = k < 0 ? ic('check') : '';
  });
  main.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { p.age = b.dataset.age; save(); V.setup(3); });
  main.querySelectorAll('[data-vet]').forEach(b => b.onclick = () => { p.vet = b.dataset.vet === '1'; save(); V.setup(3); });
  const ni = $('#nameIn'); if (ni) { ni.addEventListener('input', () => { p.name = ni.value.trim().slice(0, 30); save(); }); wireMics(main); }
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
V.done = () => { S.onboarded = true; save(); location.hash = '#/plan'; };

/* ---------- My plan (pages 3, 4, 5) ---------- */
const BUCKETS = [['now', 'Now'], ['soon', 'Soon'], ['later', 'Later'], ['waiting', 'Waiting'], ['done', 'Done']];
const BTONE = { now: 'deep', soon: 'sky', later: 'sand', waiting: 'navy', done: 'pale' }; /* only Now is gold */
const bucketOf = s => s.done ? 'done' : ((S.stepInfo[s.id] || {}).status === 'waiting' ? 'waiting' : s.p);
const inWeek = d => { if (!d) return false; const t = new Date(d + 'T12:00:00') - Date.now(); return t < 7 * 864e5; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function bucketSub(L) { const due = L.filter(s => !s.done && inWeek((S.stepInfo[s.id] || {}).due)).length; return esc(plural(L.length, 'to-do') + (due ? ` · ${due} due this week` : '')); }
function stepSub(s) {
  const i = S.stepInfo[s.id] || {};
  return esc([grpOf(s) === 'med' ? 'Medical' : 'Life', i.status === 'doing' ? 'working on it' : '', i.due && (s.done ? '' : 'due ') + fmtD(i.due), i.who && i.who + ' helping', s.done && 'done'].filter(Boolean).join(' · '));
}
/* Home (option A): greeting, next appointment, the gold next step, big counts */
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
function nextAppt() { const t = new Date().toISOString().slice(0, 10); return (S.appts || []).filter(a => a.date && a.date >= t).sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || '')))[0]; }
function homeA() {
  const all = A.ordered(mySteps()), cnt = k => all.filter(s => bucketOf(s) === k).length;
  const nowL = all.filter(s => bucketOf(s) === 'now'), due = nowL.filter(s => inWeek((S.stepInfo[s.id] || {}).due)).length;
  const nx = nowL[0] || all.find(s => !s.done), ap = nextAppt(), nm = (S.profile.name || '').trim();
  const I = nx ? (S.stepInfo[nx.id] || {}) : {};
  const meta = nx ? [grpOf(nx) === 'med' ? 'Medical' : 'Life', I.due && 'Due ' + fmtD(I.due), I.who && I.who + ' helping'].filter(Boolean) : [];
  const d = ap ? new Date(ap.date + 'T12:00:00') : null;
  main.innerHTML = `<h1 class="sr">My plan</h1><header class="top13 home13"><div class="greet"><p class="hh13">${esc(greet())}${nm ? ',<br>' + esc(nm) + '.' : '.'}</p></div><p class="sub13">${esc(plural(cnt('now'), 'to-do') + ' now' + (due ? ` · ${due} due this week` : ''))}</p></header>` +
    (ap ? `<div class="appt13"><a class="stretch" href="#/appt/${esc(ap.id)}"><span class="dt13"><b>${d.getDate()}</b><small>${esc(d.toLocaleDateString(undefined, { month: 'short' }))}.</small></span><span class="bt"><b>${esc(ap.reason || (ap.dr ? 'Visit with ' + ap.dr : 'Appointment'))}.</b><small>${esc([ap.dr && ap.reason ? ap.dr : '', ap.facility, ap.time].filter(Boolean).join(' · ') || 'Tap to add details')}</small></span></a><span class="pill13" aria-hidden="true">Open</span></div>` : '') +
    (nx ? `<div class="blk13 gold next13 homenext"><a class="stretch" href="#/step/${encodeURIComponent(nx.id)}"><span class="lab13"><span class="arr13" aria-hidden="true">${ic('chev')}</span><span><b>${esc(PRI[bucketOf(nx)] || 'Now')}</b><small>Up next</small></span></span><span class="hl13">${esc(nx.t.replace(/[.]$/, ''))}.</span><span class="meta13">${meta.map(m => `<span>${esc(m)}</span>`).join('')}</span></a></div>`
      : blk({ href: '#/plan/done', title: 'Done', sub: 'Every to-do is finished', i: 'deep' })) +
    `<div class="grid13">${[['now', 'Now'], ['soon', 'Soon'], ['later', 'Later'], ['waiting', 'Waiting']].map(([k, t]) => `<a class="gc13" href="#/plan/${k}"><b>${cnt(k)}</b><small>${t}</small></a>`).join('')}<a class="gc13 wide" href="#/plan/done"><b>${cnt('done')}</b><small>Done</small><span class="chev13" aria-hidden="true">${ic('chev')}</span></a></div>` +
    `<h2 class="sec13">Also in my plan</h2>` + rows([
      row({ href: '#/appts', title: 'Appointments', sub: 'Visits, notes and follow-ups', lead: `<span class="lead13">${ic('doc')}</span>` }),
      row({ href: '#/plan/qs', title: 'My questions', sub: plural(S.questions.filter(q => !q.done).length, 'question') + ' to ask', lead: `<span class="lead13">${ic('chat')}</span>` }),
      row({ href: '#/timeline', title: 'Timeline', sub: 'All to-dos in order, with dates', lead: `<span class="lead13">${ic('list')}</span>` }),
      row({ href: '#/plan/all', title: 'Add or hide to-dos', sub: 'Your own to-dos, and ones that are not for you', lead: `<span class="lead13">${ic('plus')}</span>` }),
      `<div class="row13"><span class="lead13">${ic('print')}</span><div class="rt"><a class="stretch" href="#/print"><b>Print or save as PDF</b></a></div><button class="btn small secondary over" id="sharePlan">${ic('share')}Share</button></div>`].join(''));
  $('#sharePlan').onclick = sharePlan;
}
V.plan = (tab) => {
  if (!tab || tab === 'steps') return homeA();
  if (tab === 'all') tab = undefined;
  if (tab === 'appts') { location.replace('#/appts'); return; }
  if (BUCKETS.some(b => b[0] === tab)) return planBucket(tab);
  if (tab === 'qs' || tab === 'equip' || tab === 'meds') return planOld(tab);
  const all = mySteps(), hiddenN = Object.keys(S.hidden).length;
  main.innerHTML = `<h1 class="sr">My plan</h1><div class="first13">${BUCKETS.map(([k, t]) => { const L = all.filter(s => bucketOf(s) === k); return blk({ href: '#/plan/' + k, title: t, sub: bucketSub(L), i: BTONE[k], size: 'xxl' }); }).join('')}</div>
    <h2 class="sec13">Also in my plan</h2>
    ${rows([
      row({ href: '#/appts', title: 'Appointments', sub: 'Visits, notes and follow-ups', lead: `<span class="lead13">${ic('doc')}</span>` }),
      row({ href: '#/plan/qs', title: 'My questions', sub: plural(S.questions.filter(q => !q.done).length, 'question') + ' to ask', lead: `<span class="lead13">${ic('chat')}</span>` }),
      row({ href: '#/timeline', title: 'Timeline', sub: 'All to-dos in order, with dates', lead: `<span class="lead13">${ic('list')}</span>` }),
      `<div class="row13"><span class="lead13">${ic('print')}</span><div class="rt"><a class="stretch" href="#/print"><b>Print or save as PDF</b></a></div><button class="btn small secondary over" id="sharePlan">${ic('share')}Share</button></div>`
    ].join(''))}
    <details class="card add13 no-print"><summary>Add my own to-do</summary>
      <label class="field" for="newStep">What do you need to do?</label><input id="newStep" type="text">
      <p class="field" style="margin-top:12px">When?</p><div class="seg">${['now', 'soon', 'later'].map(p => `<button class="chip" data-np="${p}" aria-pressed="${p === 'soon'}">${PRI[p]}</button>`).join('')}</div>
      <p class="field" style="margin-top:12px">Kind of to-do</p><div class="seg">${['med', 'life'].map(g => `<button class="chip" data-ng="${g}" aria-pressed="${g === 'med'}">${GROUPS[g][0]}</button>`).join('')}</div>
      <p style="margin-top:12px"><button class="btn block" id="addStep">Add to-do</button></p></details>
    ${hiddenN ? `<p class="skip13"><button class="linkbtn" id="unhide">Bring back ${plural(hiddenN, 'hidden to-do')}</button></p>` : ''}
    <p class="foot">To-dos for: ${esc(setLabel(S.profile.setting))}${S.profile.dis.length ? ' · ' + esc(S.profile.dis.map(disLabel).join(', ')) : ''}. Change this under Me.</p>`;
  $('#sharePlan').onclick = sharePlan;
  let np = 'soon', ng = 'med';
  main.querySelectorAll('[data-np]').forEach(b => b.onclick = () => { np = b.dataset.np; main.querySelectorAll('[data-np]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  main.querySelectorAll('[data-ng]').forEach(b => b.onclick = () => { ng = b.dataset.ng; main.querySelectorAll('[data-ng]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#addStep').onclick = () => { const v = $('#newStep').value.trim(); if (!v) return; const id = 'c' + uid(); S.custom.push({ id, t: v, p: np, g: ng }); save(); toast('To-do added to ' + PRI[np]); V.plan(); };
  const u = $('#unhide'); if (u) u.onclick = () => { S.hidden = {}; save(); V.plan(); };
};
let reorder = false;
function moveIn(k, id, dir) {
  const all = ordered(mySteps()), ids = all.map(s => s.id), B = all.filter(s => bucketOf(s) === k).map(s => s.id);
  const i = B.indexOf(id), j = i + dir; if (i < 0 || j < 0 || j >= B.length) return false;
  [B[i], B[j]] = [B[j], B[i]];
  const inB = new Set(B); let q = 0; S.order = ids.map(x => inB.has(x) ? B[q++] : x); save(); return true;
}
function planBucket(k) {
  const all = ordered(mySteps()), L = all.filter(s => bucketOf(s) === k), name = BUCKETS.find(b => b[0] === k)[1];
  const idx = BUCKETS.findIndex(b => b[0] === k), nxt = BUCKETS[idx + 1];
  const rowHTML = (s, n) => reorder
    ? `<div class="row13 step13" data-step="${esc(s.id)}"><div class="rt"><b>${esc(s.t)}</b><small>${stepSub(s)}</small></div>
        <button class="mv13" data-mv="-1" ${n === 0 ? 'disabled' : ''} aria-label="Move up: ${esc(s.t)}">${ic('chev', 'up')}</button><button class="mv13" data-mv="1" ${n === L.length - 1 ? 'disabled' : ''} aria-label="Move down: ${esc(s.t)}">${ic('chev', 'down')}</button></div>`
    : `<div class="row13 step13" data-step="${esc(s.id)}"><button class="ck13 over" role="checkbox" aria-checked="${s.done}" aria-label="Done: ${esc(s.t)}"><span class="box13" aria-hidden="true">${s.done ? ic('check') : ''}</span></button><div class="rt"><a class="stretch" href="#/step/${encodeURIComponent(s.id)}"><b>${esc(s.t)}</b><small>${stepSub(s)}</small></a></div><span class="chev13" aria-hidden="true">${ic('chev')}</span></div>`;
  main.innerHTML = top13({ title: name, sub: bucketSub(L), back: ['#/plan', 'Plan'], tone: BTONE[k] }) +
    (L.length > 1 ? `<div class="bar13"><button class="btn small ${reorder ? '' : 'secondary'}" id="reBtn" aria-pressed="${reorder}">${reorder ? ic('check') + 'Done changing order' : ic('list') + 'Change order'}</button></div>` : '') +
    (!reorder && k !== 'done' && L.some(s => !s.done) ? (() => { const s = L.find(x => !x.done); return `<div class="blk13 gold next13" data-step="${esc(s.id)}"><a class="stretch" href="#/step/${encodeURIComponent(s.id)}"><span class="bt"><small class="k13">Up next</small><span class="sen">${esc(s.t)}</span><small>${stepSub(s)}</small></span></a><span class="chev13" aria-hidden="true">${ic('chev')}</span></div>`; })() : '') +
    (k === 'done' ? '<i class="band13 bandline" aria-hidden="true"></i>' : '') +
    (L.length ? rows((reorder || k === 'done' ? L : L.filter(x => x !== L.find(y => !y.done))).map(rowHTML).join(''), name + ' to-dos')
      : `<div class="empty13"><p>${k === 'done' ? 'Nothing finished yet. Tap the box next to a to-do when it is done.' : k === 'waiting' ? 'Nothing waiting. When you are waiting to hear back on a to-do, set its status to Waiting.' : 'No to-dos here right now.'}</p></div>`) +
    (reorder ? '' : nxt ? blk({ href: '#/plan/' + nxt[0], title: nxt[1], sub: bucketSub(all.filter(s => bucketOf(s) === nxt[0])), i: BTONE[nxt[0]], size: 'xl' }) : blk({ href: '#/plan', title: 'My plan', sub: 'Back to all to-dos', i: 'navy', size: 'xl' }));
  const rb = $('#reBtn'); if (rb) rb.onclick = () => { reorder = !reorder; planBucket(k); if (!reorder) toast('Order saved'); };
  main.querySelectorAll('[data-step]').forEach(el => {
    const id = el.dataset.step;
    const ck = el.querySelector('.ck13'); if (ck) ck.onclick = () => { setDone(id, !S.done[id]); say(S.done[id] ? 'Marked done' : 'Marked not done'); toast(S.done[id] ? 'Done. Moved to Done.' : 'Moved back'); planBucket(k); };
    el.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => {
      if (!moveIn(k, id, +b.dataset.mv)) return;
      say(b.dataset.mv === '-1' ? 'Moved up' : 'Moved down'); planBucket(k);
      const again = main.querySelector(`[data-step="${CSS.escape(id)}"] [data-mv="${b.dataset.mv}"]`) || main.querySelector(`[data-step="${CSS.escape(id)}"] [data-mv]:not([disabled])`);
      if (again) again.focus();
    });
  });
}
function planOld(tab) {
  const t = { qs: ['My questions', 'Write questions down as you think of them, then bring this list to your next appointment.'], equip: ['Equipment', ''], meds: ['Medicines', ''] }[tab];
  main.innerHTML = top13({ title: t[0], back: ['#/plan', 'Plan'], tone: 'deep' }) + '<div id="planBody"></div>';
  ({ qs: planQs, equip: planEquip, meds: planMeds })[tab]();
}
/* step detail (page 5) */
V.step = (id) => {
  const s = mySteps().find(x => x.id === id) || STEPS.find(x => x.id === id);
  if (!s) { location.replace('#/plan'); return; }
  const I = info(id), st = S.done[id] ? 'done' : (I.status || 'todo'), b = bucketOf(Object.assign({ done: !!S.done[id] }, s, { p: S.prio[id] || s.p }));
  const bname = BUCKETS.find(x => x[0] === b)[1];
  const k = 'st_' + id.replace(/[^a-z0-9]/gi, '');
  const f = (key, label, type = 'text', extra = '') => `<label class="field" for="${k}_${key}">${label}</label><input id="${k}_${key}" type="${type}" data-ik="${key}" value="${esc(I[key] || '')}" ${extra}>`;
  const p = S.prio[id] || s.p;
  main.innerHTML = top13({ title: s.t, sub: esc([s.custom ? GROUPS[s.g || 'life'][0] : GROUPS[grpOf(s)][0], I.due && 'due ' + fmtD(I.due)].filter(Boolean).join(' · ')), back: ['#/plan/' + b, bname], tone: 'deep' }) +
    `<div class="form13">
      <div class="seg status13" role="group" aria-label="Status">${[['todo', 'To do'], ['doing', 'Working on it'], ['waiting', 'Waiting'], ['done', 'Done']].map(x => `<button class="chip" data-cs="${x[0]}" aria-pressed="${st === x[0]}">${x[1]}</button>`).join('')}</div>
      ${s.x ? `<p class="muted" style="margin:14px 0 0">${esc(s.x)}</p>` : ''}
      ${f('due', 'Do by', 'date')}
      ${f('who', "Who's helping")}
      ${f('contact', 'Who to contact')}
      ${f('phone', 'Phone', 'tel', 'inputmode="tel"')}
      ${f('ref', 'Reference, case or confirmation number')}
      <label class="field" for="${k}_notes">Notes</label><textarea id="${k}_notes" data-ik="notes" placeholder="What happened, what they said, what's next">${esc(I.notes || '')}</textarea>
      <div class="inputrow" style="margin:6px 0 0">${micButton(k + '_notes', false)}${I.phone ? `<a class="btn small" href="tel:${esc(I.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}Call</a>` : ''}</div>
      <p class="field" style="margin-top:16px">When</p>
      <div class="seg" role="group" aria-label="When">${['now', 'soon', 'later'].map(x => `<button class="chip" data-pr="${x}" aria-pressed="${p === x}">${PRI[x]}</button>`).join('')}</div>
      <p style="margin-top:18px"><button class="btn secondary block" id="hideStep">${s.custom ? 'Delete this to-do' : 'Not for me: hide this to-do'}</button></p>
    </div>`;
  main.querySelectorAll('[data-cs]').forEach(x => x.onclick = () => { I.status = x.dataset.cs; if (I.status === 'done') S.done[id] = true; else delete S.done[id]; save(); say('Status: ' + x.textContent); V.step(id); });
  main.querySelectorAll('[data-pr]').forEach(x => x.onclick = () => { S.prio[id] = x.dataset.pr; const c = S.custom.find(y => y.id === id); if (c) c.p = x.dataset.pr; save(); say('Moved to ' + PRI[x.dataset.pr]); V.step(id); });
  main.querySelectorAll('[data-ik]').forEach(i => i.addEventListener('change', () => { I[i.dataset.ik] = i.value.trim(); save(); if (i.dataset.ik === 'phone' || i.dataset.ik === 'due') V.step(id); }));
  $('#hideStep').onclick = () => { const ci = S.custom.findIndex(x => x.id === id); if (ci >= 0) S.custom.splice(ci, 1); else S.hidden[id] = true; A.dropPick(id); save(); toast('Removed from your plan'); location.hash = '#/plan/' + b; };
  wireMics(main);
};

/* ---------- Care team (page 6) ---------- */
const norm = n => (n || '').toLowerCase().replace(/^dr\.?\s+/, '').replace(/\s+/g, ' ').trim();
const docs = () => (S.doctors = S.doctors || []);
function nextVisit(d) { const t = new Date().toISOString().slice(0, 10); const v = (S.appts || []).filter(a => norm(a.dr) === norm(d.name) && a.date >= t).sort((x, y) => x.date.localeCompare(y.date))[0]; return v ? 'next visit ' + fmtD(v.date) : ''; }
const oldDoctors = V.doctors;
V.doctors = (sub) => {
  if (oldDoctors) { const keep = main.innerHTML; oldDoctors(); main.innerHTML = keep; } // keeps doctor list in step with appointments
  const D = docs().filter(d => d.name).slice().sort((a, b) => norm(a.name).localeCompare(norm(b.name)));
  const block = (d, i) => blk({ href: '#/doctor/' + d.id, title: d.name, sub: esc([d.spec, nextVisit(d)].filter(Boolean).join(' · ') || 'Tap to add details'), i: i + 1, right: callBtn(d.phone, d.name) });
  if (sub === 'all') {
    main.innerHTML = top13({ title: 'Everyone', sub: esc(plural(D.length, 'person') .replace('persons', 'people') + ', A to Z'), back: ['#/doctors', 'Care team'], tone: 'navy' }) +
      letterRows(D, d => norm(d.name), d => row({ href: '#/doctor/' + d.id, title: d.name, sub: esc(d.spec || ''), right: callBtn(d.phone, d.name) }));
    return;
  }
  const many = D.length > 6;
  main.innerHTML = top13({ title: 'Your team', sub: esc(D.length === 1 ? '1 person' : D.length + ' people'), tone: 'navy' }) +
    (D.length ? (many ? D.slice(0, 5) : D).map(block).join('') : `<div class="empty13"><p>No one yet. Add a person, save someone from Find care, or type a doctor's name in an appointment and they appear here.</p></div>`) +
    (many ? blk({ href: '#/doctors/all', title: `See all ${D.length}`, sub: 'Everyone, A to Z', i: 'navy' }) : '') +
    blk({ id: 'newDoc', title: 'Add a person', sub: 'Doctor, therapist, case manager or supplier', i: 'deep' }) +
    rows(row({ href: '#/appts', title: 'All appointments', sub: 'Visits, notes and follow-ups', lead: `<span class="lead13">${ic('doc')}</span>` }));
  $('#newDoc').onclick = () => { const d = { id: uid(), name: '' }; docs().push(d); save(); location.hash = '#/doctor/' + d.id; };
};
const oldDoctor = V.doctor;
V.doctor = (id) => {
  oldDoctor(id);
  const d = docs().find(x => x.id === id); if (!d) return;
  const bk = main.querySelector('.back'); if (bk) bk.remove();
  const h = main.querySelector('.appt-head h1'); if (h) h.remove();
  main.insertAdjacentHTML('afterbegin', top13({ title: d.name || 'New person', sub: esc(d.spec || ''), back: ['#/doctors', 'Care team'], tone: 'navy' }));
};

/* ---------- Find care (pages 7, 8, 9) ---------- */
async function placeLine(zip) { const z = /^\d{5}$/.test(zip || '') ? await lookupZip(zip).catch(() => null) : null; return z ? `Near ${esc(zip)} · ${esc(z[2])}, ${esc(z[3])}` : 'Add your zip code to search near you'; }
function zipRow() {
  return `<div class="zip13"><label class="field" for="careZip">Search near zip code</label>
    <div class="inputrow"><input id="careZip" type="text" inputmode="numeric" maxlength="5" pattern="[0-9]*" autocomplete="postal-code" value="${esc(S.profile.zip)}">${micButton('careZip', true)}</div>
    <p id="careZipMsg" class="muted" aria-live="polite"></p></div>`;
}
function wireZip(onChange) {
  const zi = $('#careZip'); if (!zi) return;
  const check = async () => {
    const v = zi.value.replace(/\D/g, '').slice(0, 5); zi.value = v;
    if (v.length === 5) { const z = await lookupZip(v).catch(() => null); $('#careZipMsg').textContent = z ? '' : 'We could not find that zip code.'; if (z && v !== S.profile.zip) { S.profile.zip = v; save(); onChange && onChange(); } }
    else $('#careZipMsg').textContent = v ? 'Enter a 5-digit zip code.' : '';
  };
  zi.addEventListener('input', check); check(); wireMics(main);
}
const careFits = c => !c.d || disMatch(c.d);
const shortD = c => c.short || String(c.desc || '').split(/ — |\. |: /)[0].replace(/\.$/, '');
V.care = async (id) => {
  if (id && id !== 'all') return V.careCat(id);
  if (id === 'all') {
    const L = CARE.slice().sort(byName('title'));
    main.innerHTML = top13({ title: 'All kinds of care', sub: esc(`${L.length} kinds, A to Z`), back: ['#/care', 'Find care'], tone: 'deep' }) +
      letterRows(L, c => c.title, c => row({ href: '#/care/' + c.id, title: c.title, sub: esc(shortD(c)) }));
    return;
  }
  const fit = CARE.filter(careFits), top = fit.slice(0, 5);
  main.innerHTML = top13({ title: 'Find care', sub: '<span id="carePlace">&nbsp;</span>', tone: 'navy' }) + zipRow() +
    top.map((c, i) => blk({ href: '#/care/' + c.id, title: c.title, sub: esc((i === 0 ? 'Best match for you · ' : '') + shortD(c)), i })).join('') +
    blk({ href: '#/care/all', title: `See all ${CARE.length}`, sub: 'Every kind of care, A to Z', i: 'navy' }) +
    `<p class="foot">Listings come from the national NPI provider registry (CMS, via the National Library of Medicine). Registry details can be out of date, so call before you go. For quality ratings, use <a href="https://www.medicare.gov/care-compare/" target="_blank" rel="noopener">Medicare Care Compare</a>.</p>`;
  const setPlace = async () => { const el = $('#carePlace'); if (el) el.innerHTML = await placeLine(S.profile.zip); };
  setPlace(); wireZip(setPlace);
};
function resultRow(r, kind) {
  const nm = kind === 'idv' ? personName(r.name) : titleCase(r.name), addr = titleCase(r.addr), city = (addr.split(',').slice(-2, -1)[0] || '').trim();
  return `<details class="row13 res13"><summary><div class="rt"><b>${esc(nm)}</b><small>${esc([city, fmtMi(r.mi)].filter(Boolean).join(' · '))}</small></div>${r.phone ? `<a class="call13 sm" href="${telHref(r.phone)}" aria-label="Call ${esc(nm)}">${ic('phone')}</a>` : ''}</summary>
    <div class="resd"><p>${esc(r.type)}<br>${esc(addr)}${r.phone ? '<br>' + esc(fmtPhone(r.phone)) : ''}</p>
    <div class="acts">${r.phone ? `<a class="btn small" href="${telHref(r.phone)}">${ic('phone')}Call</a>` : ''}<a class="btn small secondary" href="${mapsHref(nm + ', ' + addr)}" target="_blank" rel="noopener">${ic('map')}Directions</a><button class="btn small secondary" data-save="r${esc(r.npi)}">${ic('plus')}Save to care team</button></div></div></details>`;
}
V.careCat = async (id) => {
  const cat = CARE.find(c => c.id === id); if (!cat) return V.care();
  const zip = S.profile.zip;
  main.innerHTML = top13({ title: cat.title, sub: `<span id="careCount">${esc(shortD(cat))}</span>`, back: ['#/care', 'Find care'], tone: 'deep' }) + zipRow() + `<div id="careOut"></div>`;
  wireZip(() => { if (location.hash === '#/care/' + id) V.careCat(id); });
  const out = $('#careOut');
  if (!/^\d{5}$/.test(zip)) { out.innerHTML = `<div class="empty13"><p>${esc(cat.desc)}</p><p>Enter your zip code above to search.</p></div>`; return; }
  const me = await lookupZip(zip).catch(() => null);
  let cur = '';
  if (cat.curated && me) {
    const list = SCIMS.map(s => Object.assign({ mi: miles(me[0], me[1], s.ll[0], s.ll[1]) }, s)).sort((a, b) => a.mi - b.mi);
    cur = `<h2 class="sec13">SCI Model System centers, closest first</h2>` + rows(list.map(s => `<details class="row13 res13"><summary><div class="rt"><b>${esc(s.n)}</b><small>${esc(s.c)} · ${fmtMi(s.mi)}</small></div>${s.ph ? `<a class="call13 sm" href="${telHref(s.ph)}" aria-label="Call ${esc(s.n)}">${ic('phone')}</a>` : ''}</summary>
      <div class="resd"><div class="acts">${s.ph ? `<a class="btn small" href="${telHref(s.ph)}">${ic('phone')}${esc(s.ph)}</a>` : ''}<a class="btn small secondary" href="${esc(s.w)}" target="_blank" rel="noopener">Website${ic('ext')}</a><button class="btn small secondary" data-savec="${esc(s.n)}|${esc(s.ph)}">${ic('plus')}Save</button></div></div></details>`).join('')) +
      (S.profile.vet ? rows(row({ href: 'https://www.sci.va.gov', ext: true, title: 'Veterans: VA Spinal Cord Injury centers' })) : '') +
      `<h2 class="sec13">Spinal cord injury doctors near you</h2>`;
  }
  out.innerHTML = cur + `<p id="careStatus" class="stat13" role="status"><span class="spinner" aria-hidden="true"></span> Searching…</p><div id="careList"></div>`;
  wireSave(out, []);
  try {
    const res = await searchCare(cat, zip, m => { const s = $('#careStatus'); if (s) s.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + esc(m); });
    if (location.hash !== '#/care/' + id) return;
    const st = $('#careStatus');
    $('#careCount').textContent = `${res.results.length} near ${zip}`;
    st.textContent = res.results.length ? `Closest first, within ${res.R} miles of ${res.me[2]}, ${res.me[3]}. Tap a name for the address and directions.` : `No listings found within ${res.R} miles.`;
    say(st.textContent);
    $('#careList').innerHTML = rows(res.results.map(r => resultRow(r, cat.kind === 'org' ? 'org' : 'idv')).join('')) + moreLinks(cat, res.me);
    wireSave($('#careList'), res.results);
  } catch (e) {
    const st = $('#careStatus');
    if (st) st.textContent = e.message === 'zip' ? 'We could not find that zip code.' : 'The search service did not answer. Check your connection, or try the links below.';
    $('#careList').innerHTML = moreLinks(cat, me);
  }
};

/* ---------- Resources (pages 10, 11) ---------- */
const cnt = c => c.items.filter(relItem).length;
function showAllRow() {
  return `<div class="row13 tog13"><div class="rt"><b>Show everything</b><small>${S.showAll ? 'Showing all resources.' : S.profile.dis.length ? 'Showing what fits: ' + esc(S.profile.dis.map(disLabel).join(', ')) : 'Pick your disability under Me to narrow this list.'}</small></div><button class="chip over" id="allTog" aria-pressed="${S.showAll}">${S.showAll ? 'On' : 'Off'}</button></div>`;
}
V.resources = (cat) => {
  if (cat && cat !== 'all') return V.resCat(cat);
  const cats = visibleCats();
  if (cat === 'all') {
    const L = cats.slice().sort(byName('title'));
    main.innerHTML = top13({ title: 'All topics', sub: esc(`${L.length} topics, A to Z`), back: ['#/resources', 'Library'], tone: 'deep' }) +
      letterRows(L, c => c.title, c => row({ href: '#/resources/' + c.cat, title: c.title, sub: esc(plural(cnt(c), 'resource')) })) + rows(showAllRow());
    wireAllToggle(() => V.resources('all')); return;
  }
  const core = CORE.map(k => cats.find(c => c.cat === k)).filter(Boolean), top = core.slice(0, 5);
  const fitFor = S.showAll ? 'Showing everything' : S.profile.dis.length ? 'Picked for ' + S.profile.dis.map(disLabel).join(', ').toLowerCase() : 'Picked for you';
  main.innerHTML = top13({ title: 'Library', sub: esc(fitFor), tone: 'navy' }) +
    top.map((c, i) => blk({ href: '#/resources/' + c.cat, title: c.title, sub: esc(plural(cnt(c), 'resource')), i })).join('') +
    blk({ href: '#/resources/all', title: `See all ${cats.length}`, sub: 'Every topic, A to Z', i: 'navy' }) +
    rows(row({ href: '#/meds', title: 'Look up a medicine', sub: 'Plain-language guides from MedlinePlus', lead: `<span class="lead13">${ic('book')}</span>` }) + showAllRow());
  wireAllToggle(() => V.resources());
};
V.resCat = async (catId) => {
  const c = RESOURCES.find(r => r.cat === catId); if (!c) return V.resources();
  const z = S.profile.zip ? await lookupZip(S.profile.zip).catch(() => null) : null;
  const place = z ? `${z[2]} ${z[3]}` : '';
  const items = c.items.filter(relItem).slice().sort(byName('t'));
  main.innerHTML = top13({ title: c.title, sub: esc(plural(items.length, 'resource')), back: ['#/resources', 'Library'], tone: 'deep' }) +
    (c.local && !place ? note('Add your zip code under Me to search near you.') : '') +
    (items.length ? rows(items.map(it => {
      const href = it.u || searchHref(it.q + (place ? ' ' + place : '')), ext = !href.startsWith('#');
      const sub = (it.u ? '' : place ? `Searches near ${esc(place)}. ` : '') + esc(it.x);
      return row({ href, ext, title: it.t, sub, right: it.ph ? `<a class="ph13 over" href="${telHref(it.ph)}">${ic('phone')}${esc(it.ph)}</a>` : '' });
    }).join('')) : `<div class="empty13"><p>Nothing here fits your profile. Turn on Show everything to see all.</p></div>`) +
    rows(showAllRow());
  wireAllToggle(() => V.resCat(catId));
};

/* ---------- Answers (pages 12, 13, 14) ---------- */
const TOPKEYS = ['start', 'chair', 'health', 'bene'];
const fstate = { q: '' };
V.faq = (a, b) => {
  const F = window.ONWARD_FAQ, TK = window.ONWARD_FAQ_KEYS || {};
  const keyOf = label => Object.keys(TK).find(k => TK[k] === label);
  const inTopic = k => F.filter(x => x.topic === TK[k]).sort((x, y) => x.q.localeCompare(y.q));
  const short = { start: 'The first weeks', chair: 'Wheelchairs', health: 'Health & body', bene: 'Benefits' };
  if (a === 'q') {
    const x = F.find(y => y.id === b); if (!x) { location.replace('#/faq'); return; }
    const k = keyOf(x.topic), L = inTopic(k), n = L[(L.indexOf(x) + 1) % L.length];
    main.innerHTML = top13({ title: x.q, back: ['#/faq/t/' + k, x.topic], tone: 'sky' }) +
      `<div class="ans13"><p>${esc(x.a)}</p><p class="small">General information, not medical, legal or financial advice. Ask your own care team about your situation.</p></div>` +
      blk({ id: 'saveQ', title: 'Save to my questions', sub: 'To ask your care team at your next visit', i: 'deep' }) +
      (n && n !== x ? blk({ href: '#/faq/q/' + n.id, title: 'Next: ' + n.q, i: 'pale' }) : '');
    $('#saveQ').onclick = () => { if (!S.questions.some(y => y.q === x.q)) { S.questions.push({ id: uid(), q: x.q, a: '', done: false }); save(); } toast('Saved to My plan, My questions'); };
    return;
  }
  if (a === 't') {
    const L = inTopic(b); if (!L.length) { location.replace('#/faq'); return; }
    main.innerHTML = top13({ title: TK[b], sub: esc(plural(L.length, 'question')), back: ['#/faq', 'Answers'], tone: 'sky' }) +
      rows(L.map(x => row({ href: '#/faq/q/' + x.id, title: x.q })).join(''));
    return;
  }
  if (a === 'topics') {
    const keys = Object.keys(TK).sort((x, y) => TK[x].replace(/^The /, '').localeCompare(TK[y].replace(/^The /, '')));
    main.innerHTML = top13({ title: 'All topics', sub: esc(`${keys.length} topics, A to Z`), back: ['#/faq', 'Answers'], tone: 'deep' }) +
      rows(keys.map(k => row({ href: '#/faq/t/' + k, title: TK[k], sub: esc(plural(inTopic(k).length, 'question')) })).join(''));
    return;
  }
  main.innerHTML = top13({ title: 'Answers', sub: esc(F.length + ' questions from people who are new to using a wheelchair'), tone: 'navy' }) +
    `<div class="search13"><label class="sr" for="fqq">Search questions</label><input id="fqq" type="search" value="${esc(fstate.q)}" autocomplete="off" placeholder="Try: ramp, SSDI, cushion">${micButton('fqq', false)}</div>
    <div id="fqOut"></div>
    <section class="ask13"><h2>Didn't find your question?</h2><p class="muted">Save it to ask your care team. It goes to My plan, under My questions.</p>
      <label class="field" for="fqask">Your question</label><div class="inputrow"><input id="fqask" type="text" autocomplete="off">${micButton('fqask', false)}</div>
      <p style="margin-top:12px"><button class="btn block" id="fqsave">${ic('plus')}Save to my questions</button></p></section>
    <p class="foot">Answers are written by Onward from public sources like Medicare.gov, SSA.gov, MSKTC and national disability organizations. They're general information, not medical, legal or financial advice.</p>`;
  const draw = () => {
    const words = fstate.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      $('#fqOut').innerHTML = TOPKEYS.map((k, i) => blk({ href: '#/faq/t/' + k, title: short[k], sub: esc(plural(inTopic(k).length, 'question')), i })).join('') +
        blk({ href: '#/faq/topics', title: `See all ${Object.keys(TK).length} topics`, i: 'navy' });
      return;
    }
    const L = F.filter(x => words.every(w => (x.q + ' ' + x.a + ' ' + x.topic).toLowerCase().includes(w)));
    $('#fqOut').innerHTML = `<p class="stat13" role="status">${plural(L.length, 'question')} matching "${esc(fstate.q.trim())}"</p>` +
      (L.length ? rows(L.map(x => row({ href: '#/faq/q/' + x.id, title: x.q, sub: esc(x.topic) })).join('')) : `<div class="empty13"><p>No questions match. Try a different word, or save your question below.</p></div>`);
  };
  let tm; $('#fqq').addEventListener('input', e => { fstate.q = e.target.value; $('#fqask').value = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 150); });
  $('#fqask').value = fstate.q;
  $('#fqsave').onclick = () => { const v = $('#fqask').value.trim(); if (!v) return; S.questions.push({ id: uid(), q: v, a: '', done: false }); save(); $('#fqask').value = ''; toast('Saved to My plan, My questions'); };
  draw(); wireMics(main);
};

/* ---------- Me: same content, #13 title block ---------- */
const oldSettings = V.settings;
V.settings = () => {
  oldSettings();
  const h = main.querySelector(':scope > h1'); if (h) h.remove();
  main.insertAdjacentHTML('afterbegin', top13({ title: 'Me', sub: 'My situation and settings', tone: 'deep' }));
};
})();
