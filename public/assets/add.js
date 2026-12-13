import { okCss, doc, gauge } from './shared.js';

const $ = s => document.querySelector(s);
const store = {
  get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: token is still shown once */ } },
};
const go = u => (window.__go || (x => { location.href = x; }))(u);

$('#username').value = store.get('kit.user');
const prev = () => { $('#pv').srcdoc = doc($('#html').value, $('#css').value); };
['html', 'css'].forEach(i => $('#' + i).addEventListener('input', prev));
// The dial on this page follows the slider, so you see how loud the component reads.
const dial = () => { $('#vo').textContent = $('#v').value; $('#gw').innerHTML = gauge(+$('#v').value, 'hero', 'INTENSITY'); };
$('#v').addEventListener('input', dial);
dial();
prev();

$('#go').onclick = async () => {
  const un = $('#username').value.trim().toLowerCase(), msg = $('#msg');
  msg.textContent = '';
  if (!$('#license').checked) { msg.textContent = 'Please agree to the CC0 licence first.'; return; }
  if (!okCss($('#css').value)) { msg.textContent = 'That CSS uses something that is not allowed.'; return; }
  const token = $('#token').value.trim() || store.get('kit.tok.' + un);
  $('#go').disabled = true;
  try {
    const r = await fetch('/api/components', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({
        username: un, name: $('#name').value, cat: $('#cat').value, v: +$('#v').value, html: $('#html').value, css: $('#css').value,
        descr: $('#descr').value, tags: $('#tags').value, license: $('#license').checked,
        display: $('#display').value, role: $('#role').value, bio: $('#bio').value,
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong');
    store.set('kit.user', un);
    if (d.token) {
      store.set('kit.tok.' + un, d.token);
      $('#tokv').textContent = d.token;
      $('#goto').href = d.url;
      $('#done').hidden = false;
      $('#go').hidden = true;
    } else { go(d.url); }
  } catch (e) { msg.textContent = e.message; $('#go').disabled = false; }
};
