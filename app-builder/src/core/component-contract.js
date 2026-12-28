// What a catalogue entry's `interface` means, for any host: a form, a checker or a prompt can all read the same entry.
// Pure (no DOM), so a host can vendor this file beside catalog.json. See README › Component interfaces.

const own = (o, k) => o != null && typeof o === 'object' && Object.hasOwn(o, k);
const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// The settings a new component starts with: its working example, or each setting's default
export function startingSettings(face) {
  return Object.fromEntries(face.settings.map(s => [s.name, copy(own(face.example, s.name) ? face.example[s.name] : s.default)]));
}

// One plain value against its field: the value to use, or a problem in words
function checkField(field, raw) {
  if (field.type === 'yesno') return typeof raw === 'boolean' ? { value: raw } : { problem: `${field.label} is yes or no` };
  if (field.type === 'number') {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return { problem: `${field.label} needs a number` };
    if (field.whole && !Number.isInteger(raw)) return { problem: `${field.label} needs a whole number` };
    if (field.min !== undefined && raw < field.min) return { problem: `${field.label} can’t be less than ${field.min}` };
    if (field.max !== undefined && raw > field.max) return { problem: `${field.label} can’t be more than ${field.max}` };
    if (field.above !== undefined && raw <= field.above) return { problem: `${field.label} must be more than ${field.above}` };
    return { value: raw };
  }
  if (typeof raw !== 'string') return { problem: `${field.label} needs some words` };
  const text = raw.trim();
  if (!text && !field.optional) return { problem: `${field.label} needs some words` };
  if (field.maxLength && text.length > field.maxLength) return { problem: `${field.label} can’t be longer than ${field.maxLength} letters` };
  return { value: text };
}

// Settings from a form, a saved app or an AI reply, checked: { settings, problems: [{ name, row?, field?, message }] }.
// A setting left out takes its default. Use `settings` only when there are no problems.
export function checkSettings(face, given) {
  const settings = {}, problems = [];
  if (given === null || typeof given !== 'object' || Array.isArray(given)) return { settings, problems: [{ name: '', message: 'The settings can’t be read' }] };
  for (const name of Object.keys(given)) if (!face.settings.some(s => s.name === name)) problems.push({ name, message: `There’s no setting called ${name}` });
  for (const s of face.settings) {
    const raw = own(given, s.name) ? given[s.name] : copy(s.default);
    if (s.type !== 'list') {
      const { value, problem } = checkField(s, raw);
      if (problem) problems.push({ name: s.name, message: problem }); else settings[s.name] = value;
      continue;
    }
    if (!Array.isArray(raw)) { problems.push({ name: s.name, message: `${s.label} needs a list` }); continue; }
    if (raw.length < s.min) problems.push({ name: s.name, message: `${s.label} needs at least ${s.min}` });
    if (raw.length > s.max) { problems.push({ name: s.name, message: `${s.label} can’t have more than ${s.max}` }); continue; }
    settings[s.name] = raw.map((row, i) => {
      const out = {};
      if (row === null || typeof row !== 'object' || Array.isArray(row)) { problems.push({ name: s.name, row: i, message: `${s.label}, row ${i + 1} can’t be read` }); return out; }
      for (const k of Object.keys(row)) if (!s.fields.some(f => f.name === k)) problems.push({ name: s.name, row: i, field: k, message: `${s.label} rows don’t have ${k}` });
      for (const f of s.fields) {
        const { value, problem } = checkField(f, own(row, f.name) ? row[f.name] : f.default);
        if (problem) problems.push({ name: s.name, row: i, field: f.name, message: `Row ${i + 1}: ${problem}` }); else out[f.name] = value;
      }
      return out;
    });
    for (const f of s.fields.filter(f => f.unique)) {
      const seen = new Set();
      settings[s.name].forEach((row, i) => {
        if (row[f.name] === undefined) return;
        if (seen.has(row[f.name])) problems.push({ name: s.name, row: i, field: f.name, message: `Row ${i + 1}: ${row[f.name]} is already in the list` });
        seen.add(row[f.name]);
      });
    }
  }
  // a setting that has to be more than another one, such as the largest number and the smallest
  for (const s of face.settings.filter(s => s.moreThan)) {
    const other = face.settings.find(o => o.name === s.moreThan);
    if (typeof settings[s.name] === 'number' && typeof settings[other.name] === 'number' && settings[s.name] <= settings[other.name])
      problems.push({ name: s.name, message: `${s.label} must be more than ${other.label}` });
  }
  return { settings, problems };
}

// The self-contained page for these settings. They go in as JSON text, never as markup.
export function componentPage(face, html, settings) {
  const parts = html.split(face.marker);
  if (parts.length !== 2) throw new Error('This component file has no place for its settings');
  return parts.join(JSON.stringify(settings).replace(/</g, '\\u003c'));
}
