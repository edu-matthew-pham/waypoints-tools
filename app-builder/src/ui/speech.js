// The Speech extension's voice and ear, and where the device is: the browser's own, so nothing here sends anything itself.
import { h } from './dom.js';

export class Speech {
  constructor(player) { this.player = player; this.queue = []; this.paused = false; this.ear = null; this.told = false; }

  // ---------- reading aloud ----------
  // The queue holds a sentence at a time: some browsers stop partway through a long one, and pausing on a phone often throws
  // away what was left. So a pause stops the voice, and carrying on reads from the start of the sentence it was in.
  say({ words, language, speed, controls }) {
    const voice = globalThis.speechSynthesis;
    if (!voice) { this.player.toast('This browser can’t read aloud.'); return; }
    if (this.paused) this.quiet();
    const parts = (words.match(/[^.!?\n]{1,220}(?:[.!?\n]+|\s|$)|\S{1,220}/g) || []).map((w) => ({ words: w.trim(), speed, tag: language || navigator.language }));
    this.queue.push(...parts);
    if (controls && parts.length) this.#showBar();
    this.#read(parts);
  }
  #read(parts) {
    const voice = globalThis.speechSynthesis, rt = this.player.rt, batch = this.batch ||= {};
    for (const { words, speed, tag } of parts) {
      const u = new SpeechSynthesisUtterance(words);
      const all = voice.getVoices(), same = (v) => v.lang.replace('_', '-').toLowerCase();
      Object.assign(u, { rate: speed, lang: tag, voice: all.find((v) => same(v) === tag.toLowerCase() && v.localService) || all.find((v) => same(v) === tag.toLowerCase()) || all.find((v) => same(v).split('-')[0] === tag.toLowerCase().split('-')[0]) || null });
      const done = () => {
        if (this.batch !== batch) return;
        this.queue.shift(); this.#barWords();
        if (this.queue.length) return;
        this.batch = null; this.#hideBar(); if (rt === this.player.rt) rt.speechFinished();
      };
      u.onend = done;
      u.onerror = (e) => { if (e.error === 'not-allowed' && this.batch === batch) this.player.toast('This browser reads aloud only after someone taps something.'); done(); };
      voice.speak(u);
    }
  }
  pause() { if (!this.queue.length || this.paused) return; this.paused = true; this.batch = null; globalThis.speechSynthesis?.cancel(); this.#barWords(); }
  resume() { if (!this.paused) return; this.paused = false; this.#barWords(); this.#read([...this.queue]); }
  quiet() { this.queue = []; this.paused = false; this.batch = null; this.#hideBar(); globalThis.speechSynthesis?.cancel(); }

  // Say's own Pause, Carry on and Stop, when the maker asks for them
  #showBar() {
    if (this.bar) return;
    const words = h('span', { class: 'ear-words' }), pause = h('button', { type: 'button', class: 'btn small', 'data-ab': 'read-pause', onclick: () => (this.paused ? this.resume() : this.pause()) });
    this.bar = { words, pause, el: h('div', { class: 'ab-ear', role: 'group', 'aria-label': 'Reading aloud', 'data-ab': 'reading' }, words, pause, h('button', { type: 'button', class: 'btn small', 'data-ab': 'read-stop', onclick: () => this.quiet() }, 'Stop')) };
    this.#barWords(); this.player.toastEl.after(this.bar.el);
  }
  #barWords() { if (!this.bar) return; this.bar.words.textContent = this.queue[0]?.words || ''; this.bar.pause.textContent = this.paused ? 'Carry on' : 'Pause'; }
  #hideBar() { this.bar?.el.remove(); this.bar = null; }

  // ---------- typing what's said ----------
  listen({ id, language }) {
    const Ear = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
    if (!Ear) { this.player.toast('This browser can’t type what you say. Type it, or use the microphone on your keyboard.'); return; }
    this.hush();
    if (this.told) { this.#start(Ear, id, language); return; }
    const before = document.activeElement;
    const shut = () => { close(); before?.focus?.({ preventScroll: true }); };
    const yes = h('button', { type: 'button', class: 'btn primary', 'data-ab': 'listen-start', onclick: () => { shut(); this.told = true; this.#start(Ear, id, language); } }, 'Start listening');
    const close = this.player.dialog(h('div', { class: 'ab-dlg', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Before you speak', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') shut(); } },
      h('p', { class: 'ab-dlg-msg' }, 'Your browser turns what you say into words. Many browsers send the sound to the company that makes them, such as Google, Microsoft or Apple. Don’t say anything private.'),
      h('div', { class: 'ab-dlg-btns' }, h('button', { type: 'button', class: 'btn', onclick: shut }, 'Cancel'), yes)));
    yes.focus();
  }
  #start(Ear, id, language) {
    if (this.queue.length) this.quiet(); // or it would type its own voice
    const rt = this.player.rt, ear = new Ear(), words = h('span', { class: 'ear-words' }, 'Listening…');
    Object.assign(ear, { lang: language || navigator.language, interimResults: true, continuous: true });
    const bar = h('div', { class: 'ab-ear', role: 'status', 'data-ab': 'ear' }, h('i', {}), words, h('button', { type: 'button', class: 'btn small', 'data-ab': 'ear-stop', onclick: () => ear.stop() }, 'Stop'));
    const end = () => { bar.remove(); if (this.ear === ear) this.ear = null; };
    ear.onresult = (e) => {
      if (rt !== this.player.rt) return;
      let soon = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const said = e.results[i][0].transcript; if (e.results[i].isFinal) rt.typeHeard(id, said); else soon += said; }
      words.textContent = soon || 'Listening…';
    };
    ear.onerror = (e) => {
      const why = { 'not-allowed': 'The microphone is blocked. You can type instead.', 'service-not-allowed': 'This browser won’t type what you say here. You can type instead.', network: 'Listening needs the internet, or this network blocks it. You can type instead.', 'audio-capture': 'No microphone was found.', 'no-speech': 'Nothing was heard.', 'language-not-supported': 'This browser can’t listen in that language.' }[e.error];
      if (why && rt === this.player.rt) this.player.toast(why);
    };
    ear.onend = end;
    this.ear = ear; ear.bar = bar;
    this.player.toastEl.after(bar);
    try { ear.start(); } catch { end(); }
  }
  hush() { const ear = this.ear; this.ear = null; if (ear) { ear.bar.remove(); ear.onresult = ear.onerror = null; try { ear.abort(); } catch { /* stopped already */ } } }
  stop() { this.quiet(); this.hush(); this.told = false; }
}

// Find location: the browser asks the person, then says where, or why not
export function findDevice(player) {
  const rt = player.rt, say = (words) => { if (rt === player.rt) player.toast(words); };
  if (!navigator.geolocation) { say('This browser can’t say where you are.'); return; }
  if (globalThis.isSecureContext === false) { say('Where you are is only shared with a secure (https) website.'); return; }
  say('Finding where you are…');
  navigator.geolocation.getCurrentPosition(({ coords: c }) => { if (rt === player.rt) { player.quietToast(); rt.located({ lat: c.latitude, lon: c.longitude, accuracy: c.accuracy }); } },
    (e) => say(e.code === 1 ? 'Your location wasn’t shared. You can allow it in the browser’s settings for this page.' : 'Couldn’t find where you are. Location may be off on this device.'), { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
}
