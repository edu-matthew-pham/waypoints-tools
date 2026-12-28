// Use the same player, worklet and instrument files as standalone Jam Pad.
const TOOLS_ROOT = 'https://tools.learningwaypoints.com/';
const CHANNELS = Array.from({ length: 16 }, (_, channel) => channel).filter(channel => channel !== 9);
const libraryLoads = new Map();

function loadLibrary(url) {
  if (!libraryLoads.has(url)) {
    libraryLoads.set(url, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.onload = () => {
        const Synth = window.SpessaSynth?.WorkletSynthesizer;
        if (Synth) resolve(Synth);
        else reject(new Error('MIDI audio library unavailable'));
      };
      script.onerror = () => reject(new Error('MIDI audio library unavailable'));
      document.head.append(script);
    }));
  }
  return libraryLoads.get(url);
}

async function fetchAsset(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Instrument asset unavailable: HTTP ${response.status}`);
  return response;
}

export function createInstrumentEngine() {
  const root = location.pathname.startsWith('/app-builder/') ? new URL('/', location.href) : TOOLS_ROOT;
  const soundRoot = new URL('pico-sim/sound/', root);
  const bankRoot = new URL('generaluser/', soundRoot);
  const banks = new Map();
  const active = new Map(); // channel -> { note, timer }; no timer: held until stopNote
  let synth, setup;

  function ensure(context, output) {
    setup ??= (async () => {
      if (!context.audioWorklet) throw new Error('AudioWorklet unavailable');
      const [Synth, manifest] = await Promise.all([
        loadLibrary(new URL('jam-pad/vendor/spessasynth.min.js', root).href),
        fetchAsset(new URL('index.json', bankRoot)).then(response => response.json()),
        context.audioWorklet.addModule(new URL('spessasynth_processor.min.js', soundRoot)),
      ]);
      const player = new Synth(context);
      await player.isReady;
      player.connect(output);
      synth = player;
      return manifest.programs;
    })();
    return setup;
  }

  function bankReady(context, output, bank) {
    if (!banks.has(bank)) {
      banks.set(bank, false);
      ensure(context, output).then(async programs => {
        const file = bank === 'drums' ? 'drums.sf3' : programs[bank]?.file;
        if (!file) return;
        const response = await fetchAsset(new URL(file, bankRoot));
        await synth.soundBankManager.addSoundBank(await response.arrayBuffer(), String(bank));
        banks.set(bank, true);
      }).catch(() => { /* Use the oscillator fallback if audio assets cannot load. */ });
    }
    return banks.get(bank);
  }

  function play(context, output, { program, note, dur }) {
    if (!bankReady(context, output, program)) return false;
    const channel = CHANNELS.find(candidate => !active.has(candidate));
    if (channel === undefined) return false;
    synth.sendMessage([0xc0 | channel, program]);
    synth.sendMessage([0x90 | channel, note, 100]);
    active.set(channel, { note, timer: dur > 0 ? setTimeout(() => release(channel), dur * 1000) : null });
    return true;
  }
  function release(channel) {
    synth.sendMessage([0x80 | channel, active.get(channel).note, 0]);
    active.delete(channel);
  }

  return {
    play,
    drum(context, output, { note, velocity }) {
      if (!bankReady(context, output, 'drums')) return false;
      synth.sendMessage([0x99, note, velocity]);
      return true;
    },
    // a held note, or every held note (null). Notes with a set length finish by themselves
    stopNote(note) {
      for (const [channel, one] of [...active]) if (!one.timer && (note === null || one.note === note)) release(channel);
    },
    stopAll() {
      for (const { timer } of active.values()) clearTimeout(timer);
      active.clear();
      if (synth) for (const channel of [...CHANNELS, 9]) synth.sendMessage([0xb0 | channel, 120, 0]);
    },
  };
}
