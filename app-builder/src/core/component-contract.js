// What a catalogue entry's `interface` means, for any host: a form, a checker or a prompt can all read the same entry.
// Pure (no DOM), so a host can vendor this file beside catalog.json. See README › Component interfaces.

const own = (o, k) => o != null && typeof o === 'object' && Object.hasOwn(o, k);
const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// The settings a new component starts with: its working example, or each setting's default
export function startingSettings(face) {
  return Object.fromEntries(face.settings.map(s => [s.name, copy(own(face.example, s.name) ? face.example[s.name] : s.default)]));
}

// Colours can be written as #rrggbb, #rgb or one of these words
const COLOURS = { red: '#dc2626', orange: '#f97316', yellow: '#facc15', green: '#16a34a', teal: '#0d9488', blue: '#2563eb', navy: '#1e3a8a', purple: '#7c3aed', pink: '#ec4899', brown: '#92400e', black: '#111827', grey: '#6b7280', gray: '#6b7280', silver: '#cbd5e1', white: '#ffffff' };
export function readColour(raw) {
  const text = String(raw ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(text)) return text;
  if (/^#[0-9a-f]{3}$/.test(text)) return '#' + [...text.slice(1)].map(c => c + c).join('');
  return own(COLOURS, text) ? COLOURS[text] : null;
}
// The types whose value is the name of a file the host keeps (withFiles, below)
export const FILE_TYPES = ['picture', 'model'];

// One plain value against its field: the value to use, or a problem in words
function checkField(field, raw) {
  if (field.type === 'choice') {
    const value = field.options.find(o => o.toLowerCase() === String(raw ?? '').trim().toLowerCase());
    return value ? { value } : { problem: `${field.label} can be ${field.options.slice(0, -1).join(', ')} or ${field.options.at(-1)}` };
  }
  if (field.type === 'colour') {
    const value = readColour(raw);
    return value ? { value } : { problem: `${field.label} needs a colour, such as blue or #2563eb` };
  }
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
    // `ticks: [least, most]` on a yes or no: how many rows can say yes
    for (const f of s.fields.filter(f => f.ticks)) {
      const [least, most] = f.ticks, n = settings[s.name].filter(row => row[f.name] === true).length;
      if (n < least) problems.push({ name: s.name, field: f.name, message: `${s.label}: tick ${f.label} for ${least === most ? 'one' : 'at least one'} ${s.itemLabel}` });
      if (n > most) problems.push({ name: s.name, field: f.name, message: `${s.label}: tick ${f.label} for only one ${s.itemLabel}` });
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

// The files some settings name: [{ name (the setting), type, file }]. An empty one uses the component's own example.
export function filesIn(face, settings) {
  return face.settings.filter(s => FILE_TYPES.includes(s.type) && settings[s.name]).map(s => ({ name: s.name, type: s.type, file: settings[s.name] }));
}
// Settings with each of those names swapped for its file, a base64 data: URL. `data` is { setting name: data URL }.
export function withFiles(face, settings, data) {
  const out = copy(settings);
  for (const { name } of filesIn(face, settings)) out[name] = data[name] ?? '';
  return out;
}

// The self-contained page for these settings. They go in as JSON text, never as markup.
export function componentPage(face, html, settings) {
  const parts = html.split(face.marker);
  if (parts.length !== 2) throw new Error('This component file has no place for its settings');
  return parts.join(JSON.stringify(settings).replace(/</g, '\\u003c'));
}
