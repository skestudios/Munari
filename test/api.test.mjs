import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, RATE } from '../src/app.js';
import { memStore } from '../src/memstore.js';

const ORIGIN = 'https://munari.test';
const LEGACY = { ALLOW_ANONYMOUS: '1' };
const call = (store, path, { method = 'GET', body, token, headers = {}, ip = '1.1.1.1', now, env = LEGACY } = {}) =>
  handle(new Request(ORIGIN + path, {
    method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'cf-connecting-ip': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers },
  }), store, now, env);
const approveAll = s => { for (const c of s.state.comps) { c.status = 'approved'; c.reviewed_at = 1; } };
const comp = (o = {}) => ({ license: true, username: 'alice', name: 'Pill toggle', cat: 'Controls', v: 50, html: '<button>Hi</button>', css: '.a{color:red}', ...o });

test('first post claims the username and returns a token', async () => {
  const s = memStore();
  const r = await call(s, '/api/components', { method: 'POST', body: comp() });
  assert.equal(r.status, 201);
  const d = await r.json();
  assert.match(d.token, /^[a-f0-9]{32}$/);
  assert.equal(d.url, '/profile/user/alice');
  approveAll(s);
  assert.equal((await (await call(s, '/api/components?user=alice')).json()).length, 1);
});

test('later posts need the token', async () => {
  const s = memStore();
  const { token } = await (await call(s, '/api/components', { method: 'POST', body: comp() })).json();
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp() })).status, 403);
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp(), token: 'a'.repeat(32) })).status, 403);
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ name: 'Second one', html: '<i>2</i>' }), token })).status, 201);
});

test('validation', async () => {
  const s = memStore();
  const post = body => call(s, '/api/components', { method: 'POST', body });
  assert.equal((await post(comp({ username: 'ab' }))).status, 400);
  assert.equal((await post(comp({ username: 'admin' }))).status, 400);
  assert.equal((await post(comp({ name: 'x' }))).status, 400);
  assert.equal((await post(comp({ html: '' }))).status, 400);
  assert.equal((await post(comp({ html: '<script>1</script>' }))).status, 400);
  assert.equal((await post(comp({ css: '@import "x";' }))).status, 400);
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post('[]')).status, 400);
  assert.equal((await post(comp({ name: 123, html: {} }))).status, 400);
  assert.equal((await post('x'.repeat(120000))).status, 413);
});

test('stored HTML is sanitised', async () => {
  const s = memStore();
  await call(s, '/api/components', { method: 'POST', body: comp({ html: '<img src=x onerror=alert(1)><b>ok</b>' }) });
  approveAll(s);
  const [row] = await (await call(s, '/api/components')).json();
  assert.doesNotMatch(row.html, /onerror|src=x/);
  assert.match(row.html, /<b>ok<\/b>/);
});

test('CSRF-style and content-type guards', async () => {
  const s = memStore();
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp(), headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp(), headers: { 'content-type': 'text/plain' } })).status, 415);
});

test('rate limits', async () => {
  const s = memStore();
  for (let i = 0; i < RATE.newUserPerDay; i++) assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ username: 'user' + i }) })).status, 201);
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ username: 'extra' }) })).status, 429);
  const s2 = memStore();
  const { token } = await (await call(s2, '/api/components', { method: 'POST', body: comp() })).json();
  let last;
  for (let i = 0; i < RATE.postPerHour + 1; i++) last = await call(s2, '/api/components', { method: 'POST', body: comp(), token });
  assert.equal(last.status, 429);
});

test('component cap per user', async () => {
  const s = memStore();
  const { token } = await (await call(s, '/api/components', { method: 'POST', body: comp() })).json();
  for (let i = 1; i < 200; i++) s.state.comps.push({ id: 'c' + String(i).padStart(12, '0'), username: 'alice', name: 'n' + i, cat: 'Other', v: 1, html: 'x', css: '', created_at: i, status: 'approved' });
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ html: '<b>new</b>' }), token, ip: '2.2.2.2' })).status, 429);
});

test('delete needs the owner token', async () => {
  const s = memStore();
  const { token, id } = await (await call(s, '/api/components', { method: 'POST', body: comp() })).json();
  const other = await (await call(s, '/api/components', { method: 'POST', body: comp({ username: 'bob' }) })).json();
  assert.equal((await call(s, '/api/components/' + id, { method: 'DELETE' })).status, 403);
  assert.equal((await call(s, '/api/components/' + id, { method: 'DELETE', token: other.token })).status, 403);
  assert.equal((await call(s, '/api/components/nope', { method: 'DELETE', token })).status, 404);
  assert.equal((await call(s, '/api/components/' + id, { method: 'DELETE', token })).status, 200);
  assert.equal((await (await call(s, '/api/components?user=alice')).json()).length, 0);
});

test('GET feed: CORS, paging and bad input', async () => {
  const s = memStore();
  const r = await call(s, '/api/components?user=%3Cscript%3E&limit=-5&before=abc');
  assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual(await r.json(), []);
  assert.equal((await call(s, '/api/components', { method: 'OPTIONS' })).status, 204);
});

test('pages render, escape and carry security headers', async () => {
  const s = memStore();
  await call(s, '/api/components', { method: 'POST', body: comp({ display: '<b>Al</b>', name: '"><img src=x>' }) });
  const home = await call(s, '/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  const t = await home.text();
  assert.doesNotMatch(t, /"><img/);
  const prof = await (await call(s, '/profile/user/ALICE')).text();
  assert.doesNotMatch(prof, /<b>Al<\/b>/);
  assert.equal((await call(s, '/profile/user/nobody')).status, 404);
  assert.equal((await call(s, '/add-component')).status, 200);
  assert.equal((await call(s, '/nope')).status, 404);
  assert.equal((await call(s, '/api/nope')).status, 404);
  assert.equal((await call(s, '/', { method: 'POST', body: {} })).status, 405);
  assert.equal((await call(s, '/healthz')).status, 200);
});

test('server errors are generic', async () => {
  const s = memStore();
  s.list = async () => { throw new Error('secret db detail'); };
  const r = await call(s, '/');
  assert.equal(r.status, 500);
  assert.doesNotMatch(await r.text(), /secret/);
});

// ---------- approval queue ----------
const KEY = 'k'.repeat(32);
const adm = (s, path, { method = 'GET', body, key = KEY, now, ip = '9.9.9.9' } = {}) =>
  handle(new Request(ORIGIN + path, { method, body: body && JSON.stringify(body), headers: { 'cf-connecting-ip': ip, ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { authorization: 'Bearer ' + key } : {}) } }), s, now, { ADMIN_KEY: KEY });
const submit = (s, o = {}, extra = {}) => call(s, '/api/components', { method: 'POST', body: comp(o), ...extra });

test('new submissions are pending and hidden from the public', async () => {
  const s = memStore();
  const r = await submit(s);
  assert.equal(r.status, 201);
  const d = await r.json();
  assert.equal(d.status, 'pending');
  assert.equal((await (await call(s, '/api/components')).json()).length, 0);
  assert.equal((await (await call(s, '/api/components?user=alice')).json()).length, 0);
  assert.doesNotMatch(await (await call(s, '/')).text(), /Pill toggle/);
  // the owner sees it with their token
  const own = await (await call(s, '/api/components?user=alice', { token: d.token })).json();
  assert.equal(own.length, 1);
  assert.equal(own[0].status, 'pending');
  // a wrong token does not
  assert.equal((await (await call(s, '/api/components?user=alice', { token: 'a'.repeat(32) })).json()).length, 0);
});

test('licence consent is required', async () => {
  const s = memStore();
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ license: undefined }) })).status, 400);
  assert.equal((await call(s, '/api/components', { method: 'POST', body: comp({ license: 'yes' }) })).status, 400);
});

test('admin endpoints need the key', async () => {
  const s = memStore();
  for (const [p, m] of [['/api/admin/queue', 'GET'], ['/api/admin/export', 'GET'], ['/api/admin/review', 'POST']]) {
    assert.equal((await adm(s, p, { method: m, key: '' })).status, 403);
    assert.equal((await adm(s, p, { method: m, key: 'wrong'.repeat(5), ip: '8.8.8.' + m + p })).status, 403);
  }
  const noKeyConfigured = await handle(new Request(ORIGIN + '/api/admin/queue', { headers: { authorization: 'Bearer ' + KEY } }), s);
  assert.equal(noKeyConfigured.status, 403);
  assert.equal((await call(s, '/admin')).status, 200);
});

test('one wrong admin key locks that network for 10 minutes', async () => {
  const s = memStore(), T = 1_000_000, MIN = 60000;
  assert.equal((await adm(s, '/api/admin/queue', { key: '', now: T })).status, 403);            // no key: not counted
  assert.equal((await adm(s, '/api/admin/queue', { now: T })).status, 200);                    // still fine
  assert.equal((await adm(s, '/api/admin/queue', { key: 'x'.repeat(20), now: T })).status, 403); // one wrong try
  const locked = await adm(s, '/api/admin/queue', { now: T + MIN });                           // even the right key is refused
  assert.equal(locked.status, 429);
  assert.equal(locked.headers.get('retry-after'), '540');
  assert.equal((await adm(s, '/api/admin/queue', { now: T + 9 * MIN + 59000 })).status, 429);
  assert.equal((await adm(s, '/api/admin/queue', { ip: '7.7.7.7', now: T + MIN })).status, 200); // other networks unaffected
  assert.equal((await adm(s, '/api/admin/queue', { now: T + 10 * MIN })).status, 200);          // free again after 10 minutes
});

test('approve, reject and delete', async () => {
  const s = memStore();
  const a = await (await submit(s)).json();
  const b = await (await submit(s, { name: 'Second one', html: '<i>2</i>' }, { token: a.token })).json();
  const c = await (await submit(s, { name: 'Third one', html: '<u>3</u>' }, { token: a.token })).json();
  const q = await (await adm(s, '/api/admin/queue')).json();
  assert.equal(q.counts.pending, 3);
  assert.equal(q.items[0].id, a.id);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: a.id, action: 'approve' }, now: 5000 })).status, 200);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: b.id, action: 'reject', reason: 'Too similar' } })).status, 200);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: c.id, action: 'delete' } })).status, 200);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: 'c' + '0'.repeat(12), action: 'approve' } })).status, 404);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: a.id, action: 'nuke' } })).status, 400);
  assert.equal((await adm(s, '/api/admin/review', { method: 'POST', body: { id: 'bad', action: 'approve' } })).status, 400);
  const pub = await (await call(s, '/api/components')).json();
  assert.deepEqual(pub.map(x => x.id), [a.id]);
  const own = await (await call(s, '/api/components?user=alice', { token: a.token })).json();
  assert.equal(own.find(x => x.id === b.id).reason, 'Too similar');
  assert.match(await (await call(s, '/')).text(), /Pill toggle/);
});

test('pending cap and exact duplicates', async () => {
  const s = memStore();
  const { token } = await (await submit(s)).json();
  assert.equal((await submit(s, {}, { token, ip: '3.3.3.3' })).status, 409);
  let last;
  for (let i = 0; i < 12; i++) last = await submit(s, { name: 'Item number ' + i, html: `<b>${i}</b>` }, { token, ip: '4.4.' + i + '.1' });
  assert.equal(last.status, 429);
  assert.match((await last.json()).error, /awaiting review/);
});

test('export returns only approved items after the cursor', async () => {
  const s = memStore();
  const a = await (await submit(s)).json();
  const b = await (await submit(s, { name: 'Second one', html: '<i>2</i>' }, { token: a.token })).json();
  await submit(s, { name: 'Third one', html: '<u>3</u>' }, { token: a.token });
  await adm(s, '/api/admin/review', { method: 'POST', body: { id: a.id, action: 'approve' }, now: 1000 });
  await adm(s, '/api/admin/review', { method: 'POST', body: { id: b.id, action: 'approve' }, now: 2000 });
  const all = await (await adm(s, '/api/admin/export')).json();
  assert.deepEqual(all.map(x => x.id), [a.id, b.id]);
  const rest = await (await adm(s, `/api/admin/export?after_at=1000&after_id=${a.id}`)).json();
  assert.deepEqual(rest.map(x => x.id), [b.id]);
});

test('tags and description are cleaned', async () => {
  const s = memStore();
  await submit(s, { descr: 'A toggle', tags: ['Switch', 'ON off', 'switch', '<x>', 'a', 'b', 'c', 'd'] });
  const [row] = await (await adm(s, '/api/admin/queue')).json().then(q => q.items);
  assert.equal(row.descr, 'A toggle');
  assert.equal(row.tags, 'switch,on-off,x,a,b');
});

test('admin queue tabs list pending, approved and rejected separately', async () => {
  const s = memStore();
  const a = await (await submit(s)).json();
  const b = await (await submit(s, { name: 'Second one', html: '<i>2</i>' }, { token: a.token })).json();
  await adm(s, '/api/admin/review', { method: 'POST', body: { id: a.id, action: 'approve' }, now: 5000 });
  await adm(s, '/api/admin/review', { method: 'POST', body: { id: b.id, action: 'reject', reason: 'Nope' }, now: 6000 });
  const ids = async st => (await (await adm(s, '/api/admin/queue' + (st ? '?status=' + st : ''))).json()).items.map(x => x.id);
  assert.deepEqual(await ids(), []);
  assert.deepEqual(await ids('pending'), []);
  assert.deepEqual(await ids('approved'), [a.id]);
  assert.deepEqual(await ids('rejected'), [b.id]);
  assert.deepEqual(await ids('bogus'), []);
  const d = await (await adm(s, '/api/admin/queue?status=rejected')).json();
  assert.deepEqual(d.counts, { pending: 0, approved: 1, rejected: 1 });
  assert.equal(d.items[0].reason, 'Nope');
});

test('pages share the dial layout', async () => {
  const s = memStore();
  for (const p of ['/add-component', '/admin']) {
    const t = await (await call(s, p)).text();
    assert.match(t, /class="panel/);
    assert.match(t, /gauge-housing/);
  }
});

test('browse: category filter, search, code block and bad input', async () => {
  const s = memStore();
  const post = (username, body) => call(s, '/api/components', { method: 'POST', body: comp({ username, ...body }), ip: username });
  await post('alice', { name: 'Pill toggle', cat: 'Controls', html: '<i>1</i>', tags: ['switch'] });
  await post('bob', { name: 'Big button', cat: 'Buttons', html: '<b>2</b>', css: '.x{color:red}', descr: '100% rounded' });
  await post('cara', { name: 'Search box', cat: 'Input', html: '<u>3</u>' });
  approveAll(s);

  const names = async path => (await (await call(s, path)).json()).map(c => c.name).sort();
  assert.deepEqual(await names('/api/components?cat=Buttons'), ['Big button']);
  assert.deepEqual(await names('/api/components?q=TOGGLE'), ['Pill toggle']);
  assert.deepEqual(await names('/api/components?q=switch'), ['Pill toggle']);
  assert.deepEqual(await names('/api/components?cat=Buttons&q=toggle'), []);
  assert.equal((await names('/api/components?cat=Nope')).length, 3, 'unknown category is ignored');
  assert.deepEqual(await names('/api/components?q=%25'), ['Big button'], '% is matched literally, not as a wildcard');
  assert.deepEqual(await names('/api/components?q=_'), [], '_ is matched literally');

  const page = await (await call(s, '/?cat=Buttons')).text();
  assert.match(page, /Big button/);
  assert.doesNotMatch(page, /Pill toggle/);
  assert.match(page, /View code/);
  assert.match(page, /class="xc"/, 'Explorer cards, like the app');
  assert.match(page, /class="cat on"[^>]*>Buttons/, 'active category chip');
  assert.match(page, /--v:\d+;--c:hsl\(/, 'intensity ring uses the app colour scale');
  assert.match(page, /id="sheet"/);
  assert.match(page, /&lt;style&gt;\n\.x\{color:red\}\n&lt;\/style&gt;/);
  assert.match(page, /\/assets\/browse\.js/);
  assert.match(await (await call(s, '/?q=nothing-matches')).text(), /No components match/);
  assert.match(await (await call(s, '/')).text(), /<h2 class="xh">Explorer<\/h2>/);

  const evil = await (await call(s, '/?q=' + encodeURIComponent('"><script>alert(1)</script>'))).text();
  assert.doesNotMatch(evil, /<script>alert/);
  assert.equal((await call(s, '/?cat=%00%00&q=%00')).status, 200);
});

test('add page: /user/<name>/add-component prefills the username and asks for the rights confirmation', async () => {
  const s = memStore();
  const t = await (await call(s, '/user/Octo_Cat/add-component')).text();
  assert.match(t, /id="username"[^>]*value="octo_cat"/);
  assert.match(t, /all the rights to upload this component/);
  assert.equal((await call(s, '/user/ab/add-component')).status, 404);
  assert.equal((await call(s, '/user/octocat/add-component', { method: 'POST', body: {} })).status, 405);
  const evil = await (await call(s, '/user/a%22b/add-component')).text();
  assert.doesNotMatch(evil, /value="a"b/);
  assert.doesNotMatch(await (await call(s, '/add-component')).text(), /id="username"[^>]*value="[^"]/);
});
