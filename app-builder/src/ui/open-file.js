// Opening a file into a running app: Import CSV to a table, and Import text to a box. The file stays on the device.
import { h } from './dom.js';
import { chooseAnswer } from './ai-chat.js';

const MOST = 5_000_000;
function choose(player, accept, then) {
  const input = h('input', { type: 'file', accept }), rt = player.rt;
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file || rt !== player.rt) return;
    if (file.size > MOST) { player.toast('That file is too big. The most is 5 MB.'); return; }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (rt !== player.rt) return;
    // a spreadsheet, a document or a picture has bytes that text never does
    if (bytes.subarray(0, 4000).includes(0) && !(bytes[0] === 0xff && bytes[1] === 0xfe)) { player.toast('That isn’t a text file. In a spreadsheet, use Save as or Download, and choose CSV.'); return; }
    let text;
    if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(bytes);
    else try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1252').decode(bytes); } // an older Excel's CSV
    then(text.replace(/^\uFEFF/, ''), file.name);
  });
  input.click();
}
export const openCsv = (player, ask) => choose(player, '.csv,.tsv,.txt,text/csv,text/plain', (text, name) => chooseAnswer(player, { ...ask, file: { text, name } }));
export const openText = (player, id) => choose(player, '.txt,.md,.csv,text/*', (text) => player.rt.typeFor(id, text.replace(/\r\n?/g, '\n')));
