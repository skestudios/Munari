import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app/munari.html', import.meta.url), 'utf8');
const head = app.slice(0, app.indexOf('</head>'));

test('the feed is re-placed with no event argument when the keyboard resizes the screen', () => {
  assert.doesNotMatch(app, /addEventListener\('resize',\s*place\)/);   // place(event) produced an invalid transform and showed the next component
  assert.match(app, /addEventListener\('resize',\(\)=>\{track\.style\.transition='none';place\(\)/);
  assert.match(app, /feed\.addEventListener\('scroll'/);               // focusing a field must not scroll the hidden feed
});

test('the header counter is hidden on Browse and Explorer, which has a search icon instead', () => {
  assert.match(head, /body\[data-tab=browse\] \.pill,body\[data-tab=explore\] \.pill\{display:none\}/);
  assert.match(head, /body\[data-tab=explore\] \.hsr\{display:flex\}/);
  assert.match(app, /id="hsr"/);
  assert.doesNotMatch(app, /<div class="h2">Explorer<\/div>/);
});

test('Explorer cards are big, interactive and carry no meter or tag line', () => {
  const fill = app.slice(app.indexOf('function vCard('), app.indexOf('function vNorm('));
  assert.doesNotMatch(fill, /class="ring|class="cl"/);
  assert.match(head, /#grid \.pv\{height:var\(--pvh,min\(54vh,360px\)\);pointer-events:auto/);
  assert.match(head, /#grid\{display:block;position:relative/);
});

test('app CSS lives in the stylesheet, never inside a script string', () => {
  const afterHead = app.slice(app.indexOf('</head>'));
  assert.doesNotMatch(afterHead, /\.hsr\{|\[data-perf=low\]/);
});

test('the performance profile reads RAM, cores and data saver, and has three tiers', () => {
  assert.match(app, /navigator\.deviceMemory|n\.deviceMemory/);
  assert.match(app, /hardwareConcurrency/);
  assert.match(app, /saveData/);
  for (const t of ['low', 'mid', 'high']) assert.match(app, new RegExp(`\\b${t}:\\{margin:\\d+,near:\\d`));
  for (const t of ['low', 'mid']) assert.match(head, new RegExp(`\\[data-perf=${t}\\]`));
});

test('tapping a component never counts as tapping a tab (body carries data-tab too)', () => {
  assert.match(app, /closest\('\.tab\[data-tab\]'\)/);
  assert.doesNotMatch(app, /closest\('\[data-tab\]'\)/);   // would match <body data-tab>, call setTab and scroll Explorer to the top
});

test('the bottom bar keeps its look in Low mode', () => {
  assert.doesNotMatch(head, /\[data-perf=low\] \.tab[,{ ]/);
});

test('Explorer is windowed: only the cards near the screen exist, previews start when scrolling pauses', () => {
  assert.match(app, /function vSync\(\)/);
  assert.match(app, /VX\.els\.delete\(pos\)/);                       // cards far from the screen are removed
  assert.match(app, /function vMount\(\)/);                           // previews start one or a few per frame, after scrolling pauses
  assert.doesNotMatch(app.slice(app.indexOf('function vCard('), app.indexOf('function renderExplore(')), /IntersectionObserver/);
  for (const t of ['low', 'mid', 'high']) assert.match(app, new RegExp(`\\b${t}:\\{margin:\\d+,near:\\d,vbuf:[\\d.]+,vlive:[\\d.]+,batch:\\d,idle:\\d+`));
});

test('Browse is windowed: slides are created near the current one and dropped when far', () => {
  assert.match(app, /function syncFeed\(\)/);
  assert.match(app, /SL\.delete\(k\)/);
  assert.doesNotMatch(app, /track\.innerHTML=C\.map/);               // never one slide per component
  assert.match(app, /function upd\(\)\{.*syncFeed\(\)/);
});

test('community components load in shards, the next one only when you get near the end or search', () => {
  assert.match(app, /async function loadMore\(all\)/);
  assert.match(app, /if\(i>=N-6\)loadMore\(\)/);
  assert.match(app, /if\(hi>=n-3\)loadMore\(\)/);
  assert.match(app, /loadMore\(true\)/);                              // search loads the rest
});

test('Open shows a separate component page (live component, actions, code, similar) instead of jumping to Browse', () => {
  assert.match(app, /if\(g\)openDet\(\+g\.dataset\.go\)/);
  assert.doesNotMatch(app, /i=\+g\.dataset\.go;setTab\('browse'\)/);
  const page = app.slice(app.indexOf('function renderDet('), app.indexOf('function closeDet('));
  for (const part of ['data-act="like"', 'data-act="dl"', 'data-act="report"', 'data-act="save"', 'id="dcode"', 'Similar components', 'data-ct=']) assert.ok(page.includes(part), part);
  assert.match(app, /function similarTo\(k\)/);
  assert.match(app, /addEventListener\('popstate'/);                     // the phone's back button returns from the page
});

test('previews behind the component page are stopped', () => {
  assert.match(app, /function mountNear\(\)\{if\(DET\.on\)return/);
  assert.match(app, /function vMount\(\)\{if\(DET\.on\)return/);
});

test('Copy works where the clipboard API is blocked, and similar components show previews', () => {
  assert.match(app, /async function copyText\(t\)/);
  assert.match(app, /document\.execCommand\('copy'\)/);
  assert.match(app, /\$\('#dcopy'\)\.onclick=async\(\)=>\{[^]*?await copyText\(pt\.t\)/);
  const page = app.slice(app.indexOf('function renderDet('), app.indexOf('function closeDet('));
  assert.match(page, /class="dsec sim"/);
  assert.match(page, /<div class="card" data-k="\$\{j\}">/);
  assert.match(app, /function detLazy\(\)/);
});

test('the code on the component page has one tab per kind of code', () => {
  assert.match(app, /function codeParts\(c\)/);
  assert.match(app, /add\('HTML',c\.html\);add\('CSS',c\.css\);add\('JS',c\.js\)/);   // web components: HTML, CSS and JS
  assert.match(app, /c\.files\.forEach\(f=>add\(f\.name,f\.code\)\)/);             // other languages: one tab per source file
  assert.match(app, /data-ct=/);
  assert.match(app, /parts\[DET\.ct\]/);                                          // Copy copies the tab that is shown
});
