import { okCss, okJs, jsProblem, cleanFiles, LANGS, FILES, langLabel, doc, gauge } from './shared.js';

const $ = s => document.querySelector(s);
const store = {
  get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: token is still shown once */ } },
};
const go = u => (window.__go || (x => { location.href = x; }))(u);

$('#username').value = $('#username').value || store.get('kit.user');
const jf = (p, o = {}) => fetch(p, { credentials: 'same-origin', ...o, headers: { 'content-type': 'application/json', ...(o.headers || {}) } });
let signedIn = false;
// Signed in: the username is your verified GitHub name. Not signed in: offer GitHub (old token accounts still work below).
(async () => {
  const me = await jf('/api/me').then(r => r.json()).catch(() => ({}));
  if (me.username) {
    signedIn = true;
    $('#who').hidden = false; $('#whon').textContent = '@' + me.username;
    $('#username').value = me.username; $('#username').readOnly = true;
    $('#tokwrap').hidden = true; $('#claimbox').hidden = false;
  } else {
    $('#guest').hidden = false;
    if (!me.configured) $('#signin').hidden = true;
  }
})();
$('#out').onclick = async () => { await jf('/auth/logout', { method: 'POST' }).catch(() => {}); location.reload(); };
$('#cgo').onclick = async () => {
  const msg = $('#cmsg'); msg.textContent = ''; $('#cgo').disabled = true;
  try {
    const r = await jf('/api/me/claim', { method: 'POST', body: JSON.stringify({ username: $('#cu').value, token: $('#ct').value }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong');
    location.reload();
  } catch (e) { msg.textContent = e.message; $('#cgo').disabled = false; }
};
const prev = () => { const why = jsProblem($('#js').value); $('#jsmsg').hidden = !why; $('#jsmsg').textContent = why ? 'This script will not run: it uses ' + why + '.' : ''; const j = why ? '' : $('#js').value; $('#pv').setAttribute('sandbox', j ? 'allow-scripts' : ''); $('#pv').srcdoc = doc($('#html').value, $('#css').value, j); };
['html', 'css', 'js'].forEach(i => $('#' + i).addEventListener('input', prev));

// Source files for other languages: stored and shown as text, never run.
$('#cat').addEventListener('change', () => { $('#newcatbox').hidden = $('#cat').value !== '+'; });
const rows = () => [...document.querySelectorAll('#srcfiles .sf')];
const extHint = () => LANGS.find(l => l.id === $('#lang').value).exts.map(e => '.' + e).join(' ');
const addRow = () => {
  if (rows().length >= FILES.max) return;
  const d = document.createElement('div'); d.className = 'sf';
  const n = document.createElement('input'); n.placeholder = 'File name, e.g. Button' + (LANGS.find(l => l.id === $('#lang').value).exts[0] ? '.' + LANGS.find(l => l.id === $('#lang').value).exts[0] : ''); n.maxLength = 40; n.setAttribute('aria-label', 'File name');
  const t = document.createElement('textarea'); t.maxLength = FILES.code; t.placeholder = 'Paste the code'; t.setAttribute('aria-label', 'File code');
  const x = document.createElement('button'); x.type = 'button'; x.className = 'btn'; x.textContent = 'Remove file';
  x.addEventListener('click', () => { d.remove(); if (!rows().length) addRow(); });
  d.append(n, t, x); $('#srcfiles').append(d);
};
$('#lang').addEventListener('change', () => {
  const web = $('#lang').value === 'web';
  $('#srcbox').hidden = web;
  $('#srch').textContent = 'Your ' + langLabel($('#lang').value) + ' code';
  if (!web && !rows().length) addRow();
  $('#addfile').hidden = rows().length >= FILES.max;
  for (const n of document.querySelectorAll('#srcfiles input')) n.placeholder = 'File name, e.g. Button' + (LANGS.find(l => l.id === $('#lang').value).exts[0] ? '.' + LANGS.find(l => l.id === $('#lang').value).exts[0] : '');
});
$('#addfile').addEventListener('click', () => { addRow(); $('#addfile').hidden = rows().length >= FILES.max; });
const collectFiles = () => $('#lang').value === 'web' ? [] : rows().map(r => ({ name: r.querySelector('input').value, code: r.querySelector('textarea').value }));
// The dial on this page follows the slider, so you see how loud the component reads.
const dial = () => { $('#vo').textContent = $('#v').value; $('#gw').innerHTML = gauge(+$('#v').value, 'hero', 'INTENSITY'); };
$('#v').addEventListener('input', dial);
dial();
prev();

$('#go').onclick = async () => {
  const un = $('#username').value.trim().toLowerCase(), msg = $('#msg');
  msg.textContent = '';
  if (!$('#license').checked) { msg.textContent = 'Please confirm you have the rights to upload this component.'; return; }
  if (!okCss($('#css').value)) { msg.textContent = 'That CSS uses something that is not allowed.'; return; }
  if (cleanFiles($('#lang').value, collectFiles()) === null) { msg.textContent = 'Check the source files: 1 to 6 files, a file type that matches the language (' + extHint() + '), up to 8,000 characters each, and no repeated names.'; return; }
  if (!okJs($('#js').value)) { msg.textContent = 'That JavaScript will not run: it uses ' + jsProblem($('#js').value) + '.'; return; }
  if ($('#cat').value === '+' && !$('#newcat').value.trim()) { msg.textContent = 'Type the new category name, or pick an existing one.'; return; }
  const token = signedIn ? '' : ($('#token').value.trim() || store.get('kit.tok.' + un));
  $('#go').disabled = true;
  try {
    const r = await fetch('/api/components', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({
        username: un, name: $('#name').value, cat: $('#cat').value, newCat: $('#cat').value === '+' ? $('#newcat').value : '', v: +$('#v').value, html: $('#html').value, css: $('#css').value, js: $('#js').value, lang: $('#lang').value, files: collectFiles(),
        descr: $('#descr').value, tags: $('#tags').value, license: $('#license').checked,
        display: $('#display').value, role: $('#role').value, bio: $('#bio').value,
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) $('#guest').hidden = false;
    if (!r.ok) throw new Error(d.error || 'Something went wrong');
    store.set('kit.user', un);
    // Always confirm on this page: the person sees it was received and where to follow it.
    if (d.token) {
      store.set('kit.tok.' + un, d.token);
      $('#tokv').textContent = d.token;
      $('#tokbox').hidden = false;
    }
    $('#goto').href = d.url;
    $('#go').hidden = true;
    $('#msg').textContent = '';
    $('#done').hidden = false;
    $('#done').scrollIntoView({ block: 'center', behavior: 'smooth' });
    $('#done').focus({ preventScroll: true });
  } catch (e) { msg.textContent = e.message; $('#go').disabled = false; }
};
$('#again').onclick = () => { location.href = location.pathname; };
