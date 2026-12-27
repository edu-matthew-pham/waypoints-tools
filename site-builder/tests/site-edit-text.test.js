// The open site as text: every part, setting and event there and back with nothing lost, and changes read back onto the same site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { siteText, siteTextLines } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { newNode, newProject, packed, readProject, walk } from '../src/core/tree.js';
import { TYPES } from '../src/core/types.js';
import { siteFiles } from '../src/core/generate.js';
import { createComponent } from '../src/core/components.js';

const back = (base, text = siteText(base)) => { const r = readSiteText(text, { base }); assert.deepEqual(r.errors, [], text); return r.project; };
const same = (base) => assert.deepEqual(packed(back(base)), packed(base));
const wrong = (base, text) => { const r = readSiteText(text, { base }); assert.equal(r.project, null, text); return r.errors.map((e) => `${e.line}: ${e.message}`).join('\n'); };
const node = (type, props = {}, children) => { const n = newNode(type); Object.assign(n.props, props); if (children) n.children = children; return n; };
const PNG = 'data:image/png;base64,AAAA', APP = 'data:application/json;base64,e30=';

// A made-up site with every kind of part, every setting, and every start and action an event can have
export function everything() {
  const p = newProject(), page = p.pages[0];
  p.name = 'Kite club'; p.look = { style: 'playful', colours: 'berry', own: { background: '#fafafa', primary: '#123456', accent: '#ffcc00', corners: 'round', headings: 'serif' } };
  p.customCss = '.chosen { background: var(--chosen-background, #ffedb0); }\n\n.tip { color: green; }';
  p.uploads = [{ file: 'my-kite.png', data: PNG, type: 'image/png' }]; p.sounds = [{ file: 'wind.mp3', data: 'data:audio/mpeg;base64,AAAA', type: 'audio/mpeg' }];
  const talk = { sends: ['level', 'mood'], listens: ['colour', 'speed'], choices: { level: ['easy', 'hard'], colour: ['red', 'a, "b" = c'] } };
  p.apps = [{ slug: 'kite-maker', name: 'Kite maker', device: 'web', data: APP, messages: talk }, { slug: 'quiet', name: 'Quiet', device: 'phone', data: APP }];
  p.navbar = node('navbar', { brand: '' }); p.footer = node('footer', { shared: 'yes' });
  const card = node('card', {}, [node('heading', { text: 'Make', level: '3' })]); createComponent(p, card, 'Feature card', () => 'comp1');
  const button = (text, anchor, classes) => node('actionButton', { text, anchor, ...(classes ? { classes } : {}) });
  const apps = [node('app', { app: 'kite-maker', title: 'Kites: make one', size: 'wide', keep: 'yes', fill: 'yes' }), node('app', { app: 'kite-maker', title: '' }), node('app', { app: 'quiet', title: 'Quiet', size: 'whole' }), node('app')];
  const section = node('section', { anchor: 'menu', fill: 'yes' }, [node('heading', { text: 'Menu', anchor: 'top' }), node('row', { align: 'middle' }, [node('column', {}, [node('app', { app: 'quiet', title: 'Small', size: 'wide' })]), node('column', {}, [])])]);
  page.children = [
    node('hero', { layout: 'centred', anchor: 'start', inlineCss: 'padding: 1px;\n  /* two */' }, [node('heading', { text: 'Fly: high', level: '1' }), node('button', { text: 'No address', href: '' }), node('link', { text: 'Map', href: 'https://example.com/@-35.2,149.1' })]),
    ...apps, button('Show the menu', 'menu-button'), button('Pick', 'pick'), button('Red', '', ['colour']), button('Blue', '', ['colour', 'tip']),
    section, node('cards', { anchor: 'cards' }, [card]),
    node('gallery', {}, [node('image', { picture: 'upload:my-kite.png', alt: 'My kite', creditBy: 'Sam, 8B', creditFrom: 'Our club' }), node('image', { picture: 'river', alt: '', decorative: 'yes', classes: ['tip'] }), node('image', { picture: 'url:https://upload.wikimedia.org/a,b/kite.jpg', alt: 'A kite: red' })]),
    node('table', { anchor: 'times', classes: ['tip'], headers: ['Day', 'A | B', ''], rows: [['Monday', 'back\\slash', 'two\nlines'], ['', '', '---']] }),
    node('form', { submit: 'Join: now', fields: [{ label: 'Your name', kind: 'text' }, { label: '', kind: 'email' }, { label: 'Why: say more', kind: 'long' }] }),
    node('html', { html: '<b>Hi</b>\n\n  - not a part\n# not a page\n@classes: no\n' }), node('html', { html: '' }),
    node('details', { label: 'Hint', open: 'yes' }, [node('list', { kind: 'numbers' }, [node('item', { text: 'css:' }), node('item', { text: 'html:' }), node('item', { text: 'Custom HTML:' }), node('item', { text: '' })])]),
    node('container', { anchor: 'together', classes: ['tip'] }, [node('image', { picture: 'river', alt: 'A river' }), node('container', {}, [node('paragraph', { text: 'By the river' })])]),
    node('paragraph', { text: 'One line\nand another  ' }), node('footer', { shared: '', anchor: 'end' }),
  ];
  const [a, b] = apps, part = (id) => ({ kind: 'part', value: [...walk(page)].find((f) => f.node.props.anchor === id).node.id }), cls = (value) => ({ kind: 'class', value });
  const row = (id, cond, ...actions) => ({ id, else: false, conds: [cond], actions, children: [] }), change = (operation, stateClass, target) => ({ type: 'changeClass', operation, ...(stateClass ? { stateClass } : {}), target });
  page.events = [
    row('e1', { type: 'pressed', target: part('menu-button').value, name: 'An old name' }, { type: 'disclosure', target: section.id, startOpen: true, name: 'Menu' }, change('add', 'big bold', cls('tip')), change('clear', '', part('cards'))),
    row('e2', { type: 'pressed', target: part('pick').value }, change('remove', 'gone', part('times')), change('toggle', 'on', part('top')), { type: 'send', target: b.id, message: 'speed', value: 3 }, { type: 'send', target: a.id, message: 'colour', value: 'a, "b" = c' }, { type: 'classStyle', target: cls('chosen'), property: 'background', value: 'gold' }),
    row('e3', { type: 'pressedAny', target: 'colour' }, { type: 'send', target: a.id, message: 'speed' }, { type: 'changeClass', operation: 'match', stateClass: 'chosen', choices: [['Red', part('cards')], ['Blue, "or" = green', cls('tip')]] }),
    row('e4', { type: 'appSends', target: a.id, message: 'level', name: 'Kite maker' }, { type: 'classStyle', target: cls('chosen'), property: 'background', choices: [['easy', 'lightgreen'], ['hard', 'rgb(1, 2, 3)']] }),
    row('e5', { type: 'appSends', target: b.id, message: 'mood' }, { type: 'classStyle', target: cls('chosen'), property: 'background' }),
  ];
  const typed = { id: 'typed', name: 'By hand', file: 'typed.html', title: 'Typed', menu: false, html: '<h1>Hi</h1>\n\n## no\n  - no\n', children: [] };
  return readProject({ ...packed(p), pages: [...packed(p).pages, typed, { id: 'about', name: 'About us', file: 'about-us.html', title: 'About', customCss: 'h1 { color: red; }', children: [node('heading', { text: 'About', level: '1' })] }] });
}

test('every part, setting, start and action goes to text and back, and keeps its id', () => {
  const p = everything();
  for (const type of Object.keys(TYPES)) assert.ok(p.navbar.type === type || p.pages.some((q) => [...walk(q)].some((f) => f.node.type === type)), `the site has a ${type}`);
  same(p); assert.deepEqual(siteFiles(back(p)), siteFiles(p));
});
test('templates and the saved sites in plans and tests come back the same, and Learn Twinkle reads as agreed', () => {
  for (const { id } of STARTERS) same(fromStarter(id));
  const open = (path) => readProject(JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8')));
  for (const n of [1, 2, 3, 4, 5]) same(open(`plans/app-size-stage-${n}/learn-twinkle.site.json`));
  same(open('tests/fixtures/messages-v15/site.json'));
  assert.equal(siteText(open('plans/app-size-stage-5/learn-twinkle.site.json')), readFileSync(new URL('../plans/events-text/learn-twinkle.txt', import.meta.url), 'utf8'));
});
test('each line knows its part, and changes keep the other parts’ ids', () => {
  const p = everything(), text = siteText(p), lines = siteTextLines(p), r = readSiteText(text, { base: p });
  for (const { line, node: id, page } of r.places) if (id) { assert.equal(lines[line - 1].node, id); assert.equal(lines[line - 1].page, page); }
  const [club] = p.pages, ids = (q) => [...walk(q)].map((f) => f.node.id);
  const words = back(p, text.replace('Fly: high', 'Fly low')); assert.deepEqual(ids(words.pages[0]), ids(club)); assert.equal(words.pages[0].children[1].children[0].props.text, 'Fly low');
  assert.equal(words.pages[0].children.find((n) => n.type === 'paragraph').props.text, 'One line\nand another  ', 'a part that isn’t touched keeps what its line can’t show');
  const more = back(p, text.replace('- Action button, id pick: Pick', '- Paragraph: New\n- Action button, id pick: Pick')).pages[0]; assert.deepEqual(ids(more).filter((id) => ids(club).includes(id)), ids(club)); assert.equal(ids(more).length, ids(club).length + 1);
  const less = back(p, text.replace(/- Action button, id pick: Pick\n/, '').replace(/## pick clicked\n(- .*\n)+/, '')).pages[0]; assert.deepEqual(ids(less), ids(club).filter((id) => id !== club.events[1].conds[0].target)); assert.deepEqual(less.events.map((e) => e.id), ['e1', 'e3', 'e4', 'e5']);
  const about = '- Heading 1: About\n', moved = back(p, text.replace(about, '').replace('- Hero, centred, id start', about + '- Hero, centred, id start')); assert.equal(moved.pages[0].children[1].id, p.pages[2].children[1].id, 'moved to another page');
  const named = back(p, text.replace('# Page About us', '# Page Who we are')); assert.equal(named.pages[2].id, 'about'); assert.equal(named.pages[2].file, 'who-we-are.html');
  const id = back(p, text.replaceAll('menu-button', 'open-menu')); assert.equal(id.pages[0].events[0].id, 'e1'); assert.equal(id.pages[0].events[0].conds[0].name, 'An old name');
});
test('what a text can only name has to be in the site', () => {
  const p = everything(), text = siteText(p), swap = (a, b) => { assert.ok(text.includes(a), a); return wrong(p, text.replace(a, b)); };
  assert.match(swap('Image my-kite.png', 'Image my-kit.png'), /no picture called my-kit\.png in this site\. Did you mean my-kite\.png\?/); assert.match(swap('Image my-kite.png', 'Image dog.jpg'), /Upload it first/);
  assert.match(swap('- App quiet, whole page', '- App quit, whole page'), /no app called quit in this site\. Did you mean quiet\?/); assert.match(swap('component feature-card', 'component feature'), /no My component called feature/);
  assert.match(swap('https://upload.wikimedia.org', 'http://upload.wikimedia.org'), /starts with https/); assert.match(swap('- corners: Round', '- corners: Pointy'), /Square, Soft, Round/); assert.match(swap('- main colour: #123456', '- main colour: blue'), /such as - main colour: #1f4e5f/);
  assert.match(swap('  - Email:', '  - Emal:'), /no box called Emal\. Did you mean Email\?/); assert.match(swap('  | Monday | ', '  | Monday | x | '), /4 columns, and the first row has 3/);
  assert.match(swap('- event text: 3', '- event text: 4'), /newer Site Builder/); assert.match(readSiteText(text).errors.map((e) => e.message).join('\n'), /my-kite\.png/, 'and pasting it as a new site says so');
});
test('a mistake in an event says which line, and what to write', () => {
  const p = everything(), text = siteText(p), swap = (a, b) => { assert.ok(text.includes(a), a); const at = text.slice(0, text.indexOf(a)).split('\n').length, said = wrong(p, text.replace(a, b)); assert.ok(said.startsWith(at + ': '), `${at}: ${said}`); return said; };
  for (const [a, b, says] of [
    ['## menu-button clicked', '## menu-buton clicked', /no part with the id menu-buton on Home\. Did you mean menu-button\?/], ['## menu-button clicked', '## top clicked', /Only an Action button/], ['## class colour clicked', '## colour clicked', /colour is a class, so write class colour/],
    ['## class colour clicked', '## class color clicked', /Did you mean colour\?/], ['## class colour clicked', '## Else', /put them in an app/], ['## kite-maker sends param level', '## kite-maker sends param leve', /doesn’t send param leve\. Did you mean level\?/], ['## kite-maker sends param level', '## quiet sends param level', /doesn’t send or get anything yet/],
    ['- Toggle menu', '- Togle menu', /no action called Togle\. Did you mean toggle\?/], ['- Toggle menu', '- Toggle top', /Toggle shows and hides a Container, a Text section or a Hero/], ['- Add class big bold to class tip', '- Add class big bold on class tip', /written like: - Add class highlight to class beginner/],
    ['param speed = 3', 'param sped = 3', /doesn’t get param sped\. Did you mean speed\?/], ['param speed = button.text', 'param speed = app.level', /This event’s value is button\.text/], ['param speed = button.text', 'param speed = fast', /Text goes in quotes: "fast"/],
    ['class chosen.background = "gold"', 'class chosen.width = "gold"', /can’t change width/], ['"easy" = "lightgreen"', '"easy" "lightgreen"', /written like: "C" = "gold"/], ['"easy" = "lightgreen"', '"hard" = "lightgreen"', /here twice/],
  ]) assert.match(swap(a, b), says, b);
  assert.match(wrong(p, text.replace(/## pick clicked\n(- .*\n)+/, '## pick clicked\n')), /This event has no actions/);
  assert.match(wrong(p, text.replace('# Page By hand', '## menu-button clicked\n- Clear classes from class tip\n\n# Page By hand')), /Another event controls the same button/);
});
test('events are forgiving to read, and notes are left out with a word', () => {
  const p = everything(), [first] = p.pages[0].events; delete first.conds[0].name; first.actions = [first.actions[1], { type: 'send', target: p.pages[0].children[2].id, message: 'speed', value: 3 }]; p.pages[0].events = [first];
  const from = siteText(p).slice(0, siteText(p).indexOf('## ')), r = readSiteText(from + '// The menu\n## Menu-Button PRESSED\n* add class big bold TO class tip\n- Send to Kite-Maker[0]: param speed = 3\n'.replace('[0]', '') + '\n# Page About us\n', { base: p });
  assert.deepEqual(r.errors, []); assert.deepEqual(r.notes.filter((n) => /Notes/.test(n.message)).map((n) => n.text), ['// The menu']);
  const [row] = r.project.pages[0].events; assert.equal(row.actions[0].stateClass, 'big bold'); assert.equal(row.actions[1].message, 'speed');
  assert.deepEqual(readSiteText('# Site A\n# Page Home\n- Action button, id go: Go\n- Paragraph: Hi\n  @classes: tip\n## go clicked\n- Add class big to class tip\n').project.pages[0].events.length, 1, 'a new site can have events too');
});
test('an event that lost its part stops the text and says which page', () => {
  const p = everything(); p.pages[0].children = p.pages[0].children.filter((n) => n.props.anchor !== 'pick');
  assert.throws(() => siteText(p), /An event on Home needs fixing in Events first: a part it uses is missing/);
});
test('a page name that looks like an event, and an event that looks like a page', () => {
  const p = newProject(), [home] = p.pages; home.children = [node('actionButton', { text: 'Turn', anchor: 'page-turner' }), node('paragraph', { classes: ['tip'], text: 'x' })];
  home.events = [{ id: 'e', else: false, conds: [{ type: 'pressed', target: home.children[0].id }], actions: [{ type: 'changeClass', operation: 'add', stateClass: 'on', target: { kind: 'class', value: 'tip' } }], children: [] }]; same(readProject(packed(p)));
});
