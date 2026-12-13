import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/app.js';
import { memStore } from '../src/memstore.js';
import { sha } from '../src/util.js';
import { AUTH } from '../src/auth.js';
import { cleanSync } from '../public/assets/shared.js';

const ORIGIN = 'https://munari.test', NOW = 1_800_000_000_000, DAY = 86400000;
const LEGACY = { ALLOW_ANONYMOUS: '1' };

// A fake GitHub. `f.user` is who the next sign-in belongs to; `f.log` records every call made to GitHub.
function fakeGithub(user) {
  const f = async (url, o = {}) => {
    f.log.push({ url, method: o.method || 'GET', body: o.body, auth: o.headers?.authorization });
    const out = (x, status = 200) => new Response(JSON.stringify(x), { status });
    if (url.endsWith('/login/oauth/access_token')) return JSON.parse(o.body).code.startsWith('bad') ? out({ error: 'bad_verification_code' }) : out({ access_token: 'gho_' + 'x'.repeat(20) });
    if (url.endsWith('/user')) return f.broken ? out({ id: 'nope', login: '<b>' }) : out(f.user);
    if (o.method === 'DELETE') return new Response(null, { status: 204 });
    return out({}, 404);
  };
  f.log = []; f.user = user;
  return f;
}
const envFor = (gh, extra = {}) => ({ GITHUB_CLIENT_ID: 'Iv1.testclientid', GITHUB_CLIENT_SECRET: 'topsecret', ghFetch: gh, ...extra });
const req = (store, env, path, { method = 'GET', body, cookie, origin, token, headers = {}, ip = '1.1.1.1', now = NOW } = {}) =>
  handle(new Request(ORIGIN + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'cf-connecting-ip': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers },
  }), store, now, env);
const setCookies = res => res.headers.getSetCookie();
const pick = (res, name) => setCookies(res).map(c => c.split(';')[0]).find(c => c.startsWith(name + '='));

async function login(store, env, o = {}) {
  const now = o.now ?? NOW;
  const a = await req(store, env, '/auth/github?next=' + (o.next ?? 'add'), { now, ip: o.ip });
  const state = new URL(a.headers.get('location') || 'https://x.test/').searchParams.get('state');
  const cookie = [`__Host-oas=${state}`, o.cookie].filter(Boolean).join('; ');
  const b = await req(store, env, `/auth/github/callback?code=${o.code ?? 'goodcode123'}&state=${state}`, { cookie, now });
  return { a, b, state, sid: pick(b, '__Host-sid') };
}
const comp = (o = {}) => ({ license: true, name: 'Pill toggle', cat: 'Controls', v: 50, html: '<button>Hi</button>', css: '.a{color:red}', ...o });
const publish = (s, env, cookie, body = comp(), origin = ORIGIN) => req(s, env, '/api/components', { method: 'POST', body, cookie, origin });
const setup = (user = { id: 1, login: 'Alice' }) => { const gh = fakeGithub(user); return { s: memStore(), gh, env: envFor(gh) }; };

test('sign-in: not configured gives a clear page, no redirect', async () => {
  const r = await req(memStore(), {}, '/auth/github');
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('location'), null);
});

test('sign-in: redirects to GitHub with a random state, no scope, and binds it to the browser by cookie', async () => {
  const { s, env } = setup();
  const r = await req(s, env, '/auth/github?next=add');
  assert.equal(r.status, 302);
  const loc = new URL(r.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(loc.searchParams.get('client_id'), 'Iv1.testclientid');
  assert.equal(loc.searchParams.get('redirect_uri'), ORIGIN + '/auth/github/callback');
  assert.equal(loc.searchParams.has('scope'), false);
  assert.match(loc.searchParams.get('state'), /^[a-f0-9]{32}$/);
  const c = setCookies(r)[0];
  assert.match(c, /^__Host-oas=[a-f0-9]{32};/);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(flag), flag);
  assert.doesNotMatch(c, /Domain=/i);
});

test('callback: creates the account, sets a hardened session cookie, never stores the cookie or the GitHub token', async () => {
  const { s, gh, env } = setup();
  const { b, sid } = await login(s, env);
  assert.equal(b.status, 302);
  assert.equal(b.headers.get('location'), '/user/alice/add-component');
  const c = setCookies(b).find(x => x.startsWith('__Host-sid='));
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(flag), flag);
  assert.ok(setCookies(b).some(x => x.startsWith('__Host-oas=;') && x.includes('Max-Age=0')), 'state cookie cleared');
  const raw = sid.split('=')[1];
  assert.match(raw, /^[a-f0-9]{64}$/);
  assert.deepEqual(Object.keys(s.state.sessions), [await sha(raw)]);     // only the hash is stored
  assert.doesNotMatch(JSON.stringify(s.state), /gho_/);                   // GitHub's token is never stored
  const u = await s.getUser('alice');
  assert.equal(u.github_id, 1);
  assert.equal(u.token_hash, '');
  const revoke = gh.log.find(x => x.method === 'DELETE');                 // and it is revoked right away
  assert.ok(revoke && revoke.url.includes('/applications/Iv1.testclientid/token'));
});

test('callback: login CSRF is blocked (state must match this browser) and state is single use', async () => {
  const { s, env } = setup();
  const a = await req(s, env, '/auth/github');
  const state = new URL(a.headers.get('location')).searchParams.get('state');
  const cb = cookie => req(s, env, `/auth/github/callback?code=goodcode123&state=${state}`, { cookie });
  for (const cookie of [undefined, '__Host-oas=' + 'a'.repeat(32), 'other=1']) {
    const r = await cb(cookie);
    assert.equal(r.status, 400);
    assert.equal(pick(r, '__Host-sid'), undefined);
  }
  assert.equal((await cb('__Host-oas=' + state)).status, 302);            // the real browser still works once
  assert.equal((await cb('__Host-oas=' + state)).status, 400);            // replay fails
  assert.equal(Object.keys(s.state.sessions).length, 1);
});

test('callback: an expired state is refused, bad input is refused', async () => {
  const { s, env } = setup();
  const a = await req(s, env, '/auth/github');
  const state = new URL(a.headers.get('location')).searchParams.get('state');
  const late = await req(s, env, `/auth/github/callback?code=goodcode123&state=${state}`, { cookie: '__Host-oas=' + state, now: NOW + AUTH.stateMs + 1000 });
  assert.equal(late.status, 400);
  for (const q of ['code=goodcode123&state=zzz', 'state=' + 'a'.repeat(32), 'code=%3Cscript%3E&state=' + 'a'.repeat(32), '']) {
    assert.equal((await req(s, env, '/auth/github/callback?' + q, { cookie: '__Host-oas=' + 'a'.repeat(32) })).status, 400);
  }
});

test('callback: the return target is an allow-list, never a URL from the request', async () => {
  const { s, env } = setup();
  for (const next of ['https://evil.example', '//evil.example', 'javascript:1', '']) {
    const { b } = await login(s, env, { next: encodeURIComponent(next) });
    assert.equal(b.headers.get('location'), '/');
  }
  assert.equal((await login(s, env, { next: 'home' })).b.headers.get('location'), '/');
});

test('callback: GitHub errors and odd answers fail closed', async () => {
  const { s, gh, env } = setup();
  const denied = await req(s, env, '/auth/github/callback?error=access_denied');
  assert.equal(denied.status, 302);
  assert.equal(denied.headers.get('location'), '/');
  const bad = await login(s, env, { code: 'badcode123' });
  assert.equal(bad.b.status, 502);
  assert.equal(bad.sid, undefined);
  gh.broken = true;
  const odd = await login(s, env);
  assert.equal(odd.b.status, 502);
  assert.equal(Object.keys(s.state.users).length, 0);
  const down = await req(s, envFor(async () => { throw new Error('network'); }), '/auth/github');
  assert.equal(down.status, 302);
});

test('sign in twice: same account, new session id each time, the old one stops working', async () => {
  const { s, env } = setup();
  const one = await login(s, env);
  const two = await login(s, env, { cookie: one.sid });
  assert.notEqual(one.sid, two.sid);
  assert.equal(Object.keys(s.state.users).length, 1);
  assert.equal((await (await req(s, env, '/api/me', { cookie: one.sid })).json()).username, null);
  assert.equal((await (await req(s, env, '/api/me', { cookie: two.sid })).json()).username, 'alice');
});

test('names are never taken over: old token accounts, reserved words and odd logins', async () => {
  const s = memStore();
  const { token } = await (await req(s, LEGACY, '/api/components', { method: 'POST', body: comp({ username: 'alice' }) })).json();
  const gh = fakeGithub({ id: 5, login: 'Alice' });
  const env = envFor(gh);
  assert.equal((await login(s, env)).b.headers.get('location'), '/user/gh-5/add-component');
  assert.equal((await s.getUser('alice')).github_id ?? null, null);       // untouched
  assert.equal((await req(s, env, '/api/components', { method: 'POST', body: comp({ name: 'Another one', html: '<i>2</i>', username: 'alice' }), token })).status, 201);
  for (const [id, login_] of [[6, 'admin'], [7, 'a'], [8, 'a'.repeat(30)], [9, 'gh-77']]) {
    gh.user = { id, login: login_ };
    assert.equal((await login(s, env)).b.headers.get('location'), `/user/gh-${id}/add-component`);
  }
  gh.user = { id: 10, login: 'bob-the_builder'.replace('_', '-') };
  assert.equal((await login(s, env)).b.headers.get('location'), '/user/bob-the-builder/add-component');
});

test('new accounts need GitHub: anonymous signup is closed by default, and gh-<id> cannot be squatted', async () => {
  const s = memStore();
  const r = await req(s, {}, '/api/components', { method: 'POST', body: comp({ username: 'newbie' }) });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).signin, '/auth/github?next=add');
  assert.equal(Object.keys(s.state.users).length, 0);
  assert.equal((await req(s, LEGACY, '/api/components', { method: 'POST', body: comp({ username: 'gh-123' }) })).status, 400);
});

test('publishing while signed in: only as yourself, only from this site, no token handed out', async () => {
  const { s, env } = setup();
  const { sid } = await login(s, env);
  assert.equal((await publish(s, env, sid, comp(), '')).status, 403);                         // no Origin header
  assert.equal((await publish(s, env, sid, comp(), 'https://evil.example')).status, 403);   // another site
  assert.equal((await req(s, env, '/api/components', { method: 'POST', body: comp(), cookie: sid, origin: ORIGIN, headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  const mismatch = await publish(s, env, sid, comp({ username: 'bob' }));
  assert.equal(mismatch.status, 403);
  const ok = await publish(s, env, sid, comp({ username: 'someoneelse-ignored'.slice(0, 0) }));
  assert.equal(ok.status, 201);
  const d = await ok.json();
  assert.equal(d.username, 'alice');
  assert.equal(d.status, 'pending');
  assert.equal(d.token, undefined);
  assert.equal(s.state.comps[0].username, 'alice');
});

test('a GitHub account cannot be used through the token path or by someone without the cookie', async () => {
  const { s, env } = setup();
  const { sid } = await login(s, env);
  assert.equal((await publish(s, env, sid)).status, 201);
  for (const token of [undefined, '0'.repeat(32), 'f'.repeat(32)]) {
    const r = await req(s, env, '/api/components', { method: 'POST', body: comp({ username: 'alice', name: 'Second try', html: '<i>x</i>' }), token });
    assert.equal(r.status, 403);
  }
  assert.equal((await publish(s, env, '__Host-sid=' + 'a'.repeat(64), comp({ username: 'zed' }))).status, 401);       // forged cookie: not signed in
});

test('deleting: the owner with the cookie from this site only', async () => {
  const { s, gh, env } = setup();
  const a = await login(s, env);
  const { id } = await (await publish(s, env, a.sid)).json();
  gh.user = { id: 2, login: 'bob' };
  const b = await login(s, env);
  const del = (cookie, origin) => req(s, env, '/api/components/' + id, { method: 'DELETE', cookie, origin });
  assert.equal((await del(b.sid, ORIGIN)).status, 403);            // someone else
  assert.equal((await del(undefined, ORIGIN)).status, 403);        // nobody
  assert.equal((await del(a.sid, undefined)).status, 403);         // owner, but request not from this site
  assert.equal((await del(a.sid, 'https://evil.example')).status, 403);
  assert.equal((await del(a.sid, ORIGIN)).status, 200);
  assert.equal(s.state.comps.length, 0);
});

test('owner sees their pending items by cookie; nobody else does; the private view is not cacheable or CORS-readable', async () => {
  const { s, gh, env } = setup();
  const a = await login(s, env);
  await publish(s, env, a.sid);
  const own = await req(s, env, '/api/components?user=alice', { cookie: a.sid });
  assert.equal((await own.json()).length, 1);
  assert.equal(own.headers.get('access-control-allow-origin'), null);
  assert.match(own.headers.get('cache-control'), /no-store/);
  gh.user = { id: 2, login: 'bob' };
  const b = await login(s, env);
  assert.equal((await (await req(s, env, '/api/components?user=alice', { cookie: b.sid })).json()).length, 0);
  assert.equal((await (await req(s, env, '/api/components?user=alice')).json()).length, 0);
});

test('/api/me and logout: logout needs this site, kills the session, "all" kills every device', async () => {
  const { s, env } = setup();
  const one = await login(s, env, { now: NOW }), two = await login(s, env, { now: NOW + 1, cookie: one.sid });
  const me = async c => (await (await req(s, env, '/api/me', { cookie: c })).json());
  assert.deepEqual(await me(undefined), { username: null, configured: true });
  assert.equal((await me(one.sid)).username, null);                  // replaced by the second sign-in (fixation rule)
  assert.equal((await me(two.sid)).username, 'alice');
  const meRes = await req(s, env, '/api/me', { cookie: two.sid });
  assert.equal(meRes.headers.get('access-control-allow-origin'), null);
  assert.equal((await req(s, env, '/auth/logout', { method: 'POST', cookie: two.sid })).status, 403);
  const out = await req(s, env, '/auth/logout', { method: 'POST', cookie: two.sid, origin: ORIGIN });
  assert.equal(out.status, 200);
  assert.ok(setCookies(out).some(c => c.startsWith('__Host-sid=;') && c.includes('Max-Age=0')));
  assert.equal((await me(two.sid)).username, null);
  // sign in on two devices, then "sign out everywhere" from one
  const d1 = await login(s, env, { now: NOW + 10 }), d2 = await login(s, env, { now: NOW + 11 });
  await req(s, env, '/auth/logout', { method: 'POST', cookie: d1.sid, origin: ORIGIN, body: { all: true } });
  assert.equal((await me(d1.sid)).username, null);
  assert.equal((await me(d2.sid)).username, null);
});

test('sessions expire, forged ones fail, and only a few per person are kept', async () => {
  const { s, env } = setup();
  const a = await login(s, env);
  const check = (cookie, now) => req(s, env, '/api/me', { cookie, now }).then(r => r.json());
  assert.equal((await check(a.sid, NOW + 29 * DAY)).username, 'alice');
  assert.equal((await check(a.sid, NOW + 31 * DAY)).username, null);
  for (const bad of ['__Host-sid=abc', '__Host-sid=' + 'g'.repeat(64), '__Host-sid=' + 'a'.repeat(64), '__Host-sid=', 'sid=' + a.sid.split('=')[1]]) assert.equal((await check(bad, NOW)).username, null);
  const cookies = [];
  for (let i = 0; i < AUTH.maxSessions + 2; i++) cookies.push((await login(s, env, { now: NOW + 100 + i, ip: '2.2.2.' + i })).sid.split('=')[1]);
  assert.equal(Object.keys(s.state.sessions).length, AUTH.maxSessions);
});

test('signing in is rate limited', async () => {
  const { s, env } = setup();
  let last;
  for (let i = 0; i <= AUTH.authPerHour; i++) last = await req(s, env, '/auth/github', { ip: '8.8.8.8' });
  assert.equal(last.status, 429);
  assert.equal((await req(s, env, '/auth/github', { ip: '9.9.9.9' })).status, 302);
});

test('sync: sign-in required, cleaned on the way in, optimistic lock, private to each person', async () => {
  const { s, gh, env } = setup();
  const put = (cookie, rev, data, origin = ORIGIN) => req(s, env, '/api/sync', { method: 'PUT', cookie, origin, body: { rev, data } });
  assert.equal((await req(s, env, '/api/sync')).status, 401);
  assert.equal((await put(undefined, 0, {})).status, 401);
  const a = await login(s, env);
  assert.deepEqual(await (await req(s, env, '/api/sync', { cookie: a.sid })).json(), { rev: 0, data: null });
  const dirty = { liked: ['b1', '<x>', 'c' + 'a'.repeat(12), 5, 'b1'], saved: 'nope', extra: '<script>', me: { name: '  Al  ', web: 'javascript:alert(1)', gh: 'bad name!', evil: 1, bio: 'hi\u0000there' } };
  const r1 = await put(a.sid, 0, dirty);
  assert.equal(r1.status, 200);
  assert.equal((await r1.json()).rev, 1);
  const got = await (await req(s, env, '/api/sync', { cookie: a.sid })).json();
  assert.deepEqual(got.data.liked, ['b1', 'caaaaaaaaaaaa']);
  assert.deepEqual(got.data.saved, []);
  assert.equal(got.data.extra, undefined);
  assert.deepEqual(got.data.me, { name: 'Al', role: '', bio: 'hi there', loc: '', gh: '', web: '', hint: true, calm: false });
  const stale = await put(a.sid, 0, { liked: ['b2'] });                       // someone else wrote first
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).rev, 1);
  assert.equal((await put(a.sid, 1, { liked: ['b2'] })).status, 200);
  assert.equal((await put(a.sid, 1.5, {})).status, 400);
  assert.equal((await put(a.sid, -1, {})).status, 400);
  assert.equal((await put(a.sid, 2, 'text')).status, 400);
  assert.equal((await put(a.sid, 2, {}, '')).status, 403);                    // no Origin
  assert.equal((await put(a.sid, 2, {}, 'https://evil.example')).status, 403);
  const big = await put(a.sid, 2, { liked: Array.from({ length: 5000 }, (_, i) => 'a' + i) });
  assert.equal(big.status, 200);                                              // capped to the limit instead of stored whole
  assert.ok((await (await req(s, env, '/api/sync', { cookie: a.sid })).json()).data.liked.length <= 2000);
  assert.equal((await req(s, env, '/api/sync', { method: 'PUT', cookie: a.sid, origin: ORIGIN, body: 'x'.repeat(200000) })).status, 413);
  gh.user = { id: 2, login: 'bob' };
  const b = await login(s, env);
  assert.deepEqual(await (await req(s, env, '/api/sync', { cookie: b.sid })).json(), { rev: 0, data: null });
});

test('sync sanitiser is strict about what it keeps', () => {
  assert.equal(cleanSync(null), null);
  assert.equal(cleanSync([]), null);
  assert.deepEqual(cleanSync({ liked: 'x' }).liked, []);
  assert.equal(cleanSync({ me: { web: 'x"onmouseover=1' } }).me.web, '');
  assert.equal(cleanSync({ me: { gh: 'octocat' } }).me.gh, 'octocat');
});

test('linking an old token account: needs the token, ends the token, is rate limited', async () => {
  const s = memStore();
  const { token } = await (await req(s, LEGACY, '/api/components', { method: 'POST', body: comp({ username: 'alice' }) })).json();
  const gh = fakeGithub({ id: 5, login: 'alice' });
  const env = envFor(gh);
  const a = await login(s, env);                                              // becomes gh-5
  const claim = (cookie, body, o = {}) => req(s, env, '/api/me/claim', { method: 'POST', cookie, origin: ORIGIN, body, ...o });
  assert.equal((await claim(undefined, { username: 'alice', token })).status, 401);
  assert.equal((await claim(a.sid, { username: 'alice', token }, { origin: undefined })).status, 403);
  for (const body of [{ username: 'alice', token: 'f'.repeat(32) }, { username: 'nobody', token }, { username: 'alice', token: 'short' }, { username: 5, token: 5 }]) assert.equal((await claim(a.sid, body)).status, 403);
  const ok = await claim(a.sid, { username: 'alice', token });
  assert.equal(ok.status, 200);
  const fresh = pick(ok, '__Host-sid');
  assert.equal((await (await req(s, env, '/api/me', { cookie: fresh })).json()).username, 'alice');
  assert.equal((await (await req(s, env, '/api/me', { cookie: a.sid })).json()).username, null);
  assert.equal((await s.getUser('gh-5')), null);
  const u = await s.getUser('alice');
  assert.equal(u.github_id, 5);
  assert.equal(u.token_hash, '');                                             // the old token is dead
  const viaToken = await req(s, env, '/api/components', { method: 'POST', body: comp({ username: 'alice', name: 'Via token', html: '<i>t</i>' }), token });
  assert.equal(viaToken.status, 403);
  assert.equal((await publish(s, env, fresh, comp({ name: 'Via cookie', html: '<i>c</i>' }))).status, 201);
  assert.equal((await claim(fresh, { username: 'alice', token })).status, 403);         // already linked
});

test('linking: refused when the new account already has components; brute force is stopped', async () => {
  const s = memStore();
  const { token } = await (await req(s, LEGACY, '/api/components', { method: 'POST', body: comp({ username: 'alice' }) })).json();
  const gh = fakeGithub({ id: 5, login: 'alice' });
  const env = envFor(gh);
  const a = await login(s, env);
  await publish(s, env, a.sid);
  const claim = body => req(s, env, '/api/me/claim', { method: 'POST', cookie: a.sid, origin: ORIGIN, body });
  assert.equal((await claim({ username: 'alice', token })).status, 409);
  assert.equal((await s.getUser('alice')).token_hash.length, 64);            // nothing changed
  let last;
  for (let i = 0; i <= AUTH.claimPerHour; i++) last = await claim({ username: 'alice', token: 'e'.repeat(32) });
  assert.equal(last.status, 429);
});

test('deleting your account removes your data and ends every session', async () => {
  const { s, env } = setup();
  const a = await login(s, env);
  await publish(s, env, a.sid);
  await req(s, env, '/api/sync', { method: 'PUT', cookie: a.sid, origin: ORIGIN, body: { rev: 0, data: { liked: ['b1'] } } });
  const del = body => req(s, env, '/api/me', { method: 'DELETE', cookie: a.sid, origin: ORIGIN, body });
  assert.equal((await req(s, env, '/api/me', { method: 'DELETE', cookie: a.sid, body: { confirm: 'alice' } })).status, 403);
  assert.equal((await del({ confirm: 'wrong' })).status, 400);
  assert.equal((await del({ confirm: 'alice' })).status, 200);
  assert.deepEqual([s.state.users, s.state.comps, s.state.sessions, s.state.data], [{}, [], {}, {}]);
  assert.equal((await (await req(s, env, '/api/me', { cookie: a.sid })).json()).username, null);
});

test('auth responses carry the standard security headers and are never cached', async () => {
  const { s, env } = setup();
  const r = await req(s, env, '/auth/github');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  assert.match(r.headers.get('cache-control'), /no-store/);
  const m = await req(s, env, '/api/me');
  assert.match(m.headers.get('cache-control'), /no-store/);
  assert.equal((await req(s, env, '/auth/github', { method: 'POST' })).status, 405);
  assert.equal((await req(s, env, '/api/sync', { method: 'POST', cookie: '' })).status, 405);
  assert.equal((await req(s, env, '/auth/nothing')).status, 404);
});
