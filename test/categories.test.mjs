import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/app.js';
import { memStore } from '../src/memstore.js';

const env = { ALLOW_ANONYMOUS: '1', ADMIN_KEY: 'k'.repeat(20) };
const call = (s, path, body, admin) => handle(new Request('https://x.test' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json', ...(admin ? { authorization: 'Bearer ' + env.ADMIN_KEY } : {}) }, body: JSON.stringify(body) } : undefined), s, Date.now(), env);
const comp = { username: 'alice', name: 'Scroller', cat: '+', newCat: 'Scroll effects', v: 40, html: '<b>x</b>', license: true };

for (const action of ['approve', 'reject']) test('suggested category: ' + action, async () => {
  const s = memStore();
  const { id } = await (await call(s, '/api/components', comp)).json();
  assert.doesNotMatch(await (await call(s, '/add-component')).text(), /Scroll effects<\/option>/);
  assert.equal((await call(s, '/api/admin/review', { id, action: 'approve' }, true)).status, 409);
  assert.equal((await call(s, '/api/admin/category', { name: 'Scroll effects', action }, true)).status, 200);
  assert.equal(s.state.comps[0].cat, action === 'approve' ? 'Scroll effects' : 'Other');
  assert.equal((await call(s, '/api/admin/review', { id, action: 'approve' }, true)).status, 200);
});

test('category approval needs the admin key, and bad names are refused', async () => {
  const s = memStore();
  assert.equal((await call(s, '/api/admin/category', { name: 'Cards', action: 'approve' })).status, 403);
  assert.equal((await call(s, '/api/components', { ...comp, newCat: '../x' })).status, 400);
});
