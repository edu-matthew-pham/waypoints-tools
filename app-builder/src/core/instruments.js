// The standalone Jam Pad's synth presets, also used while General MIDI samples load.
export const INSTRUMENT_PRESETS = {
  'Soft bells': { wave: 'sine', attack: 0.01, release: 1.2, volume: 0.55 },
  Pluck: { wave: 'triangle', attack: 0.005, release: 0.35, volume: 0.6 },
  Organ: { wave: 'square', attack: 0.03, release: 0.15, volume: 0.22 },
  Pad: { wave: 'sawtooth', attack: 0.6, release: 1.6, volume: 0.18 },
  Chip: { wave: 'square', attack: 0.005, release: 0.08, volume: 0.25 },
};

export const INSTRUMENT_PROGRAMS = {
  Piano: 0, 'Electric piano': 4, Marimba: 12, 'MIDI organ': 16,
  'Acoustic guitar': 24, 'Electric guitar': 27, 'Acoustic bass': 32,
  'Electric bass': 33, Violin: 40, Viola: 41, Cello: 42, 'Double bass': 43,
  Harp: 46, Strings: 48, Flute: 73, 'Synth lead': 80, 'Synth pad': 88,
};

export const INSTRUMENT_NAMES = [...Object.keys(INSTRUMENT_PRESETS), ...Object.keys(INSTRUMENT_PROGRAMS)];
// A note's name from its MIDI number: 60 is 'C', and noteFull says which one, 'C4'
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (note) => NOTE_NAMES[note % 12];
export const noteFull = (note) => `${noteName(note)}${Math.floor(note / 12) - 1}`;
// The keys on a Piano: two octaves from middle C
export const PIANO_LOW = 60, PIANO_HIGH = 83;

// The drums with a name, by their General MIDI number
export const DRUM_NOTES = { kick: 36, snare: 38, clap: 39, hat: 42, 'open hat': 46 };

// Could this app play a recorded instrument or drum? Those need their credit shown
export function usesInstruments(project) {
  const has = (events) => (events || []).some((ev) => (ev.actions || []).some((a) => a.type === 'setPianoInstrument' || (a.type === 'playNote' && filled(a.options?.instrument)) || (a.type === 'playDrum' && filled(a.options?.kit))) || has(ev.children));
  if ((project.screens || []).some((s) => (s.objects || []).some((o) => o.kind === 'piano' && (o.instances || []).some((i) => instrumentVoice(i.instrument ?? 'Piano')?.program !== undefined)))) return true;
  return [...(project.screens || []), project.allScreens, ...(project.functions || [])].some((s) => has(s?.events));
}
const filled = (v) => String(v ?? '').trim() !== '';

export function instrumentVoice(instrument) {
  if (typeof instrument === 'string' && Object.hasOwn(INSTRUMENT_PRESETS, instrument)) return { preset: instrument };
  const program = typeof instrument === 'string' ? INSTRUMENT_PROGRAMS[instrument] : instrument;
  if (Number.isInteger(program) && program >= 0 && program <= 127) {
    const preset = [0, 4, 73].includes(program) ? 'Soft bells' :
      [40, 41, 42, 48, 88].includes(program) ? 'Pad' :
      program === 16 ? 'Organ' : program === 80 ? 'Chip' : 'Pluck';
    return { program, preset };
  }
  return null;
}
