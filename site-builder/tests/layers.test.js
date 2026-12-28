// src/core/ has no DOM and imports only itself and the bundled CSS parser, so it can be tested here and later share design text with event-core/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('core/ imports only core/ (and css-tree in the CSS analyser) and touches no browser things', () => {
  const dir = new URL('../src/core/', import.meta.url);
  for (const name of readdirSync(dir)) {
    const code = readFileSync(new URL(name, dir), 'utf8');
    for (const [, from] of code.matchAll(/from ['"]([^'"]+)['"]/g)) {
      // The CSS parser is local, bundled and DOM-free. Only the analyser may import it.
      if (name === 'custom-css.js' && from === 'css-tree') continue;
      // Behaviour uses the shared DOM-free event sheet validator.
      // The generator serialises a self-contained DOM adapter; it never calls it.
      if (name === 'behaviour-script.js' && from === '../behaviour-dom.js') continue;
      if (name === 'one-chosen-script.js' && from === '../one-chosen.js') continue; // the same, for One chosen
      if (name === 'full-screen-script.js' && from === '../full-screen.js') continue; // the same, for full screen
      if (name === 'site-values-script.js' && from === '../site-values.js') continue; // and for site values
      if (name === 'behaviour.js' && ['../../../event-core/events.js', '../../../event-core/dictionary.js'].includes(from)) continue;
      if (name === 'events-text.js' && from === '../../../event-core/event-text.js') continue; // both tools' event text goes through it
      if (['apps-text.js', 'starters.js'].includes(name) && from === '../../../shared/media.js') continue; // turns bytes into a data: address
      if (name === 'behaviour-slots.js' && from === '../../../event-core/slots.js') continue;
      if (from === "../../../shared/app-messages.js") continue;
      if (from === "../../../shared/app-size.js") continue; // how tall an app is: both tools ask the same code
      assert.match(from, /^\.\/[a-z-]+\.js$/, `${name} imports ${from}`);
    }
    assert.doesNotMatch(code, /\b(document|window|localStorage)\./, name);
  }
});
