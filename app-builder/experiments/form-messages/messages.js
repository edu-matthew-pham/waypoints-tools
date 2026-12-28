// The part with no page and no Google in it: which lines of a form's answers sheet the app doesn't have yet.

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

// csv: the answers sheet. fields: the names of the app's columns. rows: the messages it has.
// rest: the column for answers to questions the app has no column for, so nothing a customer wrote goes missing.
// → { add: [row…], unplaced: [question…] }, or { problem }
export function newMessages({ csv, fields, rows, rest = '' }) {
  const [head, ...lines] = readCsv(csv);
  if (!head) return { problem: 'That sheet is empty. Did you pick the one your form fills in?' };
  const at = head.map((q) => fields.find((f) => plain(f) === plain(q)) ?? null), when = at.indexOf('timestamp');
  if (when < 0) return { problem: 'That sheet doesn’t look like answers from a form, because it has no Timestamp column at the top. Try picking a different one.' };
  const unplaced = head.filter((q, i) => !at[i] && q.trim());
  // Two people can press Send in the same second, so count how many the app has for each time
  const have = new Map();
  for (const r of rows) have.set(r.timestamp, (have.get(r.timestamp) || 0) + 1);
  const add = [];
  for (const line of lines) {
    const time = (line[when] ?? '').trim();
    if (!time) continue; // a line the owner typed in themselves
    const left = have.get(time) || 0;
    if (left) { have.set(time, left - 1); continue; }
    const row = Object.fromEntries(fields.map((f) => [f, '']));
    // Google keeps a deleted question's column, so the same question can be there twice: keep every answer
    head.forEach((q, i) => { const said = (line[i] ?? '').trim(); if (at[i] && said) row[at[i]] = [row[at[i]], said].filter(Boolean).join(', '); });
    if (rest) row[rest] = [row[rest], ...head.map((q, i) => (!at[i] && q.trim() && line[i]?.trim() ? `${q.trim()} ${line[i].trim()}` : ''))].filter(Boolean).map((x, i, all) => (i < all.length - 1 && !/[.?!]$/.test(x) ? x + '.' : x)).join(' ');
    add.push(row);
  }
  return { add, unplaced };
}

export function saysAdded(n) { return n === 0 ? 'You’re up to date. No new messages.' : n === 1 ? '1 new message' : `${n} new messages`; }
