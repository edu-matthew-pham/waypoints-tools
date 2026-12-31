import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMark, parseMark, markLabel, markMatchesFile,
  resizeBoxCorner, moveMark, extractTextInBox, parseFills, checkFillValue,
} from '../src/core/pdf.js';
import { isPictureValue, isPdfValue, setMediaUrl, clearMediaUrls, uploads } from '../src/core/media.js';
import { pdfSource, pdfAssetName } from '../src/core/assets.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

test('mark geometry formats, parses, labels, and isolates multiple PDFs by file tag', () => {
  const pin = formatMark({ kind: 'pin', x: 0.345, y: 0.271, file: 'plan.pdf' });
  assert.equal(pin, 'pin:0.3450,0.2710@plan.pdf');
  assert.deepEqual(parseMark(pin), { kind: 'pin', x: 0.345, y: 0.271, file: 'plan.pdf' });
  assert.equal(markLabel(pin), 'Pin');
  assert.equal(markMatchesFile(pin, 'plan.pdf'), true);
  assert.equal(markMatchesFile(pin, 'other.pdf'), false);

  const box = formatMark({ kind: 'box', x: 0.1, y: 0.2, w: 0.3, h: 0.08 });
  assert.equal(box, 'box:0.1000,0.2000,0.3000,0.0800');
  assert.equal(markLabel(box), 'Box');
  assert.equal(markMatchesFile(box, 'any.pdf'), true);
});

test('adjustable box corners clamp within page bounds and minimum dimensions', () => {
  const start = { kind: 'box', x: 0.2, y: 0.2, w: 0.3, h: 0.2 };
  const nw = resizeBoxCorner(start, 'nw', { x: 0.1, y: 0.1 });
  assert.equal(nw.x, 0.1);
  assert.equal(nw.y, 0.1);
  assert.equal(nw.w, 0.4);
  assert.equal(nw.h, 0.3);

  const tiny = resizeBoxCorner(start, 'se', { x: 0.2, y: 0.2 });
  assert.ok(tiny.w >= 0.015 && tiny.h >= 0.012);
});

test('extractTextInBox reads digital text in order and never invents text for scans', () => {
  const words = [
    { s: 'Total', x: 0.1, y: 0.5, w: 0.1, h: 0.03 },
    { s: '$477.80', x: 0.22, y: 0.5, w: 0.12, h: 0.03 },
    { s: 'Outside', x: 0.8, y: 0.8, w: 0.1, h: 0.03 },
  ];
  assert.equal(extractTextInBox(words, { x: 0.08, y: 0.48, w: 0.3, h: 0.08 }), 'Total $477.80');
  assert.equal(extractTextInBox([], { x: 0.08, y: 0.48, w: 0.3, h: 0.08 }), '');
});

test('checkFillValue flags slipped boxes for date, total, and number columns', () => {
  assert.deepEqual(parseFills('number, date, total'), ['number', 'date', 'total']);
  assert.equal(checkFillValue('date', '17 December 2026').ok, true);
  assert.equal(checkFillValue('date', 'Wren Joinery').ok, false);
  assert.equal(checkFillValue('total', '$477.80').ok, true);
  assert.equal(checkFillValue('total', 'Wren Joinery').ok, false);
  assert.equal(checkFillValue('qty', '12', 'number').ok, true);
  assert.equal(checkFillValue('qty', 'abc', 'number').ok, false);
  assert.equal(checkFillValue('notes', '').ok, false);
});

test('media store classifies PDFs separately from pictures and handles missing shared refs', () => {
  clearMediaUrls();
  setMediaUrl('media:1111aaaa', 'blob:pdf-local', 'application/pdf');
  setMediaUrl('media:2222bbbb', 'blob:img-local', 'image/png');
  assert.equal(isPdfValue('media:1111aaaa'), true);
  assert.equal(isPictureValue('media:1111aaaa'), false);
  assert.equal(isPictureValue('media:2222bbbb'), true);

  const project = { pdfs: [{ name: 'plan', data: 'media:1111aaaa', size: 1234 }] };
  assert.equal(uploads(project).length, 1);
  assert.equal(pdfAssetName(project, 'plan.pdf'), 'plan_2');
  assert.equal(pdfSource(project, 'plan').kind, 'file');
  assert.equal(pdfSource(project, 'media:9999ffff').kind, 'missing');
  assert.equal(pdfSource(project, 'https://example.com/spec.pdf').kind, 'link');
  clearMediaUrls();
});

test('Event Text round-trips pdf object, marks:, fills:, and PDF triggers/actions cleanly', () => {
  const src = `# App PDF Check

- event text: 3
- extension pdf
- table jobs: page (number), mark, words, crop (picture), total
- table bills: file, number, date, total

---

# Screen Home

- PlanPdf: pdf; x: 16; y: 16; width: 520; height: 460; file: "plan"; marks: jobs; fills: "number, date, total"; allow open: no
- Status: text ""; x: 16; y: 490; width: 400; height: 32

## PlanPdf.mark added
- Status.text = "Row {PlanPdf.selectedRow} on page {PlanPdf.page}"

## PlanPdf.mark clicked
- Show mark PlanPdf at PlanPdf.selectedRow

## PlanPdf boxed
- Status.text = "{PlanPdf.filledColumn}: {PlanPdf.words}"

## PlanPdf opened
- Open PDF PlanPdf with PlanPdf.file
`;
  const read = readEventText(src);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.notes, []);
  const printed = eventText(read.project);
  assert.match(printed, /marks: jobs/);
  assert.match(printed, /fills: "number, date, total"/);
  assert.match(printed, /allow open: no/);
  const again = readEventText(printed);
  assert.deepEqual(again.errors, []);
  assert.deepEqual(again.notes, []);
});

test('Runtime handles markAdded, markUpdated (no duplicate), boxed fills:, and Show mark / Open PDF', () => {
  const src = `# App PDF Runtime

- event text: 3
- extension pdf
- variable log = ""
- table jobs: page (number), mark, words, crop (picture), total

  | page | mark | words | crop | total |
  |---|---|---|---|---|
  | 2 | pin:0.5000,0.4000 | Existing |  |  |

---

# Screen Home

- PlanPdf: pdf; x: 16; y: 16; width: 520; height: 460; marks: jobs; fills: "total"

## PlanPdf.mark added
- log = "added:{PlanPdf.selectedRow}:{PlanPdf.page}"

## PlanPdf boxed
- log = "boxed:{PlanPdf.filledColumn}:{PlanPdf.words}"
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project);
  rt.start();
  const pdfInst = [...rt.byId.values()].find((i) => i.kind === 'pdf');

  // 1. Add a new pin mark -> creates row 1 (index 1)
  rt.userChange(pdfInst.id, { markAdded: { kind: 'pin', page: 1, mark: 'pin:0.2500,0.3000', words: '', crop: '' } });
  assert.equal(rt.globals.get('jobs').length, 2);
  assert.equal(rt.globals.get('jobs')[1].page, 1);
  assert.equal(rt.globals.get('jobs')[1].mark, 'pin:0.2500,0.3000');
  assert.equal(rt.globals.get('log'), 'added:1:1');

  // 2. Refine existing box -> updates row in place, NO duplicate row
  rt.userChange(pdfInst.id, { markUpdated: { rowIndex: 1, page: 1, mark: 'box:0.2000,0.2500,0.3000,0.1000', words: 'Door frame', crop: 'media:aabbccdd' } });
  assert.equal(rt.globals.get('jobs').length, 2);
  assert.equal(rt.globals.get('jobs')[1].words, 'Door frame');
  assert.equal(rt.globals.get('jobs')[1].crop, 'media:aabbccdd');

  // 3. Box fills column on selected row
  rt.userChange(pdfInst.id, { boxed: { page: 1, mark: 'box:0.6000,0.7000,0.2000,0.0600', words: '$192.00', crop: '', fillColumn: 'total' } });
  assert.equal(rt.globals.get('jobs')[1].total, '$192.00');
  assert.equal(rt.globals.get('log'), 'boxed:total:$192.00');

  // 4. Show mark jumps to row 0 (page 2)
  rt.gotoPdfMark(pdfInst, 0);
  assert.equal(pdfInst.props.page, 2);
  assert.equal(pdfInst.props.selectedRow, 0);

  // 5. Open PDF switches file and resets page to 1
  rt.openPdf(pdfInst, 'https://example.com/rev2.pdf');
  assert.equal(pdfInst.props.file, 'https://example.com/rev2.pdf');
  assert.equal(pdfInst.props.page, 1);
});

test('a mark slides across its page, keeps its size and stops at the edges', () => {
  assert.deepEqual(moveMark({ kind: 'pin', x: 0.2, y: 0.3 }, 0.1, -0.1), { kind: 'pin', x: 0.3, y: 0.2 });
  assert.deepEqual(moveMark({ kind: 'box', x: 0.2, y: 0.3, w: 0.4, h: 0.2 }, 0.9, 0.9), { kind: 'box', x: 0.6, y: 0.8, w: 0.4, h: 0.2 });
  assert.deepEqual(moveMark({ kind: 'box', x: 0.2, y: 0.3, w: 0.4, h: 0.2 }, -1, -1), { kind: 'box', x: 0, y: 0, w: 0.4, h: 0.2 });
});

test('a mark is found by any name its PDF is known by', () => {
  assert.equal(markMatchesFile('pin:0.1000,0.1000@abc123', ['abc123', 'plan.pdf']), true);
  assert.equal(markMatchesFile('pin:0.1000,0.1000@plan.pdf', ['abc123', 'plan.pdf']), true);
  assert.equal(markMatchesFile('pin:0.1000,0.1000@other', ['abc123', 'plan.pdf']), false);
});

const APP = (pdf, events = '') => `# App Marks

- event text: 3
- extension pdf
- variable log = ""
- table jobs: page (number), mark, job, done, total (number), file

  | page | mark | job | done | total | file |
  |---|---|---|---|---|---|
  | 1 | pin:0.1000,0.1000 | Tap | yes | 5 |  |
  | 2 | pin:0.2000,0.2000 | Door | no | 6 |  |
  | 3 | pin:0.3000,0.3000 | Roof | no | 7 | other |

---

# Screen Home

- PlanPdf: pdf; x: 16; y: 16; width: 520; height: 460; marks: jobs${pdf}
${events}`;
const play = (src) => {
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project); rt.start();
  return { rt, pdf: [...rt.byId.values()].find((i) => i.kind === 'pdf'), jobs: () => rt.globals.get('jobs') };
};

test('marks: with where shows only those rows, and selectedRow is still the place in the table', () => {
  const src = APP(' where row.done == "no"', '\n## PlanPdf.mark clicked\n- log = jobs[PlanPdf.selectedRow].job\n\n## PlanPdf.mark added\n- jobs[PlanPdf.selectedRow].done = "yes"\n- jobs[PlanPdf.selectedRow].job = "New"\n');
  assert.match(eventText(readEventText(src).project), /marks: jobs where row\.done == "no"/);
  const { rt, pdf, jobs } = play(src);
  assert.deepEqual(rt.viewItems(pdf).map((r) => r.job), ['Door', 'Roof']);
  rt.userChange(pdf.id, { markClicked: { rowIndex: 0 } });
  assert.equal(rt.globals.get('log'), 'Door');
  assert.equal(rt.markShown(pdf), 0);
  // its own event hides the new row from the PDF, and still changes the right one, twice
  rt.userChange(pdf.id, { markAdded: { kind: 'pin', page: 1, mark: 'pin:0.5000,0.5000' } });
  assert.equal(jobs().length, 4);
  assert.deepEqual([jobs()[3].job, jobs()[3].done], ['New', 'yes']);
  assert.equal(rt.markShown(pdf), null);
  assert.deepEqual(jobs().slice(0, 3).map((r) => r.job), ['Tap', 'Door', 'Roof']);
});

test('dragging a pin changes its row and nothing else, and only a box is "boxed"', () => {
  const { rt, pdf, jobs } = play(APP('', '\n## PlanPdf boxed\n- log = "boxed"\n'));
  rt.userChange(pdf.id, { markUpdated: { rowIndex: 1, page: 2, mark: 'pin:0.6000,0.7000' } });
  assert.equal(jobs().length, 3);
  assert.deepEqual({ ...jobs()[1] }, { page: 2, mark: 'pin:0.6000,0.7000', job: 'Door', done: 'no', total: 6, file: '' });
  assert.equal(pdf.props.selectedRow, 1);
  assert.equal(rt.globals.get('log'), '');
});

test('the chosen mark is followed as its table is sorted or a row is removed', () => {
  const { rt, pdf } = play(APP(''));
  rt.gotoPdfMark(pdf, 1);
  rt.sortTable('jobs', 'job', 'up');
  assert.equal(rt.globals.get('jobs')[pdf.props.selectedRow].job, 'Door');
  rt.userChange(pdf.id, { markDeleted: { rowIndex: rt.markShown(pdf) } });
  assert.deepEqual(rt.globals.get('jobs').map((r) => r.job).sort(), ['Roof', 'Tap']);
  assert.equal(pdf.props.selectedRow, -1);
});

test('Show mark takes a row, asks to jump each time, and opens the row’s own PDF', () => {
  const { rt, pdf, jobs } = play(APP(''));
  rt.gotoPdfMark(pdf, jobs()[1]);
  const once = pdf.props.gotoSeq;
  rt.gotoPdfMark(pdf, jobs()[1]);
  assert.notEqual(pdf.props.gotoSeq, once);
  assert.equal(pdf.props.file, '');
  rt.gotoPdfMark(pdf, jobs()[2]);
  assert.deepEqual([pdf.props.file, pdf.props.page, pdf.props.selectedRow], ['other', 3, 2]);
});

test('a filling box never writes over the wrong row: no row chosen makes a new one, and a bad reading changes nothing', () => {
  const { rt, pdf, jobs } = play(APP('; fills: "total, job"'));
  const box = (words, fillColumn) => rt.userChange(pdf.id, { boxed: { page: 1, mark: 'box:0.1000,0.1000,0.2000,0.1000', words, crop: '', fillColumn } });
  box('$1,192.00', 'total');
  assert.equal(jobs().length, 4);
  assert.equal(jobs()[3].total, 1192);
  assert.equal(jobs()[0].total, 5);
  box('Wren Joinery', 'job'); // the same new row
  assert.deepEqual([jobs().length, jobs()[3].job, jobs()[3].total], [4, 'Wren Joinery', 1192]);
  box('not a number', 'total');
  box('', 'job');
  assert.deepEqual([jobs()[3].job, jobs()[3].total], ['Wren Joinery', 1192]);
});

test('Undo after removing covers a mark deleted in the PDF', () => {
  const { rt, pdf, jobs } = play(APP('').replace('- extension pdf', '- extension pdf\n- undo after removing: on'));
  rt.userChange(pdf.id, { markDeleted: { rowIndex: 0 } });
  assert.equal(jobs().length, 2);
  assert.equal(rt.undoRemoving(), true);
  assert.equal(jobs().length, 3);
});
