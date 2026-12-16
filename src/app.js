// Request handler. Storage-agnostic: pass a store from d1store.js or memstore.js.
import { CATS, USER_RE, RESERVED, LIMITS, okCss, okJs, jsProblem, LANG_IDS, cleanFiles, cleanHtml, cleanTags, cleanQuery, isCatName } from '../public/assets/shared.js';
import { homePage, profilePage, addPage, adminPage, notFoundPage } from './pages.js';

export const RATE = { postPerHour: 20, newUserPerDay: 5 };

import { hex, sha, same, str, json, html } from './util.js';
import { sessionUser, sameSite, authRoutes } from './auth.js';

const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-src about:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
async function secure(res) {
  const h = res.headers;
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'no-referrer');
  h.set('x-frame-options', 'DENY');
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  if (!(h.get('content-type') || '').startsWith('text/html')) return res;
  // Component previews are srcdoc frames, and a srcdoc frame inherits this page's policy. So inline scripts are allowed only
  // with a fresh random nonce per response: the page's own code is all external files, and a component script gets the nonce
  // only through doc(). The component's own CSP (no network, no storage) still applies on top.
  const n = hex(16);
  h.set('content-security-policy', PAGE_CSP.replace("script-src 'self';", `script-src 'self' 'nonce-${n}';`));
  h.set('cache-control', h.get('cache-control') || 'no-cache');
  return new Response((await res.text()).replaceAll('__NONCE__', n), { status: res.status, headers: h });
}

const bearer = req => /^Bearer ([a-f0-9]{32})$/.exec(req.headers.get('authorization') || '')?.[1] || '';
const authed = async (req, user) => { const t = bearer(req); return !!(t && user && same(user.token_hash, await sha(t))); };

// Optional ?cat= (must be a known category) and ?q= (free text) for browsing.
const allCats = async store => [...CATS.slice(0, -1), ...(await store.listCats('approved')).map(c => c.name), 'Other'];
const filters = (u, cats) => {
  const c = u.searchParams.get('cat');
  return { cat: cats.includes(c) ? c : undefined, q: cleanQuery(u.searchParams.get('q')) || undefined };
};

async function listApi(req, u, store, now) {
  const user = (u.searchParams.get('user') || '').toLowerCase();
  if (user && !USER_RE.test(user)) return json([], 200, { 'access-control-allow-origin': '*' });
  const before = Number(u.searchParams.get('before')) || undefined;
  const limit = Math.min(Math.max(parseInt(u.searchParams.get('limit'), 10) || LIMITS.api, 1), LIMITS.api);
  // The owner (valid bearer token) also sees their pending and rejected items. Never cached publicly.
  // Signed in as that user (cookie): same private view, and no CORS header so other sites cannot read it.
  if (user && (await sessionUser(req, store, now)) === user) return json(await store.list({ user, before, limit, status: 'all' }));
  if (user && bearer(req) && (await authed(req, await store.getUser(user)))) {
    return json(await store.list({ user, before, limit, status: 'all' }), 200, { 'access-control-allow-origin': '*' });
  }
  const rows = await store.list({ user: user || undefined, before, limit, ...filters(u, await allCats(store)) });
  return json(rows, 200, { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=15' });
}

async function createApi(req, u, store, now, env) {
  const origin = req.headers.get('origin');
  if (origin && origin !== u.origin) return json({ error: 'Cross-origin requests are not allowed' }, 403);
  if (!(req.headers.get('content-type') || '').includes('application/json')) return json({ error: 'Send JSON' }, 415);

  const sess = await sessionUser(req, store, now);
  if (sess && !sameSite(req, u)) return json({ error: 'Cross-origin requests are not allowed' }, 403);

  const ip = await sha(req.headers.get('cf-connecting-ip') || 'unknown');
  if (await store.hit('post:' + ip.slice(0, 16), Math.floor(now / 3600000)) > RATE.postPerHour) return json({ error: 'Too many posts, try again later' }, 429, { 'retry-after': '3600' });

  if (Number(req.headers.get('content-length')) > LIMITS.body) return json({ error: 'Request too large' }, 413);
  const raw = await req.text();
  if (raw.length > LIMITS.body) return json({ error: 'Request too large' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: 'Invalid request' }, 400); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return json({ error: 'Invalid request' }, 400);

  let un = str(b.username, 64).toLowerCase();
  // Signed in: you can only publish as yourself, whatever the form says.
  if (sess) { if (un && un !== sess) return json({ error: `You are signed in as @${sess}` }, 403); un = sess; }
  if (!USER_RE.test(un)) return json({ error: 'Username: 3–24 letters, numbers, - or _' }, 400);
  if (RESERVED.has(un)) return json({ error: 'That username is reserved' }, 400);
  const name = str(b.name, LIMITS.name);
  if (name.length < 3) return json({ error: 'Give it a name (3+ letters)' }, 400);
  const css = str(b.css, LIMITS.css);
  if (!okCss(css)) return json({ error: 'That CSS uses something that is not allowed' }, 400);
  const js = str(b.js, LIMITS.js);
  if (!okJs(js)) return json({ error: 'That JavaScript will not run: it uses ' + jsProblem(js) }, 400);
  const lang = LANG_IDS.includes(b.lang) ? b.lang : 'web';
  const files = cleanFiles(lang, b.files);
  if (files === null) return json({ error: lang === 'web' ? 'Source files are only for other languages' : 'Check the source files: 1 to 6 files, the right file type for the language, up to 8,000 characters each' }, 400);
  const filesJson = files.length ? JSON.stringify(files) : '';
  const clean = cleanHtml(str(b.html, LIMITS.html));
  if (!clean) return json({ error: 'Add some HTML first' }, 400);
  if (b.license !== true) return json({ error: 'Please agree to share it under the CC0 licence' }, 400);
  const v = Number.isFinite(+b.v) ? Math.max(0, Math.min(100, Math.round(+b.v))) : 40;
  // Category: built-in or approved, or a new suggestion that waits for the admin.
  const known = await allCats(store), suggestion = str(b.newCat, 40).replace(/\s+/g, ' ');
  let cat = known.includes(b.cat) ? b.cat : 'Other', newCat = '';
  if (suggestion) {
    if (!isCatName(suggestion)) return json({ error: 'New category: 2–24 letters, numbers, spaces or hyphens, starting with a letter' }, 400);
    const same = known.find(c => c.toLowerCase() === suggestion.toLowerCase());
    if (same) cat = same;
    else {
      let row; try { row = await store.getCat(suggestion); } catch { return json({ error: 'New categories are not set up yet. Pick an existing one.' }, 503); }
      if (row?.status === 'rejected') return json({ error: 'That category was declined. Pick an existing one.' }, 400);
      if (!row && (await store.listCats('pending')).filter(c => c.username === un).length >= 3) return json({ error: 'You already have 3 categories awaiting review' }, 429);
      cat = newCat = row ? row.name : suggestion;
    }
  }
  const comp = { id: 'c' + hex(6), username: un, name, cat, v, html: clean, css, js, lang, files: filesJson, created_at: now, status: 'pending', reason: '', reviewed_at: 0, descr: str(b.descr, LIMITS.descr), tags: cleanTags(b.tags) };
  const prof = { name: str(b.display, LIMITS.display), role: str(b.role, LIMITS.role), bio: str(b.bio, LIMITS.bio) };

  const existing = await store.getUser(un);
  if (existing) {
    if (!sess && !(await authed(req, existing))) return json({ error: existing.github_id != null ? 'That username belongs to a GitHub account. Sign in with GitHub to publish.' : 'That username is taken. Use the browser where you first posted, paste your token, or pick another.' }, 403);
    if (await store.hasDuplicate(un, clean, css, js, filesJson)) return json({ error: 'You already submitted this exact component' }, 409);
    const r = await store.addComponent(comp, prof, LIMITS.perUser, LIMITS.pending);
    if (r === 'pending') return json({ error: `You have ${LIMITS.pending} components awaiting review. Wait for some to be reviewed.` }, 429);
    if (r !== 'ok') return json({ error: `Component limit reached (${LIMITS.perUser})` }, 429);
    if (newCat) await store.addCat(newCat, un, now);
    return json({ ok: true, id: comp.id, status: 'pending', username: un, url: `/profile/user/${un}` }, 201);
  }
  // New accounts need GitHub sign-in, so nobody can squat someone else's name. ALLOW_ANONYMOUS=1 restores the old open signup.
  if (env.ALLOW_ANONYMOUS !== '1') return json({ error: 'Sign in with GitHub to publish', signin: '/auth/github?next=add' }, 401);
  if (/^gh-\d+$/.test(un)) return json({ error: 'That username is reserved' }, 400);
  if (await store.hit('new:' + ip.slice(0, 16), Math.floor(now / 86400000)) > RATE.newUserPerDay) return json({ error: 'Too many new usernames from this network today' }, 429, { 'retry-after': '86400' });
  const token = hex(16);
  try { await store.createUser({ username: un, ...prof, token_hash: await sha(token), created_at: now }, comp); }
  catch (e) { if (e.code === 'EXISTS') return json({ error: 'That username was just taken' }, 409); throw e; }
  if (newCat) await store.addCat(newCat, un, now);
  return json({ ok: true, id: comp.id, status: 'pending', username: un, token, url: `/profile/user/${un}` }, 201);
}

async function deleteApi(req, u, id, store, now) {
  const comp = /^c[a-f0-9]{12}$/.test(id) ? await store.getComponent(id) : null;
  if (!comp) return json({ error: 'Not found' }, 404);
  const sess = await sessionUser(req, store, now);
  if (sess === comp.username) { if (!sameSite(req, u)) return json({ error: 'Cross-origin requests are not allowed' }, 403); }
  else if (!(await authed(req, await store.getUser(comp.username)))) return json({ error: 'Not allowed' }, 403);
  await store.removeComponent(id);
  return json({ ok: true });
}

// ---- Admin ----
// ADMIN_KEY is a Worker secret. For stronger protection also put /admin* behind Cloudflare Access.
const isAdmin = (req, key) => { const t = (/^Bearer (.{16,200})$/.exec(req.headers.get('authorization') || '') || [])[1]; return !!(key && t && same(t, key)); };

// Brute-force guard: one wrong key locks that network out of the admin API for 10 minutes, even if the right key follows.
// A request with no key at all (the page just opening) is not counted.
const ADMIN_LOCK_MS = 600000;
async function adminApi(req, u, p, store, now, env) {
  const lockKey = 'adminlock:' + (await sha(req.headers.get('cf-connecting-ip') || 'unknown')).slice(0, 16);
  const until = await store.lockedUntil(lockKey, now);
  if (until) return json({ error: 'Too many wrong keys. Try again later.', retry_after: Math.ceil((until - now) / 1000) }, 429, { 'retry-after': String(Math.ceil((until - now) / 1000)) });
  if (!isAdmin(req, env.ADMIN_KEY)) {
    if (/^Bearer\s+\S/.test(req.headers.get('authorization') || '')) {
      await store.lock(lockKey, now + ADMIN_LOCK_MS, now);
      return json({ error: 'Not allowed', locked_minutes: ADMIN_LOCK_MS / 60000 }, 403);
    }
    return json({ error: 'Not allowed' }, 403);
  }
  const m = req.method;
  if (p === '/api/admin/queue') {
    if (m !== 'GET') return json({ error: 'Method not allowed' }, 405, { allow: 'GET' });
    // Default tab is the pending queue (oldest first); approved and rejected list newest first.
    const want = u.searchParams.get('status'), status = ['approved', 'rejected'].includes(want) ? want : 'pending';
    const items = status === 'pending' ? await store.queue(LIMITS.queue) : await store.list({ status, limit: LIMITS.queue });
    return json({ status, counts: await store.counts(), categories: await store.listCats('pending'), items });
  }
  if (p === '/api/admin/export') {
    if (m !== 'GET') return json({ error: 'Method not allowed' }, 405, { allow: 'GET' });
    const afterAt = Math.max(0, Number(u.searchParams.get('after_at')) || 0), afterId = /^c[a-f0-9]{12}$/.test(u.searchParams.get('after_id') || '') ? u.searchParams.get('after_id') : '';
    return json(await store.exportApproved({ afterAt, afterId, limit: LIMITS.export }));
  }
  if (p === '/api/admin/category') {
    if (m !== 'POST') return json({ error: 'Method not allowed' }, 405, { allow: 'POST' });
    if (req.headers.get('origin') && req.headers.get('origin') !== u.origin) return json({ error: 'Cross-origin requests are not allowed' }, 403);
    let b; try { b = JSON.parse(await req.text()); } catch { b = null; }
    const status = { approve: 'approved', reject: 'rejected' }[b?.action];
    if (!status || !isCatName(b.name)) return json({ error: 'Invalid request' }, 400);
    return (await store.setCat(b.name, status)) ? json({ ok: true, status }) : json({ error: 'Not found' }, 404);
  }
  if (p === '/api/admin/review') {
    if (m !== 'POST') return json({ error: 'Method not allowed' }, 405, { allow: 'POST' });
    if (req.headers.get('origin') && req.headers.get('origin') !== u.origin) return json({ error: 'Cross-origin requests are not allowed' }, 403);
    let b; try { b = JSON.parse(await req.text()); } catch { b = null; }
    if (!b || typeof b !== 'object' || !/^c[a-f0-9]{12}$/.test(b.id || '')) return json({ error: 'Invalid request' }, 400);
    if (b.action === 'delete') return (await store.getComponent(b.id)) ? (await store.removeComponent(b.id), json({ ok: true })) : json({ error: 'Not found' }, 404);
    const status = { approve: 'approved', reject: 'rejected' }[b.action];
    if (!status) return json({ error: 'Invalid action' }, 400);
    if (status === 'approved') {
      const comp = await store.getComponent(b.id);
      if (comp && !(await allCats(store)).includes(comp.cat)) return json({ error: `Approve or reject the category "${comp.cat}" first` }, 409);
    }
    return (await store.setStatus(b.id, status, status === 'rejected' ? str(b.reason, LIMITS.reason) : '', now)) ? json({ ok: true, status }) : json({ error: 'Not found' }, 404);
  }
  return json({ error: 'Not found' }, 404);
}

async function route(req, store, now, env) {
  const u = new URL(req.url), p = u.pathname.replace(/\/+$/, '') || '/', m = req.method;
  const allow = (...ms) => (ms.includes(m) ? null : json({ error: 'Method not allowed' }, 405, { allow: ms.join(', ') }));
  let x;
  if (p === '/healthz') return json({ ok: true });
  if (p.startsWith('/auth/') || p === '/api/me' || p === '/api/me/claim' || p === '/api/sync') return authRoutes(req, u, p, store, now, env);
  if (p === '/') {
    const bad = allow('GET');
    if (bad) return bad;
    const cats = await allCats(store), f = filters(u, cats);
    return html(homePage(await store.list({ before: Number(u.searchParams.get('before')) || undefined, limit: LIMITS.page + 1, ...f }), f, cats));
  }
  if (p === '/admin') return allow('GET') || html(adminPage());
  if (p.startsWith('/api/admin/')) return adminApi(req, u, p, store, now, env);
  if (p === '/add-component') return allow('GET') || html(addPage('', await allCats(store)));
  // The app sends people here with their handle filled in.
  if ((x = p.match(/^\/user\/([A-Za-z0-9_-]{3,24})\/add-component$/))) return allow('GET') || html(addPage(x[1].toLowerCase(), await allCats(store)));
  if ((x = p.match(/^\/profile\/user\/([A-Za-z0-9_-]{3,24})$/))) {
    if ((x = allow('GET'))) return x;
    const un = p.split('/').pop().toLowerCase(), user = await store.getUser(un);
    if (!user) return html(notFoundPage(`No one goes by @${un} yet.`), 404);
    return html(profilePage(user, await store.list({ user: un, limit: LIMITS.api })));
  }
  if (p === '/api/components') {
    if (m === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '86400' } });
    if (m === 'GET') return listApi(req, u, store, now);
    if (m === 'POST') return createApi(req, u, store, now, env);
    return allow('GET', 'POST', 'OPTIONS');
  }
  if ((x = p.match(/^\/api\/components\/([^/]+)$/))) return allow('DELETE') || deleteApi(req, u, x[1], store, now);
  return p.startsWith('/api/') ? json({ error: 'Not found' }, 404) : html(notFoundPage('Page not found.'), 404);
}

export async function handle(req, store, now = Date.now(), env = {}) {
  try { return await secure(await route(req, store, now, env)); }
  catch (e) { console.error(e); return secure(json({ error: 'Server error' }, 500)); }
}
