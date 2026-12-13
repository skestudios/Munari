// HTML templates. Pure functions: data in, string out.
import { CATS, LIMITS, word, esc, doc, gauge } from '../public/assets/shared.js';

const LOGO = '<svg viewBox="240 200 775 808" width="26" height="27" aria-hidden="true"><rect x="240" y="200" width="775" height="808" rx="200" fill="#000"/><g fill="#fff"><rect x="240" y="457" width="775" height="23"/><rect x="568" y="357" width="121" height="334" rx="6"/><rect x="614" y="690" width="26" height="88"/><rect x="415" y="777" width="424" height="69" rx="6"/></g></svg>';
const FAV = 'data:image/svg+xml,%3Csvg viewBox=%22240 200 775 808%22 width=%2264%22 height=%2264%22%3E%3Crect x=%22240%22 y=%22200%22 width=%22775%22 height=%22808%22 rx=%22200%22 fill=%22%23000%22/%3E%3Cg fill=%22%23fff%22%3E%3Crect x=%22240%22 y=%22457%22 width=%22775%22 height=%2223%22/%3E%3Crect x=%22568%22 y=%22357%22 width=%22121%22 height=%22334%22 rx=%226%22/%3E%3Crect x=%22614%22 y=%22690%22 width=%2226%22 height=%2288%22/%3E%3Crect x=%22415%22 y=%22777%22 width=%22424%22 height=%2269%22 rx=%226%22/%3E%3C/g%3E%3C/svg%3E';
const CSS = `:root{--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--ink:#1c2b30;--muted:#778;--blue:linear-gradient(180deg,#5492ff,#3d7ff5 55%,#2b68d9)}
*{box-sizing:border-box}body{margin:0;background:#f4f6f9;color:var(--ink);font:16px/1.5 Arimo,Arial,-apple-system,Segoe UI,Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}main{max-width:960px;margin:0 auto;padding:12px 20px 60px}
.top{display:flex;align-items:center;justify-content:space-between;max-width:960px;margin:0 auto;padding:16px 20px}
.brand{display:flex;align-items:center;gap:8px;font-size:26px;font-weight:700;letter-spacing:-1px}
.bi{display:inline-block;line-height:0}
nav{display:flex;align-items:center;gap:18px;font-size:16px}
.btn{display:inline-block;white-space:nowrap;border:0;border-radius:24px;padding:12px 22px;background:var(--blue);color:#fff;font:700 16px Arimo,Arial,sans-serif;cursor:pointer;box-shadow:0 3px 0 #1b52b8,0 6px 10px rgba(45,108,224,.3),inset 0 1px 1px rgba(255,255,255,.5)}
.btn:active{transform:translateY(2px);box-shadow:0 1px 0 #1b52b8}.btn:disabled{opacity:.6}
.btn.ok{background:linear-gradient(180deg,#3fbf68,#27a24f 55%,#1d8a40);box-shadow:0 3px 0 #17622f,0 6px 10px rgba(30,140,70,.3),inset 0 1px 1px rgba(255,255,255,.4)}
.btn.no{background:linear-gradient(180deg,#e2503f,#c0392b 55%,#a82f23);box-shadow:0 3px 0 #7d2118,0 6px 10px rgba(192,57,43,.3),inset 0 1px 1px rgba(255,255,255,.35)}
h1{font-size:32px;letter-spacing:-1px;margin:8px 0}.hd{margin:2px 0;color:var(--muted);font:13px var(--mono)}
.demo{margin:0 0 20px;padding:14px 18px;border-radius:22px;background:#fff1c6;color:#6b4e00}
.panel{padding:34px 22px 26px;margin:0 0 22px;border-radius:40px;background:#fff;border:1px solid #fff;box-shadow:0 18px 40px rgba(0,0,0,.07),0 2px 6px rgba(0,0,0,.04);text-align:center}
.panel h1{font-size:36px;letter-spacing:-1.4px;margin:0 0 18px}.panel p{margin:6px 0}
.panel.left{text-align:left}
.gw{width:286px;max-width:100%;margin:0 auto}
.cap{margin:16px 0 0;font:17px var(--mono);color:#26343a}
.stats{display:flex;justify-content:space-around;gap:8px;margin:22px 4px 0;padding-top:22px;border-top:1px solid #e3e8ef}
.stats b{display:block;font:500 32px/1.1 var(--mono);color:#1c2b30}.stats span{font:13px var(--mono);letter-spacing:1.4px;text-transform:uppercase;color:var(--muted)}
.gauge-housing{position:relative;width:286px;height:286px;border-radius:50%;padding:15px;background:conic-gradient(from 210deg,#d7dce3 0deg,#fff 45deg,#c4cbd5 110deg,#eef1f5 180deg,#b8c0cc 250deg,#fff 315deg,#d7dce3 360deg);box-shadow:0 26px 48px rgba(0,0,0,.18),0 10px 18px rgba(0,0,0,.12),0 2px 4px rgba(0,0,0,.08),inset 0 2px 3px rgba(255,255,255,.95),inset 0 -3px 6px rgba(0,0,0,.22)}
.gauge-bezel{position:relative;width:100%;height:100%;border-radius:50%;padding:10px;background:linear-gradient(160deg,#fbfcfe 0%,#dfe4eb 45%,#c3cad4 100%);box-shadow:inset 0 3px 6px rgba(0,0,0,.28),inset 0 -2px 4px rgba(255,255,255,.9),0 1px 1px rgba(255,255,255,.7)}
.gauge-face{position:relative;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 50% 42%,#fff 0%,#f4f6f9 58%,#e5e9ef 100%);box-shadow:inset 0 10px 24px rgba(0,0,0,.16),inset 0 -4px 10px rgba(255,255,255,.9);overflow:hidden;display:flex;align-items:center;justify-content:center}
.gauge-glass{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:radial-gradient(120% 70% at 50% 4%,rgba(255,255,255,.75) 0%,rgba(255,255,255,.2) 42%,rgba(255,255,255,0) 56%),linear-gradient(180deg,rgba(255,255,255,.4) 0%,rgba(255,255,255,0) 35%);box-shadow:inset 0 1px 2px rgba(255,255,255,.9);z-index:6}
.gauge-svg{position:absolute;inset:0;width:100%;height:100%;z-index:2}.needle-assembly{position:absolute;inset:0;z-index:4;pointer-events:none}
.needle-blade{position:absolute;left:50%;bottom:50%;width:5px;height:86px;margin-left:-2.5px;border-radius:3px 3px 1px 1px;background:linear-gradient(90deg,#fff 0%,#e5ff9a 45%,#a8cc44 100%);box-shadow:0 0 0 1px rgba(120,150,30,.4),0 0 12px rgba(180,217,74,.6),4px 6px 8px rgba(0,0,0,.35);transform-origin:bottom center}
.needle-cap{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0%,#cfd5de 48%,#8d95a3 100%);box-shadow:0 5px 10px rgba(0,0,0,.35),inset 0 1px 2px #fff,inset 0 -2px 3px rgba(0,0,0,.3);z-index:5}
.needle-cap::after{content:"";position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff 0%,#e5ff9a 70%,#8fb826 100%);box-shadow:0 0 6px rgba(180,217,74,.8)}
.gauge-readout{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);z-index:5;text-align:center;padding:6px 14px 7px;border-radius:10px;background:linear-gradient(180deg,#e2e6ec 0%,#f6f8fb 100%);box-shadow:inset 0 2px 5px rgba(0,0,0,.2),0 1px 0 #fff;min-width:122px}
.readout-mode{font:700 9px Arimo,Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:var(--c);filter:brightness(.8);margin-bottom:1px;white-space:nowrap}
.readout-value{font:500 26px/1.05 var(--mono);color:#111;letter-spacing:-.5px;font-variant-numeric:tabular-nums}.readout-unit{font:400 11px var(--mono);color:#777;margin-left:2px}
.pills{display:flex;flex-wrap:wrap;gap:12px;margin:0 0 22px}
.pill{height:48px;padding:0 24px;border-radius:24px;border:1px solid #fff;background:linear-gradient(180deg,#fff,#eef1f6);box-shadow:0 3px 0 #cdd3dd,0 6px 10px rgba(0,0,0,.06);font:700 17px Arimo,Arial,sans-serif;color:var(--ink);cursor:pointer}
.pill small{font:400 14px var(--mono);color:var(--muted);margin-left:8px}
.pill.on{background:var(--blue);color:#fff;border-color:transparent;box-shadow:0 3px 0 #1b52b8,0 6px 10px rgba(45,108,224,.25)}.pill.on small{color:#d6e5ff}
.av{width:96px;height:96px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;font:700 36px var(--mono);text-transform:uppercase;background:radial-gradient(circle at 50% 42%,#fff,#e5e9ef);box-shadow:inset 0 0 0 5px #dfe4eb,0 8px 16px rgba(0,0,0,.12)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px}
.card{background:#fff;border:1px solid #fff;border-radius:34px;padding:18px;box-shadow:0 14px 30px rgba(0,0,0,.06),0 2px 4px rgba(0,0,0,.03)}
.pv{border:2px solid #cfd5de;border-radius:26px;overflow:hidden;background:#fff}.pv iframe{display:block;width:100%;height:230px;border:0}
.cm{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 6px 2px}.cm b{font-size:21px;letter-spacing:-.4px}.cm small{display:block;color:var(--muted);font:13px var(--mono)}
.ring{flex:none;min-width:44px;height:44px;padding:0 8px;display:grid;place-items:center;border-radius:22px;background:#e8eef1;font:500 15px var(--mono)}
.by{display:inline-block;margin:8px 6px 2px;color:#1b6877;font-size:16px;font-weight:700}
.empty{padding:50px 10px;text-align:center;color:var(--muted)}
.form{max-width:640px;margin:0 auto}label{display:block;margin:0 0 14px;font:600 11px var(--mono);letter-spacing:.5px;text-transform:uppercase;color:var(--muted)}
label>span{display:block;margin:0 4px 6px}
input,select,textarea{width:100%;padding:13px 16px;border:0;border-radius:16px;background:#e9edf3;box-shadow:inset 0 3px 6px rgba(0,0,0,.12),0 1px 0 #fff;font:16px Arimo,Arial,sans-serif;color:#111;outline:0}
input:focus,select:focus,textarea:focus{box-shadow:inset 0 3px 6px rgba(0,0,0,.12),0 0 0 3px rgba(61,127,245,.35)}
textarea{min-height:120px;font:13px/1.5 var(--mono);resize:vertical}
.live{height:190px;margin:0 0 14px;border:2px solid #cfd5de;border-radius:24px;background:#fff;overflow:hidden}.live iframe{width:100%;height:100%;border:0}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.msg{min-height:22px;margin:0 0 10px;font-size:14px;color:#c0392b}
@media(max-width:520px){.top{gap:10px;padding:14px 16px}.brand{font-size:22px}nav{gap:12px;font-size:15px}nav .btn{padding:10px 16px;font-size:15px}.row{grid-template-columns:1fr}.panel{padding:28px 16px 22px;border-radius:34px}}
.del{margin:6px 4px 2px;border:0;background:none;color:#c0392b;font:700 16px Arimo,Arial,sans-serif;cursor:pointer;float:right}
.acts{display:flex;align-items:center;gap:12px;margin-top:14px}.acts .btn{padding:10px 24px}.acts .del{float:none;margin:0 6px 0 auto}
.tok{background:#fff;border:1px solid #e3e8ef;border-radius:22px;padding:16px;margin:0 0 14px;word-break:break-all}.tok code{display:block;margin:8px 0;font:13px var(--mono);user-select:all}
.more{display:block;text-align:center;margin:24px 0 0}
.chk{text-transform:none;font:14px Arimo,Arial,sans-serif;letter-spacing:0}.chk input{width:auto;display:inline;box-shadow:none}
.pend{display:inline-block;margin:8px 4px 0;padding:2px 10px;border-radius:12px;background:#fff3cd;color:#7a5b00;font:700 11px var(--mono)}.pend.rej{background:#fde2e0;color:#a02a1f}
.adm .card input{margin-top:14px}
[hidden]{display:none!important}`;

export const shell = (title, body, scripts = []) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Munari</title><link rel="icon" href="${FAV}"><style>${CSS}</style></head><body>` +
  `<header class="top"><a class="brand" href="/"><span class="bi">${LOGO}</span>Munari</a><nav><a href="/">Browse</a><a class="btn" href="/add-component">Add component</a></nav></header><main>${body}</main>` +
  scripts.map(s => `<script type="module" src="/assets/${s}.js"></script>`).join('') + '</body></html>';

const card = c => `<article class="card" data-id="${esc(c.id)}"><div class="pv"><iframe sandbox loading="lazy" title="${esc(c.name)}" srcdoc="${esc(doc(c.html, c.css))}"></iframe></div>
<div class="cm"><div><b>${esc(c.name)}</b><small>${esc(c.cat)} · ${word(c.v)}</small></div><span class="ring">${Number(c.v) || 0}</span></div>
<a class="by" href="/profile/user/${esc(c.username)}">@${esc(c.username)}</a></article>`;

const fmt = t => new Date(t).toLocaleDateString('en', { month: 'short', year: 'numeric' });

// Hero card used on every page: title, the dial, a caption and a row of three figures.
const avg = rows => (rows.length ? Math.round(rows.reduce((a, c) => a + (Number(c.v) || 0), 0) / rows.length) : 0);
const stat = (n, label, id = '') => `<div><b${id ? ` id="${id}"` : ''}>${esc(n)}</b><span>${esc(label)}</span></div>`;
const panel = (head, value, label, caption, stats, { capId = '', gwId = '' } = {}) =>
  `<section class="panel">${head}<div class="gw"${gwId ? ` id="${gwId}"` : ''}>${gauge(value, 'hero', label)}</div><p class="cap"${capId ? ` id="${capId}"` : ''}>${esc(caption)}</p><div class="stats">${stats.join('')}</div></section>`;

export function homePage(rows) {
  const shown = rows.slice(0, LIMITS.page);
  const more = rows.length > LIMITS.page ? `<a class="by more" href="/?before=${rows[LIMITS.page - 1].created_at}">Older components →</a>` : '';
  const cats = new Set(shown.map(c => c.cat)).size, users = new Set(shown.map(c => c.username)).size;
  return shell('Browse', panel('<h1>Browse components</h1>', avg(shown), 'AVG INTENSITY', shown.length ? 'Fresh UI components from the community' : 'Nothing published yet',
    [stat(shown.length, 'Components'), stat(cats, 'Categories'), stat(users, 'Creators')]) +
    (shown.length ? `<div class="grid">${shown.map(card).join('')}</div>${more}` : '<div class="empty">No components yet.<br><a class="by" href="/add-component">Be the first to add one</a></div>'));
}

export function profilePage(u, rows) {
  const n = rows.length, cats = new Set(rows.map(c => c.cat)).size;
  const head = `<div class="av">${esc(Array.from(u.name || u.username)[0])}</div><h1>${esc(u.name || u.username)}</h1><p class="hd">@${esc(u.username)}${u.role ? ' · ' + esc(u.role) : ''}</p>${u.bio ? `<p>${esc(u.bio)}</p><br>` : '<br>'}`;
  return shell(`@${u.username}`, panel(head, avg(rows), 'AVG INTENSITY', `${n} component${n === 1 ? '' : 's'}`, [stat(n, 'Components'), stat(cats, 'Categories'), stat(fmt(u.created_at), 'Joined')]) +
    `<div id="pf" data-user="${esc(u.username)}"></div>` + (n ? `<div class="grid">${rows.map(card).join('')}</div>` : '<div class="empty">Nothing added yet.</div>'), ['profile']);
}

// The key box stays visible until the queue loads; admin.js then hides it and fills the dial, counts and tabs.
export const adminPage = () => shell('Admin', `<div class="adm">` +
  panel('<h1>Review queue</h1>', 0, 'PENDING', 'Enter your admin key', [stat('–', 'Pending', 'n-pending'), stat('–', 'Approved', 'n-approved'), stat('–', 'Rejected', 'n-rejected')], { capId: 'cnt', gwId: 'gw' }) +
  `<section class="panel left" id="keybox"><label><span>Admin key</span><input id="key" type="password" autocomplete="off"></label><button class="btn" id="load">Load queue</button></section>
<div class="pills" id="tabs" hidden><button class="pill on" data-s="pending">Pending <small id="t-pending">0</small></button><button class="pill" data-s="approved">Approved <small id="t-approved">0</small></button><button class="pill" data-s="rejected">Rejected <small id="t-rejected">0</small></button></div>
<p class="msg" id="msg" role="alert"></p><div class="grid" id="q"></div></div>`, ['admin']);

export const notFoundPage = msg => shell('Not found', `<div class="empty">${esc(msg)}</div>`);

export const addPage = () => shell('Add a component', panel('<h1>Add a component</h1>', 40, 'INTENSITY', 'Drag the slider to set how loud it is', [stat(CATS.length, 'Categories'), stat(LIMITS.perUser, 'Per person'), stat('CC0', 'Licence')], { gwId: 'gw' }) +
`<div class="panel left form"><p class="hd">Pick a username to publish under. It is claimed the first time you post.</p><br>
<div class="row"><label><span>Username</span><input id="username" maxlength="24" placeholder="e.g. octocat" autocomplete="off"></label>
<label><span>Component name</span><input id="name" maxlength="${LIMITS.name}" placeholder="e.g. Pill toggle"></label></div>
<div class="row"><label><span>Category</span><select id="cat">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
<label><span>Intensity · <b id="vo">40</b></span><input id="v" type="range" min="0" max="100" value="40"></label></div>
<label><span>HTML</span><textarea id="html" maxlength="${LIMITS.html}" placeholder='<button class="btn">Hello</button>'></textarea></label>
<label><span>CSS</span><textarea id="css" maxlength="${LIMITS.css}" placeholder=".btn{padding:12px 20px;border-radius:12px}"></textarea></label>
<div class="row"><label><span>Short description (optional)</span><input id="descr" maxlength="${LIMITS.descr}" placeholder="What is it for?"></label><label><span>Tags (optional, comma separated)</span><input id="tags" maxlength="100" placeholder="toggle, switch"></label></div>
<label><span>Live preview</span></label><div class="live"><iframe id="pv" sandbox tabindex="-1" title="Live preview"></iframe></div>
<details><summary class="hd">About you (optional)</summary><br><div class="row"><label><span>Display name</span><input id="display" maxlength="${LIMITS.display}"></label><label><span>Role</span><input id="role" maxlength="${LIMITS.role}"></label></div><label><span>Bio</span><input id="bio" maxlength="${LIMITS.bio}"></label>
<label><span>Token (only if you posted before on another device)</span><input id="token" maxlength="32" autocomplete="off"></label></details><br>
<label class="chk"><span><input type="checkbox" id="license"> I made this (or may share it) and release it under <b>CC0</b> (public domain). It will be published openly on GitHub after review.</span></label>
<p class="msg" id="msg" role="alert"></p>
<div class="tok" id="done" hidden><b>Submitted for review.</b> It appears on the site once approved. This is your secret token. Save it somewhere safe: it is the only way to post as this username from another browser, and it is shown once.<code id="tokv"></code><a class="by" id="goto" href="/">Open your profile →</a></div>
<button class="btn" id="go" style="width:100%;height:54px">Publish</button></div>`, ['add']);
