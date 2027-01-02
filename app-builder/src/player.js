// Player: runs a project (plain JSON) in a container. Uses only core/ and the stage (ui/stage.js and the small ui
// helpers it draws with): no editor state, no levels, no sidebar. The editor's Runner (run-engine.js) wraps it to add
// the Watch and Problems panels; another page could use it on its own:
//
//   const player = new Player(document.querySelector('#app'), { media: projectMedia(() => project) });
//   player.start(project);
import { menuLinks } from './ui/screen-items.js';
import { Runtime } from './core/runtime.js';
import { usesKeys, objectsUseKeys } from './core/catalog.js';
import { sizeOf, tableColumns } from './core/project.js';
import { doesMore } from './core/table-view.js';
import { playSize } from '../../shared/app-size.js';
import { rearranges } from './core/phone-layout.js';
import { imageData, soundInfo, videoSource, embedSource, pdfSource } from './core/assets.js';
import { Stage } from './ui/stage.js';
import { pictures, media as mediaLookups, drawnTo } from './ui/component-ui.js';
import { h } from './ui/dom.js';
import { dataUrlToBytes, mediaUrl, newRef, refTaken, setMediaUrl } from './core/media.js';
import { takeFiles, withFiles } from './backup-files.js';
import { OnlineData } from './online-loader.js';
import { PROTOTYPE_NOTE } from './core/online-source.js';
import { getWebData } from './web-data-loader.js';
import { CodeRunner } from './code-runner.js';
import { codesOf } from './core/code-parts.js';
import { boxInPlainWords } from './core/python-errors-plain.js';
import { closeSensors } from './ui/sensor-view.js';
import { partFiles } from './core/ready-made.js';
import { Speech, findDevice } from './ui/speech.js';
import { openCsv, openText } from './ui/open-file.js';
import { getFormAnswers } from './ui/form-answers.js';
import { chooseAnswer, choosePictures, savePictures, sayCopied } from './ui/ai-chat.js';
import { listensToMidi } from './core/extensions.js';
import { usesInstruments } from './core/instruments.js';
import { Account, SupabaseProblem } from './supabase-client.js';
import { ownTables, isShared, organisersSee, asksOrganiser } from './core/supabase.js';
import { signInBox, accountLine, passwordForm } from './ui/sign-in.js';
import { createSynthEngine } from './ui/synth-engine.js';
import { qrShape } from './ui/scan-view.js';
import { mapTile } from './ui/map-view.js';
import { connectMidi } from './ui/midi-bridge.js';
import { createModelEngine } from './ui/model-engine.js';

// Is this what a browser says when a site has used all the room it allows? (Firefox has its own name for it)
const isFull = (e) => e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED';
// "Remember between visits": one localStorage entry per variable under `base`. Fails safe: with storage blocked,
// the app still runs and just forgets. With storage full, save answers false (what was there before stays), and the Player says so.
export function localStore(base) {
  const key = (name) => `${base}.remember.${name}`;
  return {
    load: (name) => { try { const t = localStorage.getItem(key(name)); return t === null ? undefined : JSON.parse(t); } catch { return undefined; } },
    save: (name, value) => {
      try { if (value === undefined) localStorage.removeItem(key(name)); else localStorage.setItem(key(name), JSON.stringify(value)); return true; } catch (e) { return !isFull(e); }
    },
  };
}

// How the stage finds pictures, sounds and videos for a project: by name in the project's uploads and the built-ins.
// `soundBase` is where built-in sound files are served (core/assets.js).
export const projectMedia = (getProject, { soundBase } = {}) => ({
  picture: (name) => imageData(getProject(), name),
  sound: (name) => soundInfo(getProject(), name, soundBase),
  video: (link) => videoSource(link, { allowYoutube: !!getProject().allowYoutube }),
  embed: (page) => embedSource(getProject(), page, { allowAnyLink: !!getProject().allowAnyEmbed }),
  pdf: (file) => pdfSource(getProject(), file),
  camera: () => !!getProject().allowCamera,
  mic: () => !!getProject().allowMic,
  screens: () => getProject().screens.map((s) => s.name),
});

// Point the stage at these lookups ({ picture, sound, video, camera }; any left out are kept).
export function useMedia(m) {
  if (m.picture) pictures.lookup = m.picture;
  if (m.sound) mediaLookups.sound = m.sound;
  if (m.video) mediaLookups.video = m.video;
  if (m.embed) mediaLookups.embed = m.embed;
  if (m.pdf) mediaLookups.pdf = m.pdf;
  if (m.keepPdf) mediaLookups.keepPdf = m.keepPdf;
  if (m.keepPicture) mediaLookups.keepPicture = m.keepPicture;
  if (m.camera) mediaLookups.camera = m.camera;
  if (m.mic) mediaLookups.mic = m.mic;
  if (m.screens) mediaLookups.screens = m.screens;
}

import { messageFacts, pageId, readPageMessage } from "./core/web-page.js";

// A picture made while the app runs, kept only as long as the page is open -> its reference
function keepHere(data) {
  const { type, bytes } = data instanceof Blob ? {} : dataUrlToBytes(data), blob = data instanceof Blob ? data : new Blob([bytes], { type }), ref = newRef(refTaken);
  setMediaUrl(ref, URL.createObjectURL(blob), blob.type);
  return ref;
}
// One that's too big to send, or a kind Supabase isn't set up for
async function smallerPicture(blob) {
  const url = URL.createObjectURL(blob);
  try { const c = await drawnTo(url, 1800); return await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.82); }); } finally { URL.revokeObjectURL(url); }
}

export class Player {
  // options: store (an object, or a function giving one at each start), media ({ picture, sound, video, camera }; leave
  // out to keep the lookups already set), keepMedia(dataUrl) -> what a made picture is kept as (default: the data: URL
  // itself; the editor keeps files in the media store and gives a reference), and hooks: onDraw(rt), onEventRan(id),
  // onCondFalse(id, index) and onUnheard(occ) (why something didn't happen: runtime.js),
  // onScreen(screen, project), onStop(), openLink(link). examples: tables that read a Google Sheet show their example rows.
  // signIn: may people sign in to the app's Supabase project here (online-loader.js canSignIn)? checkRules: core/supabase.js's rulesProblem, to say if they've changed. Only App Builder passes it
  constructor(host, { store = null, media = null, trainerBase = null, keepMedia = (d) => (d instanceof Blob ? URL.createObjectURL(d) : d), onDraw, onEventRan, onCondFalse, onUnheard, onScreen, onStop, openLink, examples = false, signIn, checkRules = false, google = null, history = null } = {}) {
    this.examples = examples;
    this.pretend = false; // with the example rows, is the maker looking at the app as an organiser?
    this.google = google; // drive/google-picker.js, for Import form answers: only where people can sign in to Google
    if (media) useMedia(media);
    this.keepMedia = keepMedia;
    this.stage = new Stage(host, {
      on: {
        click: (id) => this.rt?.click(id),
        refresh: (table) => this.#refresh(table),
        itemClick: (id, index) => this.rt?.itemClick(id, index),
        reorder: (id, from, to) => this.rt?.reorder(id, from, to),
        gridClick: (id, row, col) => this.rt?.gridClick(id, row, col),
        // a finished recording arrives as a file: keep it, and pass on its reference
        input: (id, v) => this.rt?.userChange(id, v?.blob instanceof Blob ? { ref: this.keepMedia(v.blob), length: v.length } : v),
        press: (id) => this.rt?.press(id),
        release: (id) => this.rt?.release(id),
        closePanel: (id) => this.rt?.closePanel(id),
        submit: (id) => this.rt?.submit(id),
        pointer: (x, y) => this.rt?.pointAt(x, y),
        // dragging (ui/stage-drag.js says when, runtime.js says what it does)
        pickUp: (id, at) => !!this.rt?.pickUp(id, at),
        dragTo: (id, at) => this.rt?.dragTo(id, at),
        letGo: (id, landing) => this.rt?.letGo(id, landing),
        cancelDrag: (id) => this.rt?.cancelDrag(id),
        dropOnto: (id, onto, seen) => this.rt?.dropOnto(id, onto, seen),
        dropTargets: (id) => (this.rt?.dropTargets(id) || []).map((i) => i.id),
        dropsAnywhere: (id) => !!this.rt?.dropsAnywhere(id),
        key: (name, down) => this.rt?.key(name, down),
        keysReset: () => this.rt?.releaseKeys(),
        embed: (id, name, value) => this.rt?.embedMessage(id, name, value),
        media: (id, type) => { if (type === 'ended') this.rt?.mediaEnded(id); else this.rt?.mediaState(id, type === 'play'); },
      },
    });
    // shown under the app when its events use the keyboard, until the app has focus
    this.hint = h('p', { class: 'kb-hint', hidden: true }, 'This app uses the keyboard: click it first, then press keys.');
    // credits for sounds that play without a player (their ▶ and credit aren't on the screen), as the open licences ask
    this.credits = h('p', { class: 'app-credits', hidden: true });
    this.toastEl = h('div', { class: 'ab-toast', role: 'status', 'aria-live': 'polite', hidden: true });
    this.dlgEl = h('div', { class: 'ab-dlg-wrap', hidden: true });
    this.toastTimer = null;
    this.toastEl.addEventListener('pointermove', (e) => { this.onUndo = e.pointerType === 'mouse'; }); // not :hover, which stays on after a tap
    this.toastEl.addEventListener('pointerleave', () => { this.onUndo = false; });
    // Ctrl or Cmd and Z, while Undo is offered and nobody is typing
    host.addEventListener('keydown', (e) => {
      if (!this.undoShows || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || e.target.matches('input, textarea')) return;
      e.preventDefault(); e.stopPropagation(); this.rt?.undoRemoving();
    });
    this.accountEl = h('div', { hidden: true }); // who's signed in, for an app whose rows are in Supabase
    this.notSaved = new Set(); // remembered names whose latest value didn't fit in this browser
    this.fullEl = h('div', { class: 'ab-full', role: 'alert', hidden: true, 'data-ab': 'not-saved' });
    host.append(this.accountEl, this.hint, this.credits, this.toastEl, this.fullEl, this.dlgEl);
    this.signInEl = null;
    this.store = store;
    this.history = history; // the editor's record of what the app does (edu/history.js)
    this.on = { onDraw, onEventRan, onCondFalse, onUnheard, onScreen, onStop };
    this.openLink = openLink || ((link) => {
      try {
        if (/^https?:/i.test(link)) { window.open(link, '_blank', 'noopener'); return; }
        // An email, call or text message. A link that's clicked leaves no blank tab behind, and "_blank" keeps the app
        // open when someone's email is a website
        // (Safari, and every browser on an iPhone or iPad, would leave a blank tab, and never opens email as a website)
        h('a', { href: link, target: navigator.vendor === 'Apple Computer, Inc.' ? '_self' : '_blank', rel: 'noopener' }).click();
        this.#showToast({ 'mailto:': 'Opening your email app', 'tel:': 'Opening your phone app', 'sms:': 'Opening your messages app' }[new URL(link).protocol]);
      } catch { /* blocked */ }
    });
    this.online = new OnlineData({ store, examples, signIn, checkRules, onState: () => { this.dirty = true; }, onSignedOut: () => this.#signedOut() }); // rows from a Google Sheet or Supabase
    // changes to someone's own rows that haven't been sent yet: send them, and ask before the page closes
    addEventListener('pagehide', () => this.online.save());
    addEventListener('online', () => this.online.save());
    addEventListener('beforeunload', (e) => { if (this.online.unsaved) { this.online.save(); e.preventDefault(); } else if (this.notSaved.size) e.preventDefault(); });
    this.speech = new Speech(this);
    this.rt = null;
    this.dirty = false;
    this.raf = 0;
    // Pictures in someone's rows arrive after the rows do. Whatever is showing one swaps it in place
    Account.pictures = { shrink: smallerPicture, onArrive: (ref, url) => { for (const img of document.querySelectorAll('img')) if (img.src.endsWith('#' + ref)) img.src = url; this.dirty = true; } };
    this.synth = createSynthEngine();
    this.midi = null;
    this.modelEngine = createModelEngine({
      resolvePicture: async (v) => { await this.#pictures([v]); return pictures.lookup(v) || v; },
      onResult: (res) => this.rt?.modelResult(res),
      onError: (msg) => { if (this.rt) { this.rt.errors.push({ eventId: null, message: msg, count: 1 }); this.dirty = true; } },
      trainerBase,
    });
  }

  start(project, screenId) {
    this.stop();
    this.webPageMessages = messageFacts(project).messages;
    this.webPageId = this.webPageMessages ? pageId(project) : null;
    this.stage.clear();
    const first = project.screens.find((s) => s.id === screenId) || project.screens[0];
    this.stage.setPhones(rearranges(project, first));
    this.stage.setSize(playSize(project, first, sizeOf(project, first)));
    this.stage.setTheme(project.theme);
    this.last = [project, screenId];
    const account = this.online.accountFor(project);
    if (account && !account.session) { this.#askToSignIn(project, account, screenId); return; } // nothing runs until then
    const asks = asksOrganiser(project);
    if (account && asks && account.organiser === undefined) { this.#askOrganiser(account); return; } // so Screen starts knows
    if (account) this.#showAccount(account);
    else if (asks && !this.examples) this.#showSides();
    // A picture for a row in Supabase isn't left behind in this browser, unless a remembered table here holds pictures too
    const lasts = !account || !ownTables(project).some((v) => v.source.photos) || project.variables.some((v) => v.remember && v.table?.fields.some((f) => f.type === 'picture'));
    const keep = this.keepMade = (d) => (lasts ? this.keepMedia(d) : keepHere(d));
    const rt = new Runtime(structuredClone(this.online.prepare(project)), {
      store: this.#watched(this.storeFor(project)),
      hooks: {
        onChange: () => { this.dirty = true; },
        onError: () => { this.dirty = true; },
        onEventRan: (id) => this.on.onEventRan?.(id),
        onCondFalse: (id, i, c, occ) => this.on.onCondFalse?.(id, i, c, occ),
        onUnheard: (occ) => this.on.onUnheard?.(occ),
        onScreen: (scr) => { this.stage.setPhones(rearranges(rt.project, scr)); this.stage.setSize(playSize(rt.project, scr, sizeOf(rt.project, scr))); this.stage.host.scrollTop = 0; /* or a tall screen opens where the last tall one was left */ this.on.onScreen?.(scr, rt.project); },
        openLink: (link) => this.openLink(link),
        refreshTable: (table) => this.online.refresh(table, { byEvent: true }),
        canChange: (table) => this.online.canChange(table),
        tableChanged: (table) => this.online.changed(table),
        openForm: (form) => this.#openForm(form),
        snapshot: (id) => { const d = this.stage.snapshot(id); return d ? keep(d) : null; },
        keepPicture: (dataUrl) => keep(dataUrl), // Choose a photo
        sendToEmbed: (id, name, value) => this.webPageId && id === this.webPageId ? this.toPage?.(name, value) : this.stage.sendToEmbed(id, name, value),
        synth: (cmd, data) => this.synth.handle(cmd, data),
        classify: (model, picture) => this.modelEngine.classify(model, picture),
        toast: (msg) => this.#showToast(msg),
        offerUndo: (words) => this.#offerUndo(words),
        dialog: (req) => this.#showDialog(req),
        download: (file) => (file.hasFiles ? this.#downloadWithFiles(file) : this.#download(file)),
        pickBackup: () => this.#pickBackup(),
        print: (html) => this.#printHtml(html),
        qrShape,
        mapTile,
        pictureUrl: (v) => pictures.lookup(v) || v,
        copyPrompt: (prompt) => sayCopied(this, prompt),
        pasteAnswer: (ask) => chooseAnswer(this, ask),
        pickPictures: () => choosePictures(this),
        savePictures: async (batch) => { await this.#pictures(batch.files.map((f) => f.src)); savePictures(this, batch); },
        pickCsv: (ask) => openCsv(this, ask),
        formAnswers: (ask) => getFormAnswers(this, ask),
        pickText: (id) => openText(this, id),
        runCode: (ask) => (ask.box ? this.code.check(ask) : this.code.run(ask)).then((r) => {
          if (this.rt !== rt || r.stopped) return;
          if (!ask.box) rt.codeDone(ask.name, r); else rt.boxDone(ask.box, ask.checks, ask.lang === 'python' ? boxInPlainWords(r, ask.code) : r);
        }),
        webData: (ask) => this.#webData(ask),
        locate: () => findDevice(this),
        say: (what) => this.speech.say(what),
        stopSpeech: () => this.speech.quiet(),
        pauseSpeech: () => this.speech.pause(),
        resumeSpeech: () => this.speech.resume(),
        listen: (what) => this.speech.listen(what),
      },
    });
    if (asks) rt.user.organiser = account ? !!account.organiser : this.pretend;
    this.history?.watch(rt);
    this.rt = rt;
    const boxes = project.screens.flatMap((s) => s.objects).filter((o) => o.kind === 'codebox').flatMap((o) => o.instances);
    if (codesOf(project).length || boxes.length) { // code parts run beside the app, sealed off from it
      this.code ??= new CodeRunner({ base: partFiles.base });
      if (codesOf(project).some((c) => c.lang === 'python') || boxes.some((i) => (i.language || 'python') === 'python')) this.code.warm().catch(() => {}); // it says so if it's used
    }
    if (listensToMidi(project)) this.midi = connectMidi((ev) => this.rt?.midiEvent(ev));
    this.#credits(project);
    rt.start(screenId);
    this.online.begin(rt, project);
    this.draw();
    let last = performance.now();
    const loop = (now = performance.now()) => {
      if (this.rt !== rt) return;
      if (rt.hasTimers) rt.advance(Math.min(now - last, 250)); // capped, so a hidden tab doesn't fire a burst
      last = now;
      if (rt.needsTick) rt.tick();
      if (this.dirty) { this.dirty = false; this.draw(); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  #credits(project) {
    const seen = new Set(), lines = [];
    if (usesInstruments(project)) lines.push('GeneralUser GS by S. Christian Collins · SpessaSynth by Spessasus');
    for (const sc of project.screens || []) for (const o of sc.objects || []) {
      if (o.kind !== 'sound') continue;
      for (const i of o.instances || []) {
        if (i.player !== false || seen.has(i.sound)) continue;
        seen.add(i.sound);
        const info = mediaLookups.sound(i.sound);
        if (info?.credit) lines.push(`${info.title}: ${info.credit}`);
      }
    }
    this.credits.textContent = lines.length ? '\u266A ' + lines.join(' \u00B7 ') : '';
    this.credits.hidden = !lines.length;
  }

  // Import data: ask the website, then put its rows in the app that asked, unless it has since asked for something else
  async #webData({ table, asked }) {
    const rt = this.rt, mine = {};
    (rt.asking ||= new Map()).set(table, mine);
    const now = () => this.rt === rt && rt.asking.get(table) === mine;
    try {
      const { rows, by } = await getWebData(asked);
      if (!now()) return;
      rt.putRows(table, rows);
      if (!this.credits.textContent.includes(by)) { this.credits.textContent += (this.credits.textContent ? ' \u00B7 ' : '') + by; this.credits.hidden = false; } // as their licences ask
      if (!rows.length) this.#showToast('That website has nothing for that.');
    } catch (e) { if (now()) this.#showToast(e.message); }
  }

  fromPage(name,value) {
    const m = this.webPageMessages;
    const ok = m && readPageMessage({name,value},m.listens,m.choices);
    if (ok) this.rt?.embedMessage(this.webPageId,ok.name,ok.value);
  }
  focus() { if (this.signInEl) return; this.stage.el.focus({ preventScroll: true }); }

  // Waits for pictures that are still in Supabase. Something is about to use them, not only show them
  async #pictures(values) {
    const account = this.last && this.online.accountFor(this.last[0]);
    return account?.session ? account.photos.ensure(values) : 0;
  }
  // Where "Remember between visits" keeps things. When people sign in, each has their own
  storeFor(project) {
    const store = typeof this.store === 'function' ? this.store() : this.store, user = this.online.accountFor(project)?.session?.user;
    return store && user ? { load: (name) => store.load(`${user}.${name}`), save: (name, value) => store.save(`${user}.${name}`, value) } : store;
  }
  // The same store, saying so when a change doesn't fit. Once something else is saved there may be room, so what didn't fit is tried again
  #watched(store) {
    if (!store) return store;
    const mine = (name) => this.rt?.remembered?.has(name);
    return { load: (name) => store.load(name), save: (name, value) => {
      if (store.save(name, value) === false) { if (mine(name)) { this.notSaved.add(name); this.sayNotSaved(); } return; }
      this.notSaved.delete(name);
      if (this.fullEl.hidden && !this.notSaved.size) return;
      for (const n of this.notSaved) if (store.save(n, this.rt.globals.get(n)) !== false) this.notSaved.delete(n);
      if (!this.notSaved.size && this.fullFor === 'values') { this.fullEl.hidden = true; this.#showToast('There’s room again, and your changes are saved.'); }
    } };
  }
  // Stays until it's saved or closed, and comes back with the next change that doesn't fit. file: a picture or recording that couldn't be kept
  sayNotSaved({ file = false } = {}) {
    if (!file) this.fullFor = 'values'; else if (!this.notSaved.size) this.fullFor = 'file';
    const words = this.fullFor === 'file' ? ['A picture or recording couldn’t be kept in this browser.', ' It will be gone when you close or reload this page.']
      : ['Your latest changes aren’t saved.', ' This browser has no room left for them, so they’ll be lost if you close, reload or restart. Remove pictures or entries you don’t need to make room.'];
    if (!this.fullEl.hidden && this.fullEl.textContent.startsWith(words[0])) return; // already said
    this.fullEl.replaceChildren(h('p', {}, h('strong', {}, words[0]), words[1]), h('button', { type: 'button', class: 'btn', onclick: () => { this.fullEl.hidden = true; this.focus(); } }, 'OK'));
    this.fullEl.hidden = false;
  }
  #askToSignIn(project, account, screenId) {
    this.history?.clear(); // it could show the rows of whoever was signed in
    this.on.onScreen?.(project.screens.find((s) => s.id === screenId) || project.screens[0], project); // the maker still sees its events
    this.signInEl = signInBox({ name: project.name, account, shares: ownTables(project).some(isShared), organiser: organisersSee(ownTables(project)), onDone: () => { this.start(...this.last); this.focus(); } });
    this.stage.el.hidden = this.hint.hidden = this.credits.hidden = true;
    this.stage.el.before(this.signInEl);
  }
  // Before the app starts. Offline, it starts as for anyone else, and Refresh asks again
  async #askOrganiser(account) {
    const wait = this.signInEl = h('p', { class: 'ab-signin', role: 'status', 'data-ab': 'finding-out' }, 'Signing in…');
    this.stage.el.hidden = this.hint.hidden = this.credits.hidden = true;
    this.stage.el.before(wait);
    try { await account.askOrganiser(); } catch (e) { if (!(e instanceof SupabaseProblem)) throw e; if (account.session) account.asked = { user: account.session.user, is: false }; }
    if (this.signInEl === wait) this.start(...this.last);
  }
  // Someone pressed Refresh. They may have been made an organiser since, and "has loaded" should know
  async #refresh(table) {
    const rt = this.rt, project = this.last?.[0], account = project && asksOrganiser(project) && this.online.accountFor(project);
    if (account?.session) try { const is = await account.askOrganiser(); if (this.rt !== rt) return; rt.user.organiser = is; this.dirty = true; } catch (e) { if (!(e instanceof SupabaseProblem)) throw e; }
    return this.online.refresh(table);
  }
  // Nobody has signed in, so these are the example rows, and either side can be looked at
  #showSides() {
    const side = (label, on, id) => h('button', { type: 'button', 'data-ab': id, 'aria-pressed': String(this.pretend === on), onclick: () => { this.pretend = on; this.start(...this.last); this.accountEl.querySelector(`[data-ab="${id}"]`)?.focus(); } }, label);
    this.accountEl.replaceChildren(h('div', { class: 'ab-account', 'data-ab': 'sides', role: 'group', 'aria-label': 'See the app as' }, h('span', {}, 'Example rows. See the app as:'), side('Anyone', false, 'side-anyone'), side('An organiser', true, 'side-organiser')));
    this.accountEl.hidden = false;
  }
  #signedOut() { this.start(...this.last); this.#showToast('Please sign in again.'); }
  #showAccount(account) {
    const close = () => { this.dlgEl.hidden = true; this.dlgEl.replaceChildren(); };
    this.accountEl.replaceChildren(accountLine({ email: account.session.email,
      onSignOut: async () => {
        this.online.save();
        await this.online.stop(); // anything still being sent goes first
        await account.signOut();
        this.start(...this.last); this.signInEl?.querySelector('input').focus();
      },
      onPassword: () => {
        const { form, focus } = passwordForm({ account, onClose: close, onDone: () => { close(); this.#showToast('Your password has been changed.'); } });
        this.dlgEl.replaceChildren(form); this.dlgEl.hidden = false; focus();
      } }));
    this.accountEl.hidden = false;
  }

  stop() {
    this.code?.stop();
    this.online.stop();
    this.signInEl?.remove(); this.signInEl = null; this.stage.el.hidden = false;
    this.accountEl.hidden = true; this.accountEl.replaceChildren();
    for (const m of this.stage.el.querySelectorAll('audio, video')) m.pause();
    this.synth?.stopAll();
    this.speech.stop();
    this.midi?.stop(); this.midi = null;
    this.stage.clear(); // also turns a camera off
    closeSensors();
    clearTimeout(this.toastTimer);
    this.undoShows = false;
    this.toastEl.hidden = true;
    this.notSaved.clear(); this.fullEl.hidden = true;
    this.dlgEl.hidden = true;
    this.dlgEl.replaceChildren();
    cancelAnimationFrame(this.raf);
    this.rt = null;
    this.stage.setPick(null);
    this.on.onStop?.();
  }

  draw() {
    const rt = this.rt;
    if (!rt) return;
    rt.lookAgain();
    this.hint.hidden = !usesKeys(rt.events) && !objectsUseKeys(rt.screen.objects);
    this.stage.setArrows(rt.screenArrows());
    const shown = rt.allInstances.filter((i) => i.id !== this.webPageId);
    if (rt.drops) shown.sort((a, b) => (a.dropped || 0) - (b.dropped || 0)); // what was dropped last goes last
    const optional = rt.optionalBoxes();
    this.stage.sync(shown.map((i) => ({ id: i.id, name: i.object, kind: i.kind, ...(i.top ? { card: i.card.key } : {}), drag: rt.dragMode(i), needed: !!rt.neededNow(i), asks: !!rt.working(i, 'mustBeFilledIn'), blanks: rt.working(i, 'hasBlanks'), optional: optional.has(i.id), problem: i.problem || '', keys: !!rt.working(i, 'movesWithKeys'), reorders: rt.canReorder(i), ...(rt.ruleOf(i, 'oneChosen') ? { option: true, chosen: rt.behaviourValue(i, 'oneChosen', 'chosen') } : {}), ...(rt.ruleOf(i, 'flips') ? { flipped: rt.behaviourValue(i, 'flips', 'flipped'), taps: rt.turnsOnTap(i) } : {}),
      props: i.kind === 'list' ? { ...i.props, items: rt.viewItems(i), selected: i.selected ?? null }
        : i.kind === 'grid' ? { ...i.props, items: rt.gridRows(i), hasLiveRows: i.gridRows !== undefined, selected: i.selected ?? null }
        : (i.kind === 'dropdown' || i.kind === 'ticklist') && (i.props.source || i.props.filters) ? { ...i.props, items: i.props.source ? rt.globals.get(i.props.source) : rt.filterChoicesOf(i), fields: i.props.source ? tableColumns(rt.project, i.props) : [], ...(i.props.filters && i.kind === 'dropdown' ? { _filterAll: true } : {}) }
        : i.kind === 'table' || i.kind === 'repeater' || i.kind === 'gallery' || i.kind === 'map' || i.kind === 'calendar' || i.kind === 'chart' || i.kind === 'pdf' ? { ...i.props, ...(i.kind === 'map' ? { here: rt.location } : {}), items: rt.viewItems(i), fields: tableColumns(rt.project, i.props), selected: (i.kind === 'pdf' ? rt.markShown(i) : i.selected) ?? null, ...(i.kind === 'pdf' ? { fieldTypes: Object.fromEntries((rt.tables.get(i.props.source) || []).map((f) => [f.name, f.type || 'text'])) } : {}), ...(i.kind === 'repeater' ? { designed: rt.cardsShown(i) } : {}),
          ...this.#online(i.props.source),
          ...(i.kind === 'table' && (doesMore(i.props) || i.props.where || rt.listExtras(i).hasFilters) ? rt.listExtras(i) : {}),
          ...(i.kind === 'repeater' ? rt.listExtras(i) : {}),
          pictureFields: (rt.tables.get(i.props.source) || []).filter((f) => f.type === 'picture').map((f) => f.name) }
          : i.kind === 'menu' ? { ...i.props, links: menuLinks(rt.project, i.props, rt.screen.id) }
          : rt.ruleOf(i, 'flips') && !rt.isCard(i) ? { ...i.props, text: rt.sideShown(i) } : i.props })));
    if (rt.formFocus) { this.stage.goTo(rt.formFocus); rt.formFocus = null; } // the first box to fix
    this.stage.el.style.background = rt.background || ''; // Set screen background (as designed until an event sets it)
    this.on.onDraw?.(rt);
    this.afterDraw?.(rt);
  }

  // Under a Table, Cards or Chart that shows a Google Sheet's rows: how fresh they are, and Refresh or Try again
  #online(source) { const online = this.online.view(source); return online ? { online } : null; }

  // "Open the form for Fixtures". A prototype's answers go straight into the app, unchecked: say so first, every time.
  #openForm({ url, prototype }) {
    if (!prototype) { this.openLink(url); return; }
    const close = () => { this.dlgEl.hidden = true; this.dlgEl.replaceChildren(); };
    const form = h('form', { class: 'ab-dlg', role: 'alertdialog', 'aria-label': 'Before you open the form', onsubmit: (e) => { e.preventDefault(); close(); this.openLink(url); } },
      h('p', { class: 'ab-dlg-msg' }, h('strong', {}, 'Made-up answers only. They’re public.')),
      h('p', { class: 'ab-dlg-msg' }, PROTOTYPE_NOTE),
      h('div', { class: 'ab-dlg-btns' },
        h('button', { type: 'button', class: 'btn', 'data-ab': 'form-cancel', onclick: close }, 'Cancel'),
        h('button', { type: 'submit', class: 'btn primary', 'data-ab': 'form-open' }, 'Open the form')));
    this.dlgEl.replaceChildren(form);
    this.dlgEl.hidden = false;
    form.querySelector('.primary').focus();
  }

  #showToast(msg) {
    if (this.undoShows) { this.toastEl.firstChild.textContent = msg; return; } // Undo stays for its whole time, beside what's said now
    clearTimeout(this.toastTimer);
    this.toastEl.textContent = msg;
    this.toastEl.hidden = false;
    this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; }, 3200);
  }
  // Undo after removing: 8 seconds, and longer while someone is on it, by mouse or by keyboard
  #offerUndo(words) {
    clearTimeout(this.toastTimer);
    const had = this.toastEl.contains(document.activeElement);
    this.undoShows = words !== null; this.onUndo = false;
    if (!this.undoShows) { this.toastEl.hidden = true; this.toastEl.replaceChildren(); if (had) this.focus(); return; }
    this.toastEl.replaceChildren(h('span', {}, words), h('button', { type: 'button', class: 'ab-undo', onclick: () => this.rt?.undoRemoving() }, 'Undo'));
    this.toastEl.hidden = false;
    const wait = () => { clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => (this.onUndo || this.toastEl.contains(document.activeElement) ? wait() : this.rt?.dropUndo()), 8000); };
    wait();
  }

  #showDialog({ kind, tag, message }) {
    const close = () => { this.dlgEl.hidden = true; this.dlgEl.replaceChildren(); };
    const inp = kind === 'input' ? h('input', { class: 'ctl ab-dlg-input', type: 'text', autocomplete: 'off' }) : null;
    const ok = () => { const v = inp ? inp.value : ''; close(); this.rt?.confirmDialog(tag, v); };
    const form = h('form', { class: 'ab-dlg', onsubmit: (e) => { e.preventDefault(); ok(); } },
      h('p', { class: 'ab-dlg-msg' }, message),
      inp,
      h('div', { class: 'ab-dlg-btns' },
        h('button', { type: 'button', class: 'btn', onclick: close }, 'Cancel'),
        h('button', { type: 'submit', class: 'btn primary' }, 'OK')));
    this.dlgEl.replaceChildren(form);
    this.dlgEl.hidden = false;
    (inp || form.querySelector('.primary'))?.focus();
  }

  download(file) { this.#download(file); }
  toast(words) { this.#showToast(words); }
  quietToast() { if (!this.undoShows) this.toastEl.hidden = true; }
  // a window over the app. Gives a function that closes it
  dialog(node) {
    this.dlgEl.replaceChildren(node); this.dlgEl.hidden = false;
    return () => { if (this.dlgEl.firstChild === node) { this.dlgEl.hidden = true; this.dlgEl.replaceChildren(); } };
  }
  // A backup of an app that keeps pictures or recordings: the files go in it too
  async #downloadWithFiles({ content, ...file }) {
    const rt = this.rt, { parts, missing } = await withFiles(content);
    if (rt !== this.rt) return;
    this.#download({ ...file, parts });
    if (missing) this.#showToast(`${missing === 1 ? 'One picture or recording isn’t' : `${missing} pictures or recordings aren’t`} on this device, so the backup doesn’t have ${missing === 1 ? 'it' : 'them'}.`);
  }
  #download({ filename, mime, content, bytes, parts }) {
    try {
      const blob = new Blob(parts ?? [bytes ?? content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { /* download blocked */ }
  }

  #pickBackup() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f || !this.rt) return;
      const text = await f.text();
      const close = () => { this.dlgEl.hidden = true; this.dlgEl.replaceChildren(); };
      const form = h('form', { class: 'ab-dlg', onsubmit: async (e) => {
        e.preventDefault(); close();
        const rt = this.rt, got = await takeFiles(text);
        if (!rt || rt !== this.rt) return; // the app was stopped or started again
        const res = rt.restoreBackup(got.text);
        if (res?.ok) this.#showToast(`Backup restored (${res.count} item${res.count === 1 ? '' : 's'}).${got.missing ? ` ${got.missing === 1 ? 'One picture or recording isn’t' : `${got.missing} pictures or recordings aren’t`} in it.` : ''}`);
      } },
        h('p', { class: 'ab-dlg-msg' }, `Restore backup "${f.name}"? This replaces the app's current saved tables and variables.`),
        h('div', { class: 'ab-dlg-btns' },
          h('button', { type: 'button', class: 'btn', onclick: close }, 'Cancel'),
          h('button', { type: 'submit', class: 'btn primary' }, 'Restore')));
      this.dlgEl.replaceChildren(form);
      this.dlgEl.hidden = false;
      form.querySelector('.primary')?.focus();
    };
    inp.click();
  }

  async #printHtml(html) {
    try {
      const w = window.open('', '_blank');
      if (!w) { this.#showToast('Allow pop-ups to print this.'); return; }
      const coming = /data:image\/svg\+xml,[^"]*#(media:[0-9a-f]{8})/g, refs = [...html.matchAll(coming)].map((m) => m[1]);
      if (refs.length) { w.document.write('Getting the pictures…'); await this.#pictures(refs); html = html.replace(coming, (_, ref) => mediaUrl(ref)); }
      w.document.open(); w.document.write(html); w.document.close();
      const print = () => { w.focus(); w.print(); }, waiting = [...w.document.images].filter((i) => !i.complete);
      if (!waiting.length) { print(); return; }
      // a logo has to arrive before it can be printed, but one that never does shouldn't stop the rest
      Promise.race([Promise.all(waiting.map((i) => new Promise((done) => { i.onload = i.onerror = done; }))), new Promise((done) => setTimeout(done, 5000))]).then(print);
    } catch { this.#showToast('Could not open print window.'); }
  }
}
