// In-memory store with the same interface as d1store.js.
// Used by the tests and by the browser preview (preview/web.html). Never deployed.

export function memStore(state = { users: {}, comps: [], rates: {} }, onChange = () => {}) {
  const done = v => { onChange(state); return v; };
  const norm = c => ({ reason: '', reviewed_at: 0, descr: '', tags: '', ...c });
  const byNew = (a, b) => b.created_at - a.created_at || (a.id < b.id ? 1 : -1);
  return {
    state,
    async list({ user, before, limit, status = 'approved' }) {
      return state.comps.map(norm).filter(c => (!user || c.username === user) && (!before || c.created_at < before) && (status === 'all' || c.status === status))
        .sort(byNew).slice(0, limit);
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
    async hasDuplicate(username, html, css) {
      return state.comps.some(c => c.username === username && c.html === html && c.css === css && c.status !== 'rejected');
    },
    async exportApproved({ afterAt = 0, afterId = '', limit }) {
      return state.comps.map(norm).filter(c => c.status === 'approved' && (c.reviewed_at > afterAt || (c.reviewed_at === afterAt && c.id > afterId)))
        .sort((a, b) => a.reviewed_at - b.reviewed_at || (a.id < b.id ? -1 : 1)).slice(0, limit);
    },
    async hit(key, win) {
      const r = state.rates[key];
      state.rates[key] = r && r.win === win ? { win, n: r.n + 1 } : { win, n: 1 };
      return done(state.rates[key].n);
    },
  };
}
