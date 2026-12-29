// Made-up rows for a table, chosen from its fields' names and types, so nobody types real people's details into an app
// they're only trying out. Emails use example.com and phone numbers are ones Australia keeps for films and books, so none
// can reach anyone. No DOM in here.
import { typedFields } from '../../../event-core/computed.js';
import { linkKeys, parseCells, fieldValue } from './project.js';

const NAMES = ['Alex Example', 'Sam Sample', 'Pat Pretend', 'Jo Madeup', 'Robin Notreal', 'Chris Fiction', 'Lee Placeholder', 'Kim Imaginary'];
const PHONES = ['0491 570 006', '0491 570 156', '0491 570 157', '0491 570 158', '0491 570 159', '0491 570 110'];
// words in a field's name -> what goes in it. The first line that fits is used. i: the row, from 0
const TEXT = [
  [/^(date|day|when|due|deadline|birthday)$/, (i, c) => isoDay(c.today, 7 * (i + 1))],
  [/^(time|start|starts|finish|end|ends|open|close)$/, (i) => `${9 + (i % 7)}:${i % 2 ? '00' : '30'}`],
  [/^e?mail$/, (i) => `${pick(NAMES, i).split(' ')[0].toLowerCase()}@example.com`],
  [/^(phone|mobile|telephone)$/, (i) => pick(PHONES, i)],
  [/^(team|house|group)$/, (i) => pick(['Blue', 'Gold', 'Green', 'Red'], i)],
  [/^(against|opponent|versus|club)$/, (i) => pick(['Riverbend', 'Hilltop', 'Lakeside', 'Westfield Park', 'Stonebridge'], i)],
  [/^(place|venue|location|where|room|ground)$/, (i) => pick(['Oval 1', 'Oval 2', 'Main hall', 'Courts', 'Library'], i)],
  [/^(town|city|suburb)$/, (i) => pick(['Riverbend', 'Hilltop', 'Lakeside', 'Stonebridge'], i)],
  [/^(colou?r)$/, (i) => pick(['blue', 'green', 'red', 'yellow', 'purple'], i)],
  [/^(done|finished|complete|completed|paid|available|returned)$/, (i) => (i % 3 ? 'no' : 'yes')],
  [/^(status)$/, (i) => pick(['to do', 'doing', 'done'], i)],
  [/^(priority|level)$/, (i) => pick(['high', 'medium', 'low'], i)],
  [/^(item|food|dish|product)$/, (i) => pick(['Cheese toastie', 'Pumpkin soup', 'Fruit salad', 'Veggie wrap', 'Banana bread'], i)],
  [/^(book|title)$/, (i) => pick(['The Paper Boat', 'Nine Small Moons', 'A Map of Puddles', 'The Clockwork Emu', 'Late Bus to Mars'], i)],
  [/^(song|track)$/, (i) => pick(['Paper Planes at Noon', 'Slow Tram Home', 'Kettle Song', 'Rain on Tin'], i)],
  [/^(artist|band|author)$/, (i) => pick(['The Placeholders', 'Example Quartet', 'Made-up Mondays', 'Lorem and the Ipsums'], i)],
  [/^(task|job|chore)$/, (i) => pick(['Water the plants', 'Sort the shelf', 'Charge the tablets', 'Fold the maps'], i)],
  [/^(notes?|comments?|message|description|details)$/, (i) => pick(['Just a made-up note', 'Bring a hat', 'Nothing to add', 'See you there'], i)],
  [/^(name|person|student|player|member|customer|borrower|contact|firstname|surname)$/, (i) => pick(NAMES, i)],
];
const NUMBER = [
  [/^(year)$/, (r) => 2015 + Math.floor(r() * 12)],
  [/^(price|cost|amount|total)$/, (r) => 2 + Math.floor(r() * 36) / 2],
  [/^(rating|stars)$/, (r) => 1 + Math.floor(r() * 5)],
  [/^(age)$/, (r) => 11 + Math.floor(r() * 7)],
  [/^(minutes|length|duration)$/, (r) => 5 * (1 + Math.floor(r() * 12))],
];
const pick = (list, i) => list[i % list.length];
const two = (n) => String(n).padStart(2, '0');
function isoDay(today, add) { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + add); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; }
// playingAgainst, playing_against -> playing, against
const wordsOf = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);
const find = (list, name) => { for (const w of wordsOf(name).reverse()) { const hit = list.find(([re]) => re.test(w)); if (hit) return hit[1]; } return null; }; // the last word says what it is: team name, start date

// project: only needed when a field links to another table
export function madeUpRows(table, count = 6, { random = Math.random, today = new Date(), project = null } = {}) {
  return Array.from({ length: count }, (_, i) => Object.fromEntries(typedFields(table.table.fields).map((f, n) => {
    if (f.type === 'number') return [f.name, (find(NUMBER, f.name) || ((r) => 1 + Math.floor(r() * 20)))(random)];
    if (f.type === 'list') return [f.name, [pick(['one', 'two', 'three'], i), pick(['four', 'five', 'six'], i)]];
    if (f.type === 'picture' || f.type === 'sound') return [f.name, ''];
    if (f.type === 'link') { const keys = project ? linkKeys(project, f.to) : []; return [f.name, keys.length ? pick(keys, i) : '']; }
    const make = find(TEXT, f.name);
    return [f.name, make ? make(i, { today }) : `${wordsOf(f.name).join(' ') || 'text'} ${i + 1}`];
  })));
}

// The same rows as text to paste into a new Google Sheet, with headings: the ones the table already reads, or its fields'
// names as words (playingAgainst: Playing against).
export function rowsToPaste(table, rows) {
  const heading = (f) => table.source?.columns?.[f.name] ?? (() => { const w = f.name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase().trim(); return w[0].toUpperCase() + w.slice(1); })();
  const cell = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? '')).replace(/[\t\r\n]+/g, ' ');
  return [typedFields(table.table.fields).map(heading), ...rows.map((r) => typedFields(table.table.fields).map((f) => cell(r[f.name])))].map((r) => r.join('\t')).join('\n');
}

// ---------- with an AI, outside App Builder ----------
// The prompt carries the fields' names and types and what the person typed: never the table's rows or a sheet's address.
const KIND = { number: 'a number, digits only', list: 'a few items separated by semicolons', link: 'text', text: 'text' };
const asked = (table) => typedFields(table.table.fields).filter((f) => f.type !== 'picture' && f.type !== 'sound'); // an AI can't make those as text
export function rowsPrompt(table, { count = 12, about = '' } = {}) {
  const fields = asked(table);
  return [
    `Make up ${count} rows of test data for a table called ${table.name} in a small app.`,
    ...(about.trim() ? [`The rows are about: ${about.trim()}`] : []),
    '', 'Columns, in this order:', ...fields.map((f) => `- ${f.name}: ${KIND[f.type] || 'text'}`),
    '', 'Rules:',
    '- Everything must be invented. Don\'t use real people, addresses, emails or phone numbers. Any email ends in @example.com.',
    '- Write dates like 2027-02-13 and times like 9:30.',
    `- Answer with one CSV code block. Its first line is the column names, exactly: ${fields.map((f) => f.name).join(',')}`,
    '- Put a value in double quotes if it has a comma in it.',
  ].join('\n');
}

// What came back -> { rows } or { error }. Reads the code block if there is one, else everything: CSV, cells copied from
// a spreadsheet, or a table drawn with | signs. Columns are matched by name if the first line has them, else by order.
export function readRows(table, text) {
  const src = String(text ?? '');
  let body = /```[^\n]*\n([\s\S]*?)```/.exec(src)?.[1] ?? src;
  if (/^\s*\|.*\|\s*$/m.test(body)) body = body.split('\n').filter((l) => /^\s*\|.*\|\s*$/.test(l) && !/^[\s|:-]+$/.test(l)).map((l) => l.trim().slice(1, -1).split('|').map((c) => c.trim()).join('\t')).join('\n');
  const cells = parseCells(body.trim()).filter((r) => r.some((c) => c !== ''));
  if (!cells.length) return { error: 'There are no rows there yet' };
  const all = typedFields(table.table.fields), plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const head = cells[0].map((c) => all.find((f) => plain(f.name) === plain(c)));
  const named = head.some(Boolean);
  const order = named ? head : asked(table);
  const lines = named ? cells.slice(1) : cells;
  if (!lines.length) return { error: 'There are headings, but no rows under them' };
  if (!named && lines.some((r) => r.length !== order.length)) return { error: `Each row needs ${order.length} value${order.length === 1 ? '' : 's'}: ${order.map((f) => f.name).join(', ')}` };
  const rows = [];
  for (const [i, line] of lines.entries()) {
    const row = Object.fromEntries(all.map((f) => [f.name, fieldValue(f.type, '').value]));
    for (const [n, f] of order.entries()) {
      if (!f) continue;
      const v = fieldValue(f.type, f.type === 'list' ? (line[n] ?? '').replace(/;/g, ',') : line[n] ?? '');
      if (v.error) return { error: `Row ${i + 1}, ${f.name}: ${v.error}` };
      row[f.name] = v.value;
    }
    rows.push(row);
  }
  return { rows, missing: named ? asked(table).filter((f) => !head.includes(f)).map((f) => f.name) : [] };
}
