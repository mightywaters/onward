/* Onward — community board: questions, answers, and what worked.
   Uses Supabase when config.js has keys; otherwise runs in preview mode on this device only. */
(() => {
'use strict';
const A = window.OnwardApp; if (!A) return;
const { V, esc, ic, S, toast, say, micButton, wireMics, back, disLabel } = A;
const $ = s => document.querySelector(s);
const main = document.getElementById('main');
const CFG = window.ONWARD_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);

const KINDS = { question: 'Question', worked: 'What worked', idea: 'Idea', story: 'My story' };
const TOPICS = ['Benefits & insurance', 'Caregivers & family', 'Feelings & relationships', 'Getting around', 'Health & body', 'Home & accessibility', 'Wheelchairs & equipment', 'Work & school', 'Other'];
const CRISIS = /suicid|kill myself|end (it|my life)|self[- ]?harm|want to die|don'?t want to (be here|live)|no reason to live/i;

/* ---------- small device-only memory: name, what you've marked ---------- */
const mem = (() => { try { return JSON.parse(localStorage.getItem('onward.board') || '{}'); } catch (e) { return {}; } })();
mem.marks = mem.marks || {}; mem.name = mem.name || '';
const keep = () => { try { localStorage.setItem('onward.board', JSON.stringify(mem)); } catch (e) {} };

/* ---------- data: Supabase or preview ---------- */
const api = (path, opt = {}) => fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + path, Object.assign({}, opt, {
  headers: Object.assign({ apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey, 'Content-Type': 'application/json' }, opt.headers || {})
})).then(async r => { if (!r.ok) throw new Error((await r.text()) || r.status); return r.status === 204 ? null : r.json(); });

const SAMPLES = () => {
  const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
  return [
    { id: 's1', sample: true, created_at: ago(5), kind: 'question', topic: 'Wheelchairs & equipment', title: 'How long did your first custom wheelchair take to arrive?', body: 'My rehab team ordered a custom manual chair. The supplier says "a few weeks." What should I ask so it doesn\'t take months?', author: 'Sample post', dis: ['sci'], helpful: 3,
      replies: [{ id: 's1r1', created_at: ago(3), body: 'Sample reply: ask the supplier for the date insurance approved it and the date they ordered it from the maker. Call every week and write down who you talked to.', author: 'Sample reply', helpful: 4 }] },
    { id: 's2', sample: true, created_at: ago(30), kind: 'worked', topic: 'Home & accessibility', title: 'A cheap fix for a doorway that was too narrow', body: 'Sample post: offset hinges added about two inches to our bathroom door. Ask your OT or a hardware store about them before tearing out a wall.', author: 'Sample post', dis: [], helpful: 7, replies: [] },
    { id: 's3', sample: true, created_at: ago(54), kind: 'idea', topic: 'Feelings & relationships', title: 'Idea: a weekly video call for people who are new to this', body: 'Sample post: would anyone join a short weekly call to talk about the first months? Just people who get it.', author: 'Sample post', dis: [], helpful: 2, replies: [] }
  ];
};
const local = {
  read() { try { const d = JSON.parse(localStorage.getItem('onward.board.posts') || 'null'); if (d) return d; } catch (e) {} const d = SAMPLES(); this.write(d); return d; },
  write(d) { try { localStorage.setItem('onward.board.posts', JSON.stringify(d)); } catch (e) {} }
};
const DB = {
  async list() {
    if (!LIVE) return local.read().map(p => Object.assign({}, p, { count: p.replies.length }));
    const rows = await api('posts?select=id,created_at,kind,topic,title,body,author,dis,helpful,replies(count)&order=created_at.desc&limit=300');
    return rows.map(p => Object.assign(p, { count: (p.replies && p.replies[0] && p.replies[0].count) || 0 }));
  },
  async get(id) {
    if (!LIVE) return local.read().find(p => p.id === id) || null;
    const rows = await api('posts?id=eq.' + encodeURIComponent(id) + '&select=*,replies(id,created_at,body,author,helpful)&replies.order=created_at.asc');
    return rows[0] || null;
  },
  async add(p) {
    if (!LIVE) { const d = local.read(); const n = Object.assign({ id: 'p' + Date.now(), created_at: new Date().toISOString(), helpful: 0, replies: [] }, p); d.unshift(n); local.write(d); return n; }
    const rows = await api('posts', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(p) });
    return rows[0];
  },
  async reply(postId, r) {
    if (!LIVE) { const d = local.read(); const p = d.find(x => x.id === postId); p.replies.push(Object.assign({ id: 'r' + Date.now(), created_at: new Date().toISOString(), helpful: 0 }, r)); local.write(d); return; }
    await api('replies', { method: 'POST', body: JSON.stringify(Object.assign({ post_id: postId }, r)) });
  },
  async mark(fn, kind, id) {
    if (!LIVE) {
      const d = local.read();
      for (const p of d) {
        if (kind === 'post' && p.id === id) { if (fn === 'mark_helpful') p.helpful++; else p.hiddenLocal = true; }
        for (const r of p.replies) if (kind === 'reply' && r.id === id) { if (fn === 'mark_helpful') r.helpful++; else r.hiddenLocal = true; }
      }
      local.write(d.map(p => Object.assign(p, { replies: p.replies.filter(r => !r.hiddenLocal) })).filter(p => !p.hiddenLocal)); return;
    }
    await api('rpc/' + fn, { method: 'POST', body: JSON.stringify({ kind, item: id }) });
  }
};

/* ---------- helpers ---------- */
function ago(iso) {
  const m = Math.max(0, (Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return Math.round(m) + ' min ago';
  const h = m / 60; if (h < 24) return Math.round(h) + ' hr ago';
  const d = h / 24; if (d < 30) return Math.round(d) + (Math.round(d) === 1 ? ' day ago' : ' days ago');
  return new Date(iso).toLocaleDateString();
}
const kindPill = k => `<span class="kind k-${k}">${esc(KINDS[k] || k)}</span>`;
const previewNote = () => LIVE ? '' : `<div class="banner" style="border-color:var(--line-2)"><span class="ico" style="background:var(--wash);color:var(--accent)">${ic('chat')}</span><div><b>Preview mode.</b> Posts are saved only on this device until the board is connected. The sample posts show how it will look.</div></div>`;
const guidelines = `<details class="card"><summary>Community guidelines</summary>
  <p>Be kind. Everyone here is going through something hard.</p>
  <p>Share your own experience, not medical orders. "This worked for me" is great; "stop your medicine" is not. Ask your care team before changing treatment.</p>
  <p>Keep yourself safe: no phone numbers, addresses, insurance or Social Security numbers, and no selling.</p>
  <p>Tap <b>Report</b> on anything harmful. Posts reported by several people are hidden.</p>
  <p>In crisis? Call or text <a href="tel:988">988</a>, or call <a href="tel:911">911</a>.</p></details>`;

/* ---------- list ---------- */
let filt = { kind: 'all', topic: '', q: '', mine: false };
const commTabs = cur => `<div class="tabs" role="tablist" aria-label="Community"><a class="chip" role="tab" href="#/board" aria-selected="${cur === 'board'}">Community posts</a><a class="chip" role="tab" href="#/faq" aria-selected="${cur === 'faq'}">Questions &amp; answers (${(window.ONWARD_FAQ || []).length})</a></div>`;

/* ---------- Questions & answers library ---------- */
const fq = { q: '', topic: '' };
V.faq = () => {
  const F = window.ONWARD_FAQ || [], TP = window.ONWARD_FAQ_TOPICS || [];
  main.innerHTML = `<div class="page-h"><h1>Community</h1><p class="muted">Common questions from people who are new to using a wheelchair, with plain answers.</p></div>
    ${commTabs('faq')}
    <label class="field" for="fqq">Search questions</label>
    <div class="inputrow"><input id="fqq" type="search" value="${esc(fq.q)}" autocomplete="off" placeholder="Try: ramp, SSDI, cushion, pain">${micButton('fqq', false)}</div>
    <div class="inputrow" style="margin-top:10px"><select id="fqt" aria-label="Topic"><option value="">All topics</option>${TP.map(t => `<option ${fq.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
    <p class="muted" id="fqn" role="status" style="margin-top:12px"></p>
    <div id="fql" class="faq-list"></div>
    <section class="card" style="margin-top:18px"><h2>Didn't find your question?</h2><p class="muted">Ask the community. People who've been there can answer.</p><a class="btn block" href="#/newpost">${ic('plus')}Ask a question</a></section>
    <p class="foot">Answers are written by Onward from public sources like Medicare.gov, SSA.gov, MSKTC and national disability organizations. They're general information, not medical, legal or financial advice. Ask your own care team about your situation.</p>`;
  const draw = () => {
    const words = fq.q.toLowerCase().split(/\s+/).filter(Boolean);
    const L = F.filter(x => (!fq.topic || x.topic === fq.topic) && words.every(w => (x.q + ' ' + x.a + ' ' + x.topic).toLowerCase().includes(w)));
    $('#fqn').textContent = `${L.length} question${L.length === 1 ? '' : 's'}${fq.topic ? ' in ' + fq.topic : ''}${words.length ? ' matching "' + fq.q.trim() + '"' : ''}`;
    const groups = fq.topic ? [fq.topic] : TP;
    $('#fql').innerHTML = groups.map(t => { const G = L.filter(x => x.topic === t).sort((a, b) => a.q.localeCompare(b.q)); return G.length ? `<h2 class="faq-h">${esc(t)}</h2><div class="stack">${G.map(x => `<details class="faq"><summary><span>${esc(x.q)}</span>${ic('chev')}</summary><p>${esc(x.a)}</p></details>`).join('')}</div>` : ''; }).join('') || '<p>No questions match. Try a different word, or ask the community.</p>';
  };
  let tm; $('#fqq').addEventListener('input', e => { fq.q = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 150); });
  $('#fqt').onchange = e => { fq.topic = e.target.value; draw(); };
  draw(); wireMics(main);
};
V.board = async () => {
  main.innerHTML = `<div class="page-h"><h1>Community</h1><p class="muted">Ask questions, answer them, and share what worked, from people who've been there.</p></div>
    ${commTabs('board')}
    ${previewNote()}
    <a class="btn block" href="#/newpost">${ic('plus')}Ask or share something</a>
    <a class="row-btn card" href="#/resources/groups" style="margin-top:12px;min-height:64px"><span class="ico">${ic('people')}</span><span class="txt"><b>Find a group</b><span>Online and in-person support groups and meetups near you</span></span><span class="chev">${ic('chev')}</span></a>
    <div style="height:16px"></div>
    <label class="field" for="bq">Search the board</label>
    <div class="inputrow"><input id="bq" type="search" value="${esc(filt.q)}" autocomplete="off">${micButton('bq', false)}</div>
    <div class="chips bfilters" style="margin-top:12px" role="group" aria-label="Show">${[['all', 'All'], ['question', 'Questions'], ['unanswered', 'Unanswered'], ['worked', 'Worked'], ['idea', 'Ideas'], ['story', 'Stories']].map(k => `<button class="chip" data-k="${k[0]}" aria-pressed="${filt.kind === k[0]}">${k[1]}</button>`).join('')}</div>
    <div class="inputrow" style="margin-top:12px">
      <select id="btopic" aria-label="Topic"><option value="">All topics</option>${TOPICS.map(t => `<option ${filt.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    </div>
    ${S.profile.dis.length && !S.profile.dis.includes('unsure') ? `<div class="toggle" style="margin-top:8px"><span>Only posts about ${esc(S.profile.dis.map(disLabel).join(', '))}</span><button class="chip" id="bmine" aria-pressed="${filt.mine}">${filt.mine ? 'On' : 'Off'}</button></div>` : ''}
    <div id="blist" class="list" style="margin-top:16px" aria-live="polite"><p class="muted"><span class="spinner"></span>Loading posts…</p></div>
    ${guidelines}`;
  let posts = [];
  try { posts = await DB.list(); } catch (e) { $('#blist').innerHTML = `<p>The board didn't load. Check your connection and try again.</p>`; return; }
  const draw = () => {
    const q = filt.q.trim().toLowerCase();
    const list = posts.filter(p => (filt.kind === 'all' || (filt.kind === 'unanswered' ? p.kind === 'question' && !p.count : p.kind === filt.kind))
      && (!filt.topic || p.topic === filt.topic)
      && (!q || (p.title + ' ' + p.body).toLowerCase().includes(q))
      && (!filt.mine || !(p.dis && p.dis.length) || p.dis.some(d => S.profile.dis.includes(d))));
    $('#blist').innerHTML = list.map(p => `<a class="card post-row" href="#/post/${esc(p.id)}">
        <div class="post-meta">${kindPill(p.kind)}<span>${esc(p.topic)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p class="muted clamp">${esc(p.body)}</p>
        <div class="post-foot"><span>${esc(p.author)}, ${ago(p.created_at)}</span><span>${p.count} ${p.count === 1 ? 'reply' : 'replies'}</span>${p.helpful ? `<span>${p.helpful} found this helpful</span>` : ''}</div>
      </a>`).join('') || `<div class="card"><p>No posts match yet.</p><a class="btn secondary block" href="#/newpost">Be the first to post</a></div>`;
  };
  draw();
  let t; $('#bq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { filt.q = e.target.value; draw(); }, 200); });
  main.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { filt.kind = b.dataset.k; main.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#btopic').onchange = e => { filt.topic = e.target.value; draw(); };
  const mine = $('#bmine'); if (mine) mine.onclick = () => { filt.mine = !filt.mine; mine.setAttribute('aria-pressed', filt.mine); mine.textContent = filt.mine ? 'On' : 'Off'; draw(); };
  wireMics(main);
};

/* ---------- one post ---------- */
V.post = async (id) => {
  main.innerHTML = back('#/board', 'Community board') + `<p class="muted"><span class="spinner"></span>Loading…</p>`;
  let p; try { p = await DB.get(decodeURIComponent(id || '')); } catch (e) { p = null; }
  if (location.hash !== '#/post/' + id) return;
  if (!p) { main.innerHTML = back('#/board', 'Community board') + '<p>This post isn\'t available. It may have been removed.</p>'; return; }
  const marked = k => mem.marks[k];
  const acts = (kind, item, n) => `<div class="acts">
      <button class="btn small secondary" data-help="${kind}|${esc(item)}" ${marked('h' + item) ? 'disabled' : ''}>${ic('heart')}${marked('h' + item) ? 'Thanks for marking' : 'Helpful'}${n ? ' (' + n + ')' : ''}</button>
      <button class="btn small secondary" data-report="${kind}|${esc(item)}" ${marked('r' + item) ? 'disabled' : ''}>${ic('alert')}${marked('r' + item) ? 'Reported' : 'Report'}</button></div>`;
  main.innerHTML = back('#/board', 'Community board') + `
    <article class="card">
      <div class="post-meta">${kindPill(p.kind)}<span>${esc(p.topic)}</span></div>
      <h1 style="font-size:1.5rem;margin-top:8px">${esc(p.title)}</h1>
      <p class="muted" style="font-size:.9rem">${esc(p.author)}, ${ago(p.created_at)}${p.dis && p.dis.length ? '. About: ' + esc(p.dis.map(disLabel).join(', ')) : ''}</p>
      <div class="post-body">${esc(p.body)}</div>
      ${acts('post', p.id, p.helpful)}
    </article>
    <h2 style="margin-top:22px">${(p.replies || []).length ? (p.replies.length + (p.replies.length === 1 ? ' reply' : ' replies')) : 'No replies yet'}</h2>
    <div class="list">${(p.replies || []).map(r => `<article class="card reply"><p class="muted" style="font-size:.9rem;margin:0 0 6px">${esc(r.author)}, ${ago(r.created_at)}</p><div class="post-body">${esc(r.body)}</div>${acts('reply', r.id, r.helpful)}</article>`).join('')}</div>
    <section class="card" style="margin-top:14px"><h2>${p.kind === 'question' ? 'Answer this' : 'Reply'}</h2>
      <label class="field" for="rbody">Your reply</label>
      <textarea id="rbody" maxlength="3000"></textarea>
      <div class="inputrow" style="margin-top:8px">${micButton('rbody', false)}<span class="muted" style="align-self:center;font-size:.9rem">Share what you've lived, not medical orders.</span></div>
      <label class="field" for="rname" style="margin-top:12px">Name to show</label>
      <input id="rname" type="text" maxlength="40" value="${esc(mem.name)}" placeholder="Anonymous">
      <div id="rwarn"></div>
      <p style="margin-top:12px"><button class="btn block" id="rsend">Post reply</button></p></section>`;
  main.querySelectorAll('[data-help]').forEach(b => b.onclick = async () => {
    const [k, item] = b.dataset.help.split('|'); if (mem.marks['h' + item]) return;
    try { await DB.mark('mark_helpful', k, item); mem.marks['h' + item] = 1; keep(); b.disabled = true; b.innerHTML = ic('heart') + 'Thanks for marking'; say('Marked helpful'); } catch (e) { toast('That didn\'t go through. Try again.'); }
  });
  main.querySelectorAll('[data-report]').forEach(b => b.onclick = async () => {
    const [k, item] = b.dataset.report.split('|'); if (mem.marks['r' + item]) return;
    try { await DB.mark('report_item', k, item); mem.marks['r' + item] = 1; keep(); b.disabled = true; b.innerHTML = ic('alert') + 'Reported'; toast('Reported. Thank you for keeping the board safe.'); } catch (e) { toast('That didn\'t go through. Try again.'); }
  });
  $('#rsend').onclick = async () => {
    const body = $('#rbody').value.trim(), name = $('#rname').value.trim() || 'Anonymous';
    if (!body) { $('#rbody').focus(); return toast('Write your reply first'); }
    if (CRISIS.test(body) && !$('#rwarn').dataset.shown) { $('#rwarn').dataset.shown = 1; $('#rwarn').innerHTML = crisisNote(); say('If you are thinking about suicide, you can call or text 988.'); return; }
    mem.name = name === 'Anonymous' ? '' : name; keep();
    const btn = $('#rsend'); btn.disabled = true;
    try { await DB.reply(p.id, { body, author: name }); toast('Reply posted'); V.post(id); } catch (e) { btn.disabled = false; toast('Your reply didn\'t post. Check your connection and try again.'); }
  };
  wireMics(main);
};
const crisisNote = () => `<div class="banner" style="margin-top:12px"><span class="ico">${ic('lifeline')}</span><div>It sounds like you might be going through something really heavy. You don't have to wait for replies: call or text <a href="tel:988">988</a> any time to talk with someone now. If you're in danger, call <a href="tel:911">911</a>.<br><span class="muted">Tap post again when you're ready.</span></div></div>`;

/* ---------- new post ---------- */
V.newpost = () => {
  const d = S.profile.dis.filter(x => x !== 'unsure');
  main.innerHTML = back('#/board', 'Community board') + `<h1>Ask or share</h1>
    ${previewNote()}
    <p class="field" style="font-weight:600">What is it?</p>
    <div class="list" role="group" aria-label="Type">${Object.entries(KINDS).map(([k, l], i) => `<button class="choice" data-kind="${k}" aria-pressed="${i === 0}">${esc(l)}<span class="muted" style="font-weight:400;margin-left:8px;font-size:.9rem">${{ question: 'Ask the community', worked: 'Something that helped you', idea: 'A suggestion or plan', story: 'Share your journey' }[k]}</span></button>`).join('')}</div>
    <label class="field" for="ntopic" style="margin-top:16px">Topic</label>
    <select id="ntopic">${TOPICS.map(t => `<option>${esc(t)}</option>`).join('')}</select>
    <label class="field" for="ntitle" style="margin-top:16px">Title</label>
    <div class="inputrow"><input id="ntitle" type="text" maxlength="120" placeholder="A short summary">${micButton('ntitle', false)}</div>
    <label class="field" for="nbody" style="margin-top:16px">Details</label>
    <textarea id="nbody" maxlength="4000" style="min-height:160px"></textarea>
    <div class="inputrow" style="margin-top:8px">${micButton('nbody', false)}</div>
    <label class="field" for="nname" style="margin-top:16px">Name to show</label>
    <input id="nname" type="text" maxlength="40" value="${esc(mem.name)}" placeholder="Anonymous">
    <p class="muted" style="font-size:.9rem">Use a first name or nickname. Leave it empty to post as Anonymous.</p>
    ${d.length ? `<div class="toggle card" style="margin-top:12px"><span>Tag with my disability (${esc(d.map(disLabel).join(', '))}) so others like me can find it</span><button class="chip" id="ntag" aria-pressed="true">On</button></div>` : ''}
    ${guidelines}
    <div class="toggle card"><span>I'll follow the community guidelines</span><button class="chip" id="nagree" aria-pressed="false">Off</button></div>
    <div id="nwarn"></div>
    <p><button class="btn block" id="nsend">Post</button></p>`;
  let kind = 'question', tag = true, agree = false;
  main.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { kind = b.dataset.kind; main.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const tg = $('#ntag'); if (tg) tg.onclick = () => { tag = !tag; tg.setAttribute('aria-pressed', tag); tg.textContent = tag ? 'On' : 'Off'; };
  const ag = $('#nagree'); ag.onclick = () => { agree = !agree; ag.setAttribute('aria-pressed', agree); ag.textContent = agree ? 'On' : 'Off'; };
  $('#nsend').onclick = async () => {
    const title = $('#ntitle').value.trim(), body = $('#nbody').value.trim(), name = $('#nname').value.trim() || 'Anonymous';
    if (title.length < 3) { $('#ntitle').focus(); return toast('Add a short title'); }
    if (!body) { $('#nbody').focus(); return toast('Add some details'); }
    if (!agree) { ag.focus(); return toast('Please agree to the community guidelines'); }
    if (CRISIS.test(title + ' ' + body) && !$('#nwarn').dataset.shown) { $('#nwarn').dataset.shown = 1; $('#nwarn').innerHTML = crisisNote(); say('If you are thinking about suicide, you can call or text 988.'); return; }
    mem.name = name === 'Anonymous' ? '' : name; keep();
    const btn = $('#nsend'); btn.disabled = true;
    try { const p = await DB.add({ kind, topic: $('#ntopic').value, title, body, author: name, dis: tag ? d : [] }); toast('Posted'); location.hash = '#/post/' + p.id; }
    catch (e) { btn.disabled = false; toast('Your post didn\'t go through. Check your connection and try again.'); }
  };
  wireMics(main);
};
})();
