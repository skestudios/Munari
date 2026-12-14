// Builds the zero-install previews:
//   preview/app.html  the mobile-style app (copy of app/munari.html)
//   preview/web.html  the real Worker code running in the browser on an in-memory store
//   public/app/index.html  the same app, served by the Worker at /app/ (installable web app)
//   public/index.html       the same app opened on the Explorer tab: the website's home page
// Run with `npm run preview`. Output is deterministic (no timestamps) so CI can diff it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const strip = s => s.replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
// Inline script safety: `</script` would end the tag, and `<!--` followed by `<script` makes browsers ignore the real end tag.
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

const shared = strip(read('public/assets/shared.js'));
const server = [shared, strip(read('src/util.js')), strip(read('src/memstore.js')), strip(read('src/pages.js')), strip(read('src/auth.js')), strip(read('src/app.js'))].join('\n');
const CLIENT = {
  add: `(()=>{${shared}\n${strip(read('public/assets/add.js'))}})();`,
  profile: `(async()=>{${shared}\n${strip(read('public/assets/profile.js'))}})();`,
  admin: `(()=>{${shared}\n${strip(read('public/assets/admin.js'))}})();`,
  browse: `(()=>{${shared}\n${strip(read('public/assets/browse.js'))}})();`,
};

const demo = [
  ['Pill toggle', 'Controls', 35, '<div class="t"><i></i></div>', '.t{width:64px;height:34px;border-radius:17px;background:#3d7ff5;padding:4px}.t i{display:block;width:26px;height:26px;border-radius:50%;background:#fff;margin-left:30px}'],
  ['Soft button', 'Buttons', 55, '<button class="b">Continue</button>', '.b{border:0;border-radius:22px;padding:12px 26px;font:700 15px Arial;color:#fff;background:linear-gradient(#5492ff,#2b68d9);box-shadow:0 3px 0 #1b52b8}'],
  ['Status chip', 'Feedback', 20, '<span class="c">● Online</span>', '.c{padding:6px 14px;border-radius:14px;background:#e6f7ec;color:#1b7a3d;font:600 13px Arial}'],
];

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Munari · web preview</title>
<meta name="description" content="Browser preview of the Munari web app: a gallery of small UI components with profiles and an add-component form. Runs the real Worker code against an in-memory store saved in localStorage.">
<style>:root{--bg:#f4f6f9;--fg:#1c2b30;--bar:#fff}@media(prefers-color-scheme:dark){:root{--bg:#10151a;--fg:#e6edf3;--bar:#1b222a}}
html,body{height:100%;margin:0}body{display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:13px system-ui,sans-serif;padding-top:env(safe-area-inset-top,0)}
.bar{display:flex;gap:8px;align-items:center;padding:8px 12px;background:var(--bar);border-bottom:1px solid #8884}.bar code{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
button{font:inherit;border:1px solid #8886;border-radius:8px;background:none;color:inherit;padding:4px 10px}iframe{flex:1;border:0;width:100%;background:#f4f6f9;padding-bottom:env(safe-area-inset-bottom,0)}</style></head><body>
<div class="bar"><button id="home">Home</button><code id="u">/</code><button id="admin" title="Key: preview-admin-key-1234">Admin</button><button id="reset" title="Clear demo data">Reset</button></div>
<iframe id="f" title="Munari web preview"></iframe>
<script>
${safe(server)}
const CLIENT=${safe(JSON.stringify(CLIENT))};
const DEMO=${JSON.stringify(demo)};
const ENV={ADMIN_KEY:'preview-admin-key-1234'};
const BASE='https://munari.preview',KEY='munari.preview.v1';
let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY))}catch{}
const store=memStore(saved||{users:{},comps:[],rates:{}},s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}});
const frame=document.getElementById('f'),bar=document.getElementById('u');
async function seed(){
  if(store.state.comps.length)return;
  const now=Date.now();
  for(const[i,d]of DEMO.entries()){
    const c={id:'c'+String(i+1).padStart(12,'0'),username:'demo',name:d[0],cat:d[1],v:d[2],html:cleanHtml(d[3]),css:d[4],created_at:now-i*1000,status:'approved',reviewed_at:now,descr:'',tags:''};
    if(i===0)await store.createUser({username:'demo',name:'Demo User',role:'Designer',bio:'Sample data created by the preview.',token_hash:'x',created_at:now},c);
    else await store.addComponent(c,{name:'',role:'',bio:''},200);
  }
  // A few awaiting review, so the admin page has something to show.
  for(const[i,d]of DEMO.entries()){
    const c={id:'c'+String(i+11).padStart(12,'0'),username:'octocat',name:d[0],cat:d[1],v:d[2],html:cleanHtml(d[3]),css:d[4],created_at:now-5000-i*1000,status:'pending',reviewed_at:0,descr:'',tags:''};
    if(i===0)await store.createUser({username:'octocat',name:'',role:'',bio:'',token_hash:'x',created_at:now},c);
    else await store.addComponent(c,{name:'',role:'',bio:''},200,10);
  }
}
function render(html){
  html=html.replace(/<script type="module" src="\\/assets\\/(add|profile|admin|browse)\\.js"><\\/script>/g,(_,n)=>'<script>'+CLIENT[n].replace(/<\\/script/gi,'<\\\\/script').replace(new RegExp('<!'+'--','g'),'<\\\\!--')+'<\\/script>');
  html=html.replace('<main>','<main><div class="demo">Demo · sample data only</div>');
  html=html.replace('<head>','<head><script>window.fetch=(u,o)=>parent.__pf(u,o);window.__go=u=>parent.__nav(u)<\\/script>');
  frame.srcdoc=html;
}
async function nav(path){
  bar.textContent=path;
  render(await(await handle(new Request(BASE+path,{headers:{'cf-connecting-ip':'preview'}}),store,Date.now(),ENV)).text());
}
window.__nav=nav;
window.__pf=(u,o={})=>handle(new Request(BASE+u,{...o,headers:{...(o.headers||{}),'cf-connecting-ip':'preview'}}),store,Date.now(),ENV);
frame.addEventListener('load',()=>{
  frame.contentDocument.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('a'),h=a&&a.getAttribute('href');
    if(h&&h[0]==='/'){e.preventDefault();nav(h)}
  });
});
document.getElementById('home').onclick=()=>nav('/');
document.getElementById('admin').onclick=()=>nav('/admin');
document.getElementById('reset').onclick=()=>{try{localStorage.removeItem(KEY)}catch{}location.reload()};
seed().then(()=>nav('/'));
<\/script></body></html>
`;

mkdirSync(new URL('../preview/', import.meta.url), { recursive: true });
writeFileSync(new URL('../preview/web.html', import.meta.url), page);
writeFileSync(new URL('../preview/app.html', import.meta.url), read('app/munari.html'));
// The Worker serves public/ as static files, so /app/ is just a copy of the app (manifest, sw.js and icons sit beside it).
mkdirSync(new URL('../public/app/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/app/index.html', import.meta.url), read('app/munari.html'));
// The website's home page IS the app, opened on the Explorer tab. Served as a static asset at "/", so it has no page CSP,
// the same as /app/. Its manifest and icons live under /app/, and the offline cache stays with /app/.
const site = read('app/munari.html')
  .replace('href="manifest.webmanifest"', 'href="app/manifest.webmanifest"')
  .replace('href="apple-touch-icon.png"', 'href="app/apple-touch-icon.png"')
  .replace('loadRemote();loadSite();', "loadRemote();loadSite();setTab('explore');");
if (!site.includes("setTab('explore')")) throw new Error('site start tab not applied');
writeFileSync(new URL('../public/index.html', import.meta.url), site);
console.log('preview/web.html, preview/app.html, public/app/index.html and public/index.html written');
