// Fitted apps in a site: what's kept about an app's size, and the HTML and CSS it writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { add, newProject } from '../src/core/tree.js';
import { siteCss, siteFiles, linesToText } from '../src/core/generate.js';
import { readSaved, saveText } from '../src/core/file.js';
import { replaceApp, appSize } from '../src/core/apps.js';
import { readAppUploadBytes } from '../src/ui/app-upload.js';
import { readApp } from '../src/app-ai-bundle.js';

const APP = { version: 4, name: 'Strip', device: 'wide', variables: [], screens: [{ id: 's', name: 'Home', objects: [{ name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'o', x: 0, y: 100, w: 100, h: 50 }] }], events: [] }] };
const upload = (app) => readAppUploadBytes(new TextEncoder().encode(JSON.stringify(app)), 'strip.app.json');

function site(entry) {
  const project = newProject('Site');
  project.apps = [{ slug: 'strip', name: 'Strip', device: 'wide', data: 'data:application/json;base64,e30=', ...entry }];
  add(project.pages[0], null, 'app').props.app = 'strip';
  return project;
}
const reopen = (project) => readSaved(new TextEncoder().encode(saveText(project))).project ?? readSaved(new TextEncoder().encode(saveText(project)));

test('adding an app reads its fitted shape, or how much empty space it has', async () => {
  assert.deepEqual((await upload({ ...APP, fit: 16 })).fit, [1200, 166]);
  const off = await upload(APP);
  assert.equal(off.fit, undefined);
  assert.equal(off.spare, 570);
});

test('a fitted app gets its own class and shape; one that isn’t writes what it always did', () => {
  const plain = site({}), fitted = site({ fit: [1200, 166] });
  const index = (p) => siteFiles(p).find((f) => f.name === 'index.html').text;
  assert.match(index(fitted), /<iframe class="app-frame app-frame-wide app-fit-strip" src="apps\/strip\/index\.html"/);
  assert.match(linesToText(siteCss(fitted)), /\.app-frame-wide \{[^}]*\}[\s\S]*\.app-fit-strip \{\n  aspect-ratio: 1200 \/ 166;\n\}/);
  assert.doesNotMatch(index(plain) + linesToText(siteCss(plain)), /app-fit/);
  assert.equal(index(site({ spare: 570 })), index(plain));
  assert.equal(linesToText(siteCss(site({ spare: 570 }))), linesToText(siteCss(plain)));
});

test('the site file keeps a sensible shape and drops a bad one', () => {
  const kept = (entry) => reopen(site(entry)).apps[0];
  assert.deepEqual(kept({ fit: [1200, 166] }).fit, [1200, 166]);
  assert.equal(kept({ spare: 570 }).spare, 570);
  for (const fit of [[1200], [0, 5], [1200, 1.5], 'x', [1200, '166'], [1200, 99999]]) assert.equal(kept({ fit }).fit, undefined, JSON.stringify(fit));
  assert.deepEqual(appSize({ spare: -1 }), {});
});

test('Replace takes the new app’s shape, and removes an old one', () => {
  const project = site({ fit: [1200, 166] });
  replaceApp(project, 'strip', { name: 'Strip', device: 'wide', data: 'd', spare: 570 });
  assert.equal(project.apps[0].fit, undefined);
  assert.equal(project.apps[0].spare, 570);
  replaceApp(project, 'strip', { name: 'Strip', device: 'wide', data: 'd', fit: [1200, 200] });
  assert.deepEqual(project.apps[0].fit, [1200, 200]);
  assert.equal(project.apps[0].spare, undefined);
});

test('an app made with a page starts fitted, unless its text says how much space', () => {
  const text = (line) => '```markdown\n# App Strip\n' + line + '# Screen Home\n- Go: button; text: "Go"\n```';
  assert.equal(readApp(text('')).project.fit, 16);
  assert.equal(readApp(text('- fit: 40\n')).project.fit, 40);
});

test('saving keeps what was read from the app: its messages as well as its shape', () => {
  const messages = { sends: ['chordChosen'], listens: ['showChord'], choices: { chordChosen: ['C', 'G'] } };
  assert.deepEqual(reopen(site({ messages, fit: [1200, 166] })).apps[0].messages, messages);
  assert.equal(reopen(site({ spare: 570 })).apps[0].spare, 570);
});
