/* Onward — accounts and family sharing (version 1).
   Sign-in is by a 6-digit code sent by email (Supabase Auth), so there is no password to remember.
   One shared plan per wheelchair user. Every phone keeps its own copy and works offline; changes sync
   when online. Each step, person and appointment carries its own "last changed" time, so two people
   editing different things never overwrite each other. If two people change the same thing, the
   later change wins. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, toast, say, back } = A;
const main = document.getElementById('main');
const $ = s => document.querySelector(s);
const CFG = window.ONWARD_CONFIG || {};
const URL0 = (CFG.supabaseUrl || '').replace(/\/+$/, ''), KEYA = CFG.supabaseAnonKey || '';
const READY = !!(URL0 && KEYA);
const AUTH = 'onward.auth';
const APP_URL = location.origin + location.pathname;

/* ---------- what is shared ---------- */
const MAPS = ['pick', 'done', 'prio', 'hidden', 'stepInfo'];          // { key: value }
const LISTS = ['custom', 'appts', 'doctors', 'questions', 'equip', 'meds']; // [{ id, ... }]
const WHOLE = ['profile', 'order'];                                       // replaced as a unit
const SEP = '\u0001';
function flatten(src) {
  const out = {};
  MAPS.forEach(k => Object.entries(src[k] || {}).forEach(([id, v]) => { out[k + SEP + id] = v; }));
  LISTS.forEach(k => (src[k] || []).forEach(it => { if (it && it.id) out[k + SEP + it.id] = it; }));
  WHOLE.forEach(k => { if (src[k] !== undefined) out[k] = src[k]; });
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const meta = () => (S.sync = S.sync || { ts: {}, base: {}, plan: null, version: 0, last: 0 });

/* stamp every piece that changed since the last snapshot */
function stamp() {
  const m = meta(), now = Date.now(), cur = flatten(S);
  for (const p in cur) if (!(p in m.base) || !same(cur[p], m.base[p])) m.ts[p] = now;
  for (const p in m.base) if (!(p in cur)) m.ts[p] = now; // deleted
  m.base = cur;
}
/* merge two documents: for each piece, the newer change wins (a missing value with a newer time = deleted) */
function merge(a, b) {
  const v = {}, t = {};
  const keys = new Set([...Object.keys(a.t), ...Object.keys(b.t), ...Object.keys(a.v), ...Object.keys(b.v)]);
  for (const p of keys) {
    const ta = a.t[p] || 0, tb = b.t[p] || 0, src = tb > ta ? b : a;
    t[p] = Math.max(ta, tb);
    if (p in src.v) v[p] = src.v[p];
  }
  return { v, t };
}
/* write merged values back into S, keeping the current order of lists */
function apply(doc) {
  MAPS.forEach(k => { S[k] = {}; });
  const lists = {}; LISTS.forEach(k => { lists[k] = []; });
  for (const p in doc.v) {
    const i = p.indexOf(SEP);
    if (i < 0) { if (WHOLE.includes(p)) S[p] = doc.v[p]; continue; }
    const k = p.slice(0, i), id = p.slice(i + 1);
    if (MAPS.includes(k)) S[k][id] = doc.v[p];
    else if (LISTS.includes(k)) lists[k].push(doc.v[p]);
  }
  LISTS.forEach(k => {
    const old = (S[k] || []).map(x => x.id);
    S[k] = lists[k].sort((x, y) => { const a = old.indexOf(x.id), b = old.indexOf(y.id); return (a < 0 ? 1e9 : a) - (b < 0 ? 1e9 : b); });
  });
  S.profile = Object.assign({ setting: '', dis: [], cause: '', age: 'adult', vet: false, zip: '' }, S.profile || {});
  const m = meta(); m.base = flatten(S); m.ts = Object.assign({}, doc.t);
}
const localDoc = () => ({ v: flatten(S), t: Object.assign({}, meta().ts) });

/* ---------- Supabase over plain fetch ---------- */
const session = () => { try { return JSON.parse(localStorage.getItem(AUTH) || 'null'); } catch (e) { return null; } };
const setSession = s => { if (s) localStorage.setItem(AUTH, JSON.stringify(s)); else localStorage.removeItem(AUTH); };
async function authCall(path, body) {
  const r = await fetch(URL0 + '/auth/v1/' + path, { method: 'POST', headers: { apikey: KEYA, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Sign-in failed');
  return j;
}
function keep(j) { setSession({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000, email: (j.user || {}).email || (session() || {}).email, uid: (j.user || {}).id || (session() || {}).uid }); }
async function token() {
  const s = session(); if (!s) throw new Error('signed-out');
  if (Date.now() < s.exp) return s.access;
  try { keep(await authCall('token?grant_type=refresh_token', { refresh_token: s.refresh })); return session().access; }
  catch (e) { setSession(null); throw new Error('signed-out'); }
}
async function rest(path, opts = {}) {
  const r = await fetch(URL0 + '/rest/v1/' + path, Object.assign({}, opts, { headers: Object.assign({ apikey: KEYA, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, opts.headers || {}) }));
  const txt = await r.text(); const j = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || 'Network error');
  return j;
}
const rpc = (fn, body) => rest('rpc/' + fn, { method: 'POST', body: JSON.stringify(body || {}) });

/* ---------- syncing ---------- */
let busy = false, again = false, timer = null, status = '';
function setStatus(s) { status = s; const el = $('#syncStatus'); if (el) el.textContent = s; }
async function sync() {
  const m = meta();
  if (!READY || !session() || !m.plan || !navigator.onLine) return;
  if (busy) { again = true; return; }
  busy = true; setStatus('Syncing…');
  try {
    for (let tries = 0; tries < 3; tries++) {
      const rows = await rest(`plans?id=eq.${m.plan}&select=doc,version`);
      if (!rows || !rows.length) { wipeShared(); setStatus('This plan is no longer shared with you.'); toast('You were removed from the shared plan. It has been cleared from this phone.'); refresh(); break; }
      const remote = Object.assign({ v: {}, t: {} }, rows[0].doc || {}), ver = rows[0].version;
      stamp();
      const merged = merge(localDoc(), remote);
      const localChanged = !same(merged.v, flatten(S));
      if (localChanged) { apply(merged); A.save(true); refresh(); }
      if (same(merged.v, remote.v) && same(merged.t, remote.t)) { m.version = ver; break; }
      const up = await rest(`plans?id=eq.${m.plan}&version=eq.${ver}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ doc: merged, version: ver + 1, updated_at: new Date().toISOString() }) });
      if (up && up.length) { m.version = ver + 1; break; } // someone else saved first: read again and merge
    }
    m.last = Date.now(); A.save(true); setStatus('Up to date');
  } catch (e) { setStatus(e.message === 'signed-out' ? 'Signed out' : 'Offline. Changes will sync later.'); }
  busy = false;
  if (again) { again = false; setTimeout(sync, 300); }
}
/* redraw what's on screen after someone else's change, unless the person is typing */
function refresh() {
  const a = document.activeElement;
  if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  const y = scrollY; A.route(); scrollTo(0, y);
}
function changed() { if (!READY || !meta().plan) return; stamp(); localStorage.setItem('onward.v1', JSON.stringify(S)); clearTimeout(timer); timer = setTimeout(sync, 1200); }
setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 30000);
addEventListener('focus', sync); addEventListener('online', sync);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });

/* after sign-in: join an invite, reopen my plan, or start a new one from what's on this phone */
async function connect(code) {
  const m = meta();
  if (code) {
    const pid = await rpc('join_plan', { p_code: code });
    MAPS.forEach(k => { S[k] = {}; }); LISTS.forEach(k => { S[k] = []; }); S.order = [];
    m.ts = {}; m.base = {}; m.plan = pid; m.version = 0; m.role = 'helper';
    S.onboarded = true; A.save(true); await sync();
    return 'joined';
  }
  const mine = await rpc('my_plans');
  if (mine && mine.length) { m.plan = mine[0].plan_id; m.role = mine[0].role; A.save(true); await sync(); return 'reopened'; }
  stamp(); const pid = await rpc('create_plan', { p_doc: localDoc() });
  m.plan = pid; m.role = 'owner'; A.save(true); await sync();
  return 'created';
}

/* ---------- screens ---------- */
const notReady = `<div class="card"><p style="margin-top:0"><b>Family sharing isn't set up yet.</b></p><p class="muted">The person who runs this copy of Onward needs to connect it to Supabase first (see the README). Until then, your plan stays on this device, and you can still share or print it from My plan.</p></div>`;

V.signin = (code) => {
  const pending = code || sessionStorage.getItem('onward.join') || '';
  if (pending) sessionStorage.setItem('onward.join', pending);
  if (!READY) { main.innerHTML = `<h1>Sign in</h1>${notReady}`; return; }
  let email = '';
  main.innerHTML = `<div class="page-h"><h1>${pending ? 'Join a family plan' : 'Sign in to share your plan'}</h1>
    <p class="muted">${pending ? 'Someone invited you to help with their Onward plan. Sign in with your email to join.' : 'An account lets family members see and update your plan from their own phones.'} We'll email you a 6-digit code. There's no password.</p></div>
    <div id="si1" class="card"><label class="field" for="siE">Your email</label><input id="siE" type="email" inputmode="email" autocomplete="email">
      <p style="margin-top:12px"><button class="btn block" id="siSend">Email me a code</button></p></div>
    <div id="si2" class="card" hidden><p id="siSent" class="muted" style="margin-top:0"></p><label class="field" for="siC">6-digit code</label><input id="siC" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
      <p style="margin-top:12px"><button class="btn block" id="siGo">Sign in</button></p><p><button class="btn secondary block" id="siBack">Use a different email</button></p></div>
    <p class="foot">By signing in you agree to how Onward handles your information. <a href="#/privacy">Read the privacy notice</a>.</p>`;
  $('#siSend').onclick = async () => {
    email = $('#siE').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email address');
    const b = $('#siSend'); b.disabled = true;
    try { await authCall('otp', { email, create_user: true }); $('#si1').hidden = true; $('#si2').hidden = false; $('#siSent').textContent = `We sent a code to ${email}. It can take a minute. Check spam if you don't see it.`; $('#siC').focus(); }
    catch (e) { toast(e.message); } b.disabled = false;
  };
  $('#siBack').onclick = () => { $('#si1').hidden = false; $('#si2').hidden = true; };
  $('#siGo').onclick = async () => {
    const t = $('#siC').value.replace(/\D/g, ''); if (t.length < 6) return toast('Enter the 6-digit code');
    const b = $('#siGo'); b.disabled = true;
    try {
      keep(await authCall('verify', { type: 'email', email, token: t }));
      const join = sessionStorage.getItem('onward.join'); sessionStorage.removeItem('onward.join');
      const how = await connect(join);
      toast({ joined: 'You joined the plan', reopened: 'Signed in. Your plan is synced.', created: 'Signed in. Your plan is now saved to your account.' }[how]);
      location.hash = how === 'joined' ? '#/plan/steps' : '#/family';
    } catch (e) { toast(/expired|invalid/i.test(e.message) ? 'That code didn\'t work. Check it, or ask for a new one.' : e.message); b.disabled = false; }
  };
};

V.join = (code) => {
  code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) return V.family();
  if (!READY) { main.innerHTML = `<h1>Join a family plan</h1>${notReady}`; return; }
  const hasOwn = Object.keys(S.pick || {}).length || (S.appts || []).length || (S.doctors || []).length;
  main.innerHTML = `<div class="page-h"><h1>Join a family plan</h1><p class="muted">You've been invited to help with someone's Onward plan. You'll see their checklist, care team and appointments, and you can update them.</p></div>
    ${hasOwn ? `<div class="card"><p style="margin-top:0"><b>This phone already has a plan on it.</b></p><p class="muted">Joining replaces it with the shared plan. Save a backup first from Me, then Your information, if you want to keep it.</p></div>` : ''}
    <button class="btn block" id="jGo">${session() ? 'Join the plan' : 'Sign in to join'}</button>`;
  $('#jGo').onclick = async () => {
    if (!session()) { location.hash = '#/signin/' + code; return; }
    try { await connect(code); toast('You joined the plan'); location.hash = '#/plan/steps'; } catch (e) { toast(e.message); }
  };
};

V.family = async () => {
  const m = meta(), s = session();
  main.innerHTML = back('#/settings', 'Me') + `<div class="page-h"><h1>Family &amp; helpers</h1><p class="muted">Share your plan so family can see and update it from their own phones.</p></div><div id="famBody"></div>`;
  const body = $('#famBody');
  if (!READY) { body.innerHTML = notReady; return; }
  if (!s) { body.innerHTML = `<div class="card"><p style="margin-top:0">Sign in to share your plan. Everything already on this phone comes with you.</p><a class="btn block" href="#/signin">Sign in with email</a></div>`; return; }
  if (!m.plan) { try { await connect(); } catch (e) { body.innerHTML = `<p>${esc(e.message)}</p>`; return; } }
  body.innerHTML = `<p class="muted"><span class="spinner"></span>Loading…</p>`;
  let mem = [];
  try { mem = await rest(`plan_members?plan_id=eq.${m.plan}&select=user_id,email,role&order=role.desc`); } catch (e) {}
  const me = session(), owner = (mem.find(x => x.user_id === me.uid) || {}).role === 'owner' || m.role === 'owner';
  body.innerHTML = `
    <section class="card"><h2>People on this plan</h2>
      <div class="list">${mem.map(x => `<div class="fam-row"><div><b>${esc(x.email || 'Someone')}</b><span class="muted">${x.role === 'owner' ? 'Owner' : 'Helper'}${x.user_id === me.uid ? ' (you)' : ''}</span></div>${owner && x.role !== 'owner' ? `<button class="btn small secondary" data-rm="${esc(x.user_id)}">Remove</button>` : ''}</div>`).join('') || '<p class="muted">Only you so far.</p>'}</div>
      <p style="margin-top:14px"><button class="btn block" id="famInvite">${ic('plus')}Invite someone</button></p>
      <div id="famLink"></div></section>
    <section class="card"><h2>Sync</h2><p class="muted" id="syncStatus">${esc(status || 'Up to date')}</p><button class="btn secondary block" id="famSync">Sync now</button></section>
    <section class="card"><h2>Account</h2><p class="muted">Signed in as ${esc(me.email || '')}.</p>
      <div class="list">${owner ? '' : `<button class="btn secondary block" id="famLeave">Leave this plan</button>`}
      <button class="btn secondary block" id="famOut">Sign out on this phone</button>
      <button class="btn secondary block" id="famDel" style="border-color:var(--now);color:var(--now)">Delete my account</button></div></section>`;
  $('#famSync').onclick = sync;
  $('#famInvite').onclick = async () => {
    const b = $('#famInvite'); b.disabled = true;
    try {
      const code = await rpc('create_invite', { p_plan: m.plan });
      const link = APP_URL + '#/join/' + code, msg = `I'd like your help with my Onward plan. Open this link to join: ${link}`;
      $('#famLink').innerHTML = `<div class="card" style="margin-top:12px"><p style="margin-top:0">Send this link to one person. It works once and expires in 7 days.</p><p class="fam-code">${esc(code)}</p>
        <div class="list"><a class="btn block" href="sms:?&body=${encodeURIComponent(msg)}">${ic('chat')}Send by text message</a><button class="btn secondary block" id="famCopy">${ic('share')}Share or copy the link</button></div></div>`;
      $('#famCopy').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'Join my Onward plan', text: msg, url: link }); return; } catch (e) { return; } } try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch (e) { toast(link); } };
      say('Invite link ready');
    } catch (e) { toast(e.message); }
    b.disabled = false;
  };
  body.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Remove this person from your plan? They will no longer see it.')) return; try { await rpc('remove_member', { p_plan: m.plan, p_user: b.dataset.rm }); toast('Removed'); V.family(); } catch (e) { toast(e.message); } });
  const lv = $('#famLeave'); if (lv) lv.onclick = async () => { if (!confirm('Leave this plan? It will be removed from this phone.')) return; try { await rpc('remove_member', { p_plan: m.plan, p_user: me.uid }); } catch (e) {} wipeShared(); setSession(null); toast('You left the plan'); location.hash = '#/settings'; };
  $('#famOut').onclick = () => { if (!confirm('Sign out on this phone? Your plan stays here, but stops syncing until you sign in again.')) return; setSession(null); m.plan = null; A.save(true); toast('Signed out'); location.hash = '#/settings'; };
  $('#famDel').onclick = async () => {
    if (!confirm(owner ? 'Delete your account and your shared plan from Onward\'s servers? Helpers will lose access. Your plan stays on this phone. This cannot be undone.' : 'Delete your account? You will leave this plan. This cannot be undone.')) return;
    try { await rpc('delete_my_account'); } catch (e) { return toast(e.message); }
    if (!owner) wipeShared();
    setSession(null); m.plan = null; m.ts = {}; m.base = {}; A.save(true); toast('Your account was deleted'); location.hash = '#/settings';
  };
};
function wipeShared() { MAPS.forEach(k => { S[k] = {}; }); LISTS.forEach(k => { S[k] = []; }); S.order = []; const m = meta(); m.plan = null; m.ts = {}; m.base = {}; A.save(true); }

/* card on the Me screen */
function card(el) {
  if (!el) return;
  const m = meta(), s = session();
  el.innerHTML = `<section class="card"><h2>Family &amp; helpers</h2>
    <p class="muted">${!READY ? 'Family sharing isn\'t set up on this copy of Onward yet.' : s && m.plan ? `Shared. Signed in as ${esc(s.email || '')}. <span id="syncStatus">${esc(status)}</span>` : 'Let family see and update your plan from their own phones.'}</p>
    <a class="btn secondary block" href="#/family">${ic('people')}${s && m.plan ? 'Manage family & helpers' : 'Share my plan with family'}</a></section>`;
}

/* ---------- privacy notice ---------- */
V.privacy = () => {
  main.innerHTML = back('#/settings', 'Me') + `<h1>Privacy</h1>
    <div class="prose">
    <p><b>Short version:</b> Onward keeps your plan on your phone. If you choose to share it with family, it is also stored in Onward's database so they can see it. Onward does not sell your information, show ads, or send your health details to analytics or advertising companies.</p>
    <h2>What Onward stores</h2>
    <p>Your answers to the setup questions, your checklist and notes, your care team's contact details, appointments and questions. On your phone, this is saved in your browser. If you sign in to share, the same information and your email address are stored in Onward's database, hosted by Supabase, and sent over encrypted connections.</p>
    <h2>Who can see it</h2>
    <p>Only you and the people you invite. Each invite link works once. You can remove a helper at any time from Family &amp; helpers.</p>
    <h2>What Onward looks up</h2>
    <p>When you search for care, your zip code and the type of care are sent to the National Library of Medicine's public provider directory. When you use location, your phone's position is sent to OpenStreetMap to find the address. These services don't receive your name or health details.</p>
    <h2>Deleting your information</h2>
    <p>Delete my account (in Family &amp; helpers) removes your account and shared plan from Onward's database. Erase everything (in Me) removes Onward's data from this phone.</p>
    <h2>Not medical advice</h2>
    <p>Onward shares general information, not medical, legal or financial advice. Always check with your care team.</p>
    <p class="muted">Draft notice. To be reviewed before public launch.</p>
    </div>`;
};

window.OnwardSync = { changed, sync, card, signedIn: () => !!(session() && meta().plan), _test: { flatten, merge, stamp, apply, localDoc } };
if (READY && session() && meta().plan) setTimeout(sync, 800);
})();
