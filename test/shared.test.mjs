import test from 'node:test';
import assert from 'node:assert/strict';
import { okCss, cleanHtml, doc, esc, gauge, gaugeAngle } from '../public/assets/shared.js';

test('okCss accepts normal CSS', () => {
  for (const c of ['.a{color:red;padding:4px 8px}', '.a>b{margin:0}', '@media (max-width:300px){.a{color:blue}}', '@keyframes x{from{opacity:0}to{opacity:1}}',
    '.a{background:url(data:image/png;base64,AAAA)}', '.a{fill:url(#g)}', '/* note */.a{color:red}', '']) assert.equal(okCss(c), true, c);
});

test('okCss rejects dangerous CSS', () => {
  for (const c of ['@import "x.css";', '@font-face{src:url(http://x)}', '.a{background:url(http://x/y.png)}', ".a{background:url('//x')}", '.a{background:u\\72l(http://x)}',
    '.a{width:expression(alert(1))}', '.a{behavior:url(x.htc)}', '.a{-moz-binding:url(x)}', '</style><script>alert(1)</script>', '.a{background:image-set("x" 1x)}',
    '.a{background:url(javascript:alert(1))}', '@charset "x";', '.a{background:url( data:text/html,x)}']) assert.equal(okCss(c), false, c);
});

test('cleanHtml keeps safe markup', () => {
  assert.equal(cleanHtml('<button class="btn" disabled>Hi</button>'), '<button class="btn" disabled>Hi</button>');
  assert.equal(cleanHtml('<svg viewBox="0 0 8 8"><path d="M0 0L8 8" fill="url(#g)"/></svg>'), '<svg viewbox="0 0 8 8"><path d="M0 0L8 8" fill="url(#g)" /></svg>');
  assert.equal(cleanHtml('<img src="data:image/png;base64,AAAA" alt="x">'), '<img src="data:image/png;base64,AAAA" alt="x">');
});

test('cleanHtml neutralises XSS payloads', () => {
  const bad = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<svg onload=alert(1)>', '<a href="javascript:alert(1)">x</a>', '<a href="&#106;avascript:alert(1)">x</a>',
    '<iframe src="https://evil"></iframe>', '<div style="background:url(http://evil)">x</div>', '<div style="background:u&#114;l(http://evil)">x</div>', '<form action="https://evil"><button>x</button></form>',
    '<img src="https://evil/x.png">', '<object data="x"></object>', '<svg><use href="https://evil/x.svg#a"/></svg>', '<math><mi>x</mi></math>', '<link rel=stylesheet href=//evil>',
    '<meta http-equiv=refresh content="0;url=//evil">', '<base href="//evil">', '<img src=x onerror=alert(1)', '<<script>alert(1)//<</script>', '<IMG SRC=x OnError=alert(1)>',
    '<div onclick = "alert(1)">x</div>', '<svg><foreignObject><div onmouseover=alert(1)>x</div></foreignObject></svg>', '<input autofocus onfocus=alert(1)>',
  ];
  for (const b of bad) {
    const out = cleanHtml(b);
    assert.doesNotMatch(out, /<(script|iframe|object|form|link|meta|base|use|math)|<[^>]*\son\w+\s*=|<[^>]*javascript:|evil/i, `${b} -> ${out}`);
  }
});

test('cleanHtml escapes stray angle brackets', () => {
  assert.equal(cleanHtml('1 < 2 and <b>ok</b>'), '1 &lt; 2 and <b>ok</b>');
});

test('doc() never embeds unsafe CSS and always carries a CSP', () => {
  assert.match(doc('<p>x</p>', '.a{color:red}'), /Content-Security-Policy/);
  assert.doesNotMatch(doc('<p>x</p>', '@import "x";'), /@import/);
});

test('esc escapes quotes and brackets', () => assert.equal(esc('<a href="x">&'), '&lt;a href=&quot;x&quot;&gt;&amp;'));

test('gauge clamps values, escapes labels and sweeps the needle', () => {
  assert.equal(gaugeAngle(0), -128);
  assert.equal(gaugeAngle(100), 128);
  assert.ok(gaugeAngle(50) > gaugeAngle(20));
  assert.match(gauge(250, 'x'), /readout-value">100</);
  assert.match(gauge(-5, 'x'), /readout-value">0</);
  assert.match(gauge('abc', 'x'), /readout-value">0</);
  const g = gauge(40, 'a"><script>', '<b>LABEL</b>');
  assert.ok(!g.includes('<script>') && !g.includes('<b>LABEL'));
  assert.match(g, /id="gf-ascript"/);
});

test('cleanQuery trims, collapses whitespace, strips control characters and caps length', async () => {
  const { cleanQuery } = await import('../public/assets/shared.js');
  assert.equal(cleanQuery('  a \t\n b  '), 'a b');
  assert.equal(cleanQuery('x\u0000y'), 'x y');
  assert.equal(cleanQuery(null), '');
  assert.equal(cleanQuery('a'.repeat(100)).length, 40);
});

test('ringColor follows the app colour scale', async () => {
  const { ringColor } = await import('../public/assets/shared.js');
  assert.equal(ringColor(0), 'hsl(130 70% 45%)');
  assert.equal(ringColor(100), 'hsl(10 70% 45%)');
  assert.equal(ringColor('x'), 'hsl(130 70% 45%)');
});

test('build: the site home page is the app opened on Explorer', async () => {
  const { execFileSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  execFileSync('node', ['scripts/build-preview.mjs'], { cwd: new URL('..', import.meta.url), stdio: 'ignore' });
  const home = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(home, /loadSite\(\);setTab\('explore'\);/);
  assert.match(home, /href="app\/manifest\.webmanifest"/);
  assert.match(home, /\/api\/components\?limit=100/);
});

test('cleanHtml keeps canvas and SVG animation, but not animation of links or handlers', () => {
  assert.equal(cleanHtml('<canvas id="c" width="200" height="100"></canvas>'), '<canvas id="c" width="200" height="100"></canvas>');
  const ok = cleanHtml('<svg viewBox="0 0 8 8"><circle r="2"><animate attributeName="r" values="2;4;2" dur="1s" repeatCount="indefinite"/></circle><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2s"/></svg>');
  assert.match(ok, /<animate attributename="r" values="2;4;2" dur="1s" repeatcount="indefinite" \/>/);
  assert.match(ok, /<animatetransform attributename="transform" type="rotate"/);
  assert.doesNotMatch(cleanHtml('<svg><a><animate attributeName="href" to="javascript:alert(1)"/></a></svg>'), /attributename|javascript/);
  assert.doesNotMatch(cleanHtml('<svg><set attributeName="onclick" to="alert(1)"/></svg>'), /attributename|onclick/);
});
