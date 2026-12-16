// For the owner: list every submission with its status, show Delete on cards, and preview items still awaiting review.
// You are the owner when you are signed in as this user (GitHub), or this browser holds the old token.
import { doc, sandboxFor } from './shared.js';

const pf = document.getElementById('pf');
const user = pf?.dataset.user || '';
let token = '';
try { token = localStorage.getItem('kit.tok.' + user) || ''; } catch { /* storage blocked */ }
const auth = token ? { authorization: 'Bearer ' + token } : {};

const isOwner = async () => {
  if (token) return true;
  const me = await fetch('/api/me', { credentials: 'same-origin' }).then(r => r.json()).catch(() => ({}));
  return !!me.username && me.username.toLowerCase() === user.toLowerCase();
};

const del = (card, id) => {
  const b = document.createElement('button');
  b.className = 'del'; b.textContent = 'Delete';
  let armed = false;
  b.onclick = async () => {
    if (!armed) { armed = true; b.textContent = 'Tap again to delete'; return; }
    b.disabled = true;
    const r = await fetch('/api/components/' + id, { method: 'DELETE', credentials: 'same-origin', headers: auth });
    if (r.ok) { card.remove(); document.querySelector('.hist li[data-id="' + id + '"]')?.remove(); } else { b.disabled = false; b.textContent = 'Failed, retry'; armed = false; }
  };
  card.append(b);
};

const LABEL = { pending: 'Awaiting review', approved: 'Approved', rejected: 'Rejected' };
const day = t => { try { return new Date(Number(t)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

if (pf && user && await isOwner()) {
  for (const card of document.querySelectorAll('.card[data-id]')) del(card, card.dataset.id);
  const r = await fetch('/api/components?user=' + encodeURIComponent(user), { credentials: 'same-origin', headers: auth }).catch(() => null);
  const all = r && r.ok ? await r.json() : [];
  if (all.length) {
    // History: every submission, newest first, with where it stands.
    const sec = document.createElement('section');
    sec.className = 'panel left hist';
    const h = document.createElement('h3'); h.className = 'sh'; h.textContent = 'Your submissions';
    const n = { pending: 0, approved: 0, rejected: 0 };
    for (const c of all) n[c.status] = (n[c.status] || 0) + 1;
    const sum = document.createElement('p'); sum.className = 'note';
    sum.textContent = `${n.pending} awaiting review · ${n.approved} approved · ${n.rejected} rejected`;
    const ul = document.createElement('ul');
    for (const c of all) {
      const li = document.createElement('li'); li.dataset.id = c.id;
      const nm = document.createElement('b'); nm.textContent = c.name;
      const tag = document.createElement('span'); tag.className = 'pend ' + (c.status === 'rejected' ? 'rej' : c.status === 'approved' ? 'ok' : '');
      tag.textContent = LABEL[c.status] || c.status;
      const meta = document.createElement('small'); meta.textContent = [c.cat, day(c.created_at), c.status === 'rejected' && c.reason ? 'Reason: ' + c.reason : ''].filter(Boolean).join(' · ');
      li.append(nm, tag, meta); ul.append(li);
    }
    sec.append(h, sum, ul);
    pf.append(sec);

    // Items not public yet get a live preview card so you can see what the reviewer sees.
    const rows = all.filter(c => c.status !== 'approved');
    if (rows.length) {
      const wrap = document.createElement('div');
      wrap.className = 'grid';
      wrap.style.marginBottom = '24px';
      for (const c of rows) {
        const card = document.createElement('article');
        card.className = 'card';
        card.dataset.id = c.id;
        const pv = document.createElement('div'); pv.className = 'pv';
        const f = document.createElement('iframe'); f.setAttribute('sandbox', sandboxFor(c)); f.title = c.name; f.srcdoc = doc(c.html, c.css, c.js);
        pv.append(f);
        const tag = document.createElement('span');
        tag.className = 'pend' + (c.status === 'rejected' ? ' rej' : '');
        tag.textContent = c.status === 'rejected' ? 'Rejected' + (c.reason ? ': ' + c.reason : '') : 'Awaiting review';
        const nm = document.createElement('b'); nm.textContent = ' ' + c.name;
        card.append(pv, tag, nm);
        del(card, c.id);
        wrap.append(card);
      }
      pf.append(wrap);
    }
  }
}
