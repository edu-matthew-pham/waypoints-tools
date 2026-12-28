// The Code box (the Code extension): its code and checks in event text, what is asked of the runner, and how events use what
// comes back. The code itself runs in tests/browser/code-box.test.mjs; here the test hands the answer back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { boxAfter, checksFrom } from '../src/core/code-box.js';
import { checkedPage } from '../src/core/code-page.js';
import { guardLoops, guardPage } from '../src/core/loop-guard.js';
import { colourCode } from '../src/core/code-colours.js';
import { boxInPlainWords, inPlainWords } from '../src/core/python-errors-plain.js';
import { extractEmbedBlocks } from '../src/core/ai-prompt.js';
import { tryApp } from '../src/core/try-app.js';
import { buildTemplate } from '../src/templates.js';
import { Runtime } from '../src/core/runtime.js';

const read = (t) => { const r = readEventText(t); assert.deepEqual(r.errors, []); return r.project; };
const app = (line, code, events = '') => `# App Practice

- event text: 3
- extension code
- table tests: try (text), expect (text)

  | try | expect |
  |---|---|
  | double(4) | 8 |
  | double(0) | 0 |

# Screen Home

- AnswerBox: code box${line}

${code}

- Msg: text ""
- Go: button "Go"

${events}
`;
const PY = '  ~~~python\n  def double(n):\n      # - Msg: not an object\n\n      return n\n  ~~~';
const box = (p) => p.screens[0].objects.find((o) => o.name === 'AnswerBox').instances[0];
const start = (p) => { const asks = [], rt = new Runtime(p, { hooks: { runCode: (a) => asks.push(a) } }); rt.start?.(); rt.tick(); return { rt, asks, inst: rt.instancesOf('AnswerBox')[0], text: (n) => rt.instancesOf(n)[0].props.text }; };

test('its code is read from under its line, and written back the same', () => {
  const p = read(app('; checks: tests', PY)), i = box(p);
  assert.equal(i.text, 'def double(n):\n    # - Msg: not an object\n\n    return n');
  assert.equal(i.language, 'python'); assert.equal(i.source, 'tests');
  assert.equal(p.screens[0].objects.length, 3, 'the note in the code is not an object');
  const said = eventText(p);
  assert.match(said, /- AnswerBox: code box;.*checks: tests/); assert.match(said, /\n {2}~~~python\n {2}def double\(n\):\n {6}# - Msg/);
  const back = box(read(said)); assert.deepEqual(back, { ...i, id: back.id });
  assert.equal(eventText(read(said)), said);
});

test('JavaScript, code with ~~~ in it, no code, and only the code showing', () => {
  const p = read(app('; look: "plain"', '  ~~~~javascript\n  const s = `\n  ~~~\n  `;\n  ~~~~'));
  assert.equal(box(p).language, 'javascript'); assert.equal(box(p).look, 'plain'); assert.equal(box(p).text, 'const s = `\n~~~\n`;');
  assert.equal(eventText(read(eventText(p))), eventText(p));
  const none = read(app('', '')); box(none).text = '';
  assert.equal(box(read(eventText(none))).text, '');
});

test('slips in the text are found, with their line', () => {
  const errs = (t) => readEventText(t).errors.map((e) => (e.message || e.problem || String(e)));
  assert.match(errs(app('', '  ~~~python\n  x = 1')).join(' '), /never ends/);
  assert.match(errs(app('', '  ~~~ruby\n  x = 1\n  ~~~')).join(' '), /python, javascript or html, not ruby/);
  assert.match(errs(app('; language: "ruby"', PY)).join(' '), /"python", "javascript" or "html"/);
});

test('an answer from an AI chat may use ``` round the code', () => {
  const t = app('', PY.replace(/~~~/g, '```')), got = extractEmbedBlocks('```text\n' + t + '\n```');
  assert.ok(JSON.stringify(got).includes('def double'));
  assert.equal(box(read(t)).text.split('\n')[0], 'def double(n):');
});

const EVENTS = `## Go clicked
- Run AnswerBox

## AnswerBox finished
- Msg.text = "{AnswerBox.passed} of {AnswerBox.total}: {AnswerBox.wrong}"

## AnswerBox failed
- Msg.text = "Slip: {AnswerBox.problem}"

## AnswerBox.text changed
- Msg.text = "typing"
`;
const good = { ok: true, printed: '8\n', value: [{ ok: true, got: '8' }, { ok: true, got: '0' }] };

test('Run asks for the code and its checks, and the events use what comes back', () => {
  const p = read(app('; checks: tests', PY, EVENTS)); assert.ok(checkProject(p));
  const { rt, asks, inst, text } = start(p);
  rt.userChange(inst.id, { run: true });
  assert.deepEqual(asks[0].checks, [{ try: 'double(4)', expect: '8' }, { try: 'double(0)', expect: '0' }]);
  assert.equal(asks[0].lang, 'python'); assert.equal(inst.props.running, true);
  rt.boxDone(inst.id, asks[0].checks, { ok: true, printed: '', value: [{ ok: false, got: '4' }, { ok: true, got: '0' }] });
  assert.equal(text('Msg'), '1 of 2: double(4) gave 4. It should be 8.'); assert.equal(inst.props.running, false);
  rt.userChange(inst.id, 'def double(n):\n    return n * 2'); assert.equal(text('Msg'), 'typing');
  rt.fire('clicked', { object: 'Go', instance: rt.instancesOf('Go')[0] });
  assert.match(asks[1].code, /n \* 2/);
  rt.boxDone(inst.id, asks[1].checks, good); assert.equal(text('Msg'), '2 of 2: ');
  rt.userChange(inst.id, { run: true });
  rt.boxDone(inst.id, asks[2].checks, { ok: false, printed: 'hi\n', problem: 'm is not known', line: 2 });
  assert.equal(text('Msg'), 'Slip: Line 2: m is not known'); assert.equal(inst.props.problemLine, 2); assert.equal(inst.props.passed, 0); assert.equal(inst.props.total, 2);
  rt.userChange(inst.id, { again: true }); assert.match(inst.props.text, /return n$/); assert.equal(inst.props.ran, false);
});

test('pressing Run while it runs, runs the newest code after; nothing runs when it is off', () => {
  const { rt, asks, inst, text } = start(read(app('; checks: tests', PY, EVENTS)));
  rt.userChange(inst.id, { run: true }); rt.userChange(inst.id, 'x = 1'); rt.userChange(inst.id, { run: true }); assert.equal(asks.length, 1);
  rt.boxDone(inst.id, asks[0].checks, good); assert.equal(asks.length, 2); assert.equal(asks[1].code, 'x = 1'); assert.equal(text('Msg'), 'typing', 'only the last one counts');
  rt.boxDone(inst.id, asks[1].checks, good); assert.match(text('Msg'), /2 of 2/);
  inst.props.disabled = true; rt.userChange(inst.id, { run: true }); assert.equal(asks.length, 2);
  rt.boxDone('gone', [], good);
});

test('checks: columns by name in any order, blank rows left out, and what a miss says', () => {
  assert.deepEqual(checksFrom([{ expect: 8, note: 'x', Try: 'f(4)' }, { Try: '', expect: 1 }]), [{ try: 'f(4)', expect: '8' }]);
  assert.deepEqual(checksFrom(null), []);
  const wrong = (c, v) => boxAfter([c], { ok: true, value: [v] }).wrong;
  assert.equal(wrong({ try: 'f(1)', expect: '' }, { ok: false, got: 'False' }), 'f(1) gave False. It should be true.');
  assert.equal(wrong({ try: 'f(1)', expect: '2' }, { ok: false, slip: 'NameError' }), 'f(1) stopped: NameError');
});

test('colours: every character is kept, and long text and notes carry over lines', () => {
  const words = (c, l) => colourCode(c, l).map((ps) => ps.map(([k, t]) => (k ? `${k}:${t}` : t)).join('|'));
  for (const [c, l] of [['def f(n):  # hi\n    return "a#b" + \'x', 'python'], ['x = """a\n# b\n""" + 1', 'python'], ['/* a\nb */ const x = `y\nz` // no', 'javascript'], ['é\t"\\""\n\n', 'javascript']]) assert.equal(colourCode(c, l).map((p) => p.map((x) => x[1]).join('')).join('\n'), c);
  assert.match(words('x = """a\n# b\n""" + 1', 'python')[1], /^string:# b$/);
  assert.match(words('/* a\nif */ if', 'javascript')[1], /^comment:if \*\/\| \|keyword:if$/);
});

test('Python slips are said plainly, and others are left as they are', () => {
  const r = inPlainWords({ ok: false, problem: "NameError: name 'aples' is not defined", line: 2 }, 'apples = 3\nprint(aples)');
  assert.match(r.problem, /aples/); assert.equal(r.line, 2);
  assert.equal(inPlainWords({ ok: false, problem: 'Strange', line: 1 }, 'x').problem, 'Strange');
  const b = boxInPlainWords({ ok: true, value: [{ ok: true, got: '1' }, { ok: false, got: '', slip: "NameError: name 'aples' is not defined", line: 2 }] }, 'apples = 3\nprint(aples)');
  assert.equal(b.value[0].got, '1'); assert.match(b.value[1].slip, /does not know|apples/); assert.equal(b.value[1].line, 2);
});

test('the Code Practice template: a pass opens Next, the checks follow the task, and Check my app is happy', () => {
  const p = buildTemplate('code-practice'); assert.ok(checkProject(p));
  const { rt, asks, inst, text } = start(p);
  assert.equal(text('PlaceText'), 'Task 1 of 4');
  rt.userChange(inst.id, { run: true }); assert.equal(asks[0].checks.length, 3); assert.match(asks[0].checks[0].try, /^double/);
  rt.boxDone(inst.id, asks[0].checks, { ok: true, value: asks[0].checks.map(() => ({ ok: true })) }); assert.equal(text('SaidText'), 'That’s right.');
  rt.fire('clicked', { object: 'NextButton', instance: rt.instancesOf('NextButton')[0] });
  assert.equal(text('PlaceText'), 'Task 2 of 4'); assert.match(inst.props.text, /^def greet/); assert.equal(inst.props.ran, false);
  rt.userChange(inst.id, 'x'); rt.userChange(inst.id, { again: true }); assert.match(inst.props.text, /^def greet/, 'Start again is this task, not the first');
  rt.userChange(inst.id, { run: true }); assert.match(asks[1].checks[0].try, /^greet/); assert.equal(asks[1].checks.length, 2);
  const tried = tryApp(p); assert.deepEqual(tried.problems ?? [], []);
});

test('a web page: read, written, coloured, and its own lines kept', () => {
  const page = '<!doctype html>\n<style>\n  h1 { color: red; } /* a\n  b */\n</style>\n<h1 class="big" id=x>Hi & \'you\' < me</h1>\n<!-- a\nnote --><br/>\n<script>\n  const s = `<b>\n  `; // ok\n</script>';
  const p = read(app('; checks: tests', page.split('\n').map((l, i) => (i ? '' : '  ~~~html\n') + '  ' + l).join('\n') + '\n  ~~~'));
  assert.equal(box(p).language, 'html'); assert.equal(box(p).text, page); assert.equal(eventText(read(eventText(p))), eventText(p));
  assert.equal(box(read(app('; language: "web page"', PY.replace('python', '')))).language, 'html');
  const lines = colourCode(page, 'html'); assert.equal(lines.map((l) => l.map((x) => x[1]).join('')).join('\n'), page);
  const kinds = (n) => lines[n].filter(([k]) => k).map(([k, t]) => `${k}:${t}`).join(' ');
  assert.equal(kinds(3), 'comment:  b */'); assert.equal(kinds(5), 'keyword:<h1 string:"big" keyword:> keyword:</h1 keyword:>'); assert.equal(kinds(7), 'comment:note --> keyword:<br keyword:/>'); assert.match(kinds(9), /^keyword:const string:/); assert.equal(kinds(11), 'keyword:</script keyword:>');
  const doc = checkedPage({ id: 1, code: page, checks: [{ try: '1', expect: '' }, { try: '"</script>"', expect: '2' }], same: 'check(list){}', most: 9 });
  assert.match(doc, /<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'/); assert.equal(doc.match(/<!doctype/gi).length, 1);
  assert.equal(doc.slice(0, doc.indexOf('<style>')).split('\n').length - 2, Number(/__wp\.go\((\d+)\)/.exec(doc)[1]));
  const r = start(p); r.rt.userChange(r.inst.id, 'x'); assert.equal(r.inst.props.shown, page, 'the page changes when it is run'); r.rt.userChange(r.inst.id, { run: true }); assert.equal(r.inst.props.shown, 'x'); assert.equal(r.asks[0].lang, 'html');
});

test('loops in a page are given a clock, and code that only looks like a loop is left alone', () => {
  const g = (js) => guardLoops(js), L = '__wpLoop()';
  assert.equal(g('while (a < 3) a++'), `while (${L},a < 3) a++`);
  assert.equal(g('do { a++ } while (a < 3)'), `do { a++ } while (${L},a < 3)`);
  assert.equal(g('for (let i = 0; i < 3; i++) {}'), `for (let i = 0;${L}, i < 3; i++) {}`);
  assert.equal(g('for (;;) {}'), `for (;${L};) {}`); assert.equal(g('for (;/* ever */;) {}'), `for (;${L}/* ever */;) {}`);
  assert.equal(g('for (let f = (() => { x; y; })(); f; ) {}'), `for (let f = (() => { x; y; })();${L}, f; ) {}`);
  assert.equal(g('`${(() => { while (x) {} })()} while (y)`'), '`${(() => { while (__wpLoop(),x) {} })()} while (y)`');
  for (const same of ['for (const a of b) {}', '"while (x)"', '// while (x)\n/* for (;;) */', 'a.while(1); a.for(1; 2)', 'x = /while (a);/g; y = a / b / c', 'return /for (;;)["`]/.test(s)', '`while (x) \\` `', "'it\\'s for (;;)'", 'meanwhile (x)', 'const s = "never closed\n']) assert.equal(g(same), same);
  // it still runs, and gives the same
  const run = (js) => new Function('__wpLoop', js)(() => true);
  for (const js of ['let n = 0; for (let i = 0, j = 9; i < j; i++, j--) n += i; return n', 'let s = ""; let i = 3; while (i--) s += `${i}${i > 1 ? "," : ""}`; return s', 'let n = 0; do n++; while (n < 5)\nreturn n', 'let n = 0; for (;;) { if (++n > 4) break } return n']) assert.deepEqual(run(g(js)), run(js));
  assert.equal(guardPage('<p>while (x)</p><script type="application/json">"for(;;)"</script><!-- <script>while(a){}</script> --><SCRIPT type="module" data-a=">">while(a){}'), '<p>while (x)</p><script type="application/json">"for(;;)"</script><!-- <script>while(a){}</script> --><SCRIPT type="module" data-a=">">while(__wpLoop(),a){}');
});
