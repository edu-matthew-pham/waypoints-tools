// The templates
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { STARTERS, fromStarter } from '../src/core/starters.js';
import { brokenLinks } from '../src/core/pages.js';
import { readSaved, saveText } from '../src/core/file.js';
import { siteFiles } from '../src/core/generate.js';
import { siteText } from '../src/core/site-text.js';
import { walk } from '../src/core/tree.js';
import { STARTER_APPS } from '../src/core/starter-apps.js';
import slopeLesson from '../src/core/starter-slope-lesson.js';
import fieldGuide from '../src/core/starter-field-guide.js';
import flashcards from '../src/core/starter-flashcards.js';


test('every template is a whole, valid site: no broken links, and it saves and opens the same', async () => {
  const check = new HtmlValidate({ extends: ['html-validate:standard'], rules: { 'no-trailing-whitespace': 'off', 'long-title': 'off' } });
  assert.deepEqual(STARTERS.map((s) => [s.id, s.pages]), [['app-launch', 1], ['club', 1], ['school-event', 1], ['portfolio', 5], ['topic-explainer', 1], ['small-business', 3], ['slope-lesson', 3], ['nature-trail', 3], ['revision', 3]]);
  for (const { id } of STARTERS) {
    const p = fromStarter(id), text = saveText(p);
    assert.deepEqual(brokenLinks(p), [], id); assert.equal(saveText(readSaved(new TextEncoder().encode(text))), text);
    for (const f of siteFiles(p).filter((x) => x.name.endsWith('.html'))) { const r = await check.validateString(f.text); assert.ok(r.valid, id + ' ' + f.name + ' ' + JSON.stringify(r.results[0]?.messages.map((m) => m.message))); }
  }
});

test('the lesson with an app: its text reads back the same, each side names messages the other has, and the graph starts where its card does', () => {
  const site = fromStarter('slope-lesson'), [app] = site.apps, [page] = site.pages, actions = page.events.flatMap((e) => e.actions);
  assert.equal(siteText(site), slopeLesson.text);
  assert.deepEqual(app.messages, { sends: ['direction'], listens: ['slope'], choices: { direction: ['up', 'flat', 'down'] } });
  assert.deepEqual(actions.filter((a) => a.type === 'send').map((a) => [a.message, a.value]), [['slope', 0.5], ['slope', 3], ['slope', 0], ['slope', -2]]);
  assert.deepEqual(actions.find((a) => a.type === 'changeClass').choices.map(([v]) => v), app.messages.choices.direction);
  assert.equal(STARTER_APPS[app.slug].screens[0].objects.find((o) => o.name === 'Graph').instances[0].value, 1);
  assert.deepEqual([...walk(page)].filter((f) => f.node.props.classes?.includes('chosen')).map((f) => f.node.props.classes), [['direction', 'going-up', 'chosen']]);
  assert.deepEqual(site.pages.at(-1).events.flatMap((e) => e.actions).map((a) => [a.message, a.value]), [2, -4, 1, -1, 0.5, -1.5].map((v) => ['slope', v]), 'Practise sends its own');
});

test('the nature trail: its text reads back the same, and its places are the ones the field guide has finds for', () => {
  const site = fromStarter('nature-trail'), [app] = site.apps, page = site.pages.find((p) => p.name === 'Explore'), actions = page.events.flatMap((e) => e.actions);
  const finds = STARTER_APPS[app.slug].variables.find((v) => v.name === 'Finds').value, places = [...new Set(finds.map((r) => r.spot))];
  assert.equal(siteText(site), fieldGuide.text);
  assert.deepEqual(app.messages, { sends: ['spot'], listens: ['place'], choices: { spot: places } });
  assert.deepEqual(actions.filter((a) => a.type === 'send').map((a) => [a.message, a.value]), [...places, 'all'].map((v) => ['place', v]));
  assert.deepEqual(actions.find((a) => a.type === 'changeClass').choices.map(([v]) => v), places);
  assert.deepEqual([...walk(page)].filter((f) => f.node.props.classes?.includes('chosen')).map((f) => f.node.props.classes), [['place', 'creek', 'chosen']]);
  assert.equal(finds[0].spot, 'Creek', 'the find it opens on lives at the place that starts lit');
});

test('the revision site: its text reads back the same, and its topics are the ones in the deck', () => {
  const site = fromStarter('revision'), [app] = site.apps, page = site.pages.find((p) => p.name === 'Practise'), actions = page.events.flatMap((e) => e.actions);
  const deck = STARTER_APPS[app.slug].variables.find((v) => v.name === 'Deck').value, topics = [...new Set(deck.map((r) => r.topic))];
  assert.equal(siteText(site), flashcards.text);
  assert.deepEqual(app.messages, { sends: ['topic', 'livingDone', 'spaceDone', 'geographyDone'], listens: ['chooseTopic'], choices: { topic: topics, livingDone: ['yes'], spaceDone: ['yes'], geographyDone: ['yes'] } });
  assert.deepEqual(actions.filter((a) => a.type === 'send').map((a) => [a.message, a.value]), [...topics, 'all'].map((v) => ['chooseTopic', v]));
  assert.deepEqual(actions.find((a) => a.operation === 'match' || a.choices).choices.map(([v]) => v), topics);
  assert.deepEqual([...walk(page)].filter((f) => f.node.props.classes?.includes('chosen')).map((f) => f.node.props.classes), [['topic', 'living', 'chosen']]);
  assert.equal(deck[0].topic, 'Living things', 'the first card is from the topic that starts lit');
});
