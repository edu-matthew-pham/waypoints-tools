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
};

export const EXTENSION_LIST = Object.values(EXTENSIONS);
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
