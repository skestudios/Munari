// Explorer behaviour: live filter, Enter to search the whole gallery, and the component sheet
// (large preview with the dial, View code, Copy code). Everything is built with textContent or
// iframe srcdoc, so a submitted component can never run on this page.
import { gauge } from './shared.js';

// Navigation goes through window.__go when present so the zero-install preview keeps working.
const go = u => (window.__go || (x => { location.href = x; }))(u);
const $ = id => document.getElementById(id);

// Copy text, or select it when the clipboard is blocked so the person can copy by hand.
async function copyText(text, node, done) {
  try {
    await navigator.clipboard.writeText(text);
    done('Copied');
  } catch {
    const r = document.createRange();
    r.selectNodeContents(node);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    done('Selected');
  }
}

const box = $('q');
if (box) {
  const cards = [...document.querySelectorAll('.xc')];
  let lang = '';
  const apply = () => {
    const t = box.value.trim().toLowerCase();
    let n = 0;
    for (const c of cards) {
      const hit = (!t || c.dataset.t.includes(t)) && (!lang || c.dataset.lang === lang);
      c.hidden = !hit;
      if (hit) n++;
    }
    const none = $('nomatch');
    if (none) none.hidden = n > 0;
  };
  box.addEventListener('input', apply);
  const chips = [...document.querySelectorAll('#langs [data-lang]')];
  for (const b of chips) b.addEventListener('click', () => { lang = b.dataset.lang; for (const x of chips) x.classList.toggle('on', x === b); apply(); });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const p = new URLSearchParams();
    if (box.dataset.cat) p.set('cat', box.dataset.cat);
    if (box.value.trim()) p.set('q', box.value.trim());
    const s = p.toString();
    go('/' + (s ? '?' + s : ''));
  });
}

const sheet = $('sheet');
if (sheet) {
  const back = $('back'), pre = $('spre');
  let src = '';
  const close = () => {
    sheet.classList.remove('on');
    back.classList.remove('on');
    sheet.setAttribute('aria-hidden', 'true');
    $('sf').srcdoc = '';
  };
  const open = card => {
    const v = Number(card.dataset.v) || 0;
    src = card.querySelector('.src').textContent;
    $('sn').textContent = card.querySelector('.xn').textContent;
    $('sl').textContent = card.querySelector('.xl').textContent + ' · @' + card.dataset.user;
    $('sg').innerHTML = gauge(v, 'sheet', 'INTENSITY');
    $('sf').setAttribute('sandbox', card.querySelector('iframe').getAttribute('sandbox') || '');
    $('sf').srcdoc = card.querySelector('iframe').srcdoc;
    $('su').href = '/profile/user/' + encodeURIComponent(card.dataset.user);
    pre.hidden = true;
    pre.textContent = src;
    $('sc').textContent = 'View code';
    $('scp').textContent = 'Copy code';
    sheet.classList.add('on');
    back.classList.add('on');
    sheet.setAttribute('aria-hidden', 'false');
  };
  for (const c of document.querySelectorAll('.xc')) {
    c.addEventListener('click', () => open(c));
    c.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); }
    });
  }
  back.addEventListener('click', close);
  $('sx').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  $('sc').addEventListener('click', () => {
    pre.hidden = !pre.hidden;
    $('sc').textContent = pre.hidden ? 'View code' : 'Hide code';
  });
  $('scp').addEventListener('click', () => copyText(src, pre, t => {
    $('scp').textContent = t;
    setTimeout(() => { $('scp').textContent = 'Copy code'; }, 1600);
  }));
}

// Profile page still uses the older cards with a Copy button under "View code".
for (const b of document.querySelectorAll('.cp')) {
  b.onclick = () => copyText(b.nextElementSibling.textContent, b.nextElementSibling, t => {
    b.textContent = t;
    setTimeout(() => { b.textContent = 'Copy'; }, 1600);
  });
}
