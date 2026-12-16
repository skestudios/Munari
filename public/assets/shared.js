// Shared by the Worker, the browser (public/assets/*.js) and the tests.
// Plain ES module, no dependencies, no DOM access.

export const CATS = ['Buttons', 'Controls', 'Forms', 'Input', 'Navigation', 'Feedback', 'Selection', 'Toggles', 'Checkboxes', 'Radio buttons', 'Sliders', 'Dropdowns', 'Search', 'Date pickers', 'Color pickers', 'File upload', 'OTP inputs', 'Ratings', 'Steppers', 'Segmented controls', 'Cards', 'Lists', 'Tables', 'Grids', 'Accordions', 'Carousels', 'Timelines', 'Avatars', 'Badges', 'Chips', 'Stats', 'Charts', 'Calendars', 'Galleries', 'Headers', 'Footers', 'Sidebars', 'Navbars', 'Tab bars', 'Tabs', 'Breadcrumbs', 'Pagination', 'Menus', 'Modals', 'Drawers', 'Popovers', 'Tooltips', 'Toasts', 'Alerts', 'Banners', 'Loaders', 'Skeletons', 'Progress', 'Empty states', 'Login', 'Pricing', 'Hero sections', 'Profiles', 'Chat', 'Notifications', 'Media players', 'Text effects', 'Backgrounds', 'Cursors', 'Animations', 'Glassmorphism', 'Neumorphism', 'Other'];
// A suggested category: a letter, then letters, numbers, spaces or hyphens (safe as a folder name in the export).
export const isCatName = s => typeof s === 'string' && /^[A-Za-z][A-Za-z0-9 -]{1,23}$/.test(s) && !/^(all|constructor|prototype)$/i.test(s);
export const USER_RE = /^[a-z0-9_-]{3,24}$/;
export const RESERVED = new Set(['admin', 'administrator', 'api', 'assets', 'auth', 'add-component', 'help', 'moderator', 'munari', 'null', 'official', 'profile', 'root', 'staff', 'support', 'system', 'undefined', 'user', 'users', 'www']);
export const LIMITS = { html: 6000, css: 6000, js: 6000, name: 40, display: 30, role: 40, bio: 120, perUser: 200, pending: 10, body: 100000, page: 36, api: 100, descr: 140, tags: 5, tag: 20, reason: 200, queue: 50, export: 500 };

// Search text from the URL: control characters removed, spaces collapsed, at most 40 characters.
export const cleanQuery = x => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);

// Tags: lowercase words, deduplicated, at most LIMITS.tags. Returns a comma-joined string.
export function cleanTags(x) {
  const list = Array.isArray(x) ? x : String(x ?? '').split(',');
  const out = [];
  for (const t of list) {
    const w = String(t).toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, LIMITS.tag);
    if (w && !out.includes(w)) out.push(w);
    if (out.length >= LIMITS.tags) break;
  }
  return out.join(',');
}

// Same colour scale as the app's intensity ring: green (calm) to red (loud).
export const ringColor = v => `hsl(${Math.round(130 - (Number(v) || 0) * 1.2)} 70% 45%)`;
export const word = v => (v < 30 ? 'Calm' : v < 55 ? 'Mild' : v < 75 ? 'Bold' : 'Loud');
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- CSS ----------
// Allow-list approach: only a few at-rules, no escapes, no remote or odd URLs.
export function okCss(css) {
  const c = String(css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  if (/[\\<]/.test(c)) return false;
  if (/@(?!(media|supports|keyframes|-webkit-keyframes)\b)/i.test(c)) return false;
  if (/expression\s*\(|javascript:|vbscript:|behavior\s*:|-moz-binding|image-set\s*\(|element\s*\(|cross-fade\s*\(|\bsrc\s*\(/i.test(c)) return false;
  if (/url\s*\(\s*['"]?(?!data:image\/|#)/i.test(c)) return false;
  return true;
}

// ---------- Languages and source files ----------
// A component is always a safe HTML/CSS(/JS) preview. For other languages the source is stored beside it as text:
// it is never run, never rendered as HTML, and only shown with textContent or written into a zip.
export const LANGS = [
  { id: 'web', label: 'HTML / CSS / JS', exts: [] },
  { id: 'react', label: 'React', exts: ['jsx', 'tsx', 'js', 'ts', 'css'] },
  { id: 'vue', label: 'Vue', exts: ['vue', 'js', 'ts', 'css'] },
  { id: 'svelte', label: 'Svelte', exts: ['svelte', 'js', 'ts', 'css'] },
  { id: 'angular', label: 'Angular', exts: ['ts', 'html', 'css', 'scss'] },
  { id: 'tailwind', label: 'Tailwind', exts: ['html', 'css', 'js'] },
  { id: 'webcomponent', label: 'Web Component', exts: ['js', 'ts', 'html', 'css'] },
  { id: 'swift', label: 'Swift / SwiftUI', exts: ['swift'] },
  { id: 'kotlin', label: 'Kotlin / Compose', exts: ['kt'] },
  { id: 'flutter', label: 'Flutter / Dart', exts: ['dart'] },
  { id: 'xml', label: 'Android XML', exts: ['xml'] },
  { id: 'python', label: 'Python', exts: ['py'] },
  { id: 'csharp', label: 'Unity / C#', exts: ['cs'] },
  { id: 'other', label: 'Other', exts: ['txt', 'md', 'json'] },
];
export const LANG_IDS = LANGS.map(l => l.id);
export const langLabel = id => (LANGS.find(l => l.id === id) || LANGS[0]).label;
export const FILES = { max: 6, code: 8000, total: 24000 };
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
// Returns the cleaned list, [] for the plain web language, or null when anything is wrong.
export function cleanFiles(lang, files) {
  if (!LANG_IDS.includes(lang)) return null;
  const list = Array.isArray(files) ? files : (files == null || files === '' ? [] : null);
  if (list === null) return null;
  if (lang === 'web') return list.length ? null : [];
  const exts = LANGS.find(l => l.id === lang).exts;
  if (list.length < 1 || list.length > FILES.max) return null;
  const seen = new Set(); const out = []; let total = 0;
  for (const f of list) {
    if (!f || typeof f !== 'object' || typeof f.name !== 'string' || typeof f.code !== 'string') return null;
    const name = f.name.trim(), code = f.code.replace(/\r\n?/g, '\n');
    if (!FILE_NAME.test(name) || name.includes('..') || name.endsWith('.')) return null;
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    if (!exts.includes(ext)) return null;
    if (seen.has(name.toLowerCase())) return null;
    seen.add(name.toLowerCase());
    if (!code.trim() || code.length > FILES.code || code.includes('\0')) return null;
    total += code.length;
    out.push({ name, code });
  }
  return total > FILES.total ? null : out;
}
export function parseFiles(s) {
  if (Array.isArray(s)) return s;
  try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

// ---------- JavaScript ----------
// Scripts only ever run inside <iframe sandbox="allow-scripts"> (no same-origin) under a CSP with no network,
// so this list is a quality gate and a first filter for the reviewer, not the security boundary.
const JS_RULES = [
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|Worker|SharedWorker|ServiceWorker)\b/, 'network access (fetch, XMLHttpRequest, WebSocket, workers)'],
  [/\b(localStorage|sessionStorage|indexedDB|caches|cookie)\b/, 'storage or cookies'],
  [/\b(eval|Function|Proxy|Reflect)\b|\bset(Timeout|Interval)\s*\(\s*['"`]/, 'eval, Function or code in a string'],
  [/\b(location|history)\s*[.=\[]|\bnavigator\s*(?!\.\s*vibrate\b)[.=\[]|\b(window|self|globalThis|document|top|parent|frames|opener)\s*\.\s*(location|top|parent|opener|frames|open|write|writeln|name|navigator|history)\b|(?<![.\w])open\s*\(|\bpostMessage\b|\bsrcdoc\b/, 'navigation, popups or messaging with the page'],
  [/\b(window|self|globalThis|document|top|parent)\s*\[|(\.|\[\s*['"`])\s*constructor\b|__proto__|__defineGetter__|__defineSetter__|\bcreateContextualFragment\b|\bdocument\s*\.\s*write/, 'a way to reach hidden browser features'],
  [/\[\s*['"`]\s*(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|Worker|SharedWorker|ServiceWorker|localStorage|sessionStorage|indexedDB|caches|cookie|eval|Function|constructor|location|open|top|parent|opener|frames|history|navigator|postMessage|srcdoc)\s*['"`]\s*\]/, 'a way to reach hidden browser features', true],
  [/\bimport\s*[(\s{*'"]|\bexport\s/, 'import or export'],
  [/<\/script|<!\-\-/i, 'a closing script tag or an HTML comment opener'],
];
// First reason a script is refused, or '' when it is fine. Strings are blanked first so words inside text do not count.
export function jsProblem(js) {
  const j = String(js ?? '');
  if (j.length > LIMITS.js) return 'longer than ' + LIMITS.js + ' characters';
  const nc = j.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
  const bare = nc.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''");
  for (const [re, why, raw] of JS_RULES) if (re.test(raw || why.startsWith('a closing script') ? nc : bare)) return why;
  if (/\\/.test(bare)) return 'escape sequences outside of text';
  return '';
}
export const okJs = js => jsProblem(js) === '';

// ---------- HTML ----------
const HTML_TAGS = new Set('a abbr article aside b blockquote br button canvas caption code details div em fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img input kbd label legend li main mark meter nav ol optgroup option output p pre progress q s section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr u ul'.split(' '));
const SVG_TAGS = new Set('svg g path circle ellipse rect line polyline polygon defs lineargradient radialgradient stop clippath mask pattern text tspan title desc animate animatetransform animatemotion set'.split(' '));
const VOID = new Set(['br', 'hr', 'img', 'input']);
const ATTRS = new Set('class id title role lang dir tabindex alt type value placeholder name for checked disabled selected readonly min max step rows cols colspan rowspan width height open label datetime low high optimum'.split(' '));
const SVG_ATTRS = new Set('viewbox fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset d cx cy r rx ry x y x1 x2 y1 y2 points transform opacity fill-opacity stroke-opacity fill-rule clip-rule offset stop-color stop-opacity gradientunits gradienttransform preserveaspectratio xmlns clip-path mask id attributename values from to by dur begin end repeatcount repeatdur keytimes keysplines keypoints calcmode additive accumulate restart path rotate text-anchor font-size font-family font-weight letter-spacing dominant-baseline patternunits patterntransform vector-effect'.split(' '));
const ANIM_TARGETS = /^(r|rx|ry|cx|cy|x|y|x1|x2|y1|y2|width|height|opacity|fill|stroke|stroke-width|stroke-dasharray|stroke-dashoffset|fill-opacity|stroke-opacity|transform|d|points|offset|stop-color|stop-opacity|visibility|display|font-size|letter-spacing|stdDeviation)$/i;
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|frameset|applet|math|foreignobject)\b[\s\S]*?<\/\1\s*>/gi;
const TAG_RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const ATTR_RE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const text = t => t.replace(/&(?!#?[a-zA-Z0-9]+;)/g, '&amp;').replace(/</g, '&lt;');

function cleanAttrs(raw) {
  let out = '';
  for (const m of raw.matchAll(ATTR_RE)) {
    const k = m[1].toLowerCase();
    const v = m[2] ?? m[3] ?? m[4] ?? '';
    let ok = ATTRS.has(k) || SVG_ATTRS.has(k) || /^(aria|data)-[a-z0-9_-]+$/.test(k);
    if (k.startsWith('on')) ok = false;
    else if (k === 'href') ok = /^#[\w-]*$/.test(v);
    else if (k === 'src') ok = /^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i.test(v);
    else if (k === 'attributename') ok = ANIM_TARGETS.test(v.trim());
    else if (k === 'style') ok = !v.includes('&') && okCss(v);
    else if (SVG_ATTRS.has(k) && !ATTRS.has(k)) ok = okCss(v);
    if (!ok) continue;
    out += m[2] === undefined && m[3] === undefined && m[4] === undefined ? ` ${k}` : ` ${k}="${v.replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`;
  }
  return out;
}

// Rebuilds the markup from an allow-list. Anything unknown is dropped or escaped.
export function cleanHtml(input) {
  const s = String(input ?? '').slice(0, LIMITS.html).replace(DROP_WITH_CONTENT, '');
  let out = '', last = 0, m;
  TAG_RE.lastIndex = 0;
  while ((m = TAG_RE.exec(s))) {
    out += text(s.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[0].startsWith('<!--')) continue;
    const closing = m[1] === '/', name = m[2].toLowerCase();
    if (!HTML_TAGS.has(name) && !SVG_TAGS.has(name)) continue;
    if (closing) { if (!VOID.has(name)) out += `</${name}>`; continue; }
    out += `<${name}${cleanAttrs(m[3])}${/\/\s*$/.test(m[3]) && !HTML_TAGS.has(name) ? ' /' : ''}>`;
  }
  return (out + text(s.slice(last))).trim();
}

// The document shown inside <iframe sandbox>. The CSP is the real protection.
// Pass `j` only for an iframe that has sandbox="allow-scripts" (see sandboxFor). Without it no script is added or allowed.
// The page's CSP only lets inline scripts run with this page's per-response nonce, and a srcdoc frame inherits that policy.
// The server puts the nonce in <meta name="csp-nonce"> (as a placeholder it fills in per response), so previews built in the browser pick it up here.
const pageNonce = () => { try { return document.querySelector('meta[name="csp-nonce"]').content || ''; } catch { return ''; } };
export function doc(h, c, j, nonce = pageNonce()) {
  const css = okCss(c) ? String(c || '') : '';
  const js = j && okJs(j) ? String(j) : '';
  return '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; ' + (js ? 'script-src \'unsafe-inline\'; ' : '') + 'img-src data:; base-uri \'none\'; form-action \'none\'">' +
    '<style>*{box-sizing:border-box}html,body{margin:0;height:100%}body{display:flex;grid-template-columns:minmax(0,1fr);align-items:center;justify-content:center;padding:16px;font-family:Arial,sans-serif}' + css + '</style>' + (h || '') + (js ? '<script' + (nonce ? ' nonce="' + nonce + '"' : '') + '>' + js + '</script>' : '');
}
// The sandbox attribute value for a component: scripts allowed only when it has a valid script, never same-origin.
export const sandboxFor = c => (c && c.js && okJs(c.js) ? 'allow-scripts' : '');

// ---------- Gauge ----------
// The app's skeuomorphic dial, as markup. Used by the Worker pages and by browser scripts that redraw it
// (add form slider, admin counts). `id` must be unique per gauge on a page (it names an SVG filter).
// Needle angle: v (0-100) is stretched over the dial's uneven scale, same as app/munari.html.
const GL = [0, 50, 100, 200, 300, 400, 500], GA = [-128, -87, -39, 0, 39, 87, 128];
export function gaugeAngle(v) {
  const d = Math.max(0, Math.min(100, +v || 0)) * 5;
  let j = 1;
  while (j < 6 && d > GL[j]) j++;
  return GA[j - 1] + (GA[j] - GA[j - 1]) * (d - GL[j - 1]) / (GL[j] - GL[j - 1]);
}
export function gauge(value, id = 'g', label = 'INTENSITY', unit = '%') {
  const v = Math.max(0, Math.min(100, Math.round(+value || 0))), a = gaugeAngle(v), f = (a + 129) / 258, c = '#b4d94a';
  let ticks = '';
  for (let n = 0; n <= 50; n++) {
    const d = (-129 + n * 5.16) * Math.PI / 180, s = Math.sin(d), o = -Math.cos(d), major = n % 10 === 0, r2 = major ? 78 : 82;
    ticks += `<line x1="${(118 + 85 * s).toFixed(2)}" y1="${(118 + 85 * o).toFixed(2)}" x2="${(118 + r2 * s).toFixed(2)}" y2="${(118 + r2 * o).toFixed(2)}" stroke="${n / 50 <= f + 1e-9 ? c : '#cdd3dc'}" stroke-width="${major ? 2 : 1.2}" stroke-linecap="round"/>`;
  }
  const nums = [['0', 54, 168], ['10', 41, 114], ['20', 72, 62], ['40', 118, 45], ['60', 164, 62], ['80', 194, 114], ['100', 182, 168]].map(([t, x, y]) => `<text x="${x}" y="${y}">${t}</text>`).join('');
  const safeId = String(id).replace(/[^\w-]/g, '');
  return `<div class="gauge-housing" style="--c:${c}"><div class="gauge-bezel"><div class="gauge-face"><svg class="gauge-svg" viewBox="0 0 236 236" aria-hidden="true"><defs><filter id="gf-${safeId}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="118" cy="118" r="102" fill="none" stroke="#dde2e9" stroke-width="1"/><path d="M 43 179 A 94 94 0 1 1 193 179" fill="none" stroke="#e1e5eb" stroke-width="6" stroke-linecap="round"/><path d="M 43 179 A 94 94 0 1 1 193 179" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" filter="url(#gf-${safeId})" stroke-dasharray="428" stroke-dashoffset="${(428 * (1 - f)).toFixed(1)}"/><g>${ticks}</g><g font-family="ui-monospace, Menlo, Consolas, monospace" font-size="9" fill="#8a919c" text-anchor="middle">${nums}</g></svg><div class="needle-assembly" style="transform:rotate(${a.toFixed(1)}deg)"><div class="needle-blade"></div></div><div class="needle-cap"></div><div class="gauge-readout"><div class="readout-mode">${esc(label)}</div><div><span class="readout-value">${v}</span><span class="readout-unit">${esc(unit)}</span></div></div><div class="gauge-glass"></div></div></div></div>`;
}

// ---------- Account sync ----------
// What a signed-in person may store on the server: liked and saved ids plus a small profile. Nothing else is kept.
export const SYNC = { ids: 2000, bytes: 120000 };
const SYNC_ID = /^[a-z][a-z0-9]{0,23}$/;
const GH_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
export function cleanSync(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const ids = a => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && SYNC_ID.test(x)))].slice(0, SYNC.ids) : []);
  const t = (x, n) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '');
  const m = d.me && typeof d.me === 'object' && !Array.isArray(d.me) ? d.me : {};
  const web = t(m.web, 80);
  return {
    liked: ids(d.liked), saved: ids(d.saved),
    me: {
      name: t(m.name, 20), role: t(m.role, 40), bio: t(m.bio, 120), loc: t(m.loc, 30),
      gh: GH_RE.test(t(m.gh, 39)) ? t(m.gh, 39) : '',
      web: /[\s<>"'`\\]/.test(web) || /^(javascript|data|vbscript):/i.test(web) ? '' : web,
      hint: m.hint !== false, calm: m.calm === true,
    },
  };
}
