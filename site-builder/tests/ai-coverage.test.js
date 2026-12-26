// The AI's instructions have to cover what Site Builder can do. Add a part, a setting or an event and this fails until the
// prompt mentions it, or it's added to LEFT_OUT here with the reason an AI shouldn't use it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt } from '../src/core/ai-prompt.js';
import { FORMS, FORM_BOXES, OWN_LOOK } from '../src/core/site-text.js';
import { TYPES } from '../src/core/types.js';
import { CORNERS, HEADINGS, COLOURS, STYLES } from '../src/core/looks.js';
import { PICTURES } from '../src/core/pictures.js';
import { SITE_CATALOG } from '../src/core/behaviour.js';
import { STYLES as EVENT_STYLES } from '../src/core/class-style.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { buildCombinedPrompt, readCombinedReply } from '../src/core/site-app-ai.js';
import { appAi } from '../src/app-ai-bundle.js';

const LEFT_OUT = {
  html: 'the prompt says not to write HTML: the parts and CSS are what students learn',
  item: 'a list’s lines are only their words',
};
const full = buildPrompt({ includeApp: true });
const has = (words, what) => assert.ok(full.includes(words), `${what} isn't in the AI's instructions (site-builder/src/core/ai-prompt.js): looked for ${JSON.stringify(words)}`);

test('every kind of part is offered to an AI, or has a reason not to be', () => {
  for (const type of Object.keys(TYPES)) {
    if (type in LEFT_OUT) continue;
    if (type === 'app') { has('- App tool-finder:', type); continue; }
    assert.ok(FORMS[type]?.how, `${type} needs a “how” line in FORMS (site-text.js), or a reason in this test`);
    has(FORMS[type].how, type);
  }
});

test('every setting, look and picture is in the instructions', () => {
  for (const said of Object.keys(FORMS.app.extra)) has(`- App tool-finder, ${said}: …\` `, said);
  for (const [type, form] of Object.entries(FORMS)) {
    if (type === 'app') continue;
    for (const said of Object.keys(form.extra || {})) assert.match(form.how, new RegExp(said.slice(0, 6), 'i'), `${type}: its “how” line should say “${said}”`);
  }
  assert.doesNotMatch(full, /undefined/);
  for (const label of Object.values(FORM_BOXES)) has(label, label);
  for (const said of Object.keys(OWN_LOOK)) has(`\`- ${said}: `, said);
  for (const [label] of [...Object.values(CORNERS), ...Object.values(HEADINGS)]) has(label, label);
  for (const { label } of [...Object.values(STYLES), ...Object.values(COLOURS)]) has(label, label);
  for (const id of Object.keys(PICTURES)) has(`${id} (`, id);
  for (const property of Object.keys(EVENT_STYLES)) has(property, property);
});

test('every trigger and action an event can have is in the instructions', () => {
  const start = (t) => t.replace(/\{\w+\}[\s\S]*$/, '').trim() || t.replace(/^\{\w+\}\s*/, '').replace(/\{\w+\}/g, '').trim();
  const events = full.split('Page events (')[1].split('Messages between')[0];
  for (const entry of Object.values(SITE_CATALOG.conditions)) assert.ok(events.includes(entry.text.replace(/\{\w+\}/g, '').trim()), entry.text);
  for (const [id, entry] of Object.entries(SITE_CATALOG.actions)) {
    for (const one of Object.values(entry.words || { [id]: entry })) {
      const word = one.text.startsWith('{') ? ' = ' : start(one.text);
      assert.ok(events.includes(word), `${id}: ${one.text}`);
    }
  }
});

test('events are always offered; CSS is only for them unless it was ticked, and with no app there’s no talk of sending', () => {
  const alone = buildPrompt();
  assert.match(alone, /Page events/);
  assert.match(alone, /only for the classes your page events change/);
  assert.match(alone, /@classes:/);
  assert.doesNotMatch(alone, /@inline-css:|Send to |sends param|Messages between|app\./);
  assert.doesNotMatch(buildPrompt({ includeCss: true }), /only for the classes/);
});

test('every example event line can be read, on a page with its app', () => {
  const prompt = buildCombinedPrompt({}, appAi);
  assert.doesNotMatch(prompt, /no messages between the site and the app/);
  const rules = prompt.split('Page events (')[1].split('## An example')[0];
  const starts = [...rules.matchAll(/^ {2}- `(## [^`]+)`/gm)].map((m) => m[1]);
  const said = rules.split('- The actions:\n')[1].split('\n- "class name"')[0].split('\n').map((l) => l.replace(/^ {2}- /, '- ').replace(/ \([^()]*(\([^()]*\))?[^()]*\)$/, ''));
  assert.equal(starts.length, Object.keys(SITE_CATALOG.conditions).length);
  // Events share a class only through Match, with the same list, and hold nothing but Match, Send and looks. An app is never
  // sent its own message
  const match = said.filter((l) => l.startsWith('- Match')), send = said.filter((l) => l.startsWith('- Send'));
  const site = `# Site Planets
- event text: 3
- style: Clean
- colours: Ocean
- value expert = false
- value found = 0
- css:
  .highlight { outline: 3px solid; }
  .about-mars { font-weight: bold; }
  .about-venus { font-weight: bold; }
  .chosen { background: white; }
  .planet { padding: 4px; }
  .beginner { padding: 4px; }

# Page Home
- title: Planets
- Action button, id menu-button: Menu
- Action button: Mars
  @classes: planet
- Text section, id menu
  - Paragraph: Hello
- Paragraph: Judo
- Heading 2, id judo: Judo
- Paragraph: Mars
  @classes: about-mars beginner chosen
- Paragraph: Venus
  @classes: about-venus
- App planet-picker, wide: Pick a planet

${starts[0]}
${said.filter((l) => !send.includes(l) && !match.includes(l)).join('\n')}

${starts[2]}
${match.map((l) => l.replace('button.text', 'app.planetPicked')).join('\n')}

${starts[1]}
${[...send, ...match].join('\n')}
`;
  const app = `# App Planet picker
- event text: 3
- web page: on
- sends to the page: param planetPicked ("Mars", "Venus")
- gets from the page: param showPlanet ("Mars", "Venus")

# Screen Home
- Choice: text "Mars"; x: 8; y: 8; width: 100; height: 32
- Go: button "Mars"; x: 8; y: 48; width: 100; height: 40

## Go clicked
- Send to WebPage: param planetPicked = Go.text

## WebPage sends param showPlanet
- Choice.text = WebPage.showPlanet
`;
  const res = readCombinedReply(`\`\`\`text\n${site}\`\`\`\n\n\`\`\`markdown\n${app}\`\`\`\n`, {}, appAi);
  assert.deepEqual(res.app.errors, []);
  assert.deepEqual(res.site.errors, []);
  assert.equal(res.makeMode, 'both');
  assert.equal(res.linkedProject.pages[0].events.length, 3);
});

test('a rule for a class only the events add is not pointed out', () => {
  const read = readSiteText('# Site A\n- css:\n  .lit { outline: 2px solid; }\n  .stray { color: red; }\n# Page Home\n- Action button, id go: Go\n- Paragraph: Hi\n  @classes: tip\n\n## go clicked\n- Toggle class lit on class tip\n');
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.notes.map((n) => n.text), ['.stray']);
});

test('the example reads, with its event', () => {
  for (const options of [{}, { includeCss: true }, { includeApp: true }]) {
    const read = readSiteText(buildPrompt(options).split('## An example, for the format only')[1]);
    assert.deepEqual(read.errors, []);
    assert.equal(read.project.pages[0].events.length, 1);
  }
});
