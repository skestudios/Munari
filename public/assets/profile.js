// For the owner (this browser holds the token): show Delete on cards, and list items still awaiting review.
import { doc, sandboxFor } from './shared.js';

const user = document.getElementById('pf')?.dataset.user || '';
let token = '';
try { token = localStorage.getItem('kit.tok.' + user) || ''; } catch { /* storage blocked */ }

const del = (card, id) => {
  const b = document.createElement('button');
  b.className = 'del'; b.textContent = 'Delete';
  let armed = false;
  b.onclick = async () => {
    if (!armed) { armed = true; b.textContent = 'Tap again to delete'; return; }
    b.disabled = true;
    const r = await fetch('/api/components/' + id, { method: 'DELETE', headers: { authorization: 'Bearer ' + token } });
    if (r.ok) card.remove(); else { b.disabled = false; b.textContent = 'Failed, retry'; armed = false; }
  };
  card.append(b);
};

if (token) {
  for (const card of document.querySelectorAll('.card[data-id]')) del(card, card.dataset.id);
  const r = await fetch('/api/components?user=' + encodeURIComponent(user), { headers: { authorization: 'Bearer ' + token } }).catch(() => null);
  const rows = r && r.ok ? (await r.json()).filter(c => c.status !== 'approved') : [];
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
    document.getElementById('pf').append(wrap);
  }
}
