/* Onward — Appointments & doctor notes. One entry per visit, saved on this device. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, save, toast, say, micButton, wireMics, back } = A;
const $ = s => document.querySelector(s);
const main = document.getElementById('main');

const SPECS = ['Primary care (PCP)', 'Neurologist', 'Spine surgeon (neurosurgery)', 'Spine surgeon (orthopedic)', 'Rehabilitation doctor (PM&R)', 'Pain management', 'Urologist', 'Physical therapist', 'Occupational therapist', 'Psychologist / counselor', 'Social worker', 'Dietitian', 'Wound care', 'Pulmonologist', 'Cardiologist', 'Wheelchair seating clinic', 'Other'];
const STEP_TYPES = { referral: 'Referral', test: 'Test', medicine: 'Medicine', followup: 'Follow-up visit', therapy: 'Therapy', equipment: 'Equipment', home: 'Home change', other: 'Other' };
const STATUS = [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']];
const uid = () => Math.random().toString(36).slice(2, 9);
const list = () => (S.appts = S.appts || []);
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'No date';
const addDays = (d, n) => { const x = new Date((d || today()) + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

/* ---------- doctors (own pages) ---------- */
const docs = () => (S.doctors = S.doctors || []);
const norm = n => (n || '').toLowerCase().replace(/^dr\.?\s+/, '').replace(/\s+/g, ' ').trim();
function docFor(name, a) {
  let d = docs().find(x => norm(x.name) === norm(name));
  if (!d) { d = { id: uid(), name: name.trim() }; docs().push(d); }
  if (a) ['spec', 'phone', 'email', 'asst', 'facility', 'addr'].forEach(k => { if (!d[k] && a[k]) d[k] = a[k]; });
  save(); return d;
}
function syncDocs() { list().forEach(a => { if (a.dr && a.dr.trim()) docFor(a.dr, a); }); }
const visitsOf = d => list().filter(a => norm(a.dr) === norm(d.name)).sort((x, y) => (y.date || '').localeCompare(x.date || ''));
V.doctors = () => {
  syncDocs();
  const D = docs().slice().sort((a, b) => norm(a.name).localeCompare(norm(b.name)));
  main.innerHTML = back('#/appts', 'Appointments') + `<div class="page-h"><h1>My doctors</h1><p class="muted">Each doctor has a page with contact details and every visit with them.</p></div>
    <button class="btn block" id="newDoc">${ic('plus')}Add a doctor</button>
    <div class="list" style="margin-top:18px">${D.map(d => { const v = visitsOf(d); return `<a class="card appt-row" href="#/doctor/${d.id}"><div class="appt-date">${ic('user')}</div><div class="appt-main"><h3>${esc(d.name)}</h3><p class="muted">${esc([d.spec, d.facility].filter(Boolean).join(', ') || 'Tap to add details')}</p><p class="appt-steps">${v.length} visit${v.length === 1 ? '' : 's'}</p></div><span class="chev">${ic('chev')}</span></a>`; }).join('') || '<p class="muted">No doctors yet. Add one, or type a doctor\'s name in an appointment and they appear here.</p>'}</div>`;
  $('#newDoc').onclick = () => { const d = { id: uid(), name: '' }; docs().push(d); save(); location.hash = '#/doctor/' + d.id; };
};
V.doctor = (id) => {
  const d = docs().find(x => x.id === id); if (!d) return V.doctors();
  const v = visitsOf(d), t = today();
  const f = (k, label, type = 'text', extra = '') => `<label class="field" for="dc_${k}">${label}</label><input id="dc_${k}" data-d="${k}" type="${type}" value="${esc(d[k] || '')}" ${extra}>`;
  const web = d.email && /^(https?:\/\/|www\.)/i.test(d.email) ? (d.email.startsWith('http') ? d.email : 'https://' + d.email) : '';
  main.innerHTML = back('#/doctors', 'My doctors') + `
    <section class="card appt-head"><h1 style="margin-top:0">${esc(d.name || 'New doctor')}</h1>
      ${f('name', "Doctor's name")}
      <label class="field" for="dc_spec">Specialty</label><select id="dc_spec" data-d="spec"><option value="">Choose…</option>${SPECS.map(s => `<option ${d.spec === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <div class="appt-grid"><div>${f('phone', 'Phone', 'tel', 'inputmode="tel"')}</div><div>${f('fax', 'Fax', 'tel', 'inputmode="tel"')}</div></div>
      ${f('email', 'Email or patient portal link')}
      ${f('asst', 'Assistant or nurse')}
      ${f('facility', 'Hospital or practice')}
      ${f('addr', 'Address')}
      <label class="field" for="dc_notes">Notes about this doctor</label><textarea id="dc_notes" data-d="notes" placeholder="Best time to call, parking, accessible entrance…">${esc(d.notes || '')}</textarea>
      <div class="acts" style="margin-top:12px">${d.phone ? `<a class="btn small" href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}Call</a>` : ''}${d.addr ? `<a class="btn small secondary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.addr)}" target="_blank" rel="noopener">${ic('map')}Directions</a>` : ''}${web ? `<a class="btn small secondary" href="${esc(web)}" target="_blank" rel="noopener">${ic('doc')}Portal</a>` : d.email && d.email.includes('@') ? `<a class="btn small secondary" href="mailto:${esc(d.email)}">${ic('doc')}Email</a>` : ''}</div>
    </section>
    <button class="btn block" id="docAppt">${ic('plus')}New appointment with ${esc(d.name || 'this doctor')}</button>
    <h2 style="margin-top:24px">Visits</h2>
    <div class="list">${v.map(a => `<a class="card appt-row" href="#/appt/${a.id}"><div class="appt-date"><b>${a.date ? new Date(a.date + 'T12:00:00').getDate() : '—'}</b><span>${a.date ? new Date(a.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short' }) : ''}</span></div><div class="appt-main"><h3>${a.date >= t ? 'Upcoming' : 'Visit'}${a.time ? ', ' + esc(a.time) : ''}</h3><p class="muted">${esc(a.reason || a.said || fmtDate(a.date)).slice(0, 90)}</p></div><span class="chev">${ic('chev')}</span></a>`).join('') || '<p class="muted">No visits with this doctor yet.</p>'}</div>
    <button class="btn secondary block" id="docDel" style="margin-top:24px">Remove this doctor</button>`;
  main.querySelectorAll('[data-d]').forEach(i => i.addEventListener('change', () => {
    const old = d.name; d[i.dataset.d] = i.value;
    if (i.dataset.d === 'name' && old) list().forEach(a => { if (norm(a.dr) === norm(old)) a.dr = i.value; });
    save(); V.doctor(d.id);
  }));
  $('#docAppt').onclick = () => { const a = { id: uid(), date: today(), steps: [], created: Date.now(), dr: d.name, spec: d.spec, phone: d.phone, email: d.email, asst: d.asst, facility: d.facility, addr: d.addr }; list().push(a); save(); location.hash = '#/appt/' + a.id; };
  $('#docDel').onclick = () => { if (confirm('Remove this doctor? Their visits stay in Appointments.')) { S.doctors = docs().filter(x => x !== d); list().forEach(a => { if (norm(a.dr) === norm(d.name)) a.dr = ''; }); save(); location.hash = '#/doctors'; } };
};

/* ---------- list ---------- */
V.appts = () => {
  const L = list().slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const t = today(), up = L.filter(a => a.date >= t).reverse(), past = L.filter(a => !a.date || a.date < t);
  const open = L.flatMap(a => (a.steps || []).filter(s => s.status !== 'done').map(s => Object.assign({ appt: a }, s)));
  const card = a => `<a class="card appt-row" href="#/appt/${a.id}"><div class="appt-date"><b>${a.date ? new Date(a.date + 'T12:00:00').getDate() : '—'}</b><span>${a.date ? new Date(a.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short' }) : ''}</span></div>
    <div class="appt-main"><h3>${esc(a.dr || 'Doctor not entered')}</h3><p class="muted">${esc([a.spec, a.facility].filter(Boolean).join(', ') || 'Tap to add details')}</p>
    ${(a.steps || []).length ? `<p class="appt-steps">${(a.steps || []).filter(s => s.status !== 'done').length} open next step${(a.steps || []).filter(s => s.status !== 'done').length === 1 ? '' : 's'}</p>` : ''}</div><span class="chev">${ic('chev')}</span></a>`;
  main.innerHTML = `<div class="page-h"><h1>Appointments</h1><p class="muted">Notes for every visit: who you saw, what they said, and what happens next.</p></div>
    <button class="btn block" id="newAppt">${ic('plus')}New appointment</button>
    <a class="btn block secondary" style="margin-top:10px" href="#/doctors">${ic('people')}My doctors</a>
    ${open.length ? `<h2 style="margin-top:24px">Open next steps</h2><div class="stack">${open.slice(0, 6).map(s => `<a class="appt-open" href="#/appt/${s.appt.id}"><span class="kind">${esc(STEP_TYPES[s.type] || 'Step')}</span><span class="appt-open-t">${esc(s.what || 'Untitled')}</span><span class="muted">${s.due ? 'by ' + fmtDate(s.due) : esc(s.appt.dr || '')}</span></a>`).join('')}</div>` : ''}
    ${up.length ? `<h2 style="margin-top:24px">Upcoming</h2><div class="list">${up.map(card).join('')}</div>` : ''}
    <h2 style="margin-top:24px">${up.length ? 'Past' : 'Your visits'}</h2>
    <div class="list">${past.map(card).join('') || '<p class="muted">No appointments yet. Add one before your next visit so you can take notes during it.</p>'}</div>`;
  $('#newAppt').onclick = () => { const a = { id: uid(), date: today(), steps: [], created: Date.now() }; list().push(a); save(); location.hash = '#/appt/' + a.id; };
};

/* ---------- one appointment ---------- */
V.appt = (id) => {
  const a = list().find(x => x.id === id); if (!a) return V.appts();
  const team = S.team || [];
  const f = (k, label, type = 'text', extra = '') => `<label class="field" for="ap_${k}">${label}</label><input id="ap_${k}" data-k="${k}" type="${type}" value="${esc(a[k] || '')}" ${extra}>`;
  const ta = (k, label, ph = '') => `<label class="field" for="ap_${k}">${label}</label><textarea id="ap_${k}" data-k="${k}" placeholder="${esc(ph)}">${esc(a[k] || '')}</textarea><div class="inputrow" style="margin:6px 0 14px">${micButton('ap_' + k, false)}</div>`;
  main.innerHTML = back('#/appts', 'Appointments') + `
    <section class="card appt-head">
      <div class="appt-grid">
        <div>${f('date', 'Date', 'date')}</div><div>${f('time', 'Time', 'time')}</div>
      </div>
      ${team.length ? `<label class="field" for="ap_team">Fill in from my care team</label><select id="ap_team"><option value="">Choose a saved person…</option>${team.map((t, i) => `<option value="${i}">${esc(t.name)}${t.role ? ' (' + esc(t.role) + ')' : ''}</option>`).join('')}</select>` : ''}
      ${f('dr', "Doctor's name", 'text', 'autocomplete="off"')}
      ${a.dr ? `<a class="btn small secondary" style="margin:4px 0 6px" href="#/doctor/${docFor(a.dr, a).id}">${ic('user')}Open ${esc(a.dr)}'s page</a>` : ''}
      <label class="field" for="ap_spec">Specialty</label><select id="ap_spec" data-k="spec"><option value="">Choose…</option>${SPECS.map(s => `<option ${a.spec === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <div class="appt-grid">
        <div>${f('phone', 'Phone', 'tel', 'inputmode="tel"')}</div><div>${f('email', 'Email or patient portal', 'text')}</div>
      </div>
      ${f('asst', "Doctor's assistant or nurse")}
      ${f('facility', 'Hospital or facility')}
      ${f('addr', 'Address')}
      <div class="acts" style="margin-top:8px"><button class="btn small secondary" id="gps">${ic('pin')}Use my location</button>${a.addr ? `<a class="btn small secondary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.addr)}" target="_blank" rel="noopener">${ic('map')}Directions</a>` : ''}${a.phone ? `<a class="btn small" href="tel:${esc(a.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}Call</a>` : ''}</div>
      <p class="muted" id="gpsMsg" style="font-size:.9rem;margin-top:6px" aria-live="polite"></p>
    </section>

    <section class="card"><h2>Before the visit</h2>
      ${ta('reason', 'Why I am going', 'Check-up, new pain, results…')}
      ${ta('changes', 'Changes since my last visit', 'New symptoms, falls, skin spots, sleep, mood…')}
      <label class="field">My questions</label>
      <div id="apQs">${qList(a)}</div>
      <div class="inputrow" style="margin-top:8px"><input id="apQ" type="text" placeholder="Add a question" aria-label="Add a question"><button class="btn" id="apQadd">Add</button></div>
      ${(S.questions || []).filter(q => !q.done).length ? `<button class="btn small secondary" id="apQpull" style="margin-top:10px">Bring in questions from My plan</button>` : ''}
    </section>

    <section class="card"><h2>During the visit</h2>
      ${ta('said', 'What the doctor said', 'Main points, in your own words')}
      ${ta('results', 'Test results discussed')}
      ${ta('medchg', 'Medicine changes', 'Started, stopped or changed doses')}
      ${f('who', 'Who came with me')}
    </section>

    <section class="card"><h2>Next steps</h2>
      <p class="muted">Each recommendation gets its own step. Set how long to give it before checking whether it's working.</p>
      <div id="apSteps">${stepsHTML(a)}</div>
      <p class="muted" style="margin-top:12px">Add a step:</p>
      <div class="chips">${Object.entries(STEP_TYPES).map(([k, l]) => `<button class="chip" data-addstep="${k}">${ic('plus')}${esc(l)}</button>`).join('')}</div>
    </section>

    <section class="card"><h2>After the visit</h2>
      <div class="appt-grid"><div>${f('next', 'Next appointment', 'date')}</div><div>${f('cost', 'Copay or cost', 'text')}</div></div>
      ${a.next ? `<button class="btn small secondary" id="ics" style="margin-top:10px">${ic('download')}Add next visit to my calendar</button>` : ''}
      <div class="toggle" style="margin-top:14px"><span>Got the after-visit summary</span><button class="chip" data-flag="avs" aria-pressed="${!!a.avs}">${a.avs ? 'Yes' : 'No'}</button></div>
      <div class="toggle" style="margin-top:8px"><span>Insurance claim or bill checked</span><button class="chip" data-flag="billed" aria-pressed="${!!a.billed}">${a.billed ? 'Yes' : 'No'}</button></div>
      ${ta('more', 'Anything else to remember')}
    </section>

    <div class="inputrow no-print"><button class="btn secondary" style="flex:1" id="apShare">${ic('share')}Share summary</button><button class="btn secondary" style="flex:1" id="apSaveTeam">${ic('people')}Save doctor to care team</button></div>
    <p style="margin-top:12px"><button class="btn secondary block" id="apDel" style="color:var(--signal);border-color:var(--signal)">Delete this appointment</button></p>`;
  wire(a);
};
const qList = a => (a.qs || []).map((q, i) => `<div class="appt-q ${q.done ? 'done' : ''}"><button class="check" data-q="${i}" role="checkbox" aria-checked="${!!q.done}" aria-label="Asked">${q.done ? ic('check') : ''}</button><div style="flex:1"><b>${esc(q.q)}</b><input type="text" data-qa="${i}" value="${esc(q.a || '')}" placeholder="Answer" aria-label="Answer to ${esc(q.q)}"></div></div>`).join('') || '<p class="muted">No questions yet.</p>';
function stepsHTML(a) {
  return (a.steps || []).map(s => {
    const check = s.weeks ? addDays(s.start || a.date, s.weeks * 7) : '';
    return `<div class="appt-step" data-step="${s.id}">
      <div class="post-meta"><span class="kind">${esc(STEP_TYPES[s.type])}</span></div>
      <label class="sr" for="w_${s.id}">What</label><input id="w_${s.id}" data-sk="what" type="text" value="${esc(s.what || '')}" placeholder="${esc({ referral: 'Who to see and why', test: 'Which test', medicine: 'Medicine and dose', followup: 'Who and when', therapy: 'PT, OT, speech…', equipment: 'What item', home: 'What to change', other: 'What to do' }[s.type])}">
      <div class="appt-grid" style="margin-top:8px">
        <div><label class="field" for="d_${s.id}">Do it by</label><input id="d_${s.id}" data-sk="due" type="date" value="${esc(s.due || '')}"></div>
        <div><label class="field" for="k_${s.id}">Give it time to work</label><select id="k_${s.id}" data-sk="weeks"><option value="">Not needed</option>${[1, 2, 3, 4, 6, 8, 12, 26].map(n => `<option value="${n}" ${+s.weeks === n ? 'selected' : ''}>${n < 26 ? n + (n === 1 ? ' week' : ' weeks') : '6 months'}</option>`).join('')}</select></div>
      </div>
      ${check ? `<p class="muted" style="font-size:.9rem;margin:8px 0 0">Check whether it's working on <b>${fmtDate(check)}</b>. If not, call the office.</p>` : ''}
      <div class="seg" style="margin-top:10px">${STATUS.map(([k, l]) => `<button class="chip" data-st="${k}" aria-pressed="${(s.status || 'todo') === k}">${l}</button>`).join('')}<button class="chip" data-sdel style="margin-left:auto">Remove</button></div>
    </div>`;
  }).join('') || '<p class="muted">No next steps yet.</p>';
}
function wire(a) {
  const persist = () => { save(); };
  main.querySelectorAll('[data-k]').forEach(i => i.addEventListener('change', () => { a[i.dataset.k] = i.value; persist(); if (['date', 'addr', 'phone', 'next'].includes(i.dataset.k)) V.appt(a.id); }));
  main.querySelectorAll('textarea[data-k], input[type=text][data-k]').forEach(i => i.addEventListener('input', () => { a[i.dataset.k] = i.value; persist(); }));
  const tm = $('#ap_team'); if (tm) tm.onchange = () => { const t = S.team[+tm.value]; if (!t) return; a.dr = t.name; a.phone = a.phone || t.phone; if (t.role && !a.spec) { const m = SPECS.find(s => s.toLowerCase().includes(t.role.toLowerCase().split('/').pop().trim().slice(0, 6))); if (m) a.spec = m; } if (t.notes && !a.addr) a.addr = t.notes; persist(); V.appt(a.id); };
  $('#gps').onclick = () => {
    const msg = $('#gpsMsg');
    if (!navigator.geolocation) { msg.textContent = 'Location is not available on this device.'; return; }
    msg.textContent = 'Finding where you are…';
    navigator.geolocation.getCurrentPosition(async p => {
      try {
        const { latitude: lat, longitude: lon } = p.coords;
        const j = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`).then(r => r.json());
        const ad = j.address || {};
        const line = [[ad.house_number, ad.road].filter(Boolean).join(' '), ad.city || ad.town || ad.village || ad.suburb, [ad.state, ad.postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
        a.addr = line || j.display_name; a.lat = lat; a.lon = lon;
        if (!a.facility && j.name && /hospital|clinic|medical|health|rehab|center|centre|doctor/i.test((j.type || '') + ' ' + (j.category || '') + ' ' + j.name)) a.facility = j.name;
        persist(); V.appt(a.id); toast('Address filled in from your location');
      } catch (e) { msg.textContent = 'We found your location but could not look up the address. Type it in instead.'; }
    }, () => { msg.textContent = 'Location permission was not given. You can type the address instead.'; }, { enableHighAccuracy: true, timeout: 12000 });
  };
  const qbox = $('#apQs');
  const wireQs = () => {
    qbox.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const q = a.qs[+b.dataset.q]; q.done = !q.done; persist(); qbox.innerHTML = qList(a); wireQs(); });
    qbox.querySelectorAll('[data-qa]').forEach(i => i.oninput = () => { a.qs[+i.dataset.qa].a = i.value; persist(); });
  };
  wireQs();
  $('#apQadd').onclick = () => { const v = $('#apQ').value.trim(); if (!v) return; (a.qs = a.qs || []).push({ q: v }); persist(); $('#apQ').value = ''; qbox.innerHTML = qList(a); wireQs(); };
  const pull = $('#apQpull'); if (pull) pull.onclick = () => { a.qs = a.qs || []; (S.questions || []).filter(q => !q.done).forEach(q => { if (!a.qs.some(x => x.q === q.q)) a.qs.push({ q: q.q }); }); persist(); qbox.innerHTML = qList(a); wireQs(); toast('Questions added'); };
  const sbox = $('#apSteps');
  const wireSteps = () => sbox.querySelectorAll('[data-step]').forEach(el => {
    const s = a.steps.find(x => x.id === el.dataset.step);
    el.querySelectorAll('[data-sk]').forEach(i => i.addEventListener(i.tagName === 'INPUT' && i.type === 'text' ? 'input' : 'change', () => { s[i.dataset.sk] = i.value; if (i.dataset.sk === 'weeks' && !s.start) s.start = today(); persist(); if (i.tagName === 'SELECT' || i.type === 'date') { sbox.innerHTML = stepsHTML(a); wireSteps(); } }));
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { s.status = b.dataset.st; persist(); sbox.innerHTML = stepsHTML(a); wireSteps(); say(b.textContent); });
    el.querySelector('[data-sdel]').onclick = () => { a.steps = a.steps.filter(x => x !== s); persist(); sbox.innerHTML = stepsHTML(a); wireSteps(); };
  });
  wireSteps();
  main.querySelectorAll('[data-addstep]').forEach(b => b.onclick = () => { (a.steps = a.steps || []).push({ id: uid(), type: b.dataset.addstep, status: 'todo', start: a.date || today() }); persist(); sbox.innerHTML = stepsHTML(a); wireSteps(); sbox.lastElementChild.querySelector('input').focus(); });
  main.querySelectorAll('[data-flag]').forEach(b => b.onclick = () => { a[b.dataset.flag] = !a[b.dataset.flag]; persist(); b.setAttribute('aria-pressed', !!a[b.dataset.flag]); b.textContent = a[b.dataset.flag] ? 'Yes' : 'No'; });
  const ics = $('#ics'); if (ics) ics.onclick = () => {
    const d = a.next.replace(/-/g, ''), body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Onward//EN', 'BEGIN:VEVENT', 'UID:' + a.id + '@onward', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:' + ('Follow-up: ' + (a.dr || 'doctor')).replace(/[,;]/g, ' '), 'LOCATION:' + (a.addr || '').replace(/[,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); l.download = 'onward-appointment.ics'; l.click();
  };
  $('#apShare').onclick = async () => {
    const t = [`Visit: ${fmtDate(a.date)}${a.time ? ' ' + a.time : ''}`, `${a.dr || ''}${a.spec ? ', ' + a.spec : ''}`, a.facility, a.addr, a.phone && 'Phone: ' + a.phone, a.asst && 'Assistant: ' + a.asst, '', a.said && 'What the doctor said: ' + a.said, a.medchg && 'Medicine changes: ' + a.medchg, '', (a.steps || []).length ? 'Next steps:' : '', ...(a.steps || []).map(s => `• [${STEP_TYPES[s.type]}] ${s.what || ''}${s.due ? ' (by ' + fmtDate(s.due) + ')' : ''}${s.weeks ? ', check after ' + s.weeks + ' wk' : ''}`), a.next && 'Next visit: ' + fmtDate(a.next)].filter(x => x !== undefined && x !== null && x !== false).join('\n');
    if (navigator.share) { try { await navigator.share({ title: 'Visit summary', text: t }); } catch (e) {} } else { try { await navigator.clipboard.writeText(t); toast('Summary copied'); } catch (e) { toast('Sharing is not available here'); } }
  };
  $('#apSaveTeam').onclick = () => { if (!a.dr) return toast("Add the doctor's name first"); S.team = S.team || []; if (!S.team.some(t => t.name === a.dr)) { S.team.push({ id: uid(), name: a.dr, role: a.spec || '', phone: a.phone || '', notes: [a.facility, a.addr].filter(Boolean).join(', ') }); persist(); toast('Saved to My care team'); } else toast('Already in your care team'); };
  $('#apDel').onclick = () => { if (confirm('Delete this appointment and its notes?')) { S.appts = list().filter(x => x !== a); persist(); location.hash = '#/appts'; } };
  wireMics(main);
}
})();
