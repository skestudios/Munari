// In-memory store with the same interface as d1store.js.
// Used by the tests and by the browser preview (preview/web.html). Never deployed.

export function memStore(state = { users: {}, comps: [], rates: {}, sessions: {}, states: {}, data: {} }, onChange = () => {}) {
  const done = v => { onChange(state); return v; };
  for (const k of ['sessions', 'states', 'data']) state[k] = state[k] || {};
  const norm = c => ({ reason: '', reviewed_at: 0, descr: '', tags: '', ...c });
  const byNew = (a, b) => b.created_at - a.created_at || (a.id < b.id ? 1 : -1);
  return {
    state,
    async list({ user, before, limit, status = 'approved', cat, q }) {
      const needle = q ? q.toLowerCase() : '';
      const hit = c => !needle || [c.name, c.tags, c.descr].some(s => String(s || '').toLowerCase().includes(needle));
      return state.comps.map(norm).filter(c => (!user || c.username === user) && (!before || c.created_at < before) && (status === 'all' || c.status === status) && (!cat || c.cat === cat) && hit(c))
        .sort(byNew).slice(0, limit);
    },
    async listCats(status) { return Object.values(state.cats || {}).filter(c => c.status === status).sort((a, b) => a.name.localeCompare(b.name)); },
    async getCat(name) { return (state.cats || {})[name.toLowerCase()]; },
    async addCat(name, username) { (state.cats ||= {})[name.toLowerCase()] ||= { name, username, status: 'pending' }; return done(); },
    async setCat(name, status) {
      const c = (state.cats || {})[name.toLowerCase()];
      if (!c) return done(false);
      c.status = status;
      if (status === 'rejected') for (const x of state.comps) if (x.cat === c.name) x.cat = 'Other';
      return done(true);
    },
    async queue(limit) {
      return state.comps.map(norm).filter(c => c.status === 'pending').sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : 1)).slice(0, limit);
    },
    async counts() {
      const out = { pending: 0, approved: 0, rejected: 0 };
      for (const c of state.comps) out[c.status] = (out[c.status] || 0) + 1;
      return out;
    },
    async getUser(un) { return state.users[un] ? { ...state.users[un] } : null; },
    // ---- GitHub accounts, sessions and synced data ----
    async getUserByGithub(id) { const u = Object.values(state.users).find(x => x.github_id === id); return u ? { ...u } : null; },
    async createGithubUser(u) {
      if (state.users[u.username] || Object.values(state.users).some(x => x.github_id === u.github_id)) throw Object.assign(new Error('exists'), { code: 'EXISTS' });
      state.users[u.username] = { username: u.username, name: '', role: '', bio: '', token_hash: '', created_at: u.created_at, github_id: u.github_id };
      return done(true);
    },
    async claimLegacy({ from, to, github_id, token_hash }) {
      const f = state.users[from], t = state.users[to];
      if (!f || f.github_id !== github_id || f.token_hash !== '' || state.comps.some(c => c.username === from)) return false;
      if (!t || t.github_id != null || !t.token_hash || t.token_hash !== token_hash) return false;
      for (const h of Object.keys(state.sessions)) if (state.sessions[h].username === from) delete state.sessions[h];
      delete state.data[from]; delete state.users[from];
      t.github_id = github_id; t.token_hash = '';
      return done(true);
    },
    async deleteUser(un) {
      for (const h of Object.keys(state.sessions)) if (state.sessions[h].username === un) delete state.sessions[h];
      delete state.data[un]; delete state.users[un];
      state.comps = state.comps.filter(c => c.username !== un);
      return done(true);
    },
    async putState(h, next, exp) { state.states[h] = { next, exp }; return done(); },
    async takeState(h, now) { const r = state.states[h]; delete state.states[h]; return r && r.exp > now ? r.next : null; },
    async addSession(h, username, exp, now, max) {
      for (const k of Object.keys(state.sessions)) if (state.sessions[k].exp < now) delete state.sessions[k];
      state.sessions[h] = { username, exp, created_at: now };
      const mine = Object.entries(state.sessions).filter(([, v]) => v.username === username).sort((a, b) => b[1].created_at - a[1].created_at || (a[0] < b[0] ? -1 : 1));
      for (const [k] of mine.slice(max)) delete state.sessions[k];
      return done();
    },
    async getSession(h, now) { const s = state.sessions[h]; return s && s.exp > now && state.users[s.username] ? s.username : null; },
    async delSession(h) { delete state.sessions[h]; return done(); },
    async delUserSessions(un) { for (const h of Object.keys(state.sessions)) if (state.sessions[h].username === un) delete state.sessions[h]; return done(); },
    async getData(un) { const r = state.data[un]; return r ? { rev: r.rev, data: JSON.parse(r.json) } : null; },
    async putData(un, json, rev, now) {
      const r = state.data[un];
      if (rev === 0) { if (r) return 0; state.data[un] = { rev: 1, json, updated_at: now }; return done(1); }
      if (!r || r.rev !== rev) return 0;
      state.data[un] = { rev: rev + 1, json, updated_at: now };
      return done(rev + 1);
    },
    async createUser(user, comp) {
      if (state.users[user.username]) throw Object.assign(new Error('exists'), { code: 'EXISTS' });
      state.users[user.username] = { ...user };
      state.comps.push(norm(comp));
      return done(true);
    },
    async addComponent(comp, profile, max, maxPending) {
      const mine = state.comps.filter(c => c.username === comp.username);
      if (mine.length >= max) return 'cap';
      if (mine.filter(c => c.status === 'pending').length >= maxPending) return 'pending';
      state.comps.push(norm(comp));
      const u = state.users[comp.username];
      for (const k of ['name', 'role', 'bio']) if (profile[k]) u[k] = profile[k];
      return done('ok');
    },
    async getComponent(id) { const c = state.comps.find(x => x.id === id); return c ? norm(c) : null; },
    async removeComponent(id) { state.comps = state.comps.filter(c => c.id !== id); return done(true); },
    async setStatus(id, status, reason, now) {
      const c = state.comps.find(x => x.id === id);
      if (!c) return false;
      Object.assign(c, { status, reason, reviewed_at: now });
      return done(true);
    },
    async hasDuplicate(username, html, css, js = '', files = '') {
      return state.comps.some(c => c.username === username && c.html === html && c.css === css && (c.js || '') === js && (c.files || '') === files && c.status !== 'rejected');
    },
    async exportApproved({ afterAt = 0, afterId = '', limit }) {
      return state.comps.map(norm).filter(c => c.status === 'approved' && (c.reviewed_at > afterAt || (c.reviewed_at === afterAt && c.id > afterId)))
        .sort((a, b) => a.reviewed_at - b.reviewed_at || (a.id < b.id ? -1 : 1)).slice(0, limit);
    },
    async lockedUntil(key, now) { const r = state.rates[key]; if (r && r.win > now) return r.win; delete state.rates[key]; return 0; },
    async lock(key, until) { state.rates[key] = { win: until, n: 1 }; return done(); },
    async hit(key, win) {
      const r = state.rates[key];
      state.rates[key] = r && r.win === win ? { win, n: r.n + 1 } : { win, n: 1 };
      return done(state.rates[key].n);
    },
  };
}
