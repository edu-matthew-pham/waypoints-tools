// Optional per-project Extension packs (ROADMAP §15, Phase 2): off by default so Years 7–8 stay uncluttered,
// toggled on per project (project.extensions = ['charts', 'synth', 'midi']).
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
  synth: {
    id: 'synth',
    name: 'Synth & Drums',
    summary: 'Play musical notes (by MIDI number) and electronic drums using Web Audio.',
    kinds: [],
    cond: [],
    act: ['playNote', 'stopNote', 'playDrum', 'setSynthWave'],
    globals: [],
  },
  midi: {
    id: 'midi',
    name: 'Web MIDI',
    summary: 'Connect a USB MIDI keyboard or Raspberry Pi Pico instrument (Chrome or Edge).',
    kinds: [],
    cond: ['onMidiNote', 'onMidiNoteOff', 'onMidiCC'],
    act: [],
    globals: ['MIDI'],
  },
  instruments: {
    id: 'instruments',
    name: 'MIDI Instruments',
    summary: 'Play General MIDI instruments and switch between acoustic and electronic drums.',
    kinds: [],
    cond: [],
    act: ['playInstrument', 'playMidiDrum'],
    globals: [],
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
    summary: 'Download tables as CSV or Excel (.xlsx), print tables, and save or restore JSON backups.',
    kinds: [],
    cond: ['onBackupRestored'],
    act: ['exportCsv', 'exportXlsx', 'exportBackup', 'importBackup', 'printTable'],
    globals: [],
  },
  // A table's rows from a Google Sheet (core/online-source.js). Not offered to an AI (ai: false): only a person can share a
  // sheet and connect it. An app that already has one says so in its prompt.
  online: {
    id: 'online',
    name: 'Online data',
    summary: 'Show a table’s rows from a Google Sheet that anyone can open. For adults and older students.',
    kinds: [],
    cond: ['onTableLoaded'],
    act: ['refreshTable', 'openForm'],
    globals: [],
    ai: false,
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

export function enabledExtensions(project) {
  return (project?.extensions || []).filter((id) => id in EXTENSIONS);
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

// The extensions an app really uses: its objects, conditions and actions, and MIDI. or Model. in its expressions
export function usedExtensions(project) {
  const kinds = new Set(), types = new Set(); let words = '';
  const walk = (v) => {
    if (typeof v === 'string') words += v + '\n';
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') { if (typeof v.type === 'string') types.add(v.type); Object.values(v).forEach(walk); }
  };
  const sheets = [...(project.screens || []), project.allScreens, ...(project.functions || [])].filter(Boolean);
  for (const s of sheets) { for (const o of s.objects || []) kinds.add(o.kind); walk((s.events || []).map(function bare({ comment, children, ...ev }) { return { ...ev, children: (children || []).map(bare) }; })); }
  const only = (t) => EXTENSION_LIST.filter((e) => e.cond.includes(t) || e.act.includes(t)).length === 1; // one that two extensions have doesn't say which
  return EXTENSION_LIST.filter((e) => e.kinds.some((k) => kinds.has(k)) || [...e.cond, ...e.act].some((t) => types.has(t) && only(t)) || e.uses?.(project) || e.globals.some((g) => new RegExp(`\\b${g}\\.[a-z]`).test(words))).map((e) => e.id);
}

// Turns on what an app from an AI uses, whether or not it said so, and turns off what it named and doesn't use. keep: ones the open app has on
export function useExtensions(project, keep = []) {
  const used = usedExtensions(project), on = new Set([...used, ...enabledExtensions(project).filter((id) => keep.includes(id))]);
  if (on.size) project.extensions = [...on]; else delete project.extensions;
  return used.map((id) => EXTENSIONS[id].name);
}
