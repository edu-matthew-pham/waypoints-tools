// Plays a how-to's script (edu/howto.js) in the real app: a pointer that moves, clicks and types, a ring round what it
// uses, and the caption underneath. Its own Player, with nothing remembered, so it never touches the app's saved data.
import { h } from './dom.js';
import { Player } from '../player.js';
import { timeOf, TYPE_MS } from '../edu/howto.js';

class Stopped extends Error {}
const ARROW = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 2l20 12-9 2 5 9-4 2-5-9-7 6z" fill="#fff" stroke="#1c2333" stroke-width="2" stroke-linejoin="round"/></svg>';

export function createHowtoPlayer({ onState = () => {} } = {}) {
  const host = h('div', { class: 'stage-host' }), box = h('div', { class: 'howto-fit' }, host);
  const caption = h('div', { class: 'howto-caption', 'aria-live': 'polite', 'data-ab': 'howto-caption' });
  const ring = h('div', { class: 'howto-ring' }), dot = h('div', { class: 'howto-tap' }), menu = h('div', { class: 'howto-options' }), pointer = h('div', { class: 'howto-pointer' });
  pointer.innerHTML = ARROW;
  const frame = h('div', { class: 'howto-frame', 'data-ab': 'howto-frame' }, box, caption, h('div', { class: 'howto-marks', 'aria-hidden': 'true' }, menu, ring, dot, pointer));
  let player = null, run = 0, playing = false;

  // links in the app don't open while it's shown: they'd take the viewer away
  function start(project) {
    if (!player) {
      player = new Player(host, { store: () => ({ load: () => undefined, save: () => {} }), examples: true, openLink: () => {} });
      player.stage.fitTo(box, () => Math.max(300, Math.min(innerHeight - 260, 640)), () => 1);
    }
    clear();
    player.start(project, project.screens[0]?.id);
    return player.rt;
  }
  function clear() { ring.classList.remove('on'); pointer.classList.remove('on'); menu.replaceChildren(); }
  function stop() { run++; clear(); if (playing) { playing = false; onState(false); } }
  function end() { stop(); caption.textContent = ''; player?.stop(); }

  const rect = (el) => { const a = el.getBoundingClientRect(), f = frame.getBoundingClientRect(); return { x: a.left - f.left, y: a.top - f.top, w: a.width, h: a.height }; };
  const wrapOf = (inst) => host.querySelector(`.w[data-id="${CSS.escape(inst.id)}"]`);
  const byText = (el, words) => [...el.querySelectorAll('button, label, a, [role=tab]')].find((x) => x.textContent.trim() === words);
  // the part of the object a person would use: the row, the tick box, the tab, or the box itself under its label
  function partOf(inst, s) {
    const el = wrapOf(inst);
    if (!el) return null;
    if (s.op === 'row') return el.querySelector(`[data-index="${s.index}"]`) || el;
    if (s.op === 'tick') return byText(el, s.value.option) || el;
    if (s.op === 'choose' && inst.kind !== 'dropdown') return byText(el, s.value) || el;
    if (s.op === 'edit') return el.querySelector(`[data-index="${s.index}"] [data-field="${s.field}"]`) || el;
    if (s.op === 'type' || s.op === 'choose') return el.querySelector('input, textarea, select') || el;
    return el;
  }
  const move = (x, y) => { pointer.classList.add('on'); pointer.style.transform = `translate(${x - 4}px, ${y - 2}px)`; };
  const circle = (b) => { Object.assign(ring.style, { left: b.x - 5 + 'px', top: b.y - 5 + 'px', width: b.w + 10 + 'px', height: b.h + 10 + 'px' }); ring.classList.add('on'); };
  const tap = (x, y) => { dot.style.left = x + 'px'; dot.style.top = y + 'px'; dot.classList.remove('go'); void dot.offsetWidth; dot.classList.add('go'); };

  // Resolves true at the end, false if it was stopped. A step that can't be done says so and ends it.
  // voice: { sounds: captions → their sound, audio, out }: each caption waits for its own line to finish
  async function play(project, video, voice = null) {
    stop();
    const me = ++run;
    playing = true; onState(true);
    let rt = start(project);
    const wait = (ms) => new Promise((ok, no) => { setTimeout(() => (me === run ? ok() : no(new Stopped())), Math.max(0, ms)); });
    caption.textContent = video.title;
    frame.scrollIntoView({ block: 'nearest' });
    try {
      await wait(1200);
      for (const s of video.items) {
        const from = performance.now();
        if (s.op === 'say') { caption.textContent = s.text; if (voice?.sounds.get(s.text)) await speak(voice, s.text, wait); }
        else if (s.op === 'press') { rt.key(s.key, true); await wait(80); rt.key(s.key, false); }
        else if (s.op === 'reopen') rt = start(project);
        else if (s.target) { await use(rt, s, wait); player.dirty = true; } // a change no event answers still has to be drawn
        await wait((s.op === 'say' && voice ? 0 : timeOf(s)) - (performance.now() - from));
        ring.classList.remove('on');
      }
      await wait(1200);
      return true;
    } catch (e) {
      if (e instanceof Stopped) return false;
      caption.textContent = `Stopped: ${e.message}`;
      throw e;
    } finally { if (me === run) stop(); }
  }
  async function speak({ sounds, audio, out }, text, wait) {
    const sound = audio.createBufferSource();
    sound.buffer = sounds.get(text);
    sound.connect(out);
    sound.start();
    try { await wait(sound.buffer.duration * 1000 + 350); } finally { sound.stop(); sound.disconnect(); }
  }
  async function use(rt, s, wait) {
    const inst = rt.instancesOf(s.target)[s.copy || 0];
    if (inst) await new Promise(requestAnimationFrame); // drawn, if the last step made it
    const el = inst && partOf(inst, s);
    if (!el) throw new Error(`${s.target} isn't on the screen`);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const b = rect(el), x = b.x + b.w * 0.55, y = b.y + b.h * 0.55;
    move(x, y);
    await wait(750);
    circle(b);
    if (s.op === 'point') return;
    await wait(200);
    tap(x, y);
    if (s.op === 'click') for (let n = 0; n < (s.times || 1); n++) { if (n) { await wait(350); tap(x, y); } rt.click(inst.id); }
    else if (s.op === 'row') rt.itemClick(inst.id, s.index);
    else if (s.op === 'edit') rt.userChange(inst.id, { edit: { row: s.index, field: s.field, text: s.value } });
    else if (s.op === 'type' && inst.kind === 'table') rt.userChange(inst.id, s.value);
    else if (s.op === 'type') {
      // the letters appear one at a time, but the app hears it once, as in the check
      const field = el.matches('input, textarea') ? el : null, each = Math.min(TYPE_MS, 4000 / Math.max(1, s.value.length));
      const byKey = field && !['date', 'time'].includes(field.type); // those can't show half an answer
      for (let i = 1; i <= s.value.length; i++) { if (byKey) { inst.props.text = s.value.slice(0, i); player.dirty = true; } await wait(each); }
      rt.typeInto(inst.id, s.value);
    } else if (s.op === 'choose' && inst.kind === 'dropdown') await choose(rt, inst, s, b, wait);
    else if (s.op === 'drag') {
      const to = rt.instancesOf(s.to)[s.toCopy || 0], t = to && wrapOf(to) && rect(wrapOf(to));
      if (!t) throw new Error(`${s.to} isn't on the screen`);
      move(t.x + t.w / 2, t.y + t.h / 2); circle(t);
      await wait(800);
      rt.dropOnto(inst.id, to.id);
    } else rt.userChange(inst.id, s.value);
  }
  // a browser's own dropdown list can't be opened by a page, so show one just like it
  async function choose(rt, inst, s, b, wait) {
    const options = rt.optionsOf(inst), at = options.indexOf(s.value), first = Math.max(0, Math.min(at - 3, options.length - 8));
    menu.replaceChildren(...options.slice(first, first + 8).map((o) => h('div', {}, o)));
    const rows = menu.children, room = frame.clientHeight - (b.y + b.h);
    Object.assign(menu.style, { left: b.x + 'px', width: b.w + 'px', top: (room > menu.offsetHeight ? b.y + b.h + 2 : Math.max(0, b.y - menu.offsetHeight - 2)) + 'px' });
    await wait(350);
    const row = rows[at - first];
    if (row) { const r = rect(row); move(r.x + r.w * 0.4, r.y + r.h * 0.5); await wait(700); row.classList.add('on'); tap(r.x + r.w * 0.4, r.y + r.h * 0.5); }
    rt.userChange(inst.id, s.value);
    await wait(350);
    menu.replaceChildren();
  }

  return { el: frame, start, play, stop, end, say: (t) => { caption.textContent = t; }, focus: () => player?.focus(), get playing() { return playing; } };
}
