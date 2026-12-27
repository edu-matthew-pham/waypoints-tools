// Values in variables, lists and tables: a value typed into a table cell (or given by an action), turned into the
// field's type. No DOM in here.
//
//   project.variables = [{ name, value, remember?, table?: { fields: [{ name, type: 'text' | 'number' | 'list' }] } }]
//   a number field nobody has filled in is null, a blank (expr.js says how one works)
//   a list is a variable whose value is an array; a table's value is an array of rows ({ field: value })

// "12" → 12, anything else stays text
export function parseValue(s) {
  const t = String(s).trim();
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : String(s);
}

// Returns { value } or { error } (a number field given text that isn't a number).
export function fieldValue(type, v) {
  if (type === 'list') {
    if (Array.isArray(v)) return { value: [...v] };
    const t = String(v ?? '').trim();
    if (t === '') return { value: [] };
    if (t.startsWith('[') && t.endsWith(']')) {
      try { const arr = JSON.parse(t); if (Array.isArray(arr)) return { value: arr }; } catch { /* fall through */ }
    }
    return { value: t.split(',').map((s) => s.trim()).filter(Boolean).map(parseValue) };
  }
  if (type !== 'number') return { value: typeof v === 'string' ? v : v == null ? '' : String(v) };
  if (typeof v === 'number') return { value: v };
  const t = String(v ?? '').trim();
  if (t === '') return { value: null }; // a blank, not 0: see expr.js
  const n = Number(t);
  return Number.isFinite(n) ? { value: n } : { error: `"${v}" isn't a number` };
}
