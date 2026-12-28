import test from 'node:test';
import assert from 'node:assert/strict';
import { bindComponent } from '../src/shared/component-adapter.js';
import { readingPage } from '../src/templates/reading-analysis.js';

test('component adapter exposes only declared primitive outputs and inputs, and disconnects', () => {
  const element = new EventTarget(), sent = [];
  const binding = bindComponent(element, {
    properties: { label: (el, value) => el.label = value },
    actions: { retry: (el, value) => el.retried = value },
    events: { answer: detail => ({ correct: detail.correct, hidden: detail.raw }) },
  }, (name, value) => sent.push([name, value]));
  element.dispatchEvent(new CustomEvent('answer', { detail: { correct: true, raw: { student: 'not forwarded' } } }));
  assert.deepEqual(sent, [['correct', true]]);
  binding.receive('label', 'new'); binding.receive('retry', true);
  binding.receive('unknown', 'data'); binding.receive('label', {});
  assert.equal(element.label, 'new'); assert.equal(element.retried, true);
  binding.disconnect();
  element.dispatchEvent(new CustomEvent('answer', { detail: { correct: false } }));
  assert.equal(sent.length, 1);
});

test('reading configuration is safely embedded as JSON, not executable HTML', () => {
  const page = readingPage('<script type="application/json">__WP_READING_CONFIG__</script>', { question: '</script><script>alert(1)</script>' });
  const html = Buffer.from(page.split(',')[1], 'base64').toString('utf8');
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  assert.ok(html.includes('\\u003c/script>'));
});

test('template catalogue demonstrates each enabled extension family', async () => {
  const { EXTENSION_LIST } = await import('../src/core/extensions.js');
  const { TEMPLATES, buildTemplate } = await import('../src/templates.js');
  const covered = new Set(TEMPLATES.flatMap(t => buildTemplate(t.id).extensions || []));
  assert.deepEqual(EXTENSION_LIST.filter(ext => !covered.has(ext.id)).map(ext => ext.id), ['online', 'supabase']); // these need a Google Sheet or Supabase project of the maker's own
});
