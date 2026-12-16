// Admin review queue. The key lives in sessionStorage only (cleared when the tab closes).
import { doc, word, gauge, okJs, langLabel, parseFiles } from './shared.js';

const $ = s => document.querySelector(s);
const mem = {};
const ss = { get: k => { try { return sessionStorage.getItem(k) || ''; } catch { return mem[k] || ''; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { mem[k] = v; } } };
$('#key').value = ss.get('munari.admin');
let tab = 'pending';

const call = (path, opts = {}) => fetch(path, { ...opts, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + $('#key').value.trim() } });

// Other-language components: show the stored source as plain text (never rendered or run).
function srcFiles(c) {
  const files = c.lang && c.lang !== 'web' ? parseFiles(c.files) : [];
  if (!files.length) return '';
  return el('div', { className: 'js' },
    el('p', { className: 'hd' }, `Language: ${langLabel(c.lang)}. Source is shown as text and never run.`),
    el('pre', {}, files.map(f => `/* ===== ${f.name} ===== */\n${f.code}`).join('\n\n')));
}

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}

// Pending items can be approved or rejected, approved ones can still be rejected, rejected ones can be approved.
const ACTIONS = { pending: ['approve', 'reject'], approved: ['reject'], rejected: ['approve'] };

function item(c) {
  const frame = el('iframe', { title: c.name });
  frame.setAttribute('sandbox', '');
  frame.srcdoc = doc(c.html, c.css);            // the script is never run until the reviewer asks
  // Scripts stay paused until the reviewer has had the chance to read them and presses Run; then the component is interactive.
  let run = '';
  if (c.js && okJs(c.js)) {
    const hint = el('p', { className: 'hd' }, 'Script paused. Press Run to try the component (hold, tap, drag).');
    const btn = el('button', { className: 'btn ok', style: 'width:100%;margin:10px 0', onclick: () => {
      frame.setAttribute('sandbox', 'allow-scripts'); frame.srcdoc = doc(c.html, c.css, c.js);
      btn.textContent = 'Script running. Try it above, or press to restart.'; hint.hidden = true;
    } }, '▶ Run script to interact');
    run = el('div', {}, hint, btn);
  }
  const script = c.js ? el('div', { className: 'js' },
    run,
    el('p', { className: 'hd' }, okJs(c.js) ? 'Contains JavaScript. Read it, then approve only if it is just an animation.' : 'Contains JavaScript that fails the safety check. Reject it.'),
    el('pre', {}, c.js)) : '';
  const reason = el('input', { placeholder: 'Reason (optional)', maxLength: 200 });
  const act = action => async () => {
    const r = await call('/api/admin/review', { method: 'POST', body: JSON.stringify({ id: c.id, action, reason: reason.value }) });
    if (r.ok) { card.remove(); refresh(false); } else $('#msg').textContent = (await r.json().catch(() => ({}))).error || 'Action failed (' + r.status + ')';
  };
  const btn = { approve: el('button', { className: 'btn ok', onclick: act('approve') }, 'Approve'), reject: el('button', { className: 'btn no', onclick: act('reject') }, 'Reject') };
  const card = el('article', { className: 'card' },
    el('div', { className: 'pv' }, frame),
    script,
    srcFiles(c),
    el('div', { className: 'cm' }, el('div', {}, el('b', {}, c.name), el('small', {}, `${c.cat} · ${word(c.v)}`)), el('span', { className: 'ring' }, String(c.v))),
    el('a', { className: 'by', href: '/profile/user/' + encodeURIComponent(c.username) }, '@' + c.username),
    el('p', { className: 'hd' }, [c.descr, c.tags && '#' + c.tags.split(',').join(' #'), c.status === 'rejected' && c.reason && 'Rejected: ' + c.reason].filter(Boolean).join(' · ')),
    reason,
    el('div', { className: 'acts' }, ...ACTIONS[tab].map(a => btn[a]), el('button', { className: 'del', onclick: act('delete') }, 'Delete')));
  return card;
}

function catCard(c) {
  const act = action => async () => {
    const r = await call('/api/admin/category', { method: 'POST', body: JSON.stringify({ name: c.name, action }) });
    if (r.ok) refresh(false); else $('#msg').textContent = 'Action failed (' + r.status + ')';
  };
  return el('article', { className: 'card' },
    el('p', { className: 'hd' }, 'New category suggested by @' + c.username),
    el('b', {}, c.name),
    el('div', { className: 'acts' }, el('button', { className: 'btn ok', onclick: act('approve') }, 'Approve category'), el('button', { className: 'btn no', onclick: act('reject') }, 'Reject (move to Other)')));
}

// The dial shows what share of everything submitted is still waiting for review.
function paint(counts) {
  const total = counts.pending + counts.approved + counts.rejected;
  $('#gw').innerHTML = gauge(total ? Math.round(counts.pending / total * 100) : 0, 'hero', 'PENDING');
  $('#cnt').textContent = `${counts.pending} pending`;
  for (const k of ['pending', 'approved', 'rejected']) { $('#n-' + k).textContent = counts[k]; $('#t-' + k).textContent = counts[k]; }
}

async function refresh(showErr = true) {
  const r = await call('/api/admin/queue?status=' + tab);
  if (!r.ok) { if (showErr) { const d = await r.json().catch(() => ({})); $('#msg').textContent = r.status === 429 ? `Too many wrong keys. Try again in ${Math.max(1, Math.ceil((d.retry_after || 600) / 60))} min.` : r.status === 403 ? 'Wrong key. This network is now locked for 10 minutes.' : 'Could not load (' + r.status + ')'; } return; }
  const d = await r.json();
  ss.set('munari.admin', $('#key').value.trim());
  $('#msg').textContent = '';
  $('#keybox').hidden = true;
  $('#tabs').hidden = false;
  paint(d.counts);
  $('#q').replaceChildren(...(tab === 'pending' ? (d.categories || []).map(catCard) : []), ...d.items.map(item));
}

for (const b of document.querySelectorAll('#tabs .pill')) {
  b.onclick = () => {
    tab = b.dataset.s;
    for (const x of document.querySelectorAll('#tabs .pill')) x.classList.toggle('on', x === b);
    refresh();
  };
}
$('#load').onclick = () => refresh();
if ($('#key').value) refresh(false);
