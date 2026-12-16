// HTML templates. Pure functions: data in, string out.
import { CATS, LIMITS, LANGS, FILES, langLabel, parseFiles, word, esc, doc, sandboxFor, gauge, ringColor } from '../public/assets/shared.js';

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
h1{font-size:32px;letter-spacing:-1px;margin:8px 0}.hd{margin:2px 0;color:var(--muted);font:13px var(--mono)}.sh{font:700 17px Arimo,Arial,sans-serif;margin:20px 0 4px}#addfile{margin:4px 0 8px}.sf{display:grid;gap:8px;margin:0 0 16px;padding:12px;border-radius:18px;background:rgba(0,0,0,.03)}.sf textarea{min-height:140px}.js pre{max-height:170px;overflow:auto;white-space:pre-wrap;word-break:break-all;font:12px var(--mono);background:rgba(0,0,0,.05);padding:8px;border-radius:10px;margin:6px 0}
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
.by{display:inline-block;margin:8px 6px 2px;color:#1b6877;font-size:16px;font-weight:700}.lnkbtn{background:none;border:0;padding:0;color:#1b6877;font:inherit;font-weight:700;cursor:pointer;text-decoration:underline}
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
.pend{display:inline-block;margin:8px 4px 0;padding:2px 10px;border-radius:12px;background:#fff3cd;color:#7a5b00;font:700 11px var(--mono)}.pend.rej{background:#fde2e0;color:#a02a1f}.tok.ok{border-color:#9bd8b4;background:#effaf3}.pend.ok{background:#dcf5e6;color:#14663a}
.hist{margin:0 0 20px}.hist ul{list-style:none;margin:10px 0 0;padding:0}.hist li{padding:10px 0;border-top:1px solid #e1e5ec;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.hist li .pend{margin:0}.hist li small{flex-basis:100%;color:#6b7280}
.adm .card input{margin-top:14px}
a.pill{display:inline-flex;align-items:center;text-decoration:none;height:40px;padding:0 18px;font-size:15px}
.sr{width:100%;margin:0 0 22px}
.code{margin:10px 4px 0;font:14px Arimo,Arial,sans-serif}.code summary{cursor:pointer;font-weight:700;color:var(--blue)}
.code pre{clear:both;margin:8px 0 0;padding:12px;max-height:220px;overflow:auto;background:#fff;border:1px solid #e3e8ef;border-radius:14px;font:12px/1.5 var(--mono);white-space:pre-wrap;word-break:break-word}
.cp{float:right;border:0;background:none;color:var(--blue);font:700 14px Arimo,Arial,sans-serif;cursor:pointer}
/* Explorer: same look as the app's Explorer tab */
.xh{font-size:22px;font-weight:700;letter-spacing:-.8px;margin:6px 4px 12px}
.srch{display:flex;align-items:center;gap:10px;height:46px;padding:0 14px;border-radius:23px;background:#e9edf3;box-shadow:inset 0 3px 6px rgba(0,0,0,.14),0 1px 0 #fff;color:var(--muted)}
.srch input{flex:1;min-width:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;font:400 15px Arimo,Arial,sans-serif;color:#111}.srch input:focus{box-shadow:none}
.cats{display:flex;gap:8px;overflow-x:auto;padding:12px 2px 16px;scrollbar-width:none}.cats::-webkit-scrollbar{display:none}
.cat{flex:none;display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:17px;border:1px solid #fff;background:linear-gradient(180deg,#fff,#eef1f6);box-shadow:0 3px 0 #cdd3dd,0 6px 10px rgba(0,0,0,.06);font:500 12px Arimo,Arial,sans-serif;color:var(--ink);cursor:pointer}
.cat.on{background:linear-gradient(180deg,#5492ff,#3d7ff5 55%,#2b68d9);color:#fff;border-color:transparent;box-shadow:0 3px 0 #1b52b8,0 6px 10px rgba(45,108,224,.25)}
.xgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
@media(max-width:420px){.xgrid{grid-template-columns:1fr 1fr}}
.xc{display:block;min-width:0;padding:8px;border:1px solid #fff;border-radius:18px;background:linear-gradient(180deg,#fff,#f8f9fb);box-shadow:0 8px 20px rgba(0,0,0,.07),0 2px 4px rgba(0,0,0,.05);color:var(--ink);cursor:pointer;transition:transform 110ms}
.xc:active{transform:translateY(2px)}.xc:focus-visible{outline:3px solid rgba(61,127,245,.45)}
.xpv{position:relative;height:118px;overflow:hidden;border:1.5px solid #cfd5de;border-radius:12px;background:#fff;pointer-events:none}
.xpv iframe{display:block;width:200%;height:236px;border:0;transform:scale(.5);transform-origin:0 0}
.xm{display:flex;align-items:center;gap:8px;padding:9px 2px 2px}.xm>span:first-child{flex:1;min-width:0}
.xn{display:block;font-weight:700;font-size:14px;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xl{display:block;font:400 10px var(--mono);color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xr{position:relative;flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--v)*1%),#e3e7ee 0)}
.xr::before{content:"";position:absolute;inset:4px;border-radius:50%;background:#fff;box-shadow:inset 0 1px 3px rgba(0,0,0,.18)}
.xr b{position:relative;font:500 10px var(--mono);letter-spacing:-.5px}
.back{position:fixed;inset:0;background:rgba(0,0,0,.28);opacity:0;pointer-events:none;transition:opacity .25s;z-index:30}.back.on{opacity:1;pointer-events:auto}
.sheet{position:fixed;left:50%;bottom:0;width:100%;max-width:440px;max-height:94vh;overflow:auto;visibility:hidden;transform:translate(-50%,105%);transition:transform .32s cubic-bezier(.22,1,.36,1),visibility 0s .32s;z-index:40;background:linear-gradient(180deg,#fff,#eef1f6);border-radius:24px 24px 0 0;padding:18px 20px calc(22px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 30px rgba(0,0,0,.18)}
.sheet.on{visibility:visible;transform:translate(-50%,0);transition-delay:0s}
.xsh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 4px}.xsh b{font-size:18px;font-weight:700;letter-spacing:-.5px}.xsh small{display:block;font:500 11px var(--mono);color:var(--muted)}
.xcl{flex:none;border:0;background:none;color:var(--muted);font:700 14px Arimo,Arial,sans-serif;cursor:pointer}
.stage{position:relative;margin:74px 0 18px;border:1.5px solid #cfd5de;border-radius:18px;background:#fff}
.chip{position:absolute;top:-66px;left:50%;width:132px;height:132px;margin-left:-66px;z-index:3;pointer-events:none}
.chip .gauge-housing{position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(.4615)}
.stage .inner{height:330px;padding-top:70px;border-radius:16.5px;overflow:hidden}.stage .inner iframe{display:block;width:100%;height:100%;border:0}
.xa{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.xb{display:flex;align-items:center;justify-content:center;height:52px;border:1px solid #fff;border-radius:16px;background:linear-gradient(180deg,#fff,#eef1f6);color:var(--ink);font:500 12px Arimo,Arial,sans-serif;cursor:pointer;box-shadow:0 4px 0 #cdd3dd,0 8px 14px rgba(0,0,0,.08),inset 0 1px 0 #fff}
.xb:active{transform:translateY(3px);box-shadow:0 1px 0 #cdd3dd,inset 0 2px 4px rgba(0,0,0,.1)}
.sheet pre{margin:16px 0 0;padding:12px;max-height:200px;overflow:auto;background:#fff;border:1px solid #e3e8ef;border-radius:14px;font:12px/1.5 var(--mono);white-space:pre-wrap;word-break:break-word}
[hidden]{display:none!important}`;

export const shell = (title, body, scripts = []) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="csp-nonce" content="__NONCE__"><title>${esc(title)} · Munari</title><link rel="icon" href="${FAV}"><style>${CSS}</style></head><body>` +
  `<header class="top"><a class="brand" href="/"><span class="bi">${LOGO}</span>Munari</a><nav><a href="/">Browse</a><a class="btn" href="/add-component">Add component</a></nav></header><main>${body}</main>` +
  scripts.map(s => `<script type="module" src="/assets/${s}.js"></script>`).join('') + '</body></html>';

// Plain-text source shown under each card; the browser script copies it. It is escaped, never executed.
const code = c => `<details class="code"><summary>View code</summary><button class="cp" type="button">Copy</button><pre>${esc((c.css ? `<style>\n${c.css}\n</style>\n` : '') + c.html + (c.js ? `\n<script>\n${c.js}\n</script>` : ''))}</pre></details>`;

const card = c => `<article class="card" data-id="${esc(c.id)}"><div class="pv"><iframe sandbox="${sandboxFor(c)}" loading="lazy" title="${esc(c.name)}" srcdoc="${esc(doc(c.html, c.css, c.js, '__NONCE__'))}"></iframe></div>
<div class="cm"><div><b>${esc(c.name)}</b><small>${esc(c.cat)} · ${word(c.v)}</small></div><span class="ring">${Number(c.v) || 0}</span></div>${code(c)}
<a class="by" href="/profile/user/${esc(c.username)}">@${esc(c.username)}</a></article>`;

const fmt = t => new Date(t).toLocaleDateString('en', { month: 'short', year: 'numeric' });

// Hero card used on every page: title, the dial, a caption and a row of three figures.
const avg = rows => (rows.length ? Math.round(rows.reduce((a, c) => a + (Number(c.v) || 0), 0) / rows.length) : 0);
const stat = (n, label, id = '') => `<div><b${id ? ` id="${id}"` : ''}>${esc(n)}</b><span>${esc(label)}</span></div>`;
const panel = (head, value, label, caption, stats, { capId = '', gwId = '' } = {}) =>
  `<section class="panel">${head}<div class="gw"${gwId ? ` id="${gwId}"` : ''}>${gauge(value, 'hero', label)}</div><p class="cap"${capId ? ` id="${capId}"` : ''}>${esc(caption)}</p><div class="stats">${stats.join('')}</div></section>`;

// Link to the browse page with the given filters (values are URL-encoded, then HTML-escaped for the attribute).
const browseUrl = ({ cat, q, before } = {}) => {
  const p = new URLSearchParams();
  if (cat) p.set('cat', cat);
  if (q) p.set('q', q);
  if (before) p.set('before', before);
  const s = p.toString();
  return esc('/' + (s ? '?' + s : ''));
};

// What View code / Copy code shows: the source files first (other languages), then the HTML/CSS/JS preview.
const sourceText = c => {
  const preview = (c.css ? `<style>\n${c.css}\n</style>\n` : '') + c.html + (c.js ? `\n<script>\n${c.js}\n</script>` : '');
  const files = c.lang && c.lang !== 'web' ? parseFiles(c.files) : [];
  return files.length ? files.map(f => `/* ===== ${f.name} ===== */\n${f.code}`).join('\n\n') + '\n\n/* ===== preview (HTML/CSS/JS) ===== */\n' + preview : preview;
};

// Explorer card: compact, like the app's grid. Tapping it opens the sheet (browse.js reads the data-* values and the hidden source).
const xcard = c => `<div class="xc" role="button" tabindex="0" data-user="${esc(c.username)}" data-v="${Number(c.v) || 0}" data-lang="${esc(c.lang || 'web')}" data-t="${esc(`${c.name} ${c.cat} ${langLabel(c.lang)} ${c.tags || ''} ${c.descr || ''}`.toLowerCase())}"><div class="xpv"><iframe sandbox="${sandboxFor(c)}" loading="lazy" tabindex="-1" title="${esc(c.name)}" srcdoc="${esc(doc(c.html, c.css, c.js, '__NONCE__'))}"></iframe></div>
<div class="xm"><span><span class="xn">${esc(c.name)}</span><span class="xl">${esc(c.cat)} · ${word(c.v)}${c.lang && c.lang !== 'web' ? ' · ' + esc(langLabel(c.lang)) : ''}</span></span><span class="xr" style="--v:${Number(c.v) || 0};--c:${ringColor(c.v)}"><b>${Number(c.v) || 0}</b></span></div>
<pre class="src" hidden>${esc(sourceText(c))}</pre></div>`;

// The sheet is empty markup that browse.js fills in; the buttons are static so the page works without a round trip.
const SHEET = `<div class="back" id="back"></div><div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-label="Component" aria-hidden="true"><div class="xsh"><div><b id="sn"></b><small id="sl"></small></div><button class="xcl" id="sx" type="button">Close</button></div>
<div class="stage"><div class="chip" id="sg"></div><div class="inner"><iframe id="sf" sandbox tabindex="-1" title="Component preview"></iframe></div></div>
<div class="xa"><button class="xb" id="sc" type="button">View code</button><button class="xb" id="scp" type="button">Copy code</button><a class="xb" id="su" href="/">Creator</a></div><pre id="spre" hidden></pre></div>`;

const SEARCH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

export function homePage(rows, { cat, q } = {}, cats = CATS) {
  const shown = rows.slice(0, LIMITS.page);
  const more = rows.length > LIMITS.page ? `<a class="by more" href="${browseUrl({ cat, q, before: rows[LIMITS.page - 1].created_at })}">Older components →</a>` : '';
  const filtered = !!(cat || q);
  const head = '<h2 class="xh">Explorer</h2>' +
    `<div class="srch">${SEARCH}<input id="q" type="search" maxlength="40" placeholder="Search components" aria-label="Search components" autocomplete="off" value="${esc(q || '')}" data-cat="${esc(cat || '')}"></div>` +
    `<div class="cats">${[['All', undefined], ...cats.map(c => [c, c])].map(([label, v]) => `<a class="cat${v === cat ? ' on' : ''}" href="${browseUrl({ cat: v, q })}">${esc(label)}</a>`).join('')}</div>`;
  const used = [...new Set(shown.map(c => c.lang || 'web'))];
  const langs = used.length > 1 ? `<div class="cats" id="langs">${[['', 'All languages'], ...LANGS.filter(l => used.includes(l.id)).map(l => [l.id, l.label])].map(([id, label], i) => `<button type="button" class="cat${i ? '' : ' on'}" data-lang="${esc(id)}">${esc(label)}</button>`).join('')}</div>` : '';
  const empty = filtered ? '<div class="empty">No components match.<br>Try another word or category.<br><a class="by" href="/">Clear filters</a></div>' : '<div class="empty">No components yet.<br><a class="by" href="/add-component">Be the first to add one</a></div>';
  return shell('Explorer', head + (shown.length
    ? langs + `<div class="xgrid" id="grid">${shown.map(xcard).join('')}</div><div class="empty" id="nomatch" hidden>No components match.<br>Try another word or category.</div>${more}`
    : empty) + SHEET, ['browse']);
}

export function profilePage(u, rows) {
  const n = rows.length, cats = new Set(rows.map(c => c.cat)).size;
  const head = `<div class="av">${esc(Array.from(u.name || u.username)[0])}</div><h1>${esc(u.name || u.username)}</h1><p class="hd">@${esc(u.username)}${u.role ? ' · ' + esc(u.role) : ''}</p>${u.bio ? `<p>${esc(u.bio)}</p><br>` : '<br>'}`;
  return shell(`@${u.username}`, panel(head, avg(rows), 'AVG INTENSITY', `${n} component${n === 1 ? '' : 's'}`, [stat(n, 'Components'), stat(cats, 'Categories'), stat(fmt(u.created_at), 'Joined')]) +
    `<div id="pf" data-user="${esc(u.username)}"></div>` + (n ? `<div class="grid">${rows.map(card).join('')}</div>` : '<div class="empty">Nothing added yet.</div>'), ['profile', 'browse']);
}

// The key box stays visible until the queue loads; admin.js then hides it and fills the dial, counts and tabs.
export const adminPage = () => shell('Admin', `<div class="adm">` +
  panel('<h1>Review queue</h1>', 0, 'PENDING', 'Enter your admin key', [stat('–', 'Pending', 'n-pending'), stat('–', 'Approved', 'n-approved'), stat('–', 'Rejected', 'n-rejected')], { capId: 'cnt', gwId: 'gw' }) +
  `<section class="panel left" id="keybox"><label><span>Admin key</span><input id="key" type="password" autocomplete="off"></label><button class="btn" id="load">Load queue</button></section>
<div class="pills" id="tabs" hidden><button class="pill on" data-s="pending">Pending <small id="t-pending">0</small></button><button class="pill" data-s="approved">Approved <small id="t-approved">0</small></button><button class="pill" data-s="rejected">Rejected <small id="t-rejected">0</small></button></div>
<p class="msg" id="msg" role="alert"></p><div class="grid" id="q"></div></div>`, ['admin']);

export const notFoundPage = msg => shell('Not found', `<div class="empty">${esc(msg)}</div>`);

export const addPage = (username = '', cats = CATS) => shell('Add a component', panel('<h1>Add a component</h1>', 40, 'INTENSITY', 'Drag the slider to set how loud it is', [stat(cats.length, 'Categories'), stat(LIMITS.perUser, 'Per person'), stat('CC0', 'Licence')], { gwId: 'gw' }) +
`<div class="panel left form"><div class="tok" id="authbox"><div id="who" hidden>Signed in as <b id="whon"></b> · <button class="lnkbtn" id="out" type="button">Sign out</button></div>
<div id="guest" hidden><b>Sign in to publish.</b> GitHub only confirms who you are. We never see your email or your repositories, and your username is your GitHub name.<a class="btn" id="signin" href="/auth/github?next=add" style="display:block;text-align:center;margin-top:10px">Sign in with GitHub</a></div></div>
<div class="row"><label><span>Username</span><input id="username" maxlength="24" placeholder="e.g. octocat" autocomplete="off" value="${esc(username)}"></label>
<label><span>Component name</span><input id="name" maxlength="${LIMITS.name}" placeholder="e.g. Pill toggle"></label></div>
<div class="row"><label><span>Category</span><select id="cat">${cats.map(c => `<option>${esc(c)}</option>`).join('')}<option value="+">+ Suggest a new category…</option></select></label>
<label><span>Intensity · <b id="vo">40</b></span><input id="v" type="range" min="0" max="100" value="40"></label></div>
<label id="newcatbox" hidden><span>New category (an admin must approve it)</span><input id="newcat" maxlength="24" placeholder="e.g. Scroll effects"></label>
<label><span>Language</span><select id="lang">${LANGS.map(l => `<option value="${l.id}">${esc(l.label)}</option>`).join('')}</select></label>
<div id="srcbox" hidden><h3 class="sh" id="srch">Your code</h3><p class="note">Add your source files (up to ${FILES.max}). They are saved and shown as text and are never run.</p><div id="srcfiles"></div><button type="button" class="btn" id="addfile">Add file</button><h3 class="sh">Live preview (HTML, CSS and JavaScript)</h3><p class="note">Plain code below that shows how your component looks in the gallery. Keep it matching your source above.</p></div>
<label><span>HTML</span><textarea id="html" maxlength="${LIMITS.html}" placeholder='<button class="btn">Hello</button>'></textarea></label>
<label><span>CSS</span><textarea id="css" maxlength="${LIMITS.css}" placeholder=".btn{padding:12px 20px;border-radius:12px}"></textarea></label>
<label><span>JavaScript (optional, for animation)</span><textarea id="js" maxlength="${LIMITS.js}" placeholder="document.querySelector('.btn').onclick = () => alert('hi')"></textarea></label>
<p class="note" id="jsmsg" hidden style="color:#b3261e"></p>
<p class="note">Scripts run in a locked sandbox: no network, no storage, no access to the page. A person reads every script before it goes public.</p>
<div class="row"><label><span>Short description (optional)</span><input id="descr" maxlength="${LIMITS.descr}" placeholder="What is it for?"></label><label><span>Tags (optional, comma separated)</span><input id="tags" maxlength="100" placeholder="toggle, switch"></label></div>
<label><span>Live preview</span></label><div class="live"><iframe id="pv" sandbox tabindex="-1" title="Live preview"></iframe></div>
<details><summary class="hd">About you (optional)</summary><br><div class="row"><label><span>Display name</span><input id="display" maxlength="${LIMITS.display}"></label><label><span>Role</span><input id="role" maxlength="${LIMITS.role}"></label></div><label><span>Bio</span><input id="bio" maxlength="${LIMITS.bio}"></label>
<label id="tokwrap"><span>Old account token (only if you posted before GitHub sign-in)</span><input id="token" maxlength="32" autocomplete="off"></label></details>
<details id="claimbox" hidden><summary class="hd">Link my old token account</summary><br><div class="row"><label><span>Old username</span><input id="cu" maxlength="24" autocomplete="off"></label><label><span>Old token</span><input id="ct" maxlength="32" autocomplete="off"></label></div><p class="msg" id="cmsg" role="alert"></p><button class="btn" id="cgo" type="button">Link it to this GitHub account</button></details><br>
<label class="chk"><span><input type="checkbox" id="license"> I confirm that I have all the rights to upload this component, and I release it under <b>CC0</b> (public domain). It will be published openly on GitHub after review.</span></label>
<p class="msg" id="msg" role="alert"></p>
<div class="tok ok" id="done" role="status" tabindex="-1" hidden><b>Submitted for review.</b> Thank you! A person will check it before it goes public. Follow its status under <b>Your submissions</b> on your profile.<span id="tokbox" hidden><br><br>This is your secret token. Save it somewhere safe: it is the only way to post as this username from another browser, and it is shown once.<code id="tokv"></code></span><a class="btn" id="goto" href="/" style="display:block;text-align:center;margin-top:12px">See my submissions →</a><button class="btn" id="again" type="button" style="display:block;width:100%;margin-top:8px">Add another component</button></div>
<button class="btn" id="go" style="width:100%;height:54px">Publish</button></div>`, ['add']);
