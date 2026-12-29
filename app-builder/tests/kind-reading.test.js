// Two ways an AI writes event text that used to lose something (2.71.0; tests/evals/plans/RESULTS.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { extractEmbedBlocks } from '../src/core/ai-prompt.js';
import { cardHeight } from '../src/core/cards.js';

const app = (cards, parts, events = '') => `# App Hires

- event text: 3
- variable late = 0
- table hires: tool, who, fee (number)

  | tool | who | fee |
  |---|---|---|
  | Saw | Priya | 45 |

# Screen Home

- HireCards: cards; x: 20; y: 20; width: 400; height: 300; shows: hires; ${cards}; layout: "stack"
${parts}
${events}`;
const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const onCards = (p) => { const all = p.screens[0].objects.map((o) => [o.name, o.instances[0]]), cards = all.find(([n]) => n === 'HireCards')[1]; return all.filter(([, i]) => i.parent === cards.id).sort((a, b) => a[1].y - b[1].y).map(([name, i]) => ({ name, text: i.text, y: i.y, h: i.h })); };

test('cards keep their title and details when something is put on them too', () => {
  const p = read(app('titleField: "tool"; bodyField: "who"', '- FeeText: text "Fee: {row.fee}"; in: HireCards; height: 24')), got = onCards(p);
  assert.deepEqual(got.map((x) => x.text), ['{row.tool}', '{row.who}', 'Fee: {row.fee}']);
  for (let i = 1; i < got.length; i++) assert.ok(got[i].y >= got[i - 1].y + got[i - 1].h, 'nothing covers anything');
  assert.ok(cardHeight(got) > got[2].y + got[2].h);
  const text = eventText(p);
  assert.doesNotMatch(text, /titleField|bodyField/);
  assert.equal(eventText(read(text)), text, 'and reading it again adds nothing');
});

test('a column the card already uses is not said twice', () => {
  const p = read(app('titleField: "tool"; bodyField: "who"', '- Both: text "{row.tool} for {row.who}"; in: HireCards'));
  assert.deepEqual(onCards(p).map((x) => x.name), ['Both']);
  const one = onCards(read(app('titleField: "tool"; bodyField: "who"', '- Name: text "{row.tool}"; x: 12; y: 60; height: 24; in: HireCards')));
  assert.deepEqual(one.map((x) => [x.text, x.y]), [['{row.who}', 12], ['{row.tool}', 60]], 'there was room above, so nothing moved');
});

test('plain cards, and cards designed with no title named, are left alone', () => {
  assert.deepEqual(onCards(read(app('titleField: "tool"', ''))), []);
  assert.match(eventText(read(app('titleField: "tool"', ''))), /titleField: "tool"/);
  assert.equal(onCards(read(app('cols: 2', '- FeeText: text "{row.fee}"; in: HireCards'))).length, 1);
});

test('every heading in a section with one # too many is read as if they began at ##', () => {
  const fn = (h) => app('titleField: "tool"', '', `## Screen starts\n- CountLate()\n\n# Function CountLate()\n\n${h} For each row in hires\n${h}# row.fee > 0\n- late += 1\n${h} Always\n- late += 0\n`);
  assert.equal(eventText(read(fn('###'))), eventText(read(fn('##'))));
  const skips = readEventText(app('titleField: "tool"', '', '## Screen starts\n#### late == 0\n- late = 1\n'));
  assert.match(skips.errors[0].message, /too many #/);
});

test('the apps that failed for these now read, and say what they left out', () => {
  const saved = (f) => read(extractEmbedBlocks(fs.readFileSync(new URL(`evals/plans/replies/${f}.app.md`, import.meta.url), 'utf8')).text);
  const words = (p) => p.screens.flatMap((s) => s.objects).filter((o) => o.kind === 'text').map((o) => o.instances[0].text);
  assert.equal(words(saved('haiku-2.70.0/tool-hire-late')).filter((t) => t === '{row.tool}').length, 2);
  assert.ok(words(saved('haiku-2.70.0/staff-hours')).includes('{row.day}'));
  assert.equal(saved('sonnet-2.70.0/tool-hire-late').functions.length, 2);
});
