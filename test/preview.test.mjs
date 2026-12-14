import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// The zero-install previews inline every script into one HTML file. A stray "<!--" or "</script>" inside a script
// makes the browser swallow the rest of the page, so check each inline script ends where it should and parses.
test('built previews have inline scripts that terminate and parse', () => {
  execFileSync(process.execPath, ['scripts/build-preview.mjs'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
  for (const f of ['preview/web.html', 'preview/app.html']) {
    const html = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    const i = html.indexOf('<!--');
    assert.ok(i < 0 || !html.slice(i).includes('<script'), f + ' has a comment opener before a script tag');
    let n = 0;
    for (const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      if (/type="module"/.test(m[0].slice(0, 40))) continue;
      assert.doesNotMatch(m[1], /<\/script>\s*<\/body>\s*<\/html>/, f + ' script ran past its end');
      assert.doesNotThrow(() => new Function(m[1]), f + ' script ' + n);
      n++;
    }
    assert.ok(n >= 1, f + ' has inline scripts');
  }
});
