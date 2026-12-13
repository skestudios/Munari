// Cloudflare D1 implementation of the store interface (see memstore.js for the in-memory twin).
// Keep both files in sync: same methods, same return shapes.

const COLS = 'id,username,name,cat,v,html,css,created_at,status,reason,reviewed_at,descr,tags';
const INSERT = `INSERT INTO components (${COLS}) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?`;
const vals = c => [c.id, c.username, c.name, c.cat, c.v, c.html, c.css, c.created_at, c.status, c.reason || '', c.reviewed_at || 0, c.descr || '', c.tags || ''];

export const d1Store = DB => ({
  // status: 'approved' (public default), 'pending', 'rejected', or 'all'.
  async list({ user, before, limit, status = 'approved' }) {
    const q = `SELECT ${COLS} FROM components WHERE (?1 IS NULL OR username=?1) AND (?2 IS NULL OR created_at<?2) AND (?4='all' OR status=?4) ORDER BY created_at DESC, id DESC LIMIT ?3`;
    return (await DB.prepare(q).bind(user ?? null, before ?? null, limit, status).all()).results;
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
    return DB.prepare('SELECT username,name,role,bio,token_hash,created_at FROM users WHERE username=?').bind(un).first();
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
  async hasDuplicate(username, html, css) {
    return !!(await DB.prepare("SELECT 1 AS x FROM components WHERE username=? AND html=? AND css=? AND status!='rejected' LIMIT 1").bind(username, html, css).first());
  },
  // Approved items reviewed after the cursor, in a stable order, for the weekly export.
  async exportApproved({ afterAt = 0, afterId = '', limit }) {
    const q = `SELECT ${COLS} FROM components WHERE status='approved' AND (reviewed_at>?1 OR (reviewed_at=?1 AND id>?2)) ORDER BY reviewed_at ASC, id ASC LIMIT ?3`;
    return (await DB.prepare(q).bind(afterAt, afterId, limit).all()).results;
  },
  // Fixed-window counter per key. Old windows are pruned opportunistically.
  async hit(key, win) {
    const r = await DB.prepare('INSERT INTO rate_limits (key,win,n) VALUES (?1,?2,1) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN win=excluded.win THEN n+1 ELSE 1 END, win=excluded.win RETURNING n').bind(key, win).first();
    if (Math.random() < 0.02) await DB.prepare('DELETE FROM rate_limits WHERE win < ?').bind(win - 2).run();
    return r.n;
  },
});
