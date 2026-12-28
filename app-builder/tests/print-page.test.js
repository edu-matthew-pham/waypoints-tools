// Print with settings: an invoice, a quote or a receipt, from a table or from what an object shows (2.57.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { tryApp } from '../src/core/try-app.js';
import { tableToPrintHtml } from '../src/core/export.js';

const APP = (line) => `# App Quotes

- event text: 3
- extension export
- table lines: quote (number), what, howMany (number), cost (number), done

  | quote | what | howMany | cost | done |
  |---|---|---|---|---|
  | 1 | Labour | 3 | 330 | 2027-01-05 |
  | 1 | <b>Lights</b> | 6 | 1228.5 | |
  | 2 | Other job | 1 | 5 | |

- variable details = "Sparky Electrical\\nABN 00 000 000 000"
- variable gst = 67.2

# Screen Home

- LinesTable: table; x: 0; y: 0; width: 300; height: 200; shows: lines; columns: "what, howMany, cost"
- GoButton: button "Go"

## Screen starts
- Filter LinesTable by "quote" == 1

## GoButton clicked
- ${line}
`;
function print(line) {
  const read = readEventText(APP(line)); assert.deepEqual(read.errors, []);
  assert.equal(eventText(readEventText(eventText(read.project)).project), eventText(read.project));
  const rt = new Runtime(read.project, { hooks: { pictureUrl: (v) => (v === 'bad' ? 'javascript:alert(1)' : v) } }); rt.start(); rt.tick();
  rt.click(rt.instancesOf('GoButton')[0].id); rt.tick();
  return { html: rt.lastPrint?.html, errors: rt.errors, rt };
}
const text = (html) => html.replace(/<style>[^]*?<\/style>/, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

test('with no settings, Print is the same plain table as before', () => {
  const { html, rt } = print('Print lines');
  const names = ['quote', 'what', 'howMany', 'cost', 'done'];
  assert.equal(html, tableToPrintHtml('Quotes — lines', names, rt.getVar('lines')));
});

test('an invoice: who from and for, only the rows on the screen, money, dates and totals', () => {
  const { html, errors } = print('Print LinesTable: title = "Tax invoice 7", from = details, to = "Jo\\n8 Example Road", date = asDate("2027-01-05"), columns = "what, howMany, cost, done", money = "cost", totals = "GST 10%: {asMoney(gst)}\\nTotal: $739.20", note = "Pay in 14 days"');
  assert.deepEqual(errors, []);
  assert.equal(text(html), '|Tax invoice 7|Sparky Electrical|ABN 00 000 000 000|Tax invoice 7|5 January 2027|For|Jo|8 Example Road|What|How many|Cost|Done|Labour|3|$330.00|5 January 2027|&lt;b&gt;Lights&lt;/b&gt;|6|$1,228.50|GST 10%|$67.20|Total|$739.20|Pay in 14 days|');
  assert.match(html, /<th class="n">How many<\/th><th class="n">Cost<\/th><th>Done/);
  assert.doesNotMatch(html, /Other job/);
});

test('an object prints the columns it shows, and Print a table prints every row', () => {
  assert.equal(text(print('Print LinesTable').html).includes('|what|howMany|cost|'), true);
  assert.doesNotMatch(print('Print LinesTable').html, /Other job/);
  assert.match(print('Print lines: title = "All"').html, /Other job/);
});

test('a column that isn’t there is named, and a logo can only be a picture', () => {
  const wrong = print('Print lines: money = "price"');
  assert.equal(wrong.html, undefined); assert.match(JSON.stringify(wrong.errors) + wrong.errors.map((e) => e.message ?? e).join(), /column called.*price/);
  assert.doesNotMatch(print('Print lines: logo = "bad"').html, /javascript|<img/);
  assert.match(print('Print lines: logo = "data:image/png;base64,AA=="').html, /<img class="logo" src="data:image/);
});

test('an AI that can use Export is told how to print an invoice', () => {
  const words = buildSyntaxReference({ extensions: ['export'] });
  for (const line of ['Print {table} (you can add `: title = "Tax invoice {number}"', 'Print {target} (with the same settings', 'prints only the rows it is showing']) assert.ok(words.includes(line), line);
  assert.doesNotMatch(buildSyntaxReference(), /Tax invoice/);
});

test('trying an app by itself puts an address in an Email box and a number in a Phone box', () => {
  const r = readEventText(`# App T\n- event text: 3\n# Screen Home\n- MailInput: text input; label: "Email"\n- PhoneInput: text input; label: "Phone"\n- A: button "Email"\n- B: button "Call"\n## A clicked\n### MailInput.text != ""\n- Open email to MailInput.text\n## B clicked\n### PhoneInput.text != ""\n- Open call to PhoneInput.text\n`);
  assert.deepEqual(r.errors, []); assert.deepEqual(tryApp(r.project).problems, []);
});
