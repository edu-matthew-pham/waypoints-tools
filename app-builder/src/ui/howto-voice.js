// An AI voice for how-tos: Kokoro, an open model that runs in this browser, the way Waypoints Audio does it. Every line
// is made first, with a count, and only then does it play or record. So a slow laptop means a longer wait, never a bad
// video. The words stay on this computer: only the voice itself is downloaded (about 115 MB, once; the browser keeps it).
//
// The library comes from jsDelivr at a fixed version and the voice from Hugging Face, and only when a maker asks. They
// aren't copied into this site: the voice is too big for it, and the library has eSpeak NG inside, which has its own
// licence (GPL). plans/how-to-videos.md
export const LIBRARY = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';

// Kokoro's best ones, British first, as the tutorials' clips have them
export const VOICES = [['bf_emma', 'Emma (British)'], ['bm_george', 'George (British)'], ['bm_fable', 'Fable (British)'],
  ['af_heart', 'Heart (American)'], ['af_bella', 'Bella (American)'], ['am_michael', 'Michael (American)'], ['am_fenrir', 'Fenrir (American)']];

// Dashes and colons come out oddly, so they're said as the pause they stand for. The caption keeps them.
export const sayable = (text) => text.replace(/\s*(—|–|--)\s*/g, ', ').replace(/:(?=\s|$)\s*/g, ', ').replace(/\s*,(\s*,)+/g, ',').replace(/\s{2,}/g, ' ').replace(/[\s,]+$/, '').trim();

const WORKER = `let tts;
self.onmessage=async({data:m})=>{try{
if(!tts){const {KokoroTTS}=await import(${JSON.stringify(LIBRARY)});
tts=await KokoroTTS.from_pretrained(${JSON.stringify(MODEL)},{dtype:'q8',device:'wasm',progress_callback:(p)=>{if(p&&p.status==='progress'&&/\\.onnx$/.test(p.file||''))self.postMessage({loading:Math.round(p.progress||0)})}})}
self.postMessage({ready:true});
for(const l of m.lines){const a=await tts.generate(l.say,{voice:m.voice});self.postMessage({key:l.key,wav:await a.toBlob().arrayBuffer()})}
self.postMessage({done:true})}catch(e){self.postMessage({problem:String(e&&e.message||e),loaded:!!tts})}}`;

export function createVoice() {
  const made = new Map(); // voice and words → the sound, kept until the page closes, so a changed line is the only one made again
  const keyOf = (voice, text) => voice + '\n' + text;
  let worker = null, giveUp = null;

  function close() { worker?.terminate(); worker = null; }
  function stop() { close(); giveUp?.(); }
  const missing = (texts, voice) => [...new Set(texts)].filter((t) => !made.has(keyOf(voice, t)));

  // Makes what isn't made yet. Resolves true, or false if it was stopped. onNews gets a line to show.
  function make(texts, voice, onNews = () => {}) {
    const todo = missing(texts, voice);
    if (!todo.length) return Promise.resolve(true);
    const audio = new OfflineAudioContext(1, 1, 24000);
    return new Promise((ok, no) => {
      let n = 0;
      const count = () => onNews(`Making the voice: line ${Math.min(n + 1, todo.length)} of ${todo.length}…`);
      const finish = (f, v) => { giveUp = null; if (worker) worker.onmessage = worker.onerror = null; f(v); };
      giveUp = () => finish(ok, false);
      const fail = (loaded) => { close(); finish(no, Object.assign(new Error(loaded ? 'The voice stopped partway. Try again.' : 'The voice couldn’t be downloaded. It comes from huggingface.co and cdn.jsdelivr.net, which some school networks block. You can record with captions, or your own voice.'), { said: true })); };
      if (!worker) {
        const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
        worker = new Worker(url);
        setTimeout(() => URL.revokeObjectURL(url), 60000); // not straight away: Safari fetches it a moment later
        onNews('Getting the voice ready…');
      }
      worker.onerror = () => fail(false);
      worker.onmessage = async ({ data: m }) => {
        if (m.problem) return fail(m.loaded);
        if (m.loading !== undefined) return onNews(m.loading < 100 ? `Downloading the voice: ${m.loading}%. This happens once.` : 'Getting the voice ready…');
        if (m.ready) return count();
        if (m.done) return finish(ok, true);
        n++;
        count();
        // kept as it arrives, so stopping loses nothing already made. Its place is taken now, as decoding takes a moment
        const sound = audio.decodeAudioData(m.wav);
        sound.catch(() => {});
        made.set(m.key, sound);
      };
      worker.postMessage({ voice, lines: todo.map((t) => ({ key: keyOf(voice, t), say: sayable(t) || t })) });
    });
  }
  // the sounds for these words, or null if any isn't made
  async function sounds(texts, voice) {
    if (missing(texts, voice).length) return null;
    try { return new Map(await Promise.all(texts.map(async (t) => [t, await made.get(keyOf(voice, t))]))); } catch { for (const t of texts) made.delete(keyOf(voice, t)); return null; }
  }
  return { make, sounds, missing, stop, close };
}
