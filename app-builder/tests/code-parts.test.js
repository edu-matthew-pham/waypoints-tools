// Code parts (the Code extension): event text there and back, what a function is given, and how events run one and use its
// answer. The code itself runs in tests/browser/code-runner.test.mjs; here the answer is handed back by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { codeUsers, renameCode, signature } from '../src/core/code-parts.js';
import { extractEmbedBlocks, buildSyntaxReference } from '../src/core/ai-prompt.js';
import { buildTemplate } from '../src/templates.js';
import { Runtime } from '../src/core/runtime.js';

const PY = 'def OrderList(stock, weeks, spare=0):\n    # Not a heading\n    - 1\n    return [{"item": "Milk", "boxes": 4}]';
const app = (events, code = PY, lang = 'python') => `# App Orders

- event text: 3
- extension code
- variable n = 2
- table stock: item, left (number)

  | item | left |
  |---|---|
  | Milk | 12 |

- table orders: item, boxes (number)

# Code OrderList

~~~${lang}
${code}
~~~

# Screen Home

- GoButton: button "Go"
- Msg: text ""

${events}
`;
const read = (t) => { const r = readEventText(t); assert.deepEqual(r.errors, []); return r.project; };
const RUN = '## GoButton clicked\n- OrderList(stock = stock, weeks = n)\n';
// an app running, with what it asked to be worked out
function play(events, ...rest) {
  const asks = [], reported = [], rt = new Runtime(read(app(events, ...rest)), { hooks: { runCode: (ask) => asks.push(ask), reportError: (e) => reported.push(e) } });
  rt.start(); rt.tick();
  const go = () => { rt.click(rt.instancesOf('GoButton')[0].id); rt.tick(); }, msg = () => { rt.tick(); return rt.instancesOf('Msg')[0].props.text; };
  return { rt, asks, go, msg, reported };
}

test('event text: a code section comes back the same, its # and - lines too', () => {
  const p = read(app(RUN));
  assert.deepEqual(p.codes.map(({ name, lang, code }) => [name, lang, code]), [['OrderList', 'python', PY + '\n']]);
  const text = eventText(p);
  assert.ok(text.includes(`# Code OrderList\n\n~~~python\n${PY}\n~~~`), text);
  assert.equal(eventText(read(text)), text);
});

test('event text: code with ~~~ in it gets a longer fence, and ``` is read too', () => {
  const code = 'function OrderList() {\n  return "~~~";\n}\n// ~~~\n~~~\n';
  const p = checkProject({ ...read(app('', 'function OrderList() {}', 'javascript')) });
  p.codes[0].code = code.trimEnd();
  assert.equal(read(eventText(p)).codes[0].code, code);
  assert.equal(read(app(RUN).replace('~~~python', '```python').replace('\n~~~\n', '\n```\n')).codes[0].code, PY + '\n');
});

test('event text: says what is wrong with a code section', () => {
  const errors = (t) => readEventText(t).errors.map((e) => e.message).join(' | ');
  assert.match(errors(app(RUN).replace('~~~python', '~~~ruby')), /python/i);
  assert.match(errors(app(RUN).replace('\n~~~\n\n# Screen', '\n\n# Screen')), /~~~/);
  assert.match(errors(app('## Nope finished\n- Msg.text = "x"')), /Nope/);
});

test('an AI’s reply: code in ``` stays with its section, and is never taken for a web page or the end of the app', () => {
  const reply = 'Here you go.\n\n' + app(RUN).replace('~~~python', '```python').replace('\n~~~\n', '\n```\n');
  const out = extractEmbedBlocks(reply), text = out.text ?? out.eventText;
  assert.ok(text.includes(PY) && text.includes('# Screen Home') && text.includes('OrderList(stock = stock'), text);
});

test('an AI is told how to write code only when the extension is on', () => {
  assert.match(buildSyntaxReference({ extensions: ['code'] }), /# Code OrderList/);
  assert.doesNotMatch(buildSyntaxReference({ extensions: [] }), /# Code OrderList/);
});

test('what the function is given is read from its first line', () => {
  const py = (code) => signature({ name: 'F', lang: 'python', code }), js = (code) => signature({ name: 'F', lang: 'javascript', code });
  assert.deepEqual(py('import math\n\ndef F(a, b: int = 3, c="x,y)"):\n  return a'), { params: ['a', 'b', 'c'], optional: ['b', 'c'] });
  assert.deepEqual(js('const F = async (a, b = [1, 2]) => a;'), { params: ['a', 'b'], optional: ['b'] });
  assert.deepEqual(js('function F() {}'), { params: [], optional: [] });
  assert.match(py('def G():\n  pass').problem, /called F/);
  assert.match(py('def F(a').problem, /never close/);
  assert.match(js('function F({ a }) {}').problem, /plain names/);
});

test('runs with values and rows, and its answer is used when it finishes', () => {
  const t = play(`${RUN}\n## OrderList finished\n- Clear orders\n- Msg.text = "{count(OrderList.result)} to order. {OrderList.printed}"\n### For each row in OrderList.result\n- Add row to orders: item = row.item, boxes = row.boxes`);
  t.go();
  assert.deepEqual(t.rt.errors, []);
  assert.equal(t.asks.length, 1);
  assert.deepEqual([t.asks[0].name, t.asks[0].lang, t.asks[0].code, t.asks[0].params], ['OrderList', 'python', PY + '\n', ['stock', 'weeks', 'spare']]);
  assert.deepEqual(JSON.parse(JSON.stringify(t.asks[0].args)), { stock: [{ item: 'Milk', left: 12 }], weeks: 2 });
  assert.equal(t.msg(), '', 'nothing yet');
  t.rt.codeDone('OrderList', { ok: true, value: [{ item: 'Milk', boxes: 4 }, { item: 'Flour', boxes: 3 }], printed: 'hi' });
  assert.equal(t.msg(), '2 to order. hi');
  assert.deepEqual(t.rt.globals.get('orders').map((r) => [r.item, r.boxes]), [['Milk', 4], ['Flour', 3]]);
  assert.deepEqual([t.rt.errors, t.reported], [[], []]);
});

test('a failure runs "failed" with the problem, and tells the maker', () => {
  const t = play(`${RUN}\n## OrderList failed\n- Msg.text = OrderList.problem\n\n## OrderList finished\n- Msg.text = "done"`);
  t.go(); t.rt.codeDone('OrderList', { ok: false, problem: 'NameError: x', line: 3 });
  assert.match(t.msg(), /NameError: x/);
  assert.match([...t.rt.errors, ...t.reported].map((e) => e.message ?? e).join(), /OrderList/);
});

test('run again while it is busy: only the newest values are worked out next', () => {
  const t = play(`## GoButton clicked\n- n += 1\n- OrderList(stock = stock, weeks = n)\n\n## OrderList finished\n- Msg.text = "{Msg.text}{OrderList.result} "`);
  t.go(); t.go(); t.go();
  assert.deepEqual(t.asks.map((a) => a.args.weeks), [3]);
  t.rt.codeDone('OrderList', { ok: true, value: 'a' }); t.msg();
  assert.deepEqual(t.asks.map((a) => a.args.weeks), [3, 5]);
  t.rt.codeDone('OrderList', { ok: true, value: 'b' });
  assert.match(t.msg(), /b $/);
});

test('used inside a formula, it says the answer comes later', () => {
  const r = readEventText(app('## GoButton clicked\n- Msg.text = OrderList(stock, n)'));
  const rt = r.errors.length ? null : new Runtime(r.project, { hooks: { runCode() {} } });
  if (rt) { rt.start(); rt.tick(); rt.click(rt.instancesOf('GoButton')[0].id); rt.tick(); }
  assert.match([...r.errors, ...(rt?.errors || [])].map((e) => e.message ?? e).join(), /finished/);
});

test('renaming changes the code and every event that uses it', () => {
  const p = read(app(`${RUN}\n## OrderList finished\n- Msg.text = OrderList.result`));
  assert.deepEqual(codeUsers(p, 'OrderList'), ['Home']);
  renameCode(p, 'OrderList', 'Shopping');
  const text = eventText(p);
  assert.ok(!text.includes('OrderList'), text);
  assert.ok(text.includes('def Shopping(') && text.includes('- Shopping(stock = stock') && text.includes('## Shopping finished') && text.includes('Shopping.result'));
  assert.deepEqual(codeUsers(p, 'OrderList'), []);
});

test('a saved app keeps its code, and a bad part is dropped', () => {
  const p = read(app(RUN)), back = checkProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(back.codes, p.codes);
  const odd = checkProject({ ...structuredClone(p), codes: [null, { name: 'no good', lang: 'python', code: '' }, { id: 'z', name: 'Fine', lang: 'python', code: 'def Fine(): pass' }] });
  assert.deepEqual(odd.codes.map((c) => c.name), ['Fine']);
  assert.equal('codes' in checkProject(JSON.parse(JSON.stringify({ ...p, codes: undefined }))) && !!checkProject({ ...p, codes: [] }).codes?.length, false);
});

test('the café template: counts are saved, and the order goes in its table', () => {
  const asks = [], rt = new Runtime(buildTemplate('cafe-stocktake'), { hooks: { runCode: (a) => asks.push(a) } });
  rt.start(); rt.tick();
  const click = (n) => { rt.click(rt.instancesOf(n)[0].id); rt.tick(); };
  rt.itemClick(rt.instancesOf('StockTable')[0].id, 3); rt.tick();
  rt.typeInto(rt.instancesOf('LeftInput')[0].id, '20'); rt.tick(); click('SaveButton');
  assert.equal(rt.globals.get('stock')[3].left, 20);
  click('OrderButton');
  assert.equal(asks[0].args.weeks, 3); assert.equal(asks[0].args.stock[3].left, 20);
  rt.codeDone('OrderList', { ok: true, value: [{ item: 'Coffee', boxes: 5 }] }); rt.tick(); rt.tick();
  assert.deepEqual(rt.globals.get('orders').map((r) => r.item), ['Coffee']);
  assert.deepEqual(rt.errors, []);
});
