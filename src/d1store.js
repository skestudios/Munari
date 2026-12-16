// Cloudflare D1 implementation of the store interface (see memstore.js for the in-memory twin).
// Keep both files in sync: same methods, same return shapes.

const COLS = 'id,username,name,cat,v,html,css,js,lang,files,created_at,status,reason,reviewed_at,descr,tags';
const INSERT = `INSERT INTO components (${COLS}) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?`;
const vals = c => [c.id, c.username, c.name, c.cat, c.v, c.html, c.css, c.js || '', c.lang || 'web', c.files || '', c.created_at, c.status, c.reason || '', c.reviewed_at || 0, c.descr || '', c.tags || ''];

export const d1Store = DB => ({
  // status: 'approved' (public default), 'pending', 'rejected', or 'all'.
  // cat: exact category. q: text matched against name, tags and description (LIKE wildcards escaped).
  async list({ user, before, limit, status = 'approved', cat, q }) {
    const like = q ? '%' + q.replace(/[\\%_]/g, '\\$&') + '%' : null;
    const sql = `SELECT ${COLS} FROM components WHERE (?1 IS NULL OR username=?1) AND (?2 IS NULL OR created_at<?2) AND (?4='all' OR status=?4) AND (?5 IS NULL OR cat=?5) AND (?6 IS NULL OR name LIKE ?6 ESCAPE '\\' OR tags LIKE ?6 ESCAPE '\\' OR descr LIKE ?6 ESCAPE '\\') ORDER BY created_at DESC, id DESC LIMIT ?3`;
    return (await DB.prepare(sql).bind(user ?? null, before ?? null, limit, status, cat ?? null, like).all()).results;
  },
  // Oldest first, so the admin works through the queue in order.
  async queue(limit) {
    return (await DB.prepare(`SELECT ${COLS} FROM components WHERE status='pending' ORDER BY created_at ASC, id ASC LIMIT ?`).bind(limit).all()).results;
  },
  async counts() {
    const rows = (await DB.prepare('SELECT status, COUNT(*) AS n FROM components GROUP BY status').all()).results;
    const out = { pending: 0, approved: 0, rejected: 0 };
    for (const r of rows) out[r.status] = r.n;
    return out;
  },
  getUser(un) {
    return DB.prepare('SELECT username,name,role,bio,token_hash,created_at,github_id FROM users WHERE username=?').bind(un).first();
  },
  // ---- GitHub accounts, sessions and synced data ----
  getUserByGithub(id) {
    return DB.prepare('SELECT username,name,role,bio,token_hash,created_at,github_id FROM users WHERE github_id=?').bind(id).first();
  },
  // GitHub accounts have no token: the empty hash can never match a Bearer token.
  async createGithubUser(u) {
    try {
      await DB.prepare("INSERT INTO users (username,name,role,bio,token_hash,created_at,github_id) VALUES (?,'','','','',?,?)").bind(u.username, u.created_at, u.github_id).run();
      return true;
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e?.message))) throw Object.assign(new Error('exists'), { code: 'EXISTS' });
      throw e;
    }
  },
  // Moves a signed-in GitHub account onto an old token account (proved by its token). Returns true on success.
  async claimLegacy({ from, to, github_id, token_hash }) {
    const r = await DB.batch([
      DB.prepare('DELETE FROM sessions WHERE username=?').bind(from),
      DB.prepare('DELETE FROM user_data WHERE username=?').bind(from),
      DB.prepare("DELETE FROM users WHERE username=?1 AND github_id=?2 AND token_hash='' AND NOT EXISTS (SELECT 1 FROM components WHERE username=?1) AND EXISTS (SELECT 1 FROM users WHERE username=?3 AND github_id IS NULL AND token_hash=?4)").bind(from, github_id, to, token_hash),
      DB.prepare("UPDATE users SET github_id=?1, token_hash='' WHERE username=?2 AND github_id IS NULL AND token_hash=?3 AND token_hash!=''").bind(github_id, to, token_hash),
    ]);
    return r[3].meta.changes > 0;
  },
  async deleteUser(un) {
    await DB.batch([
      DB.prepare('DELETE FROM sessions WHERE username=?').bind(un),
      DB.prepare('DELETE FROM user_data WHERE username=?').bind(un),
      DB.prepare('DELETE FROM components WHERE username=?').bind(un),
      DB.prepare('DELETE FROM users WHERE username=?').bind(un),
    ]);
    return true;
  },
  async putState(h, next, exp) {
    await DB.prepare('DELETE FROM oauth_states WHERE exp<?').bind(Date.now()).run();
    await DB.prepare('INSERT INTO oauth_states (h,next,exp) VALUES (?,?,?)').bind(h, next, exp).run();
  },
  // One use only: the row is deleted as it is read.
  async takeState(h, now) {
    const r = await DB.prepare('DELETE FROM oauth_states WHERE h=? RETURNING next,exp').bind(h).first();
    return r && r.exp > now ? r.next : null;
  },
  async addSession(h, username, exp, now, max) {
    await DB.batch([
      DB.prepare('DELETE FROM sessions WHERE exp<?').bind(now),
      DB.prepare('INSERT INTO sessions (h,username,exp,created_at) VALUES (?,?,?,?)').bind(h, username, exp, now),
      DB.prepare('DELETE FROM sessions WHERE username=?1 AND h NOT IN (SELECT h FROM sessions WHERE username=?1 ORDER BY created_at DESC, h LIMIT ?2)').bind(username, max),
    ]);
  },
  async getSession(h, now) {
    const r = await DB.prepare('SELECT s.username AS u FROM sessions s JOIN users x ON x.username=s.username WHERE s.h=? AND s.exp>?').bind(h, now).first();
    return r ? r.u : null;
  },
  async delSession(h) { await DB.prepare('DELETE FROM sessions WHERE h=?').bind(h).run(); },
  async delUserSessions(un) { await DB.prepare('DELETE FROM sessions WHERE username=?').bind(un).run(); },
  async getData(un) {
    const r = await DB.prepare('SELECT rev,data FROM user_data WHERE username=?').bind(un).first();
    if (!r) return null;
    try { return { rev: r.rev, data: JSON.parse(r.data) }; } catch { return null; }
  },
  // Optimistic lock: succeeds only if `rev` is still the stored revision. Returns the new revision, or 0 on conflict.
  async putData(un, json, rev, now) {
    if (rev === 0) {
      const r = await DB.prepare('INSERT OR IGNORE INTO user_data (username,rev,data,updated_at) VALUES (?,1,?,?)').bind(un, json, now).run();
      return r.meta.changes ? 1 : 0;
    }
    const r = await DB.prepare('UPDATE user_data SET rev=rev+1,data=?,updated_at=? WHERE username=? AND rev=?').bind(json, now, un, rev).run();
    return r.meta.changes ? rev + 1 : 0;
  },
  async createUser(u, c) {
    try {
      await DB.batch([
        DB.prepare('INSERT INTO users (username,name,role,bio,token_hash,created_at) VALUES (?,?,?,?,?,?)').bind(u.username, u.name, u.role, u.bio, u.token_hash, u.created_at),
        DB.prepare(INSERT).bind(...vals(c)),
      ]);
      return true;
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e?.message))) throw Object.assign(new Error('exists'), { code: 'EXISTS' });
      throw e;
    }
  },
  // Both caps are enforced inside the INSERT so concurrent requests cannot exceed them.
  // Returns 'ok', 'cap' (total) or 'pending' (too many awaiting review).
  async addComponent(c, p, max, maxPending) {
    const r = await DB.prepare(`${INSERT} WHERE (SELECT COUNT(*) FROM components WHERE username=?) < ? AND (SELECT COUNT(*) FROM components WHERE username=? AND status='pending') < ?`)
      .bind(...vals(c), c.username, max, c.username, maxPending).run();
    if (!r.meta.changes) {
      const n = await DB.prepare("SELECT COUNT(*) AS n FROM components WHERE username=? AND status='pending'").bind(c.username).first();
      return n.n >= maxPending ? 'pending' : 'cap';
    }
    if (p.name || p.role || p.bio) {
      await DB.prepare("UPDATE users SET name=COALESCE(NULLIF(?,''),name),role=COALESCE(NULLIF(?,''),role),bio=COALESCE(NULLIF(?,''),bio) WHERE username=?").bind(p.name, p.role, p.bio, c.username).run();
    }
    return 'ok';
  },
  getComponent(id) { return DB.prepare(`SELECT ${COLS} FROM components WHERE id=?`).bind(id).first(); },
  async removeComponent(id) { await DB.prepare('DELETE FROM components WHERE id=?').bind(id).run(); return true; },
  async setStatus(id, status, reason, now) {
    const r = await DB.prepare('UPDATE components SET status=?,reason=?,reviewed_at=? WHERE id=?').bind(status, reason, now, id).run();
    return r.meta.changes > 0;
  },
  // Before migration 005 the table is missing: browsing keeps working with the built-in categories.
  async listCats(status) {
    try { return (await DB.prepare('SELECT name,username,status FROM categories WHERE status=? ORDER BY name').bind(status).all()).results; }
    catch (e) { if (/no such table/i.test(String(e?.message))) return []; throw e; }
  },
  getCat(name) { return DB.prepare('SELECT name,username,status FROM categories WHERE name=?').bind(name).first(); },
  async addCat(name, username, now) { await DB.prepare('INSERT OR IGNORE INTO categories (name,username,status,created_at) VALUES (?,?,\'pending\',?)').bind(name, username, now).run(); },
  // Rejecting a category moves its components to Other.
  async setCat(name, status) {
    const r = await DB.prepare('UPDATE categories SET status=? WHERE name=?').bind(status, name).run();
    if (r.meta.changes && status === 'rejected') await DB.prepare("UPDATE components SET cat='Other' WHERE cat=?").bind(name).run();
    return r.meta.changes > 0;
  },
  async hasDuplicate(username, html, css, js = '', files = '') {
    return !!(await DB.prepare("SELECT 1 AS x FROM components WHERE username=? AND html=? AND css=? AND js=? AND files=? AND status!='rejected' LIMIT 1").bind(username, html, css, js, files).first());
  },
  // Approved items reviewed after the cursor, in a stable order, for the weekly export.
  async exportApproved({ afterAt = 0, afterId = '', limit }) {
    const q = `SELECT ${COLS} FROM components WHERE status='approved' AND (reviewed_at>?1 OR (reviewed_at=?1 AND id>?2)) ORDER BY reviewed_at ASC, id ASC LIMIT ?3`;
    return (await DB.prepare(q).bind(afterAt, afterId, limit).all()).results;
  },
  // Admin lockouts reuse rate_limits: win holds the unlock time (ms since epoch).
  async lockedUntil(key, now) {
    const r = await DB.prepare('SELECT win FROM rate_limits WHERE key = ?1').bind(key).first();
    if (r && r.win > now) return r.win;
    if (r) await DB.prepare('DELETE FROM rate_limits WHERE key = ?1').bind(key).run();
    return 0;
  },
  async lock(key, until, now) {
    await DB.prepare('INSERT INTO rate_limits (key,win,n) VALUES (?1,?2,1) ON CONFLICT(key) DO UPDATE SET win=excluded.win, n=1').bind(key, until).run();
    await DB.prepare("DELETE FROM rate_limits WHERE key LIKE 'adminlock:%' AND win < ?1").bind(now).run();
  },
  // Fixed-window counter per key. Old windows are pruned opportunistically.
  async hit(key, win) {
    const r = await DB.prepare('INSERT INTO rate_limits (key,win,n) VALUES (?1,?2,1) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN win=excluded.win THEN n+1 ELSE 1 END, win=excluded.win RETURNING n').bind(key, win).first();
    if (Math.random() < 0.02) await DB.prepare('DELETE FROM rate_limits WHERE win < ?').bind(win - 2).run();
    return r.n;
  },
});
