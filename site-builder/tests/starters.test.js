// The templates, and working out which of their sample words are still there
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { STARTERS, fromStarter, toChange } from '../src/core/starters.js';
import { brokenLinks, renamePage } from '../src/core/pages.js';
import { readSaved, saveText } from '../src/core/file.js';
import { siteFiles } from '../src/core/generate.js';
import { duplicate, newProject, readProject, remove, setProp, walk } from '../src/core/tree.js';

const left = (p) => Object.fromEntries(toChange(p).map((i) => [i.label, i.places.length]));
const texts = (p) => p.pages.flatMap((page) => [...walk(page)].map((f) => f.node));

test('every template is a whole, valid site: no broken links, and it saves and opens the same', async () => {
  const check = new HtmlValidate({ extends: ['html-validate:standard'], rules: { 'no-trailing-whitespace': 'off', 'long-title': 'off' } });
  assert.deepEqual(STARTERS.map((s) => [s.id, s.pages]), [['app-launch', 1], ['club', 1], ['school-event', 1], ['portfolio', 5], ['topic-explainer', 1], ['small-business', 3]]);
  for (const { id } of STARTERS) {
    const p = fromStarter(id), text = saveText(p);
    assert.deepEqual(brokenLinks(p), [], id); assert.equal(saveText(readSaved(new TextEncoder().encode(text))), text); assert.equal(p.starter.id, id);
    for (const f of siteFiles(p).filter((x) => x.name.endsWith('.html'))) { const r = await check.validateString(f.text); assert.ok(r.valid, id + ' ' + f.name + ' ' + JSON.stringify(r.results[0]?.messages.map((m) => m.message))); }
  }
});

test('every line of every list finds something, and every sample text it names is really in the template', () => {
  for (const s of STARTERS) {
    const p = fromStarter(s.id), all = texts(p).flatMap((n) => [n.props.text, n.props.href]);
    for (const i of toChange(p)) assert.ok(i.places.length, s.id + ': ' + i.label);
    for (const i of s.first) for (const t of i.find || []) assert.ok(all.includes(t), s.id + ': ' + t);
  }
});

test('a line is done when its words are gone, wherever they were, and copies count too', () => {
  const p = fromStarter('club'), [home] = p.pages, set = (was, now) => { const n = texts(p).find((x) => x.props.text === was); setProp(home, n.id, 'text', now); return n; };
  assert.deepEqual(left(p), { 'Club name': 3, 'What you do': 7, 'Day and time': 1, Place: 2 });
  set('Look up with Night Sky Club', 'Come to NIGHT SKY CLUB today'); assert.equal(left(p)['Club name'], 3, 'the name is still in it');
  set('Come to NIGHT SKY CLUB today', 'Robot Club'); home.title = 'Robot Club'; assert.equal(left(p)['Club name'], 1); p.name = 'Robot Club'; assert.equal(left(p)['Club name'], 0);
  const day = set('Every second Wednesday, 6:30 to 8 pm', 'Mondays'); assert.equal(left(p)['Day and time'], 0); setProp(home, day.id, 'text', 'Every second Wednesday, 6:30 to 8 pm'); assert.equal(left(p)['Day and time'], 1);
  const card = texts(p).find((n) => n.type === 'card'); duplicate(home, card.id); assert.equal(left(p)['What you do'], 9); remove(home, card.id); assert.equal(left(p)['What you do'], 7);
});

test('names are whole words, the one footer counts once, and hidden is kept in the file', () => {
  const p = fromStarter('portfolio'), hero = texts(p).find((n) => /^I’m Ari/.test(n.props.text)), was = left(p)['Your name'];
  assert.equal(toChange(p)[0].places.filter((x) => x.id && /Made by Ari/.test(texts(p).find((n) => n.id === x.id).props.text)).length, 1);
  setProp(p.pages[0], hero.id, 'text', 'I’m Marina, from Paris'); assert.equal(left(p)['Your name'], was - 1);
  assert.ok(toChange(p)[1].places.some((x) => x.field === 'page-name')); renamePage(p, p.pages[1].id, 'Bus timetable'); assert.ok(!toChange(p)[1].places.some((x) => x.field === 'page-name'));
  p.starter.hidden = true; assert.equal(readSaved(new TextEncoder().encode(saveText(p))).starter.hidden, true);
  assert.equal(toChange(newProject()), null); assert.equal(newProject().starter, undefined);
  for (const starter of [{ id: 4 }, 'club', { id: '<b>' }, null]) assert.equal(readProject({ ...JSON.parse(saveText(p)), starter }).starter, undefined);
  assert.equal(toChange(readProject({ ...JSON.parse(saveText(p)), starter: { id: 'from-a-later-version' } })), null);
});
