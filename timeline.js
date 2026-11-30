/* Onward — "My timeline": My checklist, shown as a timeline.
   There is only one list. The timeline reads the checklist every time it draws, and every change
   made here (order, done, dates) is saved to the checklist itself, so the two always match. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, save, toast, say } = A;
const main = document.getElementById('main');

const statusOf = s => s.done ? 'done' : ((S.stepInfo[s.id] || {}).status || 'todo');
const label = st => (A.CK_STATUS.find(x => x[0] === st) || ['', ''])[1];

V.timeline = () => {
  const L = A.pickedSteps();
  if (!L.length) {
    main.innerHTML = `<div class="page-h"><h1>My timeline</h1><p class="muted">Your timeline is your checklist, in order. Add steps to My checklist and they appear here.</p></div>
      <div class="card"><p style="margin-top:0"><b>Your checklist is empty.</b></p><p class="muted">Open My plan and check the steps that matter to you.</p>
      <a class="btn block" href="#/plan/steps">${ic('list')}Go to my checklist</a></div>`;
    return;
  }
  const doneN = L.filter(s => s.done).length, dated = L.filter(s => (S.stepInfo[s.id] || {}).due).length;
  main.innerHTML = `<div class="page-h"><h1>My timeline</h1>
    <p class="muted">This is My checklist in the order you plan to do it. Changes here show in the checklist, and changes there show here. Drag the dotted handle or use the arrows to reorder. Tap the circle when a step is done.</p></div>
    <div class="inputrow" style="margin-bottom:16px"><a class="btn secondary" style="flex:1" href="#/plan/steps">${ic('list')}Edit my checklist</a>${dated > 1 ? `<button class="btn secondary" style="flex:1" id="tlByDate">Order by "Do by" date</button>` : ''}</div>
    <div class="progress" aria-hidden="true"><i style="width:${doneN / L.length * 100}%"></i></div>
    <p class="muted" style="margin:6px 0 16px">${doneN} of ${L.length} done</p>
    <ol class="tl" id="tl">${L.map((s, i) => row(s, i)).join('')}</ol>`;
  wire();
};

function row(s, i) {
  const I = S.stepInfo[s.id] || {}, st = statusOf(s);
  const meta = [A.GROUPS[A.grpOf(s)][0], label(st), I.due && 'Do by ' + A.fmtD(I.due), I.who && 'Helping: ' + I.who].filter(Boolean).join(' · ');
  return `<li class="tl-item ${s.done ? 'done' : ''}" data-id="${esc(s.id)}">
    <div class="tl-rail"><button class="tl-dot" data-done="${esc(s.id)}" aria-pressed="${s.done}" aria-label="${s.done ? 'Mark not done' : 'Mark done'}: ${esc(s.t)}">${s.done ? ic('check') : `<span>${i + 1}</span>`}</button></div>
    <div class="tl-card">
      <div class="tl-top">
        <span class="tl-grip" aria-hidden="true" title="Drag to move"><svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></g></svg></span>
        <div class="tl-txt"><span class="pill p-${s.p}">${A.PRI[s.p]}</span><b>${esc(s.t)}</b><span>${esc(meta)}</span></div>
        <div class="tl-move"><button data-up aria-label="Move ${esc(s.t)} earlier"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><button data-down aria-label="Move ${esc(s.t)} later"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>
      </div>
      <div class="tl-foot"><button class="tl-open" data-open="${esc(s.id)}">Open details${ic('chev')}</button></div>
    </div></li>`;
}

/* save the new order into the shared checklist order; steps not shown keep their place after */
function persist() {
  const ids = [...document.querySelectorAll('#tl .tl-item')].map(li => li.dataset.id);
  S.order = ids.concat(S.order.filter(id => !ids.includes(id)));
  save();
}
function renumber() {
  document.querySelectorAll('#tl .tl-item').forEach((li, i) => {
    const s = li.querySelector('.tl-dot span'); if (s) s.textContent = i + 1;
    li.querySelector('[data-up]').disabled = i === 0;
    li.querySelector('[data-down]').disabled = !li.nextElementSibling;
  });
}
function wire() {
  const list = document.getElementById('tl');
  renumber();
  list.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { const id = b.dataset.done; A.setDone(id, !S.done[id]); say(S.done[id] ? 'Marked done' : 'Marked not done'); V.timeline(); });
  list.querySelectorAll('[data-open]').forEach(b => b.onclick = () => A.openCk(b.dataset.open));
  list.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const li = b.closest('li'), p = li.previousElementSibling; if (p) { list.insertBefore(li, p); persist(); renumber(); li.querySelector('[data-up]').focus(); say('Moved earlier'); } });
  list.querySelectorAll('[data-down]').forEach(b => b.onclick = () => { const li = b.closest('li'), n = li.nextElementSibling; if (n) { list.insertBefore(n, li); persist(); renumber(); li.querySelector('[data-down]').focus(); say('Moved later'); } });
  const bd = document.getElementById('tlByDate');
  if (bd) bd.onclick = () => {
    const L = A.pickedSteps(), due = s => (S.stepInfo[s.id] || {}).due || '9999';
    const ids = L.map((s, i) => [s, i]).sort((x, y) => due(x[0]).localeCompare(due(y[0])) || x[1] - y[1]).map(x => x[0].id);
    S.order = ids.concat(S.order.filter(id => !ids.includes(id))); save(); toast('Ordered by date'); V.timeline();
  };
  /* drag with finger (from the dotted handle), mouse or pen */
  list.querySelectorAll('.tl-card').forEach(card => {
    const li = card.closest('li');
    card.addEventListener('pointerdown', e => {
      if (e.target.closest('button, a, input') || e.button > 0) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.tl-grip')) return;
      let startY = e.clientY, started = true, dy = 0, autoscroll = 0;
      li.classList.add('dragging'); card.setPointerCapture(e.pointerId); if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {}
      const move = ev => {
        if (!started) return;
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
      const end = () => { if (started) { li.classList.remove('dragging'); li.style.transform = ''; persist(); renumber(); say('Moved to position ' + ([...list.children].indexOf(li) + 1)); } cleanup(); };
      const cleanup = () => { started = false; card.removeEventListener('pointermove', move); card.removeEventListener('pointerup', end); card.removeEventListener('pointercancel', end); };
      card.addEventListener('pointermove', move); card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    });
  });
}

/* if another tab or window changes the plan, redraw the timeline right away */
addEventListener('storage', e => { if (e.key === 'onward.v1' && location.hash.startsWith('#/timeline')) location.reload(); });
})();
