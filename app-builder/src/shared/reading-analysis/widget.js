// HAX Reading Analysis is optional; this module is bundled only into its self-contained widget page.
import '@haxtheweb/reading-analysis/reading-analysis.js';
import { componentIds } from '@haxtheweb/user-action/lib/xapi.js';
import { SimpleIconsetStore } from '@haxtheweb/simple-icon/lib/simple-iconset.js';
import { attachEmbedAdapter } from '../component-adapter.js';

// Inline icons supplied at build time, using HAX's own icon registry.
for (const [set, icons] of Object.entries(__WP_READING_ICONS__)) {
  SimpleIconsetStore.registerIconset(set, icons);
}
const config = JSON.parse(document.getElementById('reading-config').textContent);
const passage = document.createElement('reading-analysis');
passage.setAttribute('question', config.question);
passage.setAttribute('mode', 'one');
passage.setAttribute('unit', 'sentence');
passage.setAttribute('max-attempts', '0');
const paragraph = document.createElement('p');
paragraph.textContent = config.sentences.join(' ');
passage.append(paragraph);
const key = document.createElement('input');
key.setAttribute('data-select-one', '');
key.setAttribute('data-targets', componentIds(config.sentences.map(s => 'sentence:' + s))[config.answer]);
passage.append(key);
// HAX emits a local xAPI record. Do not forward it or the learner's selected text to the host.
passage.addEventListener('user-engagement', event => event.stopPropagation());
attachEmbedAdapter(passage, {
  properties: { question: (el, value) => { if (typeof value === 'string') el.question = value; } },
  actions: { retry: (el, value) => { if (value === true) el.resetAnswer(); } },
  events: { 'question-element-state': detail => ({
    attempts: detail.attempts,
    correct: detail.correct,
    result: detail.correct ? 'Correct' : 'Try again',
  }) },
});
document.querySelector('main').append(passage);
