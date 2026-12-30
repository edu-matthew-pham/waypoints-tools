// Import form answers: which lines of a Google Form's answers sheet the app doesn't have yet, as rows for its table.
// Pure: getting the sheet is the page's job (ui/form-answers.js, drive/google-picker.js).
import { typedFields } from '../../../event-core/computed.js';
import { fieldValue } from '../../../event-core/values.js';

// The column that says when an answer was sent. It's how the app knows which ones it has
export const WHEN = 'timestamp';

// A CSV file's lines. Words in quotes may hold commas, new lines and "" for a quote mark.
export function readCsv(text) {
  const lines = [], s = String(text).replace(/^\uFEFF/, '');
  let line = [], cell = '', quoted = false;
  const endCell = () => { line.push(cell); cell = ''; }, endLine = () => { endCell(); lines.push(line); line = []; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') endCell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; endLine(); }
    else cell += c;
  }
  if (cell || line.length) endLine();
  return lines.filter((l) => l.some((x) => x.trim()));
}

// "How many people?" and howManyPeople are the same column
const plain = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const same = (a, b) => plain(a) === plain(b);
const A_TIME = /\d\D+\d.*\d[:.]\d\d/; // 29/12/2026 9:04:11, or 2026. 12. 29. 9:04

const isWhen = (f) => same(f.name, WHEN) && f.type !== 'number' && f.type !== 'list';
// What stops this table taking a form's answers, or ''
export function formProblem(table, fields, extra = '') {
  if (!fields.some(isWhen)) return `${table} needs a text column called ${WHEN}, so the app can tell which answers it already has`;
  if (!extra) return '';
  const f = typedFields(fields).find((x) => x.name === extra);
  if (!f) return `${table} has no column called "${extra}". It has: ${fields.map((x) => x.name).join(', ')}`;
  return !f.type || f.type === 'text' ? '' : `extra needs a text column, and ${extra} isn't one`;
}

// text: the answers sheet as CSV. fields: the table's columns. rows: what it has. extra: the column for answers to questions
// it has no column for. seen: { time: how many } from last time, so an answer the owner deleted doesn't come back.
//   → { add: [values…], left: [question…], seen }   left: questions with an answer that had nowhere to go
//   → { problem }                                   in words for whoever is using the app
export function newAnswers({ text, fields, rows, extra = '', seen = {} }) {
  const [head, ...lines] = readCsv(text);
  if (!head) return { problem: 'That sheet is empty. Did you pick the one your form fills in?' };
  const mine = typedFields(fields).filter((f) => f.type !== 'picture' && f.type !== 'sound');
  const at = head.map((q) => mine.find((f) => same(f.name, q)) ?? null), whenField = fields.find(isWhen);
  let when = head.findIndex((q) => same(q, WHEN));
  // a form made in another language has its own word for Timestamp, but it's still first and still full of times
  if (when < 0 && lines.length && lines.every((l) => !l[0]?.trim() || A_TIME.test(l[0])) && lines.some((l) => l[0]?.trim())) when = 0;
  if (when < 0) return { problem: 'That sheet doesn’t look like answers from a form, because it has no Timestamp column on its first tab. Try picking a different one.' };
  at[when] = whenField;
  const asks = head.filter((q, i) => i !== when && q.trim());
  if (!extra && asks.length && !at.some((f, i) => f && i !== when)) return { problem: `None of the form’s questions match this app’s columns. The form asks “${asks.slice(0, 3).join('”, “')}”, and the app has ${mine.filter((f) => f !== whenField).map((f) => f.name).join(', ')}.` };

  // Two people can press Send in the same second, so count how many the app has had for each time
  const have = new Map(), inSheet = {}, left = new Set(), all = [];
  for (const r of rows) { const t = String(r[whenField.name] ?? '').trim(); have.set(t, (have.get(t) || 0) + 1); }
  for (const [t, n] of Object.entries(seen)) have.set(t, Math.max(have.get(t) || 0, Number(n) || 0));
  for (const line of lines) {
    const time = (line[when] ?? '').trim();
    if (!time) continue; // a line the owner typed in themselves
    inSheet[time] = (inSheet[time] || 0) + 1;
    const said = {}, more = [], lost = [];
    head.forEach((q, i) => {
      const a = (line[i] ?? '').trim(), f = at[i];
      if (!a || !q.trim()) return;
      // "about 6" can't go in a number column, so it's kept with the extras
      if (f && fieldValue(f.type, a).error === undefined) (said[f.name] ??= []).push(a);
      else if (extra) more.push(`${q.trim()} ${a}`);
      else lost.push(q.trim());
    });
    // Google keeps a deleted question's column, so one question can be there twice: every answer is kept
    const values = Object.fromEntries(Object.entries(said).map(([n, a]) => { const { type } = mine.find((f) => f.name === n); return [n, fieldValue(type, type === 'number' ? a.at(-1) : a.join(', ')).value]; }));
    if (more.length) values[extra] = [values[extra], ...more].filter(Boolean).join('\n');
    all.push({ time, values, lost });
  }
  // the ones the app has: first those it has word for word, so of two sent in the same second it's the right one that's new
  const has = (x) => { if (!have.get(x.time)) return false; have.set(x.time, have.get(x.time) - 1); return true; };
  const words = (v) => String(v ?? ''), rest = all.filter((x) => !(inSheet[x.time] > 1 && rows.some((r) => Object.entries(x.values).every(([k, v]) => words(r[k]) === words(v))) && has(x)));
  const fresh = rest.filter((x) => !has(x)), add = fresh.map((x) => x.values);
  for (const x of fresh) for (const q of x.lost) left.add(q);
  return { add, left: [...left], seen: inSheet };
}
