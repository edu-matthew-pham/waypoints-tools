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
