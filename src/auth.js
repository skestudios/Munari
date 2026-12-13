// GitHub sign-in, sessions and account sync. Storage-agnostic like app.js.
//
// Design in one paragraph: GitHub only proves who the person is. We keep GitHub's numeric id and login, never its
// token (it is revoked right after use). The browser gets a random session id in an HttpOnly, Secure, SameSite=Lax
// __Host- cookie; the database keeps only its SHA-256. Every state-changing request made with that cookie must come
// from this site's own origin, so other sites cannot act on a signed-in person's behalf.
import { USER_RE, RESERVED, SYNC, cleanSync } from '../public/assets/shared.js';
import { hex, sha, same, json, html } from './util.js';
import { notFoundPage } from './pages.js';

export const AUTH = { sessionDays: 30, maxSessions: 10, stateMs: 10 * 60 * 1000, authPerHour: 30, claimPerHour: 10, syncPerHour: 600, writePerHour: 120 };
const SID = '__Host-sid', OAS = '__Host-oas';
const NEXT = new Set(['add', 'home']);

const cookieOf = (req, name) => {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
};
const setCookie = (name, value, maxAge) => `${name}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
const clear = name => setCookie(name, '', 0);
const withCookies = (res, cookies) => { for (const c of cookies) res.headers.append('set-cookie', c); return res; };
const redirect = (loc, cookies = []) => withCookies(new Response(null, { status: 302, headers: { location: loc, 'cache-control': 'no-store' } }), cookies);
const page = (msg, status, cookies = []) => withCookies(html(notFoundPage(msg), status), cookies);

// The signed-in username, or null. Never trusts the cookie itself: it is hashed and looked up.
export async function sessionUser(req, store, now) {
  const sid = cookieOf(req, SID);
  return /^[a-f0-9]{64}$/.test(sid) ? store.getSession(await sha(sid), now) : null;
}
// Browsers always send Origin on POST, PUT and DELETE. Anything else, or any other site, is refused.
export const sameSite = (req, u) => {
  const fetchSite = req.headers.get('sec-fetch-site');
  return req.headers.get('origin') === u.origin && (!fetchSite || fetchSite === 'same-origin');
};
const limited = async (store, key, now, max, per = 3600000) => (await store.hit(key, Math.floor(now / per))) > max;
const ipKey = async req => (await sha(req.headers.get('cf-connecting-ip') || 'unknown')).slice(0, 16);
const configured = env => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);

async function newSession(store, username, now, old) {
  if (old) await store.delSession(await sha(old));
  const sid = hex(32);
  await store.addSession(await sha(sid), username, now + AUTH.sessionDays * 86400000, now, AUTH.maxSessions);
  return setCookie(SID, sid, AUTH.sessionDays * 86400);
}

// Talks to GitHub: code -> short-lived token -> public id and login. The token is revoked straight away and never stored.
async function identity(env, code, redirectUri) {
  const f = env.ghFetch || fetch, sig = () => AbortSignal.timeout(8000);
  const base = { 'user-agent': 'munari', accept: 'application/json' };
  const t = await f('https://github.com/login/oauth/access_token', { method: 'POST', headers: { ...base, 'content-type': 'application/json' }, body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri }), signal: sig() });
  const tj = await t.json();
  const token = typeof tj?.access_token === 'string' && /^[\w-]{10,255}$/.test(tj.access_token) ? tj.access_token : '';
  if (!token) throw new Error('no token');
  try {
    const r = await f('https://api.github.com/user', { headers: { ...base, authorization: 'Bearer ' + token }, signal: sig() });
    const j = r.ok ? await r.json() : null;
    if (!Number.isSafeInteger(j?.id) || j.id < 1 || typeof j.login !== 'string' || !/^[A-Za-z0-9-]{1,39}$/.test(j.login)) throw new Error('bad profile');
    return { id: j.id, login: j.login.toLowerCase() };
  } finally {
    try {
      await f(`https://api.github.com/applications/${env.GITHUB_CLIENT_ID}/token`, { method: 'DELETE', headers: { ...base, 'content-type': 'application/json', authorization: 'Basic ' + btoa(env.GITHUB_CLIENT_ID + ':' + env.GITHUB_CLIENT_SECRET) }, body: JSON.stringify({ access_token: token }), signal: sig() });
    } catch { /* best effort: the token is already unused and expires on its own */ }
  }
}

// Handle = the GitHub login when it is free and allowed here, otherwise gh-<id>. Names are never taken over:
// an old token account with the same name keeps it until its owner links it (see claim).
async function findOrCreate(store, gh, now) {
  let user = await store.getUserByGithub(gh.id);
  if (user) return user;
  const fit = USER_RE.test(gh.login) && !RESERVED.has(gh.login) && !/^gh-\d+$/.test(gh.login);
  const names = fit && !(await store.getUser(gh.login)) ? [gh.login, 'gh-' + gh.id] : ['gh-' + gh.id];
  for (const username of names) {
    try { await store.createGithubUser({ username, github_id: gh.id, created_at: now }); }
    catch (e) { if (e.code !== 'EXISTS') throw e; }
    if ((user = await store.getUserByGithub(gh.id))) return user;
  }
  throw new Error('could not create account');
}

async function start(req, u, store, now, env) {
  if (!configured(env)) return page('GitHub sign-in is not set up yet.', 503);
  if (await limited(store, 'auth:' + (await ipKey(req)), now, AUTH.authPerHour)) return page('Too many attempts. Try again in an hour.', 429);
  const next = NEXT.has(u.searchParams.get('next')) ? u.searchParams.get('next') : 'home';
  const state = hex(16);
  await store.putState(await sha(state), next, now + AUTH.stateMs);
  // No scope: GitHub shares only the public profile. The state is also bound to this browser by a cookie.
  const q = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: u.origin + '/auth/github/callback', state });
  return redirect('https://github.com/login/oauth/authorize?' + q, [setCookie(OAS, state, AUTH.stateMs / 1000)]);
}

async function callback(req, u, store, now, env) {
  if (!configured(env)) return page('GitHub sign-in is not set up yet.', 503);
  if (await limited(store, 'auth:' + (await ipKey(req)), now, AUTH.authPerHour)) return page('Too many attempts. Try again in an hour.', 429);
  const done = [clear(OAS)];
  if (u.searchParams.get('error')) return redirect('/', done);
  const state = u.searchParams.get('state') || '', code = u.searchParams.get('code') || '';
  const fail = () => page('Sign-in expired or was not valid. Please start again.', 400, done);
  if (!/^[a-f0-9]{32}$/.test(state) || !/^[\w-]{8,100}$/.test(code)) return fail();
  const bound = cookieOf(req, OAS);
  if (!bound || !same(bound, state)) return fail();                         // login CSRF: must be the browser that started it
  const next = await store.takeState(await sha(state), now);                // single use
  if (!next) return fail();
  let gh;
  try { gh = await identity(env, code, u.origin + '/auth/github/callback'); }
  catch { return page('GitHub sign-in failed. Please try again.', 502, done); }
  const user = await findOrCreate(store, gh, now);
  const cookie = await newSession(store, user.username, now, cookieOf(req, SID));   // fresh session id every time
  return redirect(next === 'add' ? `/user/${user.username}/add-component` : '/', [...done, cookie]);
}

async function body(req, max) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return [null, json({ error: 'Send JSON' }, 415)];
  const raw = await req.text();
  if (raw.length > max) return [null, json({ error: 'Request too large' }, 413)];
  let b; try { b = JSON.parse(raw); } catch { b = null; }
  return b && typeof b === 'object' && !Array.isArray(b) ? [b, null] : [null, json({ error: 'Invalid request' }, 400)];
}

export async function authRoutes(req, u, p, store, now, env) {
  const m = req.method;
  const allow = (...ms) => (ms.includes(m) ? null : json({ error: 'Method not allowed' }, 405, { allow: ms.join(', ') }));
  if (p === '/auth/github') return allow('GET') || start(req, u, store, now, env);
  if (p === '/auth/github/callback') return allow('GET') || callback(req, u, store, now, env);

  const me = await sessionUser(req, store, now);
  if (p === '/auth/logout') {
    const bad = allow('POST') || (!sameSite(req, u) && json({ error: 'Cross-origin requests are not allowed' }, 403));
    if (bad) return bad;
    const sid = cookieOf(req, SID);
    if (me && req.headers.get('content-type')?.includes('json')) {
      let b; try { b = JSON.parse(await req.text()); } catch { b = null; }
      if (b?.all === true) await store.delUserSessions(me);
    }
    if (/^[a-f0-9]{64}$/.test(sid)) await store.delSession(await sha(sid));
    return withCookies(json({ ok: true }), [clear(SID)]);
  }
  if (p === '/api/me') {
    if (m === 'GET') return json({ username: me, configured: configured(env) });
    if (m !== 'DELETE') return allow('GET', 'DELETE');
    if (!sameSite(req, u)) return json({ error: 'Cross-origin requests are not allowed' }, 403);
    if (!me) return json({ error: 'Sign in first' }, 401);
    const [b, err] = await body(req, 500);
    if (err) return err;
    if (b.confirm !== me) return json({ error: 'Type your username to confirm' }, 400);
    await store.deleteUser(me);
    return withCookies(json({ ok: true }), [clear(SID)]);
  }
  if (p === '/api/me/claim') {
    const bad = allow('POST');
    if (bad) return bad;
    if (!sameSite(req, u)) return json({ error: 'Cross-origin requests are not allowed' }, 403);
    if (!me) return json({ error: 'Sign in first' }, 401);
    const [b, err] = await body(req, 500);
    if (err) return err;
    const to = typeof b.username === 'string' ? b.username.trim().toLowerCase() : '', token = typeof b.token === 'string' ? b.token.trim() : '';
    if (await limited(store, 'claim:' + (await ipKey(req)), now, AUTH.claimPerHour) || await limited(store, 'claim:' + to, now, AUTH.claimPerHour)) return json({ error: 'Too many attempts, try again later' }, 429, { 'retry-after': '3600' });
    const nope = () => json({ error: 'That username and token do not match an old account' }, 403);
    if (!USER_RE.test(to) || !/^[a-f0-9]{32}$/.test(token)) return nope();
    const [old, mine] = [await store.getUser(to), await store.getUser(me)];
    if (!old || old.github_id != null || !old.token_hash || !same(old.token_hash, await sha(token))) return nope();
    if (!mine || mine.github_id == null || mine.token_hash !== '') return json({ error: 'This account cannot be linked' }, 409);
    if (!(await store.claimLegacy({ from: me, to, github_id: mine.github_id, token_hash: old.token_hash }))) return json({ error: 'Could not link. Your new GitHub account must have no components yet.' }, 409);
    return withCookies(json({ ok: true, username: to }), [await newSession(store, to, now, cookieOf(req, SID))]);
  }
  if (p === '/api/sync') {
    const bad = allow('GET', 'PUT');
    if (bad) return bad;
    if (m === 'PUT' && !sameSite(req, u)) return json({ error: 'Cross-origin requests are not allowed' }, 403);
    if (!me) return json({ error: 'Sign in first' }, 401);
    if (await limited(store, 'sync:' + me, now, m === 'PUT' ? AUTH.writePerHour : AUTH.syncPerHour)) return json({ error: 'Too many requests, try again later' }, 429, { 'retry-after': '600' });
    if (m === 'GET') return json((await store.getData(me)) || { rev: 0, data: null });
    const [b, err] = await body(req, SYNC.bytes + 40000);
    if (err) return err;
    const data = cleanSync(b.data), rev = b.rev;
    if (!data || !Number.isSafeInteger(rev) || rev < 0) return json({ error: 'Invalid request' }, 400);
    const text = JSON.stringify(data);
    if (text.length > SYNC.bytes) return json({ error: 'Too much data' }, 413);
    const next = await store.putData(me, text, rev, now);
    if (!next) return json({ error: 'conflict', ...((await store.getData(me)) || { rev: 0, data: null }) }, 409);
    return json({ ok: true, rev: next });
  }
  return json({ error: 'Not found' }, 404);
}
