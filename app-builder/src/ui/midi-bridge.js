// Browser Web MIDI listener for the Music extension: only for an app that listens to a music keyboard (listensToMidi).
// Connects to any plugged-in MIDI keyboard or Raspberry Pi Pico (Chrome / Edge) and forwards Note On/Off and CC.
export function connectMidi(onEvent) {
  if (!navigator.requestMIDIAccess) return { stop() {} };
  let access = null, stopped = false;

  const onMsg = (e) => {
    if (stopped || !e.data || e.data.length < 2) return;
    const [status, d1, d2 = 0] = e.data;
    const cmd = status & 0xf0, channel = (status & 0x0f) + 1;
    const device = e.target?.name || 'MIDI';
    const input = e.target?.id || '';
    if (cmd === 0x90 && d2 > 0) onEvent({ kind: 'noteOn', note: d1, velocity: d2, channel, device, input });
    else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) onEvent({ kind: 'noteOff', note: d1, velocity: 0, channel, device, input });
    else if (cmd === 0xb0) onEvent({ kind: 'cc', cc: d1, value: d2, channel, device, input });
  };

  const bind = () => {
    if (!access || stopped) return;
    for (const input of access.inputs.values()) input.onmidimessage = onMsg;
  };

  navigator.requestMIDIAccess().then((a) => {
    if (stopped) return;
    access = a;
    bind();
    access.onstatechange = bind;
  }).catch(() => { /* MIDI unavailable or blocked */ });

  return {
    stop() {
      stopped = true;
      if (access) {
        for (const input of access.inputs.values()) input.onmidimessage = null;
        access.onstatechange = null;
      }
    },
  };
}
