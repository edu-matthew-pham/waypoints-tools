// The AI instructions ask for each rule in one place: one function that gives its answer back, and one variable for the limit. This is that pattern, working on two screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';

const APP = (limit) => `# App Cafe

- event text: 3
- variable maxShare = ${limit}
- table menu: item, price (number), cost (number), check

  | item | price | cost | check |
  |---|---|---|---|
  | Bread roll | 10 | 2.9 | |
  | Toast | 14 | 3 | |

# Screen Menu

- MenuCards: cards; shows: menu
- OpenButton: button "Open"

## Screen starts
### For each row in menu
- menu[index].check = CostCheck(row.cost, row.price)

## OpenButton clicked
- Go to Item

# Screen Item

- CheckText: text ""

## Screen starts
- CheckText.text = CostCheck(menu[0].cost, menu[0].price)

# Function CostCheck(cost, price)

## cost * 100 > price * maxShare
- Return "Over {maxShare}%"
## Else
- Return "OK"
`;
const play = (limit) => { const r = readEventText(APP(limit)); assert.deepEqual(r.errors, []); const rt = new Runtime(r.project, { store: { load: () => undefined, save: () => {} } }); rt.start(); return rt; };

test('one function and one variable keep a warning the same on both screens, and one edit changes both', () => {
  for (const [limit, first] of [[30, 'OK'], [28, 'Over 28%']]) {
    const rt = play(limit);
    assert.deepEqual(rt.globals.get('menu').map((r) => r.check), [first, 'OK']);
    rt.goTo(rt.project.screens[1].id); rt.tick();
    assert.equal(rt.instancesOf('CheckText')[0].props.text, first);
    assert.deepEqual(rt.errors, []);
  }
});

test('the AI is told to do that', () => {
  const words = buildSyntaxReference();
  assert.match(words, /Work out each rule in one place/);
  assert.match(words, /not marked \(remembered\)/);
});
