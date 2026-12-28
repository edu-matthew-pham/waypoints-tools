// The Speech extension's voice and ear, and where the device is: the browser's own, so nothing here sends anything itself.
import { h } from './dom.js';

export class Speech {
  constructor(player) { this.player = player; this.left = 0; this.ear = null; this.told = false; }

  // ---------- reading aloud ----------
  say({ words, language, speed }) {
    const voice = globalThis.speechSynthesis;
    if (!voice) { this.player.toast('This browser can’t read aloud.'); return; }
    const rt = this.player.rt, tag = language || navigator.language;
    // a sentence at a time: some browsers stop partway through a long one
    for (const part of words.match(/[^.!?\n]{1,220}(?:[.!?\n]+|\s|$)|\S{1,220}/g) || []) {
      const u = new SpeechSynthesisUtterance(part.trim());
      const all = voice.getVoices(), same = (v) => v.lang.replace('_', '-').toLowerCase();
      Object.assign(u, { rate: speed, lang: tag, voice: all.find((v) => same(v) === tag.toLowerCase() && v.localService) || all.find((v) => same(v) === tag.toLowerCase()) || all.find((v) => same(v).split('-')[0] === tag.toLowerCase().split('-')[0]) || null });
      this.left++;
      const batch = this.batch ||= {};
      const done = () => { if (this.batch !== batch || --this.left) return; this.batch = null; if (rt === this.player.rt) rt.speechFinished(); };
      u.onend = done;
      u.onerror = (e) => { if (e.error === 'not-allowed' && this.batch === batch) this.player.toast('This browser reads aloud only after someone taps something.'); done(); };
      voice.speak(u);
    }
  }
  quiet() { this.left = 0; if (this.batch) { this.batch = null; globalThis.speechSynthesis?.cancel(); } }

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
