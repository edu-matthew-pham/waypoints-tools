// Optional per-project Extension packs (ROADMAP §15, Phase 2): off by default so Years 7–8 stay uncluttered,
// toggled on per project (project.extensions = ['charts', 'music']).
// No DOM in here: core/ and headless Node tests use this registry directly.

export const EXTENSIONS = {
  graphs: {
    id: 'graphs', name: 'Interactive Graphs',
    summary: 'Plot a line and explore how its slope changes.',
    kinds: ['lineargraph'], cond: [], act: [], globals: [],
  },
  charts: {
    id: 'charts',
    name: 'Charts',
    summary: 'Turn any Table into a live bar, line or pie chart.',
    kinds: ['chart'],
    cond: [],
    act: [],
    globals: [],
  },
  // Synth & Drums, Web MIDI and MIDI Instruments until 2.31.0. was: the ids they had, still read in saved apps, links and event text
  music: {
    id: 'music',
    name: 'Music',
    summary: 'Play notes, instruments and drums, add a piano, and use a music keyboard you plug in.',
    kinds: ['piano'],
    cond: ['onPianoPlayed', 'onMidiNote', 'onMidiNoteOff', 'onMidiCC'],
    act: ['playNote', 'stopNote', 'playDrum', 'setSynthWave', 'setPianoInstrument', 'highlightNote', 'clearHighlights'],
    globals: ['MIDI'],
    was: ['synth', 'midi', 'instruments'],
    wasNamed: 'Synth & Drums, Web MIDI and MIDI Instruments',
  },
  model: {
    id: 'model',
    name: 'Pattern Trainer (AI Model)',
    summary: 'Load a trained image or pose model (.json) from Pattern Trainer and classify photos or drawings.',
    kinds: [],
    cond: ['onModelReady'],
    act: ['classifyPicture'],
    globals: ['Model'],
  },
  export: {
    id: 'export',
    name: 'Export & Backup',
    summary: 'Download tables as CSV or Excel (.xlsx), print them, open CSV and text files, add or download many pictures at once, and save or restore JSON backups.',
    kinds: [],
    cond: ['onBackupRestored', 'onImported'],
    act: ['importCsv', 'importText', 'exportCsv', 'exportXlsx', 'exportBackup', 'importBackup', 'printTable', 'printShown', 'importPictures', 'exportPictures'],
    globals: [],
  },
  aichat: {
    id: 'aichat',
    name: 'AI chat',
    summary: 'Copy a prompt made from your app\u2019s rows for your own AI chat, and paste its answer back into a table. The app itself never connects to an AI.',
    kinds: [],
    cond: ['onAnswerPasted'],
    act: ['copyPrompt', 'pasteAnswer'],
    globals: [],
  },
  maps: {
    id: 'maps',
    name: 'Maps & location',
    summary: 'Show a table\u2019s rows as pins on a map, and use where someone is, if they allow it. The map\u2019s pictures need the internet.',
    kinds: ['map'],
    cond: ['onLocationFound'],
    act: ['findLocation', 'centreMap'],
    globals: ['Location'],
  },
  codes: {
    id: 'codes',
    name: 'QR codes & barcodes',
    summary: 'Show a QR code for a link or any words, and scan QR codes and the barcodes on packets with the camera.',
    kinds: ['qrcode', 'scanner'],
    cond: ['onScanned'],
    act: [],
    globals: [],
  },
  pdf: {
    id: 'pdf',
    name: 'PDFs',
    summary: 'Show a PDF in your app, link pins and boxes to table rows, capture cropped regions, and fill columns on the selected row.',
    kinds: ['pdf'],
    cond: ['onPdfMarked', 'onPdfMarkClicked', 'onPdfBoxed', 'onPdfOpened'],
    act: ['openPdf', 'gotoPdfMark'],
    globals: [],
    uses: (project) => (project.pdfs || []).length > 0,
  },
  sensors: {
    id: 'sensors',
    name: 'Sensors & micro:bit',
    summary: 'Use the temperature, light, sound, tilt and buttons of a micro:bit V2, or how a phone is tilted and shaken.',
    kinds: ['microbit', 'phonesensors'],
    cond: ['onShaken', 'onSent'],
    act: ['setIcon'],
    globals: [],
  },
  speech: {
    id: 'speech',
    name: 'Speech',
    summary: 'Read words aloud, and type what someone says into a box.',
    kinds: [],
    cond: ['onSpeechFinished'],
    act: ['sayAloud', 'stopSpeech', 'pauseSpeech', 'resumeSpeech', 'listenFor'],
    globals: [],
  },
  webdata: {
    id: 'webdata',
    name: 'Data from websites',
    summary: 'Fill a table with the weather, places, earthquakes, public holidays, exchange rates or wildlife, from free websites.',
    kinds: [],
    cond: ['onImported'],
    act: ['importData'],
    globals: [],
  },
  formanswers: {
    id: 'formanswers',
    name: 'Google Form answers',
    summary: 'A button that brings in what people send with your Google Form, such as messages from your website. You sign in to Google and pick the form\u2019s sheet.',
    kinds: [],
    cond: ['onImported'],
    act: ['importAnswers'],
    globals: [],
  },
  // Functions written in a coding language (core/code-parts.js). They're called with the same block as any other function
  code: {
    id: 'code',
    name: 'Code',
    summary: 'Write a function in Python or JavaScript for your events to use, or add a Code box where people write and run their own. Python needs the internet the first time.',
    kinds: ['codebox'],
    cond: ['onCodeFinished', 'onCodeFailed', 'forEachResult', 'onBoxFinished', 'onBoxFailed'],
    act: ['runBox'],
    globals: [],
    uses: (project) => (project.codes || []).length > 0,
  },
  // A table's rows from a Google Sheet (core/online-source.js). An AI can write an app that
  // uses one; the person then connects their own sheet, as its address never goes in the text.
  online: {
    id: 'online',
    name: 'Google Sheets',
    summary: 'Show a list from a Google Sheet. You and your group change the sheet, and everyone’s app shows the latest. For adults and older students, as anyone with the app can read the whole sheet.',
    kinds: [],
    cond: ['onTableLoaded'],
    act: ['refreshTable', 'openForm', 'openSheet'],
    globals: [],
    uses: (project) => (project.variables || []).some((v) => v.table && v.source?.kind && v.source.kind !== 'supabase'),
  },
  // Rows in the maker's own Supabase project (core/supabase.js). item: it has a place of its own in the Project list, for settings
  // that belong to the whole app rather than a screen (panels/side.js). Not offered to an AI: only a person can connect a project.
  supabase: {
    id: 'supabase',
    name: 'Supabase',
    summary: 'People sign in, and each person’s rows are kept in your own Supabase project. For adults.',
    kinds: [],
    cond: ['onTableLoaded', 'onTableFailed'],
    act: ['refreshTable'],
    globals: [],
    item: true,
    ai: false,
    uses: (project) => (project.variables || []).some((v) => v.table && v.source?.kind === 'supabase'),
  },
};

export const EXTENSION_LIST = Object.values(EXTENSIONS);
export const AI_EXTENSIONS = EXTENSION_LIST.filter((e) => e.ai !== false); // the ones to offer when asking an AI for an app
export const EXTENSION_KINDS = new Set(EXTENSION_LIST.flatMap((e) => e.kinds));
export const EXTENSION_CONDS = new Set(EXTENSION_LIST.flatMap((e) => e.cond));
export const EXTENSION_ACTS = new Set(EXTENSION_LIST.flatMap((e) => e.act));

// An extension's id today, from any id it has had: 'synth' -> 'music'. null: there's no such extension
const NOW = new Map(EXTENSION_LIST.flatMap((e) => [e.id, ...(e.was || [])].map((id) => [id, e.id])));
export const extensionId = (id) => NOW.get(id) ?? null;
export const extensionIds = (ids) => [...new Set((Array.isArray(ids) ? ids : []).map(extensionId).filter(Boolean))];

export function enabledExtensions(project) {
  return extensionIds(project?.extensions);
}

export function hasExtension(project, id) {
  return enabledExtensions(project).includes(id);
}

export function allowedByExtensions(project) {
  const on = enabledExtensions(project).map((id) => EXTENSIONS[id]);
  return {
    kinds: new Set(on.flatMap((e) => e.kinds)),
    cond: new Set(on.flatMap((e) => e.cond)),
    act: new Set(on.flatMap((e) => e.act)),
    globals: new Set(on.flatMap((e) => e.globals)),
  };
}

// What an app's objects and events are made of: { kinds, types, words }, leaving out comments
function madeOf(project) {
  const kinds = new Set(), types = new Set(); let words = '';
  const walk = (v) => {
    if (typeof v === 'string') words += v + '\n';
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') { if (typeof v.type === 'string') types.add(v.type); Object.values(v).forEach(walk); }
  };
  const sheets = [...(project.screens || []), project.allScreens, ...(project.functions || [])].filter(Boolean);
  for (const s of sheets) { for (const o of s.objects || []) kinds.add(o.kind); walk((s.events || []).map(function bare({ comment, children, ...ev }) { return { ...ev, children: (children || []).map(bare) }; })); }
  return { kinds, types, words };
}
const reads = (words, global) => new RegExp(`\\b${global}\\.[a-z]`).test(words);

// The extensions an app really uses: its objects, conditions and actions, and MIDI. or Model. in its expressions
export function usedExtensions(project) {
  const { kinds, types, words } = madeOf(project);
  const only = (t) => EXTENSION_LIST.filter((e) => e.cond.includes(t) || e.act.includes(t)).length === 1; // one that two extensions have doesn't say which
  return EXTENSION_LIST.filter((e) => e.kinds.some((k) => kinds.has(k)) || [...e.cond, ...e.act].some((t) => types.has(t) && only(t)) || e.uses?.(project) || e.globals.some((g) => reads(words, g))).map((e) => e.id);
}

// Does the app listen to a music keyboard? The browser asks for permission first, so an app that only plays notes never connects.
// It listens with a MIDI event, MIDI. in a value, or a Piano set to be played by one
export function listensToMidi(project) {
  if (!hasExtension(project, 'music')) return false;
  const { types, words } = madeOf(project);
  if ((project.screens || []).some((s) => (s.objects || []).some((o) => o.kind === 'piano' && (o.instances || []).some((i) => i.midiKeyboard)))) return true;
  return ['onMidiNote', 'onMidiNoteOff', 'onMidiCC'].some((t) => types.has(t)) || reads(words, 'MIDI');
}

// Turns on what an app from an AI uses, whether or not it said so, and turns off what it named and doesn't use. keep: ones the open app has on
export function useExtensions(project, keep = []) {
  const used = usedExtensions(project), on = new Set([...used, ...enabledExtensions(project).filter((id) => keep.includes(id))]);
  if (on.size) project.extensions = [...on]; else delete project.extensions;
  return used.map((id) => EXTENSIONS[id].name);
}
