// The AI chat extension, and many pictures at once: copying a prompt, reading what comes back, and the two files
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerPrompt, fieldsNamed, pictureNames, problemsForAi, readAnswer } from '../src/core/ai-chat.js';
import { picturesPdf } from '../src/core/pictures-file.js';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { usedExtensions } from '../src/core/extensions.js';
import { buildTemplate } from '../src/templates.js';

const F = [{ name: 'code', type: 'link', to: 'pages' }, { name: 'question', type: 'number' }, { name: 'reads', type: 'text' }, { name: 'tags', type: 'list' }, { name: 'photo', type: 'picture' }];
const read = (text, more = {}) => readAnswer({ text, fields: F, linked: { pages: ['S1', 'S2'] }, ...more });
const T = '```';

test('a reply reads from a code block, a drawn table, copied cells or JSON, with words around it', () => {
  const want = [{ code: 'S1', question: 1, reads: '7/8, I think' }, { code: 'S2', question: 2, reads: 'says "no"' }];
  const csv = 'code,question,reads\n"S1",1,"7/8, I think"\ns2,2,"says ""no"""';
  for (const [what, text] of Object.entries({
    block: `Here you are:\n\n${T}csv\n${csv}\n${T}\n\nLet me know if you need more, or a summary.`,
    bare: csv,
    talk: `Here are the rows, as asked:\n\n${csv}\n\nHope that helps!`,
    drawn: '| Code | Question | Reads |\n|---|---|---|\n| S1 | 1 | 7/8, I think |\n| S2 | 2 | says "no" |',
    cells: 'code\tquestion\treads\nS1\t1\t7/8, I think\nS2\t2\tsays "no"',
    json: `${T}json\n[{"code":"S1","question":1,"reads":"7/8, I think"},{"code":"S2","question":2,"reads":"says \\"no\\""}]\n${T}`,
  })) {
    const r = read(text);
    assert.deepEqual(r.problems, [], what);
    assert.deepEqual(r.add, want, what);
  }
  assert.deepEqual(read('code,reads,tags\nS1,"two\nlines",a; b').add, [{ code: 'S1', reads: 'two\nlines', tags: ['a', 'b'] }]);
});

test('every problem is said, and none of it goes in the table', () => {
  assert.match(read('').problems[0], /nothing there/);
  assert.match(read('Sorry, I can’t see any pages.').problems[0], /can’t find a table/);
  assert.match(read(`${T}csv\ncode,question\nS1,1\nS2,`).problems[0], /stops partway/);
  assert.match(read('code,question,reads').problems[0], /no rows/);
  assert.deepEqual(read('code,question,reads\nS9,one,x\nS1,1,a,b').problems, ['Row 1, code: there’s no "S9" in pages.', 'Row 1, question: "one" isn\'t a number',
    'Row 2 has 4 values, but there are 3 columns. Text with a comma in it needs double quotes around it.']);
  const again = problemsForAi(read('code,question\nS9,1').problems, F.slice(0, 2));
  assert.match(again, /S9/); assert.match(again, /exactly: code,question/);
  const extra = read('code,question,score,photo\nS1,1,5,x');
  assert.deepEqual(extra.problems, []); assert.match(extra.notes[0], /score and photo/); assert.deepEqual(extra.add, [{ code: 'S1', question: 1 }]);
});

test('match fills in the row that is there, in the columns that came back', () => {
  const rows = [{ code: 'S1', question: 1, reads: '' }, { code: 'S1', question: 2, reads: 'old' }], match = [F[0], F[1]];
  const r = read('code,question,reads\ns1, 2,new\nS2,1,x', { rows, match });
  assert.deepEqual(r.change, [{ at: 1, values: { code: 'S1', question: 2, reads: 'new' } }]);
  assert.deepEqual(r.add, [{ code: 'S2', question: 1, reads: 'x' }]);
  assert.match(read('code,question\nS1,1\nS1,1', { rows, match }).problems[0], /Rows 1 and 2 are both for S1, 1/);
  assert.match(read('code,reads\nS1,1', { rows, match }).problems[0], /question is missing/);
  assert.match(read('code,question\nS1,', { rows, match }).problems[0], /Row 1 has no question/);
});

test('pictures are called by the first column, or numbered when two are the same', () => {
  const fields = [{ name: 'code', type: 'text' }, { name: 'photo', type: 'picture' }];
  assert.deepEqual(pictureNames('pages', fields, [{ code: 'S1' }, { code: 'a/b' }]), ['S1', 'a-b']);
  for (const two of [['S1', 's1'], ['S1', ''], ['..', 'x']]) assert.deepEqual(pictureNames('pages', fields, two.map((code) => ({ code }))), ['pages-01', 'pages-02']);
});

test('the prompt has the question, the rows and how to answer', () => {
  const p = answerPrompt({ ask: 'Mark these.', table: 'marks', fields: F.slice(0, 4), linked: { pages: ['S1'] },
    using: [{ name: 'pages', fields: [{ name: 'code', type: 'text' }, { name: 'photo', type: 'picture' }], rows: [{ code: 'S1', photo: 'media:00000000' }] }] });
  assert.match(p, /^Mark these\./); assert.match(p, /code,photo\n"S1","S1"/); assert.match(p, /exactly:\ncode,question,reads,tags/);
  assert.ok(!p.includes('media:'));
  assert.match(fieldsNamed(F, 'code, photo').error, /no column called photo/);
  assert.deepEqual(fieldsNamed(F, '').fields.map((f) => f.name), ['code', 'question', 'reads', 'tags']);
});

const APP = `# App Batch

- event text: 3
- table pages: code, photo (picture)
- table marks: code (links to pages), mark (number), mine (number)
- variable said = 0

# Screen Home

- AddButton: button "Add"
- CopyButton: button "Copy"
- PasteButton: button "Paste"
- SaveButton: button "Save"

## AddButton clicked
- Import pictures to pages: code = "S{index + 1}"

## CopyButton clicked
- Copy prompt for marks: ask = "Mark", using = "pages", columns = "code, mark"

## PasteButton clicked
- Paste answer to marks: match = "code"

## SaveButton clicked
- Export pictures from pages: as = "PDF"

## marks pasted
- said = count(marks)
`;
test('in an app: pictures get rows, an answer goes in, and the maker’s other columns stay', () => {
  const r = readEventText(APP);
  assert.deepEqual(r.errors, []);
  assert.equal(readEventText(eventText(r.project)).errors.length, 0);
  assert.deepEqual(usedExtensions(r.project), ['export', 'aichat']);
  const rt = new Runtime(r.project); rt.start();
  const click = (n) => rt.click(rt.instancesOf(n)[0].id);
  click('SaveButton'); assert.match(rt.lastToast, /no pictures/);
  click('AddButton'); rt.addPictures(['star', 'heart']);
  click('AddButton'); rt.addPictures(['tick']);
  assert.deepEqual(rt.getVar('pages'), [{ code: 'S1', photo: 'star' }, { code: 'S2', photo: 'heart' }, { code: 'S3', photo: 'tick' }]);
  rt.addPictures(['star']); assert.equal(rt.getVar('pages').length, 3, 'only when an event asked for them');
  click('SaveButton'); assert.deepEqual(rt.lastExport.files.map((f) => f.name), ['S1', 'S2', 'S3']); assert.match(rt.lastExport.filename, /^pages-pictures-.*\.pdf$/);
  click('CopyButton'); assert.match(rt.lastCopied.text, /one of the values in the first column of pages \(S1, S2, S3\)/);
  click('PasteButton');
  assert.equal(rt.putAnswer('code,mark\nS7,1').problems.length, 1); assert.equal(rt.getVar('marks').length, 0); assert.equal(rt.getVar('said'), 0);
  rt.putAnswer('code,mark\nS1,1\nS2,'); assert.equal(rt.getVar('said'), 2);
  assert.deepEqual(rt.getVar('marks')[1], { code: 'S2', mark: null, mine: null });
  rt.tableChange('marks', (t) => { t[0] = { ...t[0], mine: 5 }; });
  click('PasteButton'); rt.putAnswer('code,mark\nS1,3');
  assert.deepEqual(rt.getVar('marks')[0], { code: 'S1', mark: 3, mine: 5 }); assert.equal(rt.getVar('marks').length, 2);
});

test('the marking template: suggestions come in, the teacher’s mark is the one that counts', () => {
  const rt = new Runtime(buildTemplate('mark-class-set')), txt = (n) => rt.instancesOf(n)[0].props.text, click = (n) => rt.click(rt.instancesOf(n)[0].id);
  rt.start();
  const go = (n) => { rt.goTo(rt.project.screens.find((s) => s.name === n).id); rt.tick(); };
  go('Pages'); click('PasteButton');
  rt.putAnswer('code,question,reads,suggested,reason,unsure\nS1,1,7/8,1,Right,no\nS5,2,,,Smudged,yes'); rt.tick();
  assert.equal(rt.screen.name, 'Check'); assert.equal(txt('AnswerTitle'), 'S1, question 1'); assert.equal(txt('MarkInput'), '1');
  assert.equal(rt.getVar('marks')[0].mark, null, 'nothing is marked until the teacher says');
  click('ConfirmButton'); assert.equal(txt('AnswerTitle'), 'S5, question 2'); assert.match(txt('UnsureText'), /wasn't sure/);
  click('ConfirmButton'); assert.equal(rt.getVar('marks')[1].checked, '', 'an empty mark can’t be confirmed');
  go('Results'); assert.deepEqual(rt.getVar('hardest'), [{ question: 1, asks: 'Work out 3/4 + 1/8.', percent: 100 }]);
  assert.deepEqual(rt.getVar('totals')[0], { code: 'S1', total: 1, outOf: 1 });
});

test('the PDF has a page for each picture, and its index points at the right places', () => {
  const pdf = Buffer.from(picturesPdf([{ name: 'S1 (a)', jpeg: new Uint8Array([255, 216, 1]), w: 100, h: 50 }, { name: 'S2', jpeg: new Uint8Array([255, 216, 2]), w: 50, h: 100 }])).toString('latin1');
  assert.match(pdf, /\/Count 2/); assert.match(pdf, /\(S1 \\\(a\\\)\) Tj/);
  const start = Number(/startxref\n(\d+)/.exec(pdf)[1]); assert.ok(pdf.slice(start).startsWith('xref'));
  [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)));
});
