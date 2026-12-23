import test from 'node:test';
import assert from 'node:assert/strict';
import { pageTips } from '../src/core/tips.js';
import { STARTERS, fromStarter } from '../src/core/starters.js';

const page = (...children) => ({ id: 'p1', name: 'Home', file: 'index.html', title: 'Home', children });

test('a clean page and every starter template get no tips', () => {
  assert.deepEqual(pageTips(page(
    { id: 'h1', type: 'heading', props: { text: 'Welcome', level: '1' } },
    { id: 'h2', type: 'heading', props: { text: 'About', level: '2' } },
    { id: 'h3', type: 'heading', props: { text: 'Details', level: '3' } },
    { id: 'h2b', type: 'heading', props: { text: 'Next', level: '2' } },
    { id: 'l1', type: 'link', props: { text: 'Read more', href: 'about.html' } },
    { id: 'b1', type: 'button', props: { text: 'Join', href: '#join' } },
    { id: 'i1', type: 'image', props: { picture: 'river', alt: 'A river', decorative: '' } },
    { id: 'i2', type: 'image', props: { picture: 'river', alt: '', decorative: 'yes' } },
    { id: 'f1', type: 'form', props: { submit: 'Send', fields: [{ label: 'Name', kind: 'text' }] } },
  )), []);

  for (const s of STARTERS) {
    const project = fromStarter(s.id);
    for (const p of project.pages) {
      assert.deepEqual(pageTips(p), [], `${s.id} / ${p.name} should have no tips`);
    }
  }
});

test('a link or button with no words gets a friendly tip', () => {
  const tips = pageTips(page(
    { id: 'l1', type: 'link', props: { text: '   ', href: 'about.html' } },
    { id: 'b1', type: 'button', props: { text: '', href: 'about.html' } },
    { id: 'p1', type: 'paragraph', props: { text: 'Click [  ](about.html) to read.' } },
  ));
  assert.deepEqual(tips.map((t) => [t.id, t.kind]), [
    ['l1', 'link-text'],
    ['b1', 'link-text'],
    ['p1', 'link-text'],
  ]);
  assert.match(tips[0].text, /Add words to this link/);
  assert.match(tips[1].text, /Add words to this button/);
  assert.match(tips[2].text, /Add words inside this link/);
});

test('a form box with no label gets a tip naming the box, or all boxes if more than one', () => {
  const one = pageTips(page(
    { id: 'f1', type: 'form', props: { submit: 'Send', fields: [{ label: 'Name', kind: 'text' }, { label: '  ', kind: 'email' }] } },
  ));
  assert.equal(one.length, 1);
  assert.equal(one[0].id, 'f1');
  assert.equal(one[0].kind, 'form-label');
  assert.match(one[0].text, /Add a label to box 2/);

  const two = pageTips(page(
    { id: 'f2', type: 'form', props: { submit: 'Send', fields: [{ label: '', kind: 'text' }, { label: '', kind: 'long' }] } },
  ));
  assert.equal(two.length, 1);
  assert.match(two[0].text, /Add a label to each box/);
});

test('skipped heading levels get a tip, while stepping back up does not', () => {
  const tips = pageTips(page(
    { id: 'h1', type: 'heading', props: { text: 'Title', level: '1' } },
    { id: 'h3', type: 'heading', props: { text: 'Sub', level: '3' } },
    { id: 'h2', type: 'heading', props: { text: 'Section', level: '2' } },
    { id: 'h3b', type: 'heading', props: { text: 'Inside section', level: '3' } },
  ));
  assert.equal(tips.length, 1);
  assert.equal(tips[0].id, 'h3');
  assert.equal(tips[0].kind, 'heading-level');
  assert.match(tips[0].text, /Use Level 2 here: heading levels show what belongs under what, not how big the words are\./);

  // A page starting with Level 2 (the default new Heading) is not flagged
  assert.deepEqual(pageTips(page(
    { id: 'first', type: 'heading', props: { text: 'New heading', level: '2' } },
  )), []);
});

test('a picture with no description gets a tip unless marked decorative, including inside folded components', () => {
  const tips = pageTips(page(
    { id: 'cards', type: 'cards', props: {}, children: [
      { id: 'c1', type: 'card', props: {}, children: [
        { id: 'img1', type: 'image', props: { picture: 'upload:dog.png', alt: '', decorative: '' } },
        { id: 'img2', type: 'image', props: { picture: 'upload:bg.png', alt: '', decorative: 'yes' } },
      ] },
    ] },
  ));
  assert.equal(tips.length, 1);
  assert.equal(tips[0].id, 'img1');
  assert.equal(tips[0].kind, 'image-alt');
  assert.match(tips[0].text, /Describe what this picture shows, or tick “Just decoration”/);
});

test('typed pages return no tips here yet', () => {
  assert.deepEqual(pageTips({ id: 't1', name: 'Typed', file: 'typed.html', html: '<h1>Hi</h1><h3>Skip</h3>' }), []);
});
