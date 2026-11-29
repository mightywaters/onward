/* Onward — "My timeline": the steps after becoming a wheelchair user, in the order that fits each person.
   Drag a step with a finger, or use the large up/down buttons. Saved on this device. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, save, toast, say } = A;
const main = document.getElementById('main');

const DEFAULT = [
  { id: 'dx', t: 'Injury or diagnosis', x: 'The day everything changed. Write down what happened and what you were told.', go: '#/plan/qs' },
  { id: 'hosp', t: 'Hospital & acute care', x: 'Stabilizing, surgery if needed, and the first weeks of care.', go: '#/care/hosp' },
  { id: 'team', t: 'Build my medical team', x: 'Find the doctors and specialists who will follow you long-term.', go: '#/plan/team',
    subs: [['pcp', 'Primary care doctor (PCP)', '#/care'], ['neuro', 'Neurologist', '#/care/neuro'], ['spine', 'Spine surgeon', '#/care/neurosurg'], ['pain', 'Pain doctor', '#/care/painmd'], ['rehab', 'Rehabilitation doctor', '#/care/pmr']] },
  { id: 'tests', t: 'Medical tests', x: 'MRI, X-rays, bladder and bone tests. Ask for copies of every result.', go: '#/plan/qs' },
  { id: 'meds', t: 'Medicine', x: 'Know what each medicine is for and how to take it.', go: '#/meds' },
  { id: 'rehab', t: 'Inpatient rehab', x: 'Intensive therapy to rebuild strength and daily skills.', go: '#/care/irf' },
  { id: 'otpt', t: 'OT / PT', x: 'Occupational and physical therapy: transfers, strength, daily life.', go: '#/care/ot' },
  { id: 'clinic', t: 'Wheelchair clinic', x: 'A seating evaluation with a therapist and a certified specialist.', go: '#/care/scicenter' },
  { id: 'chair', t: 'Durable medical equipment: wheelchair', x: 'Your own chair and cushion, fitted to you. Custom chairs take weeks.', go: '#/plan/equip' },
  { id: 'home', t: 'Ramps & home modifications', x: 'Entrance, doorways, bathroom and bed, so home works for you.', go: '#/resources/home' },
  { id: 'gohome', t: 'Going home', x: 'Follow-up visits, home health, and help with daily care.', go: '#/plan/steps' },
  { id: 'nutri', t: 'Nutritionist', x: 'A registered dietitian can plan for your new body and activity level.', go: '#/care/diet' },
  { id: 'eat', t: 'Healthy eating', x: 'Calorie needs often drop. Food also protects skin, bowel and bladder.', go: '#/resources/weight' },
  { id: 'supp', t: 'Supplements', x: 'Ask your doctor before starting any, like vitamin D for bone health.', go: '#/meds' },
  { id: 'benefits', t: 'Benefits & insurance', x: 'Disability benefits, Medicaid, and appeals when something is denied.', go: '#/resources/national' },
  { id: 'peers', t: 'Peer support & community', x: 'Talk with people who have lived it.', go: '#/board' },
  { id: 'work', t: 'Return to work or school', x: 'When you are ready, with the right accommodations.', go: '#/resources/work' }
];
const lib = Object.fromEntries(DEFAULT.map(d => [d.id, d]));
function state() {
  if (!S.timeline) S.timeline = { order: DEFAULT.map(d => d.id), done: {}, custom: [] };
  const T = S.timeline; T.custom = T.custom || []; T.done = T.done || {};
  for (const d of DEFAULT) if (!T.order.includes(d.id) && !(T.removed || []).includes(d.id)) T.order.push(d.id);
  return T;
}
const item = id => lib[id] || state().custom.find(c => c.id === id);

V.timeline = () => {
  const T = state();
  const doneN = T.order.filter(id => T.done[id]).length;
  main.innerHTML = `<div class="page-h"><h1>My timeline</h1>
    <p class="muted">Every injury is different. Hold the dotted handle and drag a step into the order that fits your life, or use the arrow buttons. Tap the circle when a step is done.</p></div>
    <div class="progress" aria-hidden="true"><i style="width:${T.order.length ? doneN / T.order.length * 100 : 0}%"></i></div>
    <p class="muted" style="margin:6px 0 16px">${doneN} of ${T.order.length} done</p>
    <ol class="tl" id="tl">${T.order.map((id, i) => row(id, i, T)).join('')}</ol>
    <details class="card" style="margin-top:18px"><summary>Add my own step</summary>
      <label class="field" for="tlNew">What happens next for you?</label>
      <div class="inputrow"><input id="tlNew" type="text" maxlength="80"><button class="btn" id="tlAdd">Add</button></div></details>
    <button class="btn secondary block" id="tlReset">Reset to the suggested order</button>`;
  wire();
};
function row(id, i, T) {
  const d = item(id); if (!d) return '';
  const done = !!T.done[id];
  const subs = d.subs ? `<div class="tl-subs">${d.subs.map(([k, l, go]) => `<span class="tl-sub ${T.done[id + ':' + k] ? 'done' : ''}"><button class="tl-subchk" data-sub="${id}:${k}" aria-pressed="${!!T.done[id + ':' + k]}" aria-label="${esc(l)} found">${T.done[id + ':' + k] ? ic('check') : ''}</button><a href="${go}">${esc(l)}</a></span>`).join('')}</div>` : '';
  return `<li class="tl-item ${done ? 'done' : ''}" data-id="${esc(id)}">
    <div class="tl-rail"><button class="tl-dot" data-done="${esc(id)}" aria-pressed="${done}" aria-label="Mark ${esc(d.t)} done">${done ? ic('check') : `<span>${i + 1}</span>`}</button></div>
    <div class="tl-card">
      <div class="tl-top">
        <span class="tl-grip" aria-hidden="true" title="Drag to move"><svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></g></svg></span>
        <div class="tl-txt"><b>${esc(d.t)}</b>${d.x ? `<span>${esc(d.x)}</span>` : ''}</div>
        <div class="tl-move"><button data-up="${esc(id)}" aria-label="Move ${esc(d.t)} earlier" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><button data-down="${esc(id)}" aria-label="Move ${esc(d.t)} later"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>
      </div>
      ${subs}
      <div class="tl-foot">${d.go ? `<a href="${d.go}">Find help${ic('chev')}</a>` : ''}${d.custom ? `<button class="tl-del" data-del="${esc(id)}">Remove</button>` : ''}</div>
    </div></li>`;
}
function persist() { const T = state(); T.order = [...document.querySelectorAll('#tl .tl-item')].map(li => li.dataset.id); save(); }
function renumber() { document.querySelectorAll('#tl .tl-item').forEach((li, i) => { const s = li.querySelector('.tl-dot span'); if (s) s.textContent = i + 1; const up = li.querySelector('[data-up]'); if (up) up.disabled = i === 0; const dn = li.querySelector('[data-down]'); if (dn) dn.disabled = !li.nextElementSibling; }); }
function wire() {
  const T = state(), list = document.getElementById('tl');
  renumber();
  list.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { const id = b.dataset.done; T.done[id] = !T.done[id]; save(); say(T.done[id] ? 'Marked done' : 'Marked not done'); V.timeline(); });
  list.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { const k = b.dataset.sub; T.done[k] = !T.done[k]; save(); V.timeline(); });
  list.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const li = b.closest('li'), p = li.previousElementSibling; if (p) { list.insertBefore(li, p); persist(); renumber(); li.querySelector('[data-up]').focus(); say('Moved earlier'); } });
  list.querySelectorAll('[data-down]').forEach(b => b.onclick = () => { const li = b.closest('li'), n = li.nextElementSibling; if (n) { list.insertBefore(n, li); persist(); renumber(); li.querySelector('[data-down]').focus(); say('Moved later'); } });
  list.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const id = b.dataset.del; T.custom = T.custom.filter(c => c.id !== id); T.order = T.order.filter(x => x !== id); save(); V.timeline(); });
  document.getElementById('tlAdd').onclick = () => { const v = document.getElementById('tlNew').value.trim(); if (!v) return; const id = 'c' + Date.now(); T.custom.push({ id, t: v, custom: true }); T.order.push(id); save(); toast('Step added'); V.timeline(); };
  document.getElementById('tlReset').onclick = () => { T.order = DEFAULT.map(d => d.id).concat(T.custom.map(c => c.id)); save(); toast('Back to the suggested order'); V.timeline(); };
  /* drag with finger, mouse or pen: press anywhere on the card except buttons and links */
  list.querySelectorAll('.tl-card').forEach(card => {
    const li = card.closest('li');
    card.addEventListener('pointerdown', e => {
      if (e.target.closest('button, a, input') || e.button > 0) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.tl-grip')) return;
      let startY = e.clientY, started = false, timer = null, dy = 0, autoscroll = 0;
      const begin = () => { started = true; li.classList.add('dragging'); card.setPointerCapture(e.pointerId); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {} };
      begin();
      const move = ev => {
        if (!started) { if (Math.abs(ev.clientY - startY) > 8) { clearTimeout(timer); cleanup(); } return; }
        ev.preventDefault();
        dy = ev.clientY - startY;
        const prev = li.previousElementSibling, next = li.nextElementSibling;
        if (prev && dy < -prev.offsetHeight / 2) { list.insertBefore(li, prev); startY -= prev.offsetHeight + 12; dy = ev.clientY - startY; renumber(); }
        else if (next && dy > next.offsetHeight / 2) { list.insertBefore(next, li); startY += next.offsetHeight + 12; dy = ev.clientY - startY; renumber(); }
        li.style.transform = `translateY(${dy}px)`;
        autoscroll = ev.clientY < 110 ? -8 : ev.clientY > innerHeight - 130 ? 8 : 0;
      };
      const tick = () => { if (!started) return; if (autoscroll) { scrollBy(0, autoscroll); startY -= autoscroll; } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const end = () => { clearTimeout(timer); if (started) { li.classList.remove('dragging'); li.style.transform = ''; persist(); renumber(); say('Moved to position ' + ([...list.children].indexOf(li) + 1)); } cleanup(); };
      const cleanup = () => { started = false; card.removeEventListener('pointermove', move); card.removeEventListener('pointerup', end); card.removeEventListener('pointercancel', end); };
      card.addEventListener('pointermove', move); card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    });
  });
}
})();
