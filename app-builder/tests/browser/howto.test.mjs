// Create › How-to: a script that's tried as it's typed, plays in the app, and can come from using the app once.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, clickTop, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = readEventText(`# App Stock count

- event text: 3
- size: phone
- fit: 14
- table stock: item, count (number)
  | item | count |
  | Coffee beans | 12 |
  | Oat milk | 6 |

# Screen Home

- ItemMenu: dropdown; x: 24; y: 92; width: 214; height: 44; options: "Coffee beans, Oat milk"; value: "Coffee beans"
- CountInput: text input ""; x: 250; y: 66; width: 116; height: 70; label: "How many?"
- AddButton: button "Add to stock"; x: 24; y: 150; width: 342; height: 48
- Message: text ""; x: 24; y: 206; width: 342; height: 30
- StockTable: table; x: 24; y: 246; width: 342; height: 160; shows: stock
- DoneTicks: tick list; x: 24; y: 420; width: 200; label: "Checked"; options: "Boxes, Dates"

## AddButton clicked
### For each row in stock
#### row.item == ItemMenu.value
- stock[index].count += int(CountInput.text)
### Always
- Message.text = "{CountInput.text} added to {ItemMenu.value}"
`).project;
const SCRIPT = 'Video: Record a delivery\n\nSay: First, choose what came in.\n- Choose "Oat milk" in ItemMenu\n- Type "24" in CountInput\nSay: Click Add to stock.\n- Click AddButton\n- Tick "Boxes" in DoneTicks\n\nExpect:\n- The screen shows "24 added to Oat milk"';
const $ = (n) => `[data-ab='howto-${n}']`;
const write = async (p, text) => { await p.fill($('script'), text); await p.waitForTimeout(600); };
const seen = (p) => p.textContent(`${$('frame')} .stage`);

async function open(opts, app = APP) {
  const p = await page(opts);
  await openApp(p);
  await loadProject(p, app);
  await clickTop(p, 'howto');
  await p.waitForSelector($('script'));
  return p;
}

test('a script is tried as it is typed, plays in the app, and is saved with it', async () => {
  const p = await open();
  assert.match(await p.textContent($('check')), /Nothing to play yet/);
  await write(p, SCRIPT.replace('ItemMenu', 'ItemList'));
  assert.match(await p.textContent($('check')), /Line 4: There's nothing called ItemList/);
  assert.equal(await p.isDisabled($('play')), true);
  await write(p, SCRIPT);
  assert.match(await p.textContent($('check')), /Works in your app/);
  assert.match(await p.textContent($('steps')), /Choose “Oat milk” in the item menu.*Type “24” in “How many\?”/);
  await p.click($('play'));
  await p.waitForFunction((s) => document.querySelector(s).textContent === 'First, choose what came in.', $('caption'));
  await p.waitForFunction(() => [...document.querySelectorAll('.howto-options div')].some((d) => d.textContent === 'Oat milk')); // the list it can't open is drawn
  await p.waitForFunction((s) => document.querySelector(s).textContent.includes('▶'), $('play'), { timeout: 30000 });
  assert.match(await seen(p), /24 added to Oat milk[\s\S]*30/);
  assert.equal(await p.isChecked(`${$('frame')} .stage input[type=checkbox] >> nth=0`), true);
  // the app itself is as it was, and the script is in it
  const saved = await p.evaluate(() => window.__app.S.project);
  assert.equal(saved.howto, SCRIPT);
  assert.equal(saved.variables[0].value[1].count, 6);
  assert.deepEqual(p.errors, []);
});

test('Stop ends it, and leaving the tab does too', async () => {
  const p = await open({}, { ...APP, howto: SCRIPT });
  await p.click($('play'));
  await p.waitForTimeout(600);
  await p.click($('play'));
  assert.match(await p.textContent($('play')), /▶ Play/);
  await p.click($('play'));
  await p.click("[data-ab='tab:design']");
  await p.waitForTimeout(2500);
  assert.equal(await p.isVisible("[data-ab='tab:howto']"), true); // an app with a how-to keeps its tab
  assert.deepEqual(p.errors, []);
});

test('using the app once writes the steps, under a how-to that is already there', async () => {
  const p = await open({}, { ...APP, howto: SCRIPT });
  await p.click($('use'));
  await p.selectOption(`${$('frame')} select`, 'Oat milk');
  await p.fill(`${$('frame')} .w-input input`, '5');
  await p.click(`${$('frame')} button:has-text('Add to stock')`);
  assert.match(await p.textContent($('note')), /Written down: 3 steps/);
  await p.click($('use'));
  const text = await p.inputValue($('script'));
  assert.ok(text.startsWith(SCRIPT));
  assert.match(text, /Video: My how-to 2\n\nSay: Choose “Oat milk” in the item menu\.\n- Choose "Oat milk" in ItemMenu\n.*\n- Type "5" in CountInput\n.*\n- Click AddButton$/);
  assert.match(await p.textContent($('check')), /Works in your app/);
  assert.equal(await p.$eval($('pick'), (s) => s.selectedOptions[0].textContent), 'My how-to 2');
  assert.deepEqual(p.errors, []);
});

test('the AI prompt carries the app, and a pasted reply is tried straight away', async () => {
  const p = await open();
  await p.click($('ask'));
  await p.fill($('goal'), 'adding a delivery');
  assert.match(await p.inputValue($('prompt')), /adding a delivery[\s\S]*AddButton: button "Add to stock"/);
  await p.click('.es-dlg [data-ab="close"]');
  await p.click($('paste'));
  await p.fill($('reply'), 'Here you go!\n```\n' + SCRIPT + '\n```\nEnjoy.');
  await p.click($('reply-use'));
  assert.equal(await p.inputValue($('script')), SCRIPT);
  assert.match(await p.textContent($('check')), /Works in your app/);
  await p.click("[data-ab='undo']");
  assert.equal(await p.evaluate(() => window.__app.S.project.howto), undefined);
  assert.deepEqual(p.errors, []);
});

test('it fits a phone, and a lesson with a set level has no How-to', async () => {
  const p = await open({ view: [390, 800] }, { ...APP, howto: SCRIPT });
  assert.ok(await p.evaluate(() => document.querySelector('.view-howto').scrollWidth <= document.querySelector('.view-howto').clientWidth + 1));
  const q = await page();
  await openApp(q, '?level=2&lock=1');
  await loadProject(q, { ...APP, howto: SCRIPT });
  assert.equal(await q.locator("[data-ab='tab:howto']").count(), 0);
});

test('it follows the app to another screen', async () => {
  const two = readEventText(`# App Two

- event text: 3
- size: phone

# Screen Home

- GoButton: button "Start"; x: 24; y: 92; width: 200; height: 44

## GoButton clicked
- go to Second

# Screen Second

- NameInput: text input ""; x: 24; y: 92; width: 200; height: 44
- BackButton: button "Back"; x: 24; y: 200; width: 200; height: 44

## BackButton clicked
- go to Home
`).project;
  const p = await open({}, { ...two, howto: 'Video: Look round\n\nSay: Press Start.\n- Click GoButton\nSay: Say who you are.\n- Type "Sam" in NameInput\n\nExpect:\n- The screen is Second' });
  assert.match(await p.textContent($('check')), /Works in your app/);
  await p.click($('play'));
  await p.waitForFunction((s) => document.querySelector(s).textContent.includes('▶'), $('play'), { timeout: 30000 });
  assert.equal(await p.inputValue(`${$('frame')} .stage input`), 'Sam');
  assert.equal(await p.textContent($('note')), '');
  assert.deepEqual(p.errors, []);
});

// The browser the tests use can't capture a tab, so these stand in for it: a canvas for the tab, and a crop that's noted.
const pretendCapture = (p, { crop = true, allow = true } = {}) => p.addInitScript(({ crop, allow }) => {
  window.CropTarget = { fromElement: async (el) => { window.cropped = el.dataset.ab; return {}; } };
  navigator.mediaDevices.getDisplayMedia = async () => {
    if (!allow) throw new DOMException('no', 'NotAllowedError');
    const c = Object.assign(document.createElement('canvas'), { width: 320, height: 200 }), g = c.getContext('2d');
    let n = 0;
    setInterval(() => { g.fillStyle = n++ % 2 ? '#fff' : '#eee'; g.fillRect(0, 0, 320, 200); }, 50);
    const s = c.captureStream(30);
    s.getVideoTracks()[0].cropTo = async () => { if (!crop) throw new Error('another tab'); };
    window.track = s.getVideoTracks()[0];
    return s;
  };
}, { crop, allow });
async function openToRecord(opts) {
  const p = await page();
  await pretendCapture(p, opts);
  await openApp(p);
  await loadProject(p, { ...APP, howto: 'Video: Tick it off\n\nSay: Tick Boxes.\n- Tick "Boxes" in DoneTicks' });
  await clickTop(p, 'howto');
  await p.waitForSelector($('script'));
  return p;
}
// Recording is only offered in Chrome and Edge (the test after next checks what others are told)
const recordsHere = { skip: process.env.BROWSER ? 'only Chrome and Edge can record' : false };
const idle = (p) => p.waitForFunction((s) => !document.querySelector(s).disabled, $('record'), { timeout: 30000 });

test('it records only the app and its caption, and gives the video to download', recordsHere, async () => {
  const p = await openToRecord();
  await p.click($('record'));
  await p.waitForSelector($('record-stop'));
  await idle(p);
  assert.equal(await p.evaluate(() => window.cropped), 'howto-frame');
  assert.equal(await p.evaluate(() => window.track.readyState), 'ended', 'the tab stops being shared');
  assert.equal(await p.isVisible($('record-stop')), false);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click($('download'))]);
  assert.match(d.suggestedFilename(), /^tick-it-off\.(mp4|webm)$/);
  assert.equal(await p.locator('.howto-beat').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('stopping it, or not sharing this tab, saves nothing and says so', recordsHere, async () => {
  const p = await openToRecord();
  await p.click($('record'));
  await p.click($('record-stop'));
  await idle(p);
  assert.match(await p.textContent($('note')), /Stopped, so nothing was saved/);
  assert.equal(await p.isVisible($('download')), false);
  await p.click($('record'));
  await p.waitForFunction((s) => document.querySelector(s).textContent === 'Tick Boxes.', $('caption'));
  await p.evaluate(() => { window.track.stop(); window.track.dispatchEvent(new Event('ended')); }); // the browser's own Stop sharing
  await idle(p);
  assert.match(await p.textContent($('note')), /Sharing was stopped/);
  const no = await openToRecord({ allow: false });
  await no.click($('record')); await idle(no);
  assert.match(await no.textContent($('note')), /wasn’t allowed to record/);
  const other = await openToRecord({ crop: false });
  await other.click($('record')); await idle(other);
  assert.match(await other.textContent($('note')), /Choose This tab/);
});

test('a browser that can’t record says so, and still plays', async () => {
  const p = await page();
  await p.addInitScript(() => { delete window.CropTarget; Object.defineProperty(window, 'CropTarget', { value: undefined }); });
  await openApp(p);
  await loadProject(p, { ...APP, howto: SCRIPT });
  await clickTop(p, 'howto');
  assert.match(await p.textContent($('cannot')), /needs Chrome or Edge/);
  assert.equal(await p.isDisabled($('record')), true);
  assert.equal(await p.isDisabled($('play')), false);
});

// A pretend Kokoro in place of the download: half a second of a tone for each line
const pretendVoice = (p, { blocked = false, slow = 0 } = {}) => p.context().route(/cdn\.jsdelivr\.net/, (r) => (blocked ? r.abort() : r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: `
  const wav = () => { const n = 12000, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 24000, true); b.setUint32(28, 48000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i / 10) * 8000, true); return new Blob([b.buffer]); };
  export class KokoroTTS { static async from_pretrained(id, o) { o.progress_callback({ status: 'progress', file: 'onnx/model_quantized.onnx', progress: 40 }); return new KokoroTTS(); }
    async generate(text, o) { await new Promise((ok) => setTimeout(ok, ${slow})); return { toBlob: wav }; } }` })));
const listen = (p) => p.evaluate(() => { window.started = 0; const was = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.started++; return was.apply(this, a); }; });
const says = (p, words) => p.waitForFunction(([s, w]) => document.querySelector(s).textContent.includes(w), [$('note'), words], { timeout: 20000 });

test('an AI voice is made first, then heard in Play and put in the video', recordsHere, async () => {
  const p = await openToRecord();
  await pretendVoice(p);
  await listen(p);
  assert.equal(await p.isVisible($('voice-make')), false);
  await p.selectOption($('voice'), 'bf_emma');
  assert.equal(await p.isDisabled($('record')), true, 'not before the voice is made');
  assert.match(await p.textContent($('voice-tip')), /Your words stay on this computer/);
  await p.click($('voice-make'));
  await says(p, 'The voice is ready');
  assert.equal(await p.isVisible($('voice-make')), false);
  await p.click($('play'));
  await p.waitForFunction(() => window.started === 1);
  await p.waitForFunction((s) => document.querySelector(s).textContent.includes('▶'), $('play'), { timeout: 30000 });
  await p.click($('record'));
  await p.waitForSelector($('download'), { timeout: 30000 });
  assert.equal(await p.evaluate(() => window.started), 2);
  // a changed caption is the only thing to make again
  await write(p, 'Video: Tick it off\n\nSay: Tick Dates.\n- Tick "Dates" in DoneTicks');
  assert.equal(await p.isVisible($('voice-make')), true);
  await p.selectOption($('voice'), '');
  assert.equal(await p.isDisabled($('record')), false);
  assert.deepEqual(p.errors, []);
});

test('making the voice can be stopped, and a blocked download says what to do', async () => {
  const p = await openToRecord();
  await pretendVoice(p, { slow: 5000 });
  await p.selectOption($('voice'), 'bm_george');
  await p.click($('voice-make'));
  await says(p, 'line 1 of 1');
  await p.click($('voice-make'));
  await says(p, 'Stopped');
  assert.match(await p.textContent($('voice-make')), /Make the voice/);
  const q = await openToRecord();
  await pretendVoice(q, { blocked: true });
  await q.selectOption($('voice'), 'bm_george');
  await q.click($('voice-make'));
  await says(q, 'school networks block');
  if (process.env.BROWSER) return assert.deepEqual([p.errors, q.errors], [[], []]); // your own voice is for recording: Chrome and Edge
  await q.selectOption($('voice'), 'mic');
  assert.equal(await q.isDisabled($('record')), false);
});
