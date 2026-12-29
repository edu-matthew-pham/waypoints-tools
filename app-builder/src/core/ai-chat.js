// Handing work to the person's own AI chat, and reading what comes back: Copy prompt for a table, then Paste answer to it.
// Nothing here connects to an AI. The maker says what to ask; the answer's format, and checking it, are done here.
// No DOM.
import { typedFields } from '../../../event-core/computed.js';
import { parseCells, fieldValue } from './project.js';

const KIND = { number: 'a number, digits only', list: 'a few items separated by semicolons', text: 'text' };
const isFile = (f) => f.type === 'picture' || f.type === 'sound'; // an AI can't send one back as words
const said = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const namesIn = (words) => String(words ?? '').split(',').map((s) => s.trim()).filter(Boolean);

// 'code, mark' -> those fields, in that order. '' -> every field an AI can answer. { fields } or { error }
export function fieldsNamed(fields, words) {
  const names = namesIn(words), can = typedFields(fields).filter((f) => !isFile(f));
  if (!names.length) return { fields: can };
  const wrong = names.filter((n) => !can.some((f) => f.name === n));
  if (wrong.length) return { error: `There's no column called ${said(wrong)} for an AI to fill in. There ${can.length === 1 ? 'is' : 'are'} ${said(can.map((f) => f.name))}.` };
  return { fields: [...new Set(names)].map((n) => can.find((f) => f.name === n)) };
}

// What each row's picture is called when the batch is downloaded, so the prompt can say the same: the row's first column
// (S01) when every row has a different one, or else pages-01
export function pictureNames(table, fields, rows) {
  const clean = (v) => String(v ?? '').trim().replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').slice(0, 60);
  const first = fields.find((f) => !isFile(f) && f.type !== 'list');
  const names = rows.map((r) => (first ? clean(r[first.name]) : ''));
  const good = names.every((n) => n && !/^[.\s-]+$/.test(n)) && new Set(names.map((n) => n.toLowerCase())).size === names.length;
  const wide = Math.max(2, String(rows.length).length);
  return good ? names : rows.map((r, i) => `${table}-${String(i + 1).padStart(wide, '0')}`);
}

const quoted = (v) => `"${String(v).replace(/"/g, '""')}"`;
const cell = (v) => (typeof v === 'number' ? String(v) : Array.isArray(v) ? quoted(v.join('; ')) : v == null || v === '' ? '' : quoted(v));

// ask: the maker's own words. table, fields: where the answer goes. using: [{ name, fields, rows }], the tables that go with it.
// linked: { pages: ['S01', …] }, the values a column that links to another table can have
export function answerPrompt({ ask, table, fields, using = [], linked = {} }) {
  const lines = [String(ask).trim()];
  let pictures = false;
  for (const t of using) {
    const cols = t.fields.filter((f) => f.type !== 'sound'), pic = cols.find((f) => f.type === 'picture');
    const names = pic ? pictureNames(t.name, t.fields, t.rows) : [];
    const shown = cols.filter((f) => f.type !== 'picture' || f === pic);
    if (pic) pictures = true;
    lines.push('', `## ${t.name}`, '```csv', shown.map((f) => f.name).join(','),
      ...t.rows.map((r, i) => shown.map((f) => (f === pic ? (r[f.name] ? quoted(names[i]) : '') : cell(r[f.name]))).join(',')), '```');
    if (pic) lines.push(`The ${pic.name} column is the name of a picture I've attached: its file name, or the title above it in the PDF.`);
  }
  if (pictures) lines.push('', 'If you can\'t see the attached pictures, say so and stop. Don\'t guess what is in them.');
  const head = fields.map((f) => f.name).join(',');
  lines.push('', '## How to answer', `Answer with one CSV code block of rows for ${table}. Its first line is exactly:`, head, '', 'Columns:');
  for (const f of fields) {
    const from = f.type === 'link' ? (linked[f.to] || []).filter(Boolean) : [];
    lines.push(`- ${f.name}: ${f.type === 'link' ? `one of the values in the first column of ${f.to}${from.length && from.length <= 60 ? ` (${from.join(', ')})` : ''}` : KIND[f.type] || 'text'}`);
  }
  lines.push('', '- Put every text value in double quotes. Write a double quote inside one as two double quotes.',
    '- Leave a value empty if you can\'t tell what it should be. Don\'t make one up.',
    '- Give every row, even if there are many. Don\'t shorten the list.');
  return lines.join('\n');
}

const low = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const plain = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// The reply -> its table as cells. A code block, a table drawn with | signs, cells copied from a rendered table, or JSON,
// with or without words around it. { cells } or { error }
function cellsIn(text, fields) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n');
  if (!src.trim()) return { error: 'There’s nothing there yet.' };
  const known = (cells) => cells.filter((c) => fields.some((f) => plain(f.name) === plain(c))).length;
  const blocks = [...src.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)].map((m) => m[1]);
  const open = (src.match(/^[ \t]*```/gm) || []).length % 2 === 1;
  if (open) return { error: 'The answer stops partway: its code block has no end. Ask the AI to carry on, or copy the whole answer again.' };
  const bodies = [...blocks, src];
  for (const body of bodies) {
    const t = body.trim();
    if (/^[[{]/.test(t)) {
      try {
        const data = JSON.parse(t), list = Array.isArray(data) ? data : Object.values(data).find(Array.isArray);
        if (list?.length && list.every((r) => r && typeof r === 'object' && !Array.isArray(r))) {
          const head = [...new Set(list.flatMap((r) => Object.keys(r)))];
          return { cells: [head, ...list.map((r) => head.map((k) => (Array.isArray(r[k]) ? r[k].join('; ') : String(r[k] ?? ''))))] };
        }
      } catch { /* not JSON after all */ }
    }
    let lines = body.split('\n');
    const drawn = lines.filter((l) => /^\s*\|.*\|\s*$/.test(l));
    if (drawn.length > 1) return { cells: drawn.filter((l) => !/^[\s|:-]+$/.test(l)).map((l) => l.trim().slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))) };
    const best = Math.max(0, ...lines.map((l) => known(parseCells(l)[0] || [])));
    if (!best) continue;
    lines = lines.slice(lines.findIndex((l) => known(parseCells(l)[0] || []) === best));
    const cells = parseCells(lines.join('\n')).filter((r) => r.some((c) => c !== ''));
    while (cells.length > 1 && cells[0].length > 1 && cells.at(-1).length === 1) cells.pop(); // "Let me know if…" under the table
    return { cells };
  }
  return { error: `I can’t find a table in that. Its first line should be the column names: ${fields.map((f) => f.name).join(',')}` };
}

// Reads a reply for a table. rows: what the table has now. match: the fields that say which row an answer is for, so it
// fills in that row instead of adding another. -> { add: [row], change: [{ at, values }], fields, problems: [words], notes: [words] }
// Nothing should be put in the table while there are problems.
export function readAnswer({ text, fields, rows = [], match = [], linked = {} }) {
  const can = typedFields(fields).filter((f) => !isFile(f)), out = { add: [], change: [], fields: [], problems: [], notes: [] };
  const found = cellsIn(text, can);
  if (found.error) { out.problems.push(found.error); return out; }
  const [headings, ...lines] = found.cells;
  const head = headings.map((c) => can.find((f) => plain(f.name) === plain(c)));
  out.fields = can.filter((f) => head.includes(f));
  const twice = out.fields.filter((f) => head.filter((x) => x === f).length > 1).map((f) => f.name);
  if (twice.length) out.problems.push(`The column ${said(twice)} is there more than once.`);
  const left = headings.filter((c, i) => !head[i] && c && !fields.some((f) => f.computed && plain(f.name) === plain(c)));
  if (left.length) out.notes.push(`Left out ${said(left)}: the table has no column for ${left.length === 1 ? 'it' : 'them'}.`);
  const needs = match.filter((f) => !head.includes(f)).map((f) => f.name);
  if (needs.length) out.problems.push(`The column ${said(needs)} is missing, so there’s no telling which row is which.`);
  if (!lines.length) out.problems.push('There are column names, but no rows under them.');
  if (out.problems.length) return out;

  const keyOf = (r) => match.map((f) => low(r[f.name])).join('\0'), keySaid = (r) => match.map((f) => r[f.name]).join(', ');
  const now = new Map(match.length ? rows.map((r, i) => [keyOf(r), i]).reverse() : []), seen = new Map();
  lines.forEach((line, i) => {
    const where = `Row ${i + 1}`, values = {};
    if (line.length !== headings.length) { out.problems.push(`${where} has ${line.length} value${line.length === 1 ? '' : 's'}, but there are ${headings.length} columns. Text with a comma in it needs double quotes around it.`); return; }
    head.forEach((f, n) => {
      if (!f) return;
      const v = fieldValue(f.type, f.type === 'list' ? line[n].replace(/;/g, ',') : line[n]);
      if (v.error) { out.problems.push(`${where}, ${f.name}: ${v.error}`); return; }
      values[f.name] = v.value;
      if (f.type === 'link' && linked[f.to] && v.value !== '') {
        const same = linked[f.to].find((k) => low(k) === low(v.value));
        if (same === undefined) out.problems.push(`${where}, ${f.name}: there’s no "${v.value}" in ${f.to}.`); else values[f.name] = same;
      }
    });
    if (!match.length) { out.add.push(values); return; }
    const blank = match.find((f) => String(values[f.name] ?? '') === '');
    if (blank) { if (!out.problems.some((p) => p.startsWith(`${where}, ${blank.name}`))) out.problems.push(`${where} has no ${blank.name}.`); return; }
    const key = keyOf(values);
    if (seen.has(key)) { out.problems.push(`Rows ${seen.get(key)} and ${i + 1} are both for ${keySaid(values)}.`); return; }
    seen.set(key, i + 1);
    if (now.has(key)) out.change.push({ at: now.get(key), values }); else out.add.push(values);
  });
  return out;
}

// The problems, in words to send back to the AI
export function problemsForAi(problems, fields) {
  return ['I couldn’t use that answer:', ...problems.map((p) => `- ${p}`), '',
    `Please send the whole answer again as one CSV code block, with the first line exactly: ${fields.map((f) => f.name).join(',')}`,
    'Put every text value in double quotes.'].join('\n');
}
