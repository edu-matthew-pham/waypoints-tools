// Records a how-to while it plays (ui/howto-player.js): the browser captures this tab, cropped to the app and its
// caption, so nothing else on the page is in the video. Made here and never sent anywhere. Chrome and Edge on a computer
// only: no other browser can crop a tab, and without cropping the whole page would be in it.
// MP4 with H.264 opens nearly everywhere (slides, phones, video sites); plain 'video/mp4' could hold VP9, which doesn't.
const TYPES = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/webm;codecs=vp9,opus', 'video/webm'];

// '' when this browser can record, or what to say instead
export function whyNoRecording(w = window) {
  const can = w.navigator.mediaDevices?.getDisplayMedia && typeof w.MediaRecorder === 'function' && typeof w.CropTarget?.fromElement === 'function' && TYPES.some((t) => w.MediaRecorder.isTypeSupported(t));
  return can ? '' : 'Recording needs Chrome or Edge on a computer. Play and the written steps work here.';
}

export const fileName = (title, type) => `${title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'how-to'}.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`;

const said = (message) => Object.assign(new Error(message), { said: true }); // already in words for the maker

// el: what to record. play(voice): plays it with the AI voice's way in, if there is one ({ audio, out }), and resolves true at the end or false if it was stopped. halt: stops the play.
// Resolves { blob, type }, or null if it was stopped. Throws an Error with .said when there's something to tell the maker.
export async function recordHowto({ el, play, halt, mic = false, speech = false }) {
  const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t)), streams = [];
  let audio = null, beat = null, ended = '';
  const lost = (why) => { ended ||= why; halt(); };
  const hidden = () => { if (document.hidden) lost('Keep this tab in front while it records. Nothing was saved.'); };
  try {
    // asked first, as the browser only allows it straight after a click
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, cursor: 'never' }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include' })
      .catch((e) => { throw e.name === 'NotAllowedError' ? said('It wasn’t allowed to record this tab, so nothing was recorded.') : e; });
    streams.push(screen);
    const [picture] = screen.getVideoTracks();
    let voice = null;
    if (mic) {
      voice = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => { throw said('The microphone wasn’t allowed or wasn’t found. Untick Record my voice, or allow it and try again.'); });
      streams.push(voice);
    }
    try { await picture.cropTo(await CropTarget.fromElement(el)); } catch { throw said('Choose This tab when the browser asks what to share. Nothing was recorded.'); }
    const sounds = [screen, voice].filter((s) => s?.getAudioTracks().length);
    let way = null;
    if (sounds.length || speech) { // the app's own sounds and the voice, as one track
      audio = new AudioContext();
      const out = audio.createMediaStreamDestination();
      for (const s of sounds) audio.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(out);
      streams.push(out.stream);
      if (speech) { way = { audio, out }; await audio.resume(); } // straight into the video, not out loud: the tab's own sound would have it twice
    }
    picture.addEventListener('ended', () => lost('Sharing was stopped, so nothing was saved.'));
    document.addEventListener('visibilitychange', hidden);
    // a still tab sends no pictures, which would cut a pause short: a corner nobody can see changes all the time
    const dot = document.createElement('i');
    dot.className = 'howto-beat';
    el.append(dot);
    let n = 0;
    const each = setInterval(() => { dot.style.opacity = n++ % 2 ? '0.02' : '0.05'; }, 100);
    beat = () => { clearInterval(each); dot.remove(); };
    await new Promise((ok) => { setTimeout(ok, 700); }); // the browser's sharing bar moves the page down
    const chunks = [], recorder = new MediaRecorder(new MediaStream([picture, ...(audio ? streams.at(-1).getAudioTracks() : [])]), { mimeType: type, videoBitsPerSecond: 4_000_000 });
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise((ok, no) => { recorder.onstop = ok; recorder.onerror = () => { no(said('The browser stopped recording. Nothing was saved.')); halt(); }; });
    done.catch(() => {}); // it's awaited below, after the play
    if (ended) throw said(ended);
    recorder.start(1000);
    const finished = await play(way);
    if (recorder.state !== 'inactive') recorder.stop();
    await done;
    if (ended) throw said(ended);
    if (!finished) return null;
    const blob = new Blob(chunks, { type: type.split(';')[0] });
    if (!blob.size) throw said('The browser gave back an empty video. Try again.');
    return { blob, type: blob.type };
  } finally {
    document.removeEventListener('visibilitychange', hidden);
    beat?.();
    for (const s of streams) for (const t of s.getTracks()) t.stop();
    audio?.close().catch(() => {});
  }
}
