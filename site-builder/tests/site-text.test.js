// A site as text and back, replies with mistakes in them, and the prompt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { FORMS, siteText } from '../src/core/site-text.js';
import { near, readSiteText } from '../src/core/site-text-read.js';
import { buildPrompt, errorsForAi } from '../src/core/ai-prompt.js';
import { packed, walk } from '../src/core/tree.js';
import { TYPES } from '../src/core/types.js';
import { STYLES, COLOURS } from '../src/core/looks.js';
import { PICTURES } from '../src/core/pictures.js';

const plain = (project) => JSON.parse(JSON.stringify(packed(project), (k, v) => (k === 'id' ? undefined : v)));
const first = (text) => { const { errors, project } = readSiteText(text); assert.equal(project, null, text); return `${errors[0].line}: ${errors[0].message}`; };
const onPage = (...lines) => ['# Site Test', '# Page Home', ...lines].join('\n');
const shape = (text) => { const { project, errors } = readSiteText(text); assert.deepEqual(errors, []); return project.pages.map((p) => [...walk(p)].map((f) => f.node.type)); };

test('every template goes to text and back unchanged', () => {
  for (const { id } of STARTERS) { const site = fromStarter(id), { project, errors, notes } = readSiteText(siteText(site), site.apps.length ? { base: site } : {}); // an app is only named in the site's text
    assert.deepEqual(errors, [], id); assert.deepEqual(notes, [], id); assert.deepEqual(plain(project), plain(site), id); }
});
test('words are kept exactly: colons, commas, dollars, addresses, bold, and numbers at the start', () => {
  const site = fromStarter('club'), hero = site.pages[0].children[0].children; hero[0].props.text = 'Next: trail map, and $5 off'; hero[1].props.text = '**Bold**, *not* and [a link](https://example.com/a:b)'; hero[2].props = { text: 'Email: us', href: 'mailto:a@b.example' };
  const list = [...walk(site.pages[0])].find((f) => f.node.type === 'list').node; list.children[0].props.text = 'Note: 7. bring a - torch';
  assert.deepEqual(plain(readSiteText(siteText(site)).project), plain(site));
});
test('the whole reply can be pasted: talk round it, a code block, and other people’s spacing', () => {
  const text = siteText(fromStarter('small-business')), reply = '**What visitors see first**\n- The honey\n- Made up: every price\n\n```text\n' + text + '```\n\n- Photos: your hives\n# Notes';
  assert.deepEqual(plain(readSiteText(reply).project), plain(fromStarter('small-business')));
  const bare = 'Here it is:\n' + text; assert.deepEqual(readSiteText(bare).errors, []);
  for (const other of [text.replace(/^( +)/gm, '$1$1'), text.replace(/^( +)/gm, (s) => '\t'.repeat(s.length / 2)), text.replace(/^( *)- /gm, '$1* '), text.replace(/\n/g, '\r\n')]) assert.deepEqual(plain(readSiteText(other).project), plain(fromStarter('small-business')));
  assert.deepEqual(readSiteText('```\n# Site Cut off\n# Page Home\n- Heading 1: Hi').errors, [], 'a block that never closes');
  assert.equal(readSiteText('Hello\n```text\n' + onPage('- Buton to a.html: Go') + '\n```').errors[0].line, 5, 'the line’s number in what was pasted');
});
test('copied off the screen, with no code block: what the AI says after the site is left out, and it says so', () => {
  const text = siteText(fromStarter('small-business')), lines = text.trimEnd().split('\n').length, { project, errors, notes } = readSiteText('- I made up the prices\n' + text + 'Add a photo of your hives.\n\nIs this helpful so far?');
  assert.deepEqual(errors, []); assert.deepEqual(plain(project), plain(fromStarter('small-business'))); assert.equal(notes.length, 1); assert.equal(notes[0].line, lines + 2); assert.match(notes[0].message, /left out/);
  assert.match(first('# Site A\n# Page Home\n- Paragraph: One\nand two\n- Paragraph: Three'), /^4: Each line starts with -/, 'a broken line in the middle is still a mistake');
});
test('after a row, a line further out is back on the page', () => {
  assert.deepEqual(shape(onPage('- Row', '  - Column', '    - Heading 2: In', '- Heading 2: Out')), [['row', 'column', 'heading', 'heading']]);
  assert.deepEqual(readSiteText(onPage('- Row', '  - Column', '- Heading 2: Out')).project.pages[0].children.map((n) => n.type), ['row', 'heading']);
});
test('a line that can’t be read says why and what to do, and no site is made', () => {
  for (const [text, says] of [
    ['', /^1: There’s no site here/], ['Sorry, I can’t help with that.', /no site here/], ['# Site Only', /There are no pages/],
    [onPage('- Buton to a.html: Go'), /^3: There’s no part called Buton.* Did you mean Button\?/], [onPage('- Hello there everyone'), /If these are words, start with - Paragraph:/], [onPage('Hello'), /Each line starts with -/],
    [onPage('- Custom HTML: <b>'), /Custom HTML can’t be made/], [onPage('- Card'), /A card only goes in a card row/], [onPage('- Hero', '  - Card row'), /goes straight on the page/], [onPage('- Paragraph: Hi', '  - Paragraph: In'), /^4: A paragraph can’t have anything inside it/],
    [onPage('- Heading: Hi'), /Heading 1, 2 or 3/], [onPage('- Heading 4: Hi'), /Heading 1, 2 or 3/], [onPage('- Image hammer: A hammer'), /no picture called hammer\. Use one of these: river/], [onPage('- Image rivr: A river'), /Did you mean river\?/], [onPage('- Image: A river'), /Say which picture/],
    [onPage('- Button: Join'), /Say where it goes: - Button to about\.html: Join/], [onPage('- Hero, huge'), /Hero has no setting called huge\. It can have: centred/], [onPage('- Hero: Welcome'), /has no words of its own/], [onPage('- Paragraph, id a: Hi'), /can’t have an id/], [onPage('- Heading 2, id Our Prices: Hi'), /id our-prices/], [onPage('- Heading 2, id 3d: Hi'), /id section-3d/],
    [onPage('- Heading 2, id a: Hi', '- Heading 2, id a: Hi'), /^4: The id a is already used on this page, on line 3/], [onPage('- Navbar'), /goes under # Every page/], ['# Every page\n- Hero\n# Page Home', /Only a Navbar and a Footer/],
    ['# Site A\n- style: Clen\n# Page Home', /no style called Clen\. Did you mean Clean\?/], ['# Site A\n- colours: Pink\n# Page Home', /no set of colours called Pink\. Use one of these: Ocean/], ['# Site A\n- Hero\n# Page Home', /only style and colours/], [onPage('## Our story'), /^3: .*- Heading 2: Our story/], ['# Page Home\n# Page home', /already a page called Home/],
    [onPage('- Row', '    - Column', '  - Column'), /^5: The spaces at the start/], [onPage('- Row', '  - Column', '  - Column', '  - Column', '    - Row', '      - Column'), /^7: A third of the page is too narrow/],
  ]) assert.match(first(text), says, text);
});
test('one mistake gives one message, however much is inside it', () => {
  assert.equal(readSiteText(onPage('- Herro', '  - Heading 1: Hi', '  - Row', '    - Column', '- Paragraph: Fine')).errors.length, 1);
  assert.deepEqual(readSiteText(onPage('- Buton to a: x', '- Paragraph: ok', '- Image cat: x')).errors.map((e) => e.line), [3, 5]);
});
test('notes don’t stop it: links to nowhere, and a picture with no description', () => {
  const { project, notes } = readSiteText('# Site A\n# Page Home\n- Link to shop.html#wax: Wax\n- Button to nowhere.html: Go\n- Paragraph: See [this](#gone).\n- Image river:\n- Image river, decoration\n# Page Shop\n- Heading 1: Shop');
  assert.ok(project); assert.deepEqual(notes.map((n) => n.line), [3, 4, 5, 6]); assert.match(notes[0].message, /Nothing on shop\.html has the id wax/); assert.match(notes[1].message, /There’s no file called nowhere\.html/); assert.match(notes[3].message, /no description/);
});
test('what isn’t written has a sensible value, and other spellings are read', () => {
  const { project } = readSiteText('# Site Kites\n- colors: night\n# Page: Home\n- hero, centered\n  - heading 1: Hi\n- list, numbered\n  - One\n# Page About us');
  assert.equal(project.name, 'Kites'); assert.equal(project.look.colours, 'night'); assert.deepEqual(project.pages.map((p) => [p.name, p.file, p.title]), [['Home', 'index.html', 'Kites'], ['About us', 'about-us.html', 'About us']]);
  assert.equal(project.pages[0].children[0].props.layout, 'centred'); assert.equal(project.pages[0].children[1].props.kind, 'numbers'); assert.equal(near('zzzz', ['Hero']), '');
});
test('the prompt has every part, style, colour and picture, and its own example reads back', () => {
  const p = buildPrompt({ what: 'A tool library', who: 'Neighbours', style: 'playful', colours: 'forest' }); assert.match(p, /A tool library/); assert.match(p, /Neighbours/); assert.match(p, /Style: Playful\. Colours: Forest/);
  for (const t of Object.keys(FORMS)) if (FORMS[t].how) assert.ok(p.includes('- ' + TYPES[t].label), t); for (const l of [...Object.values(STYLES), ...Object.values(COLOURS)]) assert.ok(p.includes(l.label)); for (const id of Object.keys(PICTURES)) assert.ok(p.includes(id + ' ('));
  const example = p.slice(p.indexOf('## An example')), read = readSiteText(example); assert.deepEqual(read.errors, []); assert.ok(example.includes(siteText(read.project)), 'the example comes back as it was written');
  for (const { how } of Object.values(FORMS)) for (const one of (how || '').replace(/ \(.*\)$/, '').split(' or ').map((s) => s.replace(/,$/, ''))) if (one && !/^(Card|Column|Navbar|Table|Form)/.test(one)) assert.deepEqual(readSiteText(onPage('- ' + one)).errors, [], one);
  assert.match(errorsForAi(readSiteText(onPage('- Buton to a: x')).errors), /`- Buton to a: x`: There’s no part called Buton/);
});

test('part 2: Image: name: words, Navbar with words message, duplicate footer note, and prompt rules', () => {
  // 1. Read Image: hills: words as it was meant (including settings and colons inside the description)
  const img = readSiteText(onPage('- Image: hills: Green hills: at sunrise', '- Image: river, decoration:'));
  assert.deepEqual(img.errors, []);
  assert.deepEqual(img.notes, []);
  assert.equal(img.project.pages[0].children[0].props.picture, 'hills');
  assert.equal(img.project.pages[0].children[0].props.alt, 'Green hills: at sunrise');
  assert.equal(img.project.pages[0].children[1].props.picture, 'river');
  assert.equal(img.project.pages[0].children[1].props.decorative, 'yes');

  // 2. Navbar with words gives a Navbar-specific message (never tells you to put a Paragraph inside it)
  const navErr = first('# Site A\n# Every page\n- Navbar: Home | About\n# Page Home\n- Heading 1: Hi');
  assert.match(navErr, /^3: A navbar makes its own menu from your pages/);
  assert.doesNotMatch(navErr, /Paragraph/);

  // 3. A page with its own footer as well as the shared one gets a note (not an error)
  const dup = readSiteText('# Site A\n# Every page\n- Navbar\n- Footer\n  - Paragraph: Shared\n# Page Home\n- Heading 1: Hi\n- Footer\n  - Paragraph: Page own');
  assert.deepEqual(dup.errors, []);
  assert.ok(dup.project);
  assert.equal(dup.notes.length, 1);
  assert.equal(dup.notes[0].line, 8);
  assert.match(dup.notes[0].message, /own footer as well as the shared footer/);

  // 4. Prompt says Navbar has no words after it and a page's name matches what's on it
  const prompt = buildPrompt({ what: 'Charity walk', who: 'Sponsors' });
  assert.match(prompt, /Navbar.*no words after it/);
  assert.match(prompt, /Name each page for what is actually on it/);
});
