// The event text guide's Try it apps (src/core/block-try.js): one per block example, each valid, naming only what it
// has, with formulas that check, and short enough for a link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tryApp } from '../src/core/block-try.js';
import { EXAMPLES } from '../src/core/block-examples.js';
import { entryFor } from '../src/core/catalog.js';
import { checkProject, exprScopeFor } from '../src/core/project.js';
import { check } from '../src/core/expr.js';
import { encodeApp, canShareByLink } from '../src/core/share-link.js';

const walk = (events, f) => events.forEach((e) => { e.conds.forEach((c) => f('cond', c)); e.actions.forEach((a) => f('act', a)); walk(e.children, f); });

test('every block example has a Try it app that checks (or says why not)', async () => {
  const none = [];
  for (const kind of ['cond', 'act']) {
    for (const [item] of EXAMPLES[kind]) {
      const app = tryApp(kind, item);
      if (!app) { none.push(item.type); continue; }
      const p = checkProject(structuredClone(app));
      assert.ok(canShareByLink(p), `${item.type}: can't go in a link`);
      const where = [...p.screens.map((s) => [s, s.events, null]), ...(p.functions || []).map((fn) => [p.screens[0], fn.events, fn])];
      for (const [screen, events, fn] of where) {
        const scope = exprScopeFor(p, screen, fn);
        walk(events, (k, it) => {
          const entry = entryFor(k, it.type);
          assert.ok(entry, `${item.type}: unknown block ${it.type}`);
          for (const prm of entry.params) {
            const v = it[prm.name];
            const at = `${item.type} › ${it.type}.${prm.name}`;
            if (prm.type === 'object') assert.ok(screen.objects.some((o) => o.name === v), `${at}: no object ${v}`);
            if (['list', 'table', 'variable'].includes(prm.type)) assert.ok(p.variables.some((x) => x.name === v), `${at}: no ${prm.type} ${v}`);
            if (prm.type === 'function') assert.ok((p.functions || []).some((x) => x.name === v), `${at}: no function ${v}`);
            const formulas = prm.type === 'expr' ? [v] : ['fields', 'args'].includes(prm.type) ? Object.values(v || {}) : [];
            for (const src of formulas) { const err = check(src, scope); assert.ok(!err, `${at}: ${src} → ${err?.message ?? err}`); }
          }
        });
      }
      const link = await encodeApp(app);
      assert.ok(link.length < 4000, `${item.type}: link is ${link.length} characters`);
    }
  }
  assert.deepEqual(none.sort(), ['onEmbedSends', 'sendToEmbed', 'setImage', 'setVideo']); // setImage: the "my dog" (uploaded) one
});
