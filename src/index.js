// Cloudflare Worker entry point.
import { handle } from './app.js';
import { d1Store } from './d1store.js';

export default {
  fetch: (req, env) => handle(req, d1Store(env.DB), Date.now(), env),
};
