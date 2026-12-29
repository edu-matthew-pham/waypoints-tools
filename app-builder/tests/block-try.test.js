// The event text guide's Try it apps (src/core/block-try.js): one per block example, each valid, naming only what it
// has, with formulas that check, and short enough for a link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tryApp, tryElse, tryNest } from '../src/core/block-try.js';
import { EXAMPLES } from '../src/core/block-examples.js';
import { entryFor } from '../src/core/catalog.js';
import { checkProject, exprScopeFor } from '../src/core/project.js';
import { check } from '../../event-core/expr.js';
import { encodeApp, canShareByLink } from '../src/core/share-link.js';
import { GUIDE_APPS, guideAppText } from '../src/core/guide-apps.js';

const walk = (events, f) => events.forEach((e) => { e.conds.forEach((c) => f('cond', c)); e.actions.forEach((a) => f('act', a)); walk(e.children, f); });

async function checkApp(app, label) {
  const p = checkProject(structuredClone(app));
  assert.ok(canShareByLink(p), `${label}: can't go in a link`);
  const where = [...p.screens.map((s) => [s, s.events, null]), ...(p.functions || []).map((fn) => [p.screens[0], fn.events, fn])];
  for (const [screen, events, fn] of where) {
    const scope = exprScopeFor(p, screen, fn);
    walk(events, (k, it) => {
      const entry = entryFor(k, it.type);
      assert.ok(entry, `${label}: unknown block ${it.type}`);
      for (const prm of entry.params) {
        const v = it[prm.name];
        const at = `${label} › ${it.type}.${prm.name}`;
        if (prm.type === 'object') assert.ok(screen.objects.some((o) => o.name === v), `${at}: no object ${v}`);
        if (['list', 'table', 'variable'].includes(prm.type)) assert.ok(p.variables.some((x) => x.name === v), `${at}: no ${prm.type} ${v}`);
        if (prm.type === 'function') assert.ok([...(p.functions || []), ...(p.codes || [])].some((x) => x.name === v), `${at}: no function ${v}`);
        const formulas = prm.type === 'expr' ? [v] : ['fields', 'args'].includes(prm.type) ? Object.values(v || {}) : [];
        for (const src of formulas) { const err = check(src, scope); assert.ok(!err, `${at}: ${src} → ${err?.message ?? err}`); }
      }
    });
  }
}

test('every block example has a Try it app that checks (or says why not)', async () => {
  const none = [];
  for (const kind of ['cond', 'act']) {
    for (const [item] of EXAMPLES[kind]) {
      const app = tryApp(kind, item);
      if (!app) { none.push(item.type); continue; }
      await checkApp(app, item.type);
      const link = await encodeApp(app);
      assert.ok(link.length < 4000, `${item.type}: link is ${link.length} characters`);
    }
  }
  assert.deepEqual(none.sort(), ['classifyPicture', 'importAnswers', 'importAnswers', 'importBackup', 'onBackupRestored', 'onEmbedSends', 'onMidiCC', 'onMidiNote', 'onMidiNoteOff', 'onModelReady', 'onTableFailed', 'onTableLoaded', 'openForm', 'openSheet', 'refreshTable', 'sendToEmbed', 'setImage', 'setVideo']); // setImage: the "my dog" (uploaded) one
});

test('the guide\'s section apps check, and their event text is printed from them', async () => {
  for (const [id, { app, steps }] of Object.entries(GUIDE_APPS)) {
    await checkApp(app, id);
    assert.ok(guideAppText(app).startsWith('## '), id);
    const names = app.screens.flatMap((x) => x.objects.map((o) => o.name));
    for (const st of steps) assert.ok(names.includes(st.click || st.draw), `${id}: no object ${st.click || st.draw}`);
    assert.ok((await encodeApp(app)).length < 4000, id);
  }
});

test('Else and Else if have Try it apps that check', async () => {
  for (const t of ['else', 'elseIf']) await checkApp(tryElse(t), t);
  for (const t of ['sub', 'after', 'always']) await checkApp(tryNest(t), t);
});
