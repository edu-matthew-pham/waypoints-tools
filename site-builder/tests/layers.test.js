// src/core/ has no DOM and imports only itself, so it can be tested here and later share design text with event-core/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('core/ imports only core/ and touches no browser things', () => {
  const dir = new URL('../src/core/', import.meta.url);
  for (const name of readdirSync(dir)) {
    const code = readFileSync(new URL(name, dir), 'utf8');
    for (const [, from] of code.matchAll(/from ['"]([^'"]+)['"]/g)) assert.match(from, /^\.\/[a-z-]+\.js$/, `${name} imports ${from}`);
    assert.doesNotMatch(code, /\b(document|window|localStorage)\./, name);
  }
});
