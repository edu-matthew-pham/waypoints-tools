// App shell: top bar, tabs, undo history, save/open, and wiring between the views.
// The real work lives in core/ (model + interpreter), ui/ (stage, event-sheet) and views/.
import { settleComputed } from '../../event-core/computed.js';
import './ui/event-sheet.js';
import { h } from './ui/dom.js';
import { History } from './history.js';
import { S, screen, hooks, SUPABASE } from './state.js';
import { renderSide } from './panels/side.js';
import { initDesign } from './views/design.js';
import { tableFormNote } from './ui/table-form.js';
import { viewSwitch } from './ui/screen-text.js';
import { initEvents } from './views/events.js';
import { initRun } from './views/run.js';
import { createLiveApp } from './views/live-app.js';
import { initMap } from './views/map.js';
import { initTests } from './views/tests.js';
import { initHowto } from './views/howto.js';
import { checkProject, newProject, findInstance, DEVICES } from './core/project.js';
import { EXTENSION_LIST, enabledExtensions } from './core/extensions.js';
import { LEVELS, resolve, fromParams } from './edu/features.js';
import { embed } from './embed.js';
import { checkInContext } from './edu/checkin.js';
import { checkInLink } from '../../progress/link.js';
import { parseSource, loadStarter, loadRef, solutionRef, tutorialUrl, TUTORIAL_LIST, tutorialSections } from './edu/tutorial.js';
import { reporter, suggester } from '../../shared/report/window.js';
import { VERSION } from './version.js';
import { startTutorial } from './ui/tutorial-panel.js';
import { sheetText } from './core/sheet-text.js';
import { checkText } from './edu/behaviour-tests.js'; // sheet text + the student's own tests, for lesson checks (2.8.1)
import { readEventText } from './core/event-text-read.js';
import { addBuiltinSounds, sources } from './core/assets.js';
import { projectMedia, useMedia, Player, localStore } from './player.js';
// Where media comes from, set here rather than in core: built-in sound files beside App Builder, plus more listed in
// extra.json (e.g. FreePD tracks; none is fine). Video links: core/assets.js videoSource (Commons; YouTube opt-in).
const MEDIA_SOURCES = { soundBase: 'sounds/', extraSounds: 'sounds/extra.json' };
sources.soundBase = MEDIA_SOURCES.soundBase;
useMedia({ ...projectMedia(() => S.project), keepPdf: mediaStore.keepPdf, keepPicture: (data) => mediaStore.keepNow(data) });
fetch(MEDIA_SOURCES.extraSounds, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).then((list) => { addBuiltinSounds(list); hooks.refresh?.(); }).catch(() => {});
import { SAMPLES, sampleById } from './samples.js';
import { TEMPLATE_TIERS, TEMPLATES, templateById, loadTemplate } from './templates.js';
import * as mediaStore from './media-store.js';
import { buildSave, readProjectFile, savesAsZip, saveName } from './project-file.js';
import { isTicket } from '../../shared/app-handoff.js';
import { modal } from './ui/sheet-dialogs.js';
import { openMenu } from './ui/menu.js';
import { menuButton, item as menuItem, linkItem as menuLink } from './ui/top-menu.js';
import { encodeApp, decodeApp, canShareByLink } from './core/share-link.js';
import { withoutAddresses } from './core/online-source.js';
import { startPlay } from './play-page.js';
import { openAiCreateDialog } from './ui/ai-create-dialog.js';
import { openShareDialog } from './ui/share-dialog.js';
import { newAppId, appIdOf, setAppId, recordsBase, withAppId } from './records.js';
import { storeKeyFor, readProgress, writeProgress, fitsInLink, encodeCarry, decodeCarry, tutorialLinkPart } from './carry.js';
import qrcode from 'qrcode-generator';
import { DRIVE, configured } from './drive/config.js';
import { createOneDrive } from './drive/onedrive.js';
import { createGoogleDrive } from './drive/gdrive.js';
import { driveDialog } from './ui/drive-dialog.js';
import { createAutosave, createNudge, ago as savedAgo } from './autosave.js';
import { createAgentApi } from './agent-api.js';
import { createSiteReturn } from './site-return.js';

// ?sample=water opens that lesson project. Each lesson link keeps its own saved work, so a student who
// comes back (or refreshes) carries on where they were; "Start again" reloads the original.
const QS = new URLSearchParams(location.search);
const lessonId = QS.get('sample');
const templateId = QS.get('template');
// The For teachers page: beside App Builder on tools.learningwaypoints.com, else (a copy inside the tutorials site) there.
const TEACHERS_HREF = /\/app-builder\/(index\.html)?$/.test(location.pathname) ? 'teachers.html' : 'https://tools.learningwaypoints.com/app-builder/teachers.html';
// ?store=<key>: a page that embeds App Builder (one per lesson step) keeps each copy's work apart.
const storeId = QS.get('store') || QS.get('id'); // ?id= is a Waypoints lesson step
// ?lesson=code/apps/practice-tracker (or ?tutorial=<url>): a guided tutorial read from that lesson (edu/tutorial.js).
// Off without one of these, so nothing changes for normal use or in the lessons' own clips.
const tutorialLink = tutorialUrl(QS, location.href);
const STORE_KEY = storeKeyFor(location.search, location.href); // ?store=, then a tutorial, then ?sample=, else the playground
const reportProblem = reporter({ tool: 'App Builder', version: VERSION, attribute: 'data-ab', lesson: () => tutorial?.reportLesson(),
  share: async () => canShareByLink(S.project) && 'https://tools.learningwaypoints.com/app-builder/#open=' + await encodeApp(withoutAddresses(S.project)) }); // never a Google Sheet's address
const suggestIdea = suggester({ tool: 'App Builder', version: VERSION }); // not offered in a locked lesson
let tutorial = null; // the step card, once loaded
const store = (fn) => { try { return fn(localStorage); } catch { return null; } };
let history;

// ?level=1&allow=onClicked,addTo&lock=1  (teachers link students into a lesson with exactly the blocks it needs)
const params = fromParams(location.search);
S.locked = params.locked;
const GUIDED_KEY = 'appbuilder.guided';
S.guided = store((ls) => ls.getItem(GUIDED_KEY)) !== 'quick';
function applyParams(p) {
  if (params.level || params.allow) {
    p.features = { ...(p.features || { level: 4 }) };
    if (params.level) p.features.level = params.level;
    if (params.allow) p.features.allow = params.allow;
  }
}

// ---------------- notices ----------------
let toastTimer = 0;
function notify(msg) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 5000);
}
mediaStore.setNotify(notify);

// Before a project is shown: move uploads still inside it into the media store, and load the files it and its
// remembered values use, so pictures and sounds show instantly. Changes p.
async function prepareMedia(p) {
  await mediaStore.moveUploads(p);
  const missing = await mediaStore.load(p) + await mediaStore.load(remembered(p));
  if (missing) notify(`${missing === 1 ? 'A picture or recording' : missing + ' pictures or recordings'} in this project ${missing === 1 ? 'isn\u2019t' : 'aren\u2019t'} in this browser (made on another computer, or the site\u2019s data was cleared). Open a saved file of the project to bring ${missing === 1 ? 'it' : 'them'} back.`);
}
// what "Remember between visits" kept for this app (lists and tables can hold media references)
function remembered(p) {
  const out = [], base = recordsBase(STORE_KEY, p);
  store((ls) => { for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k?.startsWith(base + '.remember.')) out.push(ls.getItem(k)); } });
  return out.map((t) => { try { return JSON.parse(t); } catch { return null; } });
}

// ---------------- project state ----------------
function setProject(p, { resetHistory = true } = {}) {
  S.project = checkProject(p);
  S.storeKey = recordsBase(STORE_KEY, S.project);
  S.rf = resolve(S.project.features, S.project.extensions || []);
  if (!S.project.screens.some((s) => s.id === S.screenId)) S.screenId = S.project.screens[0].id;
  if (S.selId && S.selId !== SUPABASE && !findInstance(screen(), S.selId)) S.selId = null;
  if (resetHistory) history = new History(JSON.stringify(S.project));
}
function commit(source) {
  settleComputed(S.project); // what kind each computed value gives may have changed with it
  if (history.push(JSON.stringify(S.project))) { store((ls) => ls.setItem(STORE_KEY, history.current)); edited(); tutorial?.committed(); }
  refresh(source);
  reportChange();
}
// after every change: the page embedding App Builder (embed.js) and the tutorial's ticks
function reportChange() { embed.report(S.project); tutorial?.changed(); }
function undo(d) {
  if (!history) return; // still starting
  const json = history.step(d);
  if (json == null) return;
  setProject(JSON.parse(json), { resetHistory: false });
  store((ls) => ls.setItem(STORE_KEY, json));
  edited();
  tutorial?.undone(d);
  refresh();
  reportChange();
}
function select(id) { S.selId = id; design.select(); renderSide(els.side); }

// ---------------- skeleton ----------------
const els = {};
const app = document.getElementById('app');
els.top = h('header', { class: 'top' });
els.side = h('aside', { class: 'side' });
els.tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Views' });
els.above = h('div', { class: 'above-design', hidden: true }); // over whichever way the screen is being edited
els.design = h('section', { class: 'view view-design' });
els.events = h('section', { class: 'view view-events' });
els.run = h('section', { class: 'view view-run' });
els.map = h('section', { class: 'view view-map' });
els.tests = h('section', { class: 'view view-tests' });
els.howto = h('section', { class: 'view view-howto' });
app.append(els.top, els.side, h('main', { class: 'main' }, els.tabs, els.above, els.design, els.events, els.run, els.map, els.tests, els.howto));

const design = initDesign(els.design);
const live = createLiveApp(); // one running app, in Events or in Run
const events = initEvents(els.events, live);
const run = initRun(els.run, live);
const map = initMap(els.map);
const tests = initTests(els.tests);
const howto = initHowto(els.howto);
const tabViews = { design: null, events, run, map, tests, howto };
// A new app from the AI window. Starter screens made from a plan open on the Map, which has the button for the next step
const madeApp = async (p, opts, { fromPlan, piece } = {}, said = 'Made a new app from text. The app you had is in File › Recent.') => {
  await loadProject(p, opts);
  if (fromPlan || piece) setTab('map');
  notify(piece ? `“${piece}” is in. Press Run to try it.` : fromPlan ? 'Your screens are ready to try. The app you had is in File › Recent.' : said);
};
Object.assign(hooks, { commit, refresh, select, notify, setTab, madeApp, guided: () => !!tutorial, openSupabase: () => { S.selId = SUPABASE; S.designView = 'design'; setTab('design'); refresh(); els.design.querySelector('.supa-title')?.scrollIntoView({ block: 'nearest' }); }, load: (p, opts) => loadProject(p, opts) });

// ---------------- top bar & tabs ----------------
function renderTop() {
  paintStatus();
  const f = S.project.features;
  const level = S.locked ? h('span', { class: 'tag lvl', title: 'Set by your teacher' }, S.rf.custom ? 'Lesson' : S.rf.name)
    : (() => {
      const l = h('select', { class: 'ctl', 'data-ab': 'level', 'aria-label': 'Level', title: 'How many blocks to show. Nothing you built is ever removed.' },
        S.rf.custom ? h('option', { value: 'custom', selected: true }, 'Level: Custom') : null,
        Object.entries(LEVELS).map(([n, d]) => h('option', { value: n, selected: !S.rf.custom && f.level === Number(n) }, `L${n}: ${d.name}`)));
      l.addEventListener('change', () => { if (l.value === 'custom') return; S.project.features = { level: Number(l.value) }; S.rf = resolve(S.project.features, S.project.extensions || []); commit(); });
      return h('label', { class: 'level-pick' }, h('span', { class: 'level-lbl' }, 'Level: '), l);
    })();
  const hasDrives = Object.keys(drives).length > 0;
  const fileMenu = menuButton('file', 'File', 'New, Open, Save to, Other device, and Recent apps', () => {
    const list = recentApps();
    const anchor = () => document.querySelector("[data-ab='file']");
    return [
      lessonStart
        ? menuItem({ 'data-ab': 'start-again', title: 'Throw away your changes and reload the lesson project', onclick: () => {
          if (confirmTwice('Start again? Your changes to this lesson will be lost.')) loadProject(lessonStart());
        } }, 'Start again')
        : menuItem({ 'data-ab': 'new', title: 'Start a new app', onclick: () => loadProject(newProject(), { records: 'new' }) }, 'New'),
      menuItem({
        'data-ab': 'open', 'data-keys': 'Ctrl + O',
        title: hasDrives ? 'Open a saved app: from this computer, or from your drive' : 'Open a saved app (.json, .zip or .html)',
        onclick: () => (hasDrives ? openMenuAt(anchor()) : openFile()),
      }, 'Open\u2026'),
      (canPick || hasDrives) ? menuItem({
        'data-ab': 'save-as', 'data-keys': 'Ctrl + Shift + S', hidden: !saveTo,
        title: hasDrives ? 'Save to this computer or your drive (Ctrl+Shift+S)' : 'Save as a new file (Ctrl+Shift+S)',
        onclick: () => (hasDrives ? saveMenuAt(anchor()) : saveFile({ as: true })),
      }, hasDrives ? 'Save to\u2026' : 'Save as\u2026') : null,
      menuItem({ 'data-ab': 'continue', title: 'Carry on with this app (and your tutorial step) on another computer or tablet', onclick: continueElsewhere },
        h('span', {}, 'Other device'), h('small', {}, 'Link or QR code to carry on elsewhere')),
      ...(S.locked ? [] : [
        h('h2', {}, 'Recent'),
        ...(list.length ? list.map((it, i) => menuItem({ 'data-ab': 'recent:' + i, onclick: () => {
          keepInRecent(S.project);
          const rest = recentApps().filter((x) => x.json !== it.json);
          store((ls) => ls.setItem(RECENT_KEY, JSON.stringify(rest)));
          loadProject(JSON.parse(it.json), { toRecent: false });
        } }, h('strong', {}, it.name), h('small', {}, ago(it.at))))
          : [h('p', { class: 'hint' }, 'Nothing yet. When you start or open another app, the one you had goes here.')]),
      ]),
      ...(hasDrives ? Object.values(drives).filter((d) => d.signedIn()).map((d) => menuItem({
        onclick: () => { d.signOut(); renderTop(); notify(`Signed out of ${d.name}.`); },
      }, `Sign out of ${d.name}${d.account()?.email ? ' (' + d.account().email + ')' : ''}`)) : []),
    ];
  });
  const optionsMenu = menuButton('options', 'Options', 'Screen size, Extensions, and For teachers', () => {
    const reportItems = reportProblem ? [menuItem({ 'data-ab': 'report-problem', onclick: () => queueMicrotask(reportProblem) }, 'Report a problem')] : [];
    if (reportProblem && document.body.classList.contains('tut-locked')) return reportItems;
    const extCount = enabledExtensions(S.project).length;
    // in a lesson page (locked) too: some lessons have a step that turns one on
    const showExt = S.rf?.level >= 4;
    return [
      h('h2', {}, 'Screen size'),
      ...Object.entries(DEVICES).map(([k, v]) => menuItem({
        role: 'menuitemradio', 'data-ab': 'screen-size:' + k, 'aria-checked': String(S.project.device === k),
        onclick: () => { S.project.device = k; commit(); },
      }, v.label, h('small', {}, `${v.w} \u00d7 ${v.h}`))),
      ...(!S.locked ? [h('div', { class: 'm-sep', role: 'separator' })] : []),
      ...(showExt ? [menuItem({
        'data-ab': 'extensions', title: 'Turn on optional extension packs (Charts, Music, Export) for this app',
        onclick: openExtensions,
      }, h('span', {}, `Extensions${extCount ? ` (${extCount})` : ''}`), h('small', {}, 'Charts, Music, AI model\u2026'))] : []),
      ...(!S.locked ? [menuLink({
        'data-ab': 'teachers', href: TEACHERS_HREF, target: '_blank', rel: 'noopener',
        title: 'For teachers: what App Builder is, example apps to open, and how students learn it',
      }, h('span', {}, 'For teachers'), h('small', {}, 'Examples and how students learn it'))] : []),
      ...reportItems,
      ...(suggestIdea && !S.locked ? [menuItem({ 'data-ab': 'suggest-idea', onclick: () => queueMicrotask(suggestIdea) }, 'Suggest an idea')] : []),
    ];
  }, { atEnd: true });
  const createMenu = S.locked ? '' : menuButton('create', 'Create', 'Templates, Tutorials, Create with text / AI, and How-to', () => [
    menuItem({ 'data-ab': 'templates', title: 'Browse starter templates, from everyday tools to games, music and AI', onclick: openTemplates },
      h('span', {}, 'Templates'), h('small', {}, 'Finished apps to explore or change')),
    menuItem({ 'data-ab': 'tutorials', title: 'Guided tutorials: build an app step by step, with a pointer to what to click', onclick: tutorialList },
      h('span', {}, 'Tutorials'), h('small', {}, 'Build an app step by step')),
    ...(S.rf?.level >= 4 ? [menuItem({
      'data-ab': 'ai-create', title: 'Create or update an app using Event Text or an external AI chat',
      onclick: () => openAiCreateDialog({ project: S.project, mode: 'new', notify, onMake: madeApp }),
    }, h('span', {}, 'Create with text / AI'), h('small', {}, 'Describe an app, then paste the reply'))] : []),
    menuItem({ 'data-ab': 'howto', title: 'Show people how to use your app: a script that plays in it, and written steps', onclick: () => setTab('howto') },
      h('span', {}, 'How-to'), h('small', {}, 'Show people how to use your app')),
  ], { atEnd: true });
  els.top.replaceChildren(
    h('strong', { class: 'brand' }, h('span', { class: 'logo', 'aria-hidden': 'true' }, '⚡'), h('span', { class: 'brand-name' }, 'App Builder')),
    h('input', { class: 'ctl name', 'data-ab': 'project-name', value: S.project.name, 'aria-label': 'Project name', oninput: (e) => { S.project.name = e.target.value; }, onchange: () => commit() }),
    fileMenu,
    h('button', { class: 'btn', 'data-ab': 'save', title: saveTo?.drive ? `Save to ${drives[saveTo.drive].name}: ${saveTo.name} (Ctrl+S)` : saveTo ? `Save to ${saveTo.handle.name} (Ctrl+S)` : hasDrives ? 'Save this app: to this computer or your drive (Ctrl+S)' : 'Save this app as a file (Ctrl+S)', onclick: () => saveFile() }, 'Save'),
    statusEl,
    toSite.showing() ? h('button', { class: 'btn', 'data-ab': 'update-site', disabled: toSite.sending(), title: 'Put this version in your website, in place of the one that’s there. Undo in Site Builder brings the old one back.', onclick: () => toSite.send() }, toSite.sending() ? 'Updating…' : 'Update my site') : '',
    h('button', { class: 'btn', 'data-ab': 'undo', disabled: !history.canUndo, title: 'Undo (Ctrl+Z)', onclick: () => undo(-1) }, 'Undo'),
    h('button', { class: 'btn', 'data-ab': 'redo', disabled: !history.canRedo, title: 'Redo (Ctrl+Shift+Z)', onclick: () => undo(1) }, 'Redo'),
    level,
    h('span', { class: 'gap' }),
    optionsMenu,
    createMenu,
    h('button', { class: 'btn primary', 'data-ab': 'share', title: 'Share a link to your working app', onclick: shareApp }, 'Share'),
  );
}
function openExtensions() {
  const enabled = new Set(enabledExtensions(S.project));
  // Online data and Supabase are never offered in a lesson; an app that already has it still shows it
  const offered = EXTENSION_LIST.filter((ext) => !S.locked || !['online', 'supabase'].includes(ext.id) || enabled.has(ext.id));
  const had = enabled.has('supabase');
  const list = h('div', { class: 'ext-list' });
  const draw = () => {
    list.replaceChildren(...offered.map((ext) => {
      const on = enabled.has(ext.id);
      return h('label', { class: 'ext-card' + (on ? ' on' : ''), 'data-ab': 'ext:' + ext.id },
        h('input', { type: 'checkbox', checked: on, onchange: (e) => {
          if (e.target.checked) enabled.add(ext.id); else enabled.delete(ext.id);
          S.project.extensions = [...enabled];
          if (!S.project.extensions.length) delete S.project.extensions;
          S.rf = resolve(S.project.features, S.project.extensions || []);
          draw();
          commit();
        } }),
        h('div', {}, h('strong', {}, ext.name), h('span', {}, ext.summary), ext.wasNamed ? h('span', { class: 'muted small' }, `Used to be ${ext.wasNamed}.`) : null));
    }));
  };
  draw();
  const ideaBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'ext-idea' }, 'Suggest an idea');
  const body = h('div', {},
    h('p', { class: 'muted small' }, 'Turn on optional packs for this app. They stay off for beginners and only add blocks when switched on.'),
    list,
    h('p', { class: 'muted small' }, 'Planned next: Pattern Trainer (image/pose/sound AI models), Pico sensors.'),
    suggestIdea && !S.locked ? h('p', { class: 'ext-idea' }, 'Can’t find what you need? ', ideaBtn) : null);
  const doneBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'ext-done' }, 'Done');
  const { close } = modal('Extensions', body, doneBtn);
  doneBtn.addEventListener('click', () => { close(); if (!had && enabled.has('supabase')) hooks.openSupabase(); }); // straight to where it's set up
  ideaBtn.addEventListener('click', () => { close(); suggestIdea(); });
}
// no confirm() in some hosts: ask by pressing twice within 4 seconds
let armed = 0;
function confirmTwice(msg) {
  if (Date.now() - armed < 4000) { armed = 0; document.querySelector('.toast')?.remove(); return true; }
  armed = Date.now();
  notify(msg + ' Press again to confirm.');
  return false;
}
// Loading another app (New, a sample, Open, a recent app, Start again) never loses the one you had: it goes into
// Recent (kept in this browser), and Undo straight after brings it back.
const RECENT_KEY = STORE_KEY + '.recent', RECENT_MAX = 5;
function recentApps() {
  try { return JSON.parse(store((ls) => ls.getItem(RECENT_KEY)) || '[]'); } catch { return []; }
}
const emptyApp = (p) => p.screens.length <= 1 && !p.variables.length && !(p.assets || []).length && !(p.sounds || []).length && !(p.pages || []).length
  && p.screens.every((s) => !s.events.length) && !(p.allScreens?.events || []).length && !(p.functions || []).length;
function keepInRecent(p, key = RECENT_KEY) {
  if (!p || emptyApp(p)) return;
  const json = JSON.stringify(p);
  let list = (key === RECENT_KEY ? recentApps() : (() => { try { return JSON.parse(store((ls) => ls.getItem(key)) || '[]'); } catch { return []; } })()).filter((r) => r.json !== json);
  list.unshift({ name: p.name || 'Untitled app', at: Date.now(), json });
  list = list.slice(0, RECENT_MAX);
  // full storage: drop the oldest until it fits (the app itself is already saved separately)
  while (list.length && !store((ls) => { ls.setItem(key, JSON.stringify(list)); return true; })) list.pop();
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function recentMenu(btn) {
  const list = recentApps();
  const r = btn.getBoundingClientRect();
  openMenu({ x: r.left, y: r.bottom + 4, returnFocus: btn, items: list.length
    ? list.map((it, i) => ({ label: `${it.name} · ${ago(it.at)}`, fn: () => {
      keepInRecent(S.project);
      const rest = recentApps().filter((x) => x.json !== it.json); // it moves from Recent back to being your app
      store((ls) => ls.setItem(RECENT_KEY, JSON.stringify(rest)));
      loadProject(JSON.parse(it.json), { toRecent: false });
    } }))
    : [{ label: 'No recent apps yet: when you start a new app or open another, the one you had goes here', fn: () => {}, disabled: true }] });
}

// records: 'new' for an app starting out (its own, so none yet), 'same' for this app in a new version (the ones it has).
// Otherwise as the project says: a file, a recent app or a Continue link is the app it was.
async function loadProject(p, { toRecent = true, guard = null, records = null } = {}) {
  p = checkProject(p); applyParams(p);
  if (records) setAppId(p, records === 'new' ? newAppId() : appIdOf(S.project));
  await prepareMedia(p);
  if (guard && !guard()) throw new Error('Project changed before the update could be applied.');
  const before = history && S.project;
  if (toRecent && before) keepInRecent(before);
  setTarget(null); // a different app: the next Save asks where (and nothing auto-saves over the old one's file)
  nudge.reset(); downloaded = null;
  setTab('design');
  S.screenId = null; S.selId = null; S.sheet = 'screen';
  setProject(p, { resetHistory: !before });
  if (before) history.push(JSON.stringify(S.project)); // Undo goes back to the app you had
  store((ls) => ls.setItem(STORE_KEY, JSON.stringify(S.project)));
  refresh();
  reportChange();
}
// Save: a .json, or a .zip with a media/ folder when the app has pictures or recordings (project-file.js). When
// "Remember between visits" kept anything, ask whether to include it (ticked: the whole app as it is; unticked: just
// the app, e.g. to share as a starting point).
function rememberedNow() {
  const out = {};
  for (const v of S.project.variables) {
    if (!v.remember) continue;
    const t = store((ls) => ls.getItem(`${S.storeKey}.remember.${v.name}`));
    if (t == null) continue;
    try { out[v.name] = JSON.parse(t); } catch { /* skip */ }
  }
  return out;
}
// Save works like a desktop app where the browser allows it (Chrome, Edge: the File System Access API). The first Save
// asks where to save (the computer's own Save box, which can be Google Drive on a Chromebook or a synced OneDrive
// folder); later Saves (and Ctrl+S) update that same file. Save as… (Ctrl+Shift+S) always asks. Elsewhere (Safari,
// Firefox) Save downloads a file each time, as before. The browser forgets the file on reload, so the next Save asks.
const canPick = typeof window.showSaveFilePicker === 'function' && !window.claude;
let saveTo = null;        // { handle, zip, kept } : the file the last Save went to, and whether it included kept data
function saveFile({ as = false } = {}) {
  // Save goes back to wherever this app was last saved or opened: a drive file, or a file on this computer
  if (!as && saveTo?.drive) {
    const d = drives[saveTo.drive];
    saveToDrive(d, { id: saveTo.id }).catch((e) => { if (e?.code === 'signin') driveBox(d, 'save'); else notify(e?.message || 'Couldn\u2019t save to your drive.'); });
    return;
  }
  // not saved anywhere yet, with drives on offer: ask where (the Save ▾ menu)
  // (only for a plain Save: "Save to this computer…" and Save as come here with as = true, and must save, not ask again)
  if (!as && !saveTo && Object.keys(drives).length) { saveMenuAt(document.querySelector('[data-ab=save]')); return; }
  if (!as && saveTo && canPick) { writeTo(saveTo.handle, saveTo.kept ? rememberedNow() : null, saveTo); return; }
  const kept = rememberedNow(), n = Object.keys(kept).length;
  if (!n) { chooseAndSave(null); return; }
  const box = h('input', { type: 'checkbox', checked: saveTo ? saveTo.kept : true, 'data-ab': 'save-include-data' });
  const { close } = modal(as ? 'Save a copy as…' : 'Save',
    h('div', {},
      h('label', { class: 'f check wide' }, box,
        h('span', {}, `Include what the app kept while running (${n === 1 ? '1 saved value' : n + ' saved values'}: rows, lists, and any drawings, photos or recordings in them)`)),
      h('p', { class: 'muted small' }, 'Untick it to save just the app, for example to share it as a starting point. Saving is also the backup: things kept in this browser stay on this computer only.')),
    [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      h('button', { class: 'btn primary', type: 'button', 'data-ab': 'save-confirm', onclick: () => { close(); chooseAndSave(box.checked ? kept : null); } }, 'Save')]);
}
// Ask where (where the browser can), then write. The Save box opens first, while the click still counts as the user's.
async function chooseAndSave(remembered) {
  const zip = savesAsZip(S.project, remembered);
  if (!canPick) { download(remembered); return; }
  let handle;
  try {
    handle = await window.showSaveFilePicker({ suggestedName: saveName(S.project, zip),
      types: [zip ? { description: 'App Builder app with pictures and sounds', accept: { 'application/zip': ['.zip'] } }
        : { description: 'App Builder app', accept: { 'application/json': ['.json'] } }] });
  } catch (e) {
    if (e?.name === 'AbortError') return; // the user closed the Save box
    download(remembered); return;          // not allowed here (some embedded pages): download instead
  }
  writeTo(handle, remembered, { handle, zip, kept: !!remembered });
}
async function writeTo(handle, remembered, target) {
  // the app gained its first picture or recording since: a .json file can't hold it, so ask for a new place
  if (savesAsZip(S.project, remembered) !== target.zip) { setTarget(null); notify('This app now has pictures or sounds, so it saves as a .zip: choose where.'); saveFile({ as: true }); return; }
  let file;
  try { file = await buildSave(S.project, remembered, progressNow()); } catch (e) { notify('Could not save: ' + (e?.message || 'unknown problem')); return; }
  missingNote(file);
  try {
    if ((await handle.queryPermission?.({ mode: 'readwrite' })) === 'prompt') await handle.requestPermission({ mode: 'readwrite' });
    const w = await handle.createWritable();
    await w.write(new Blob([file.data], { type: file.type }));
    await w.close();
    setTarget(target);
    notify(`Saved to ${handle.name}`);
  } catch (e) {
    setTarget(null);
    notify('Could not save to that file (' + (e?.message || 'it may have moved') + '). Press Save to choose again.');
  }
}
function missingNote(file) {
  if (file.missing) notify(`${file.missing} picture${file.missing === 1 ? '' : 's'} or recording${file.missing === 1 ? '' : 's'} could not be found in this browser, so ${file.missing === 1 ? 'it is' : 'they are'} not in the file.`);
}
async function download(remembered) {
  let file;
  try { file = await buildSave(S.project, remembered, progressNow()); } catch (e) { notify('Could not save: ' + (e?.message || 'unknown problem')); return; }
  missingNote(file);
  // Hosted pages can't start downloads themselves; use the page-download feature when it exists.
  try {
    const dl = await window.claude?.use?.('downloads');
    if (dl) { await dl.save({ filename: file.filename, data: file.data }); return; }
  } catch (e) {
    if (e?.code === 'declined') return;
    if (typeof file.data === 'string') { notify('Could not save: ' + (e?.message || 'unknown problem')); return; }
    // a zip the page-download feature wouldn't take: try an ordinary download below
  }
  const a = h('a', { href: URL.createObjectURL(new Blob([file.data], { type: file.type })), download: file.filename });
  document.body.append(a); a.click(); a.remove();
  downloaded = Date.now(); nudge.reset(); paintStatus(); // a copy in Downloads: no reminder for a while
}
// Open: the computer's Open box where the browser allows it, so Save then goes back to that same file
async function openFile() {
  if (typeof window.showOpenFilePicker === 'function' && canPick) {
    let handle;
    try {
      [handle] = await window.showOpenFilePicker({ types: [{ description: 'App Builder app', accept: { 'application/json': ['.json'], 'application/zip': ['.zip'], 'text/html': ['.html', '.htm'] } }] });
    } catch (e) { if (e?.name === 'AbortError') return; handle = null; }
    if (handle) { await openFrom(await handle.getFile(), handle); return; }
  }
  const input = h('input', { type: 'file', accept: '.json,.zip,.html,.htm,application/json,application/zip,text/html' });
  input.addEventListener('change', () => openFrom(input.files[0], null));
  input.click();
}
async function openFrom(fileObj, handle) {
  const isHtml = /\.html?$/i.test(fileObj?.name || '');
  try { await openRead(await readProjectFile(fileObj), handle && !isHtml ? { handle, zip: /\.zip$/i.test(handle.name) } : null); }
  catch (e) { notify('Could not open that file: ' + e.message); }
}
// What came with an app (in a file or a Continue link) goes where that app keeps it. An app from before apps had their own
// place gets one now, so it doesn't write over the app that's open.
function putBack(project, remembered) {
  if (!remembered) return;
  if (!appIdOf(project)) setAppId(project, newAppId());
  const base = recordsBase(STORE_KEY, project);
  store((ls) => { for (const [k, v] of Object.entries(remembered)) ls.setItem(`${base}.remember.${k}`, JSON.stringify(v)); });
}
// a project read from a file (on the computer or in a drive); target: where Save goes back to, or null
async function openRead({ project, remembered, progress, missing }, target) {
  // what the app kept while running goes back first, so its pictures and recordings load with the project
  putBack(project, remembered);
  await loadProject(project);
  if (target) setTarget({ ...target, kept: !!remembered });
  if (missing) notify(`${missing} picture${missing === 1 ? '' : 's'} or recording${missing === 1 ? '' : 's'} weren’t in the file.`);
  if (progress) carryOn({ project, remembered, progress });
}

// ---------------- your drive (src/drive, ui/drive-dialog.js) ----------------
// Sign in with Microsoft or Google and save to an App Builder folder in the student's own drive. Shown only when a
// client ID is set in drive/config.js. A drive save holds everything, like Continue: the app, what it kept, the step.
const drives = {};
for (const id of configured()) drives[id] = id === 'microsoft' ? createOneDrive({ clientId: DRIVE.microsoft.clientId }) : createGoogleDrive({ clientId: DRIVE.google.clientId });
// Save ▾ and Open ▾: this computer, or a drive (each drive's dialog signs in first if needed)
const menuAt = (btn, items) => { const r = btn.getBoundingClientRect(); openMenu({ x: r.left, y: r.bottom + 4, returnFocus: btn, items }); };
const signOuts = () => Object.values(drives).filter((d) => d.signedIn()).map((d) => ({ label: `Sign out of ${d.name}${d.account()?.email ? ' (' + d.account().email + ')' : ''}`, fn: () => { d.signOut(); renderTop(); notify(`Signed out of ${d.name}.`); } }));
function saveMenuAt(btn) {
  menuAt(btn, [...Object.values(drives).map((d) => ({ label: `Save to ${d.name}\u2026`, fn: () => driveBox(d, 'save') })),
    { label: 'Save to this computer\u2026', fn: () => saveFile({ as: true }) }, ...signOuts()]);
}
function openMenuAt(btn) {
  menuAt(btn, [{ label: 'Open from this computer\u2026', fn: openFile },
    ...Object.values(drives).map((d) => ({ label: `Open from ${d.name}\u2026`, fn: () => driveBox(d, 'open') })), ...signOuts()]);
}
function driveBox(d, mode) {
  driveDialog({ d, mode, name: S.project.name, current: saveTo?.drive ? saveTo : null, notify,
    here: mode === 'save' ? () => saveFile({ as: true }) : openFile,
    save: saveToDrive,
    open: async (dd, it) => { await openRead(await readProjectFile(await dd.open(it.id)), { drive: dd.id, id: it.id, name: it.name, zip: /\.zip$/i.test(it.name) }); notify(`Opened ${it.name.replace(/\.app\.(json|zip)$/i, '')} from ${dd.name}.`); },
    removed: (dd, it) => { if (saveTo?.drive === dd.id && saveTo.id === it.id) setTarget(null); } }); // the app stays open; Save asks where
}
// Save to a drive: over an app already there (id), or as a new one (name). A drive save holds everything, like Continue:
// the app, what it kept, the tutorial step.
async function saveToDrive(d, { id = null, name = null, quiet = false } = {}) {
  const kept = rememberedNow();
  const file = await buildSave(S.project, Object.keys(kept).length ? kept : null, progressNow());
  if (!quiet) missingNote(file);
  const zip = /\.zip$/.test(file.filename), ext = zip ? '.app.zip' : '.app.json';
  let target = id, filename;
  if (id) {
    const was = (saveTo?.drive === d.id && saveTo.id === id) ? saveTo.name : (name || '');
    // the app now needs the other kind of file (it gained or lost pictures): a new file beside it, same name
    if (was && !was.toLowerCase().endsWith(ext)) { target = null; name = was.replace(/\.app\.(json|zip)$/i, ''); }
    else filename = was || null;
  }
  if (!target) {
    const base = saveName({ name: name || S.project.name }, zip);
    const taken = new Set((await d.list()).map((it) => it.name.toLowerCase()));
    filename = base;
    for (let n = 2; taken.has(filename.toLowerCase()); n++) filename = base.replace(/(\.app\.(json|zip))$/i, ` (${n})$1`);
  }
  const done = await d.save({ name: filename, data: file.data, type: file.type, id: target });
  const t = { drive: d.id, id: done.id, name: done.name || filename, zip, kept: true };
  if (quiet && saveTo?.drive === t.drive && saveTo.id === t.id) return; // auto-save: same file, nothing to redraw
  setTarget(t, { fresh: !quiet });
  if (!quiet) notify(`Saved to ${d.name}: ${saveTo.name.replace(/\.app\.(json|zip)$/i, '')}`);
}

// ---------------- continue on another device (carry.js) ----------------
// Where the student is in this page's guided tutorial (null without one): it goes into saved files and Continue links.
function progressNow() {
  if (!tutorial || !tutorialLink?.id) return null;
  const p = readProgress(store, tutorialLink.id, location.search);
  return p && tutorialTitle ? { ...p, title: tutorialTitle } : p;
}
let tutorialTitle = '';
// Progress that came with a file or link. This page's tutorial: carry on at that step. Another tutorial (or none open,
// e.g. plain App Builder at home): offer to go to it, with the app, what it kept and the step already in place there.
function carryOn({ project, remembered, progress }) {
  if (tutorial && progress.tutorial === tutorialLink?.id) {
    writeProgress(store, progress); tutorial.reload();
    notify(`Carrying on with the tutorial at step ${progress.step + 1}.`);
    return;
  }
  const name = progress.title ? `“${progress.title}”` : 'a guided tutorial';
  const { close } = modal('Carry on with the tutorial?',
    h('p', {}, `This app comes from ${name}, where you were at step ${progress.step + 1}. Go to the tutorial to carry on there, or keep the app open here without it.`),
    [h('button', { class: 'btn', type: 'button', 'data-ab': 'carry-stay', onclick: () => close() }, 'Just the app'),
      h('button', { class: 'btn primary', type: 'button', 'data-ab': 'carry-go', onclick: () => {
        const key = storeKeyFor(progress.link, location.href);
        if (key !== STORE_KEY) {
          // anything already being built there on this computer goes into that page's Recent, never lost
          try { keepInRecent(JSON.parse(store((ls) => ls.getItem(key)) || 'null'), key + '.recent'); } catch { /* none */ }
          store((ls) => ls.setItem(key, JSON.stringify(project)));
          if (remembered) store((ls) => { for (const [k, v] of Object.entries(remembered)) ls.setItem(`${recordsBase(key, project)}.remember.${k}`, JSON.stringify(v)); });
        }
        writeProgress(store, progress);
        location.href = location.pathname + progress.link;
      } }, 'Go to the tutorial')]);
}
// ---------------- tiered templates gallery ----------------
function openTemplates() {
  const body = h('div', { class: 'tl' });
  const tabs = h('div', { class: 'tl-tabs', role: 'tablist', 'aria-label': 'Template groups' });
  const tierIntro = h('p', { class: 'muted small tpl-intro' });
  const panel = h('div', { class: 'tl-panel', role: 'tabpanel' });
  const closeBtn = h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close');
  const { close } = modal('Templates', body, closeBtn);
  let active = TEMPLATE_TIERS[0].id;
  const pick = async (tpl) => {
    close();
    const res = await loadTemplate(tpl.id);
    if (!res) return;
    if (res.project) await loadProject(res.project, { records: 'new' });
    if (res.warning) notify(res.warning);
  };
  const show = (tierId) => {
    active = tierId;
    const tier = TEMPLATE_TIERS.find((t) => t.id === active) || TEMPLATE_TIERS[0];
    tabs.replaceChildren(...TEMPLATE_TIERS.map((t) => {
      const count = TEMPLATES.filter((x) => x.tier === t.id).length;
      return h('button', {
        class: 'tl-tab plain' + (t.id === active ? ' on' : ''), type: 'button', role: 'tab',
        'aria-selected': String(t.id === active), 'data-ab': 'tpl-tier:' + t.id,
        onclick: () => show(t.id),
      }, t.label, h('span', { class: 'tl-n' }, String(count)));
    }));
    tierIntro.textContent = tier.blurb;
    const items = TEMPLATES.filter((x) => x.tier === active);
    panel.replaceChildren(h('ul', {}, items.map((tpl) => h('li', {},
      h('button', { class: 'tl-item', type: 'button', 'data-ab': 'template:' + tpl.id, onclick: () => pick(tpl) },
        h('span', { class: 'tl-title' }, tpl.title,
          ...(tpl.tags || []).length ? [h('span', { class: 'tpl-tags' }, ...tpl.tags.map((g) => h('span', { class: 'tag tpl-tag' }, g)))] : []),
        tpl.blurb ? h('span', { class: 'tl-sum' }, tpl.blurb) : null)))));
    panel.scrollTop = 0;
  };
  body.replaceChildren(
    h('p', { class: 'muted small' }, 'Start from a working app and make it your own. Your current app stays in File › Recent. Teaching with App Builder? ', h('a', { href: TEACHERS_HREF, target: '_blank', rel: 'noopener', 'data-ab': 'templates-teachers' }, 'For teachers'), ' picks eight to start with.'),
    tabs, tierIntro, panel);
  show(active);
}

// ---------------- Check in (2.7.10) ----------------
// Opens My progress in a new tab with this tutorial filled in (edu/checkin.js). The tab is opened at once, before the
// link is made, so browsers don't block it as a pop-up; the tutorials list only finds the lesson's unit.
let listJson = null;
async function checkIn(lesson, finished) {
  const w = window.open('', '_blank');
  try {
    if (!listJson) { try { const r = await fetch(TUTORIAL_LIST, { cache: 'no-cache' }); if (r.ok) listJson = await r.json(); } catch { /* no unit then */ } }
    const back = location.origin + location.pathname + location.search;
    const ctx = checkInContext({ id: tutorialLink?.id, title: lesson?.title, goals: lesson?.goals || [], finished, list: listJson, from: { name: 'App Builder', url: back } });
    const { href } = await checkInLink(ctx);
    if (w) { w.opener = null; w.location.href = href; } else location.href = href;
  } catch { if (w) w.close(); notify('My progress couldn\u2019t be opened.'); }
}

// ---------------- the list of guided tutorials ----------------
// From the tutorials site (edu/tutorial.js TUTORIAL_LIST), so new lessons appear by themselves. Choosing one opens it
// here with ?lesson=; the app you were building stays in this browser (each tutorial keeps its own work too).
async function tutorialList() {
  const body = h('div', { class: 'tl' }, h('p', { class: 'muted' }, 'Loading the tutorials\u2026'));
  const here = location.origin + location.pathname;
  const current = tutorialLink?.id || '';
  const foot = [
    current ? h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-leave', onclick: () => { location.href = here; } }, 'Leave the tutorial') : null,
    h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close')].filter(Boolean);
  const { close } = modal('Guided tutorials', body, foot);
  let sections;
  try {
    const r = await fetch(TUTORIAL_LIST, { cache: 'no-cache' });
    if (!r.ok) throw new Error('missing');
    sections = tutorialSections(await r.json());
  } catch (e) {
    body.replaceChildren(h('p', {}, /newer form/.test(e?.message) ? e.message : 'The list of tutorials couldn\u2019t be loaded. Check the internet connection, or open a tutorial from its lesson page.'));
    return;
  }
  // started: its work or its step is kept in this browser
  // started: its work or its step is kept in this browser
  const started = (slug) => store((ls) => ls.getItem('appbuilder.tutorial.' + slug) !== null || ls.getItem('appbuilder.tutorial.' + slug + '.step') !== null);
  const has = (sec, test) => sec.groups.some((g) => g.lessons.some(test));
  // one section at a time: the one you're in, else the last one you've started something in, else the first
  let at = sections.findIndex((sec) => has(sec, (l) => l.slug === current));
  if (at < 0) at = sections.map((sec) => has(sec, (l) => started(l.slug))).lastIndexOf(true);
  if (at < 0) at = 0;
  const panel = h('div', { class: 'tl-panel', role: 'tabpanel' });
  const tabs = h('div', { class: 'tl-tabs', role: 'tablist', 'aria-label': 'Tutorial sections' });
  const show = (i) => {
    at = i;
    tabs.replaceChildren(...sections.map((sec, k) => {
      const n = sec.groups.reduce((t, g) => t + g.lessons.length, 0);
      return h('button', { class: 'tl-tab' + (k === at ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': String(k === at), 'data-ab': 'tutorial-section:' + (k + 1),
        onclick: () => show(k) }, h('span', { class: 'tl-step' }, String(k + 1)), sec.title, h('span', { class: 'tl-n' }, `${n}`));
    }));
    panel.replaceChildren(...sections[at].groups.map((g) => h('section', { class: 'tl-course' }, g.title ? h('h4', {}, g.title) : null,
      h('ul', {}, g.lessons.map((l) => {
        const isNow = l.slug === current;
        return h('li', {}, h('button', { class: 'tl-item' + (isNow ? ' here' : ''), type: 'button', 'data-ab': 'tutorial:' + l.slug,
          onclick: () => { if (isNow) { close(); return; } location.href = here + '?lesson=' + encodeURI(l.slug); } },
          h('span', { class: 'tl-title' }, l.title, l.optional ? h('span', { class: 'tag' }, 'extra') : null,
            isNow ? h('span', { class: 'tag on' }, 'open now') : started(l.slug) ? h('span', { class: 'tag' }, 'started') : null),
          l.summary ? h('span', { class: 'tl-sum' }, l.summary) : null));
      })))));
    panel.scrollTop = 0;
  };
  body.replaceChildren(
    h('p', { class: 'muted small' }, 'Build an app step by step: the steps sit beside App Builder, with a pointer to what to click and a tick as each step is done. ',
      current ? 'Your work on each tutorial is kept separately in this browser.' : 'The app you\u2019re building now stays in this browser.'),
    sections.length > 1 ? tabs : null, panel);
  show(at);
}

async function continueElsewhere() {
  const remembered = rememberedNow(), progress = progressNow();
  const carry = { project: S.project, remembered: Object.keys(remembered).length ? remembered : null, progress };
  const what = 'this app' + (carry.remembered ? ', with what it has kept' : '') + (progress ? ' and your tutorial step' : '');
  if (!fitsInLink(carry)) {
    const { close } = modal('Continue on another device',
      h('div', {},
        h('p', {}, `This app has pictures or recordings of its own, which are too big for a link. Save it as a file instead: it holds ${what}.`),
        h('p', {}, 'Save it somewhere you can reach from the other computer, like your OneDrive or Google Drive, then use File › Open… in App Builder there.')),
      [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close'), h('button', { class: 'btn primary', type: 'button', 'data-ab': 'continue-save', onclick: () => { close(); saveFile(); } }, 'Save the file')]);
    return;
  }
  let url;
  try { url = location.origin + location.pathname + tutorialLinkPart(location.search) + '#continue=' + await encodeCarry(carry); } catch (e) { notify('Could not make a link: ' + (e?.message || 'unknown problem')); return; }
  const box = h('input', { class: 'ctl share-link', readonly: '', value: url, 'aria-label': 'Link to carry on with your app', 'data-ab': 'continue-link', onfocus: (e) => e.target.select() });
  const copy = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'continue-copy', onclick: async () => {
    try { await navigator.clipboard.writeText(url); copy.textContent = 'Copied'; } catch { box.focus(); box.select(); copy.textContent = 'Press Ctrl+C to copy'; }
  } }, 'Copy link');
  const qr = qrFor(url);
  const { close } = modal('Continue on another device',
    h('div', {},
      h('p', {}, `Open this link on the other computer to carry on: it brings ${what}. Email it to yourself, or put it somewhere you can reach from there.`),
      box,
      qr ? h('div', { class: 'carry-qr' }, qr, h('p', { class: 'muted small' }, 'Or scan this with a tablet or phone camera.'))
        : h('p', { class: 'muted small' }, 'This app is too big for a QR code: copy the link instead.'),
      h('p', { class: 'muted small' }, 'The link is a copy, made now: changes on the other device don’t come back here. Carry on in one place at a time, and make a new link when you move again. Nothing is uploaded: everything is inside the link.')),
    [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close'), copy]);
}
// a QR code for the link (an <svg>), or null when the link is too long to scan easily from a screen
const QR_MAX = 2000;
function qrFor(url) {
  if (url.length > QR_MAX) return null;
  try {
    const q = qrcode(0, 'L'); q.addData(url, 'Byte'); q.make();
    const box = h('div', { class: 'qr', 'data-ab': 'continue-qr', role: 'img', 'aria-label': 'QR code of the link' });
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
    return box;
  } catch { return null; }
}

// Share by link (core/share-link.js): the whole app inside the link; it opens just the working app (#play=), with a
// button there to open a copy in App Builder (#open=). Apps with their own pictures or sounds are shared as a file.
async function shareApp() {
  await openShareDialog({ project: S.project, linked: store((ls) => withAppId(S.project, STORE_KEY, ls)) || S.project, locked: S.locked, level: S.rf?.level ?? 4, onSaveFile: () => saveFile(), notify });
}

function renderTabs() {
  // while the app runs, the Run tab reads Stop and goes back to the tab you came from (Restart is on the Run tab)
  const running = S.tab === 'run';
  els.tabs.replaceChildren(...[['design', 'Design'], ['events', 'Events'], ['map', 'Map'], ['tests', 'Tests'], ...(S.tab === 'howto' || (S.project.howto && !S.locked) ? [['howto', 'How-to']] : []), ['run', running ? '■ Stop' : 'Run ▶']].map(([id, label]) =>
    h('button', { class: 'tab' + (S.tab === id ? ' on' : '') + (id === 'run' && running ? ' stop' : ''), 'data-ab': 'tab:' + id, role: 'tab', 'aria-selected': String(S.tab === id),
      title: id === 'run' ? (running ? 'Stop the app and go back' : 'Run the app') : null,
      onclick: () => (id === 'run' && running ? setTab(lastTab !== 'run' ? lastTab : 'design', { stop: true }) : setTab(id)) }, label)));
  els.design.hidden = S.tab !== 'design';
  const views = S.tab === 'design' && viewSwitch(), note = S.tab === 'design' && tableFormNote(), on = els.above.contains(document.activeElement) && document.activeElement.dataset.ab;
  els.above.replaceChildren(...[views, note].filter(Boolean)); els.above.hidden = !views && !note;
  if (on && on.startsWith('as:')) els.above.querySelector(`[data-ab="${on}"]`)?.focus({ preventScroll: true });
  els.events.hidden = S.tab !== 'events';
  els.run.hidden = S.tab !== 'run';
  els.map.hidden = S.tab !== 'map';
  els.tests.hidden = S.tab !== 'tests';
  els.howto.hidden = S.tab !== 'howto';
}
let lastTab = 'design';
// stop: end the running app (Stop, or an agent's fresh start). Otherwise Events and Run hand it to each other (views/live-app.js)
function setTab(t, { stop = false } = {}) {
  if (S.tab !== 'run') lastTab = S.tab;
  tabViews[S.tab]?.deactivate(t, stop);
  S.tab = t;
  renderTabs();
  refresh();
  tabViews[t]?.activate();
}

// ---------------- refresh ----------------
function refresh(source) {
  if (S.playing || !S.project) return; // a shared link's play-only page has no editor
  renderTop();
  renderSide(els.side);
  design.render(source);
  events.render(source);
  map.render();
  tests.render(source);
  howto.render(source);
  renderTabs();
}

document.addEventListener('keydown', (e) => {
  if (S.playing || !history) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || design.typing(e);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(e.shiftKey ? 1 : -1); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o' && !e.shiftKey) { e.preventDefault(); openFile(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (e.shiftKey && Object.keys(drives).length) saveMenuAt(document.querySelector('[data-ab=save]')); else saveFile({ as: e.shiftKey }); return; }
  if (S.tab === 'design' && !typing && design.onKey(e)) e.preventDefault();
});

// ---------------- auto-save (autosave.js) ----------------
// Every change is kept in this browser (commit). Once the app has been saved to a drive, or to a file this browser
// can write to again, auto-save keeps that copy up to date too: about 20 s after the student stops, at most once a
// minute, straight away when a guided step is done or the tab is hidden. Beside Save, a line says where things stand.
// An app that is only in this browser gets a reminder after 10 minutes of work (shared and reset laptops lose it).
let downloaded = null; // when Save last downloaded a copy (browsers that can't write a file again)
const auto = createAutosave({ save: () => saveQuietly(), onState: (st) => { paintStatus(); keepTarget(st.savedAt); } });
const nudge = createNudge();
// An app opened from a website in Site Builder goes straight back to it: Update my site (site-return.js)
const toSite = createSiteReturn({ getProject: () => S.project, notify, redraw: () => { if (S.project && !S.playing) renderTop(); }, onTaken: () => nudge.reset(),
  hasKept: () => Object.keys(rememberedNow()).length > 0 });
function edited() { auto.changed(); if (!saveTo) nudge.changed(); }
// saveTo changes only here: a new place to save to (or none). fresh: a save just happened.
function setTarget(t, { fresh = true } = {}) {
  saveTo = t;
  auto.reset(!!t);
  if (t && !fresh) auto.changed();
  if (t) nudge.reset();
  keepTarget(auto.state().savedAt);
  renderTop();
}
// a drive file is remembered for after a reload, with when it was last saved
function keepTarget(at) {
  const t = saveTo;
  store((ls) => (t?.drive ? ls.setItem(STORE_KEY + '.saveto', JSON.stringify({ drive: t.drive, id: t.id, name: t.name, zip: t.zip, kept: t.kept, at })) : ls.removeItem(STORE_KEY + '.saveto')));
}
async function saveQuietly() {
  if (saveTo?.drive) {
    const d = drives[saveTo.drive];
    if (!d) throw Object.assign(new Error('Press Save to choose where.'), { code: 'permission' });
    try { await saveToDrive(d, { id: saveTo.id, quiet: true }); }
    catch (e) { if (e?.code === 'signin') throw Object.assign(new Error(`Sign in again to keep saving to ${d.name}.`), { code: 'signin' }); throw e; }
    return;
  }
  const t = saveTo, handle = t?.handle;
  if (!handle) throw Object.assign(new Error('Press Save to choose where.'), { code: 'permission' });
  const remembered = t.kept ? rememberedNow() : null;
  if (savesAsZip(S.project, remembered) !== t.zip) throw Object.assign(new Error('This app now has pictures or sounds: press Save to choose where its .zip goes.'), { code: 'permission' });
  if ((await handle.queryPermission?.({ mode: 'readwrite' })) !== 'granted') throw Object.assign(new Error(`Press Save to keep saving to ${handle.name}.`), { code: 'permission' });
  const file = await buildSave(S.project, remembered, progressNow());
  const w = await handle.createWritable();
  await w.write(new Blob([file.data], { type: file.type }));
  await w.close();
}
// the line beside Save
const statusTxt = h('span', { class: 'ab-saved-txt' });
const statusEl = h('button', { class: 'ab-saved', 'data-ab': 'save-status', type: 'button', onclick: () => saveFile() }, statusTxt);
function paintStatus() {
  if (!history) return;
  const st = auto.state(), where = saveTo?.drive ? drives[saveTo.drive]?.name || 'your drive' : saveTo?.handle?.name || '';
  let text, tip, kind;
  if (!saveTo) {
    if (downloaded) { text = `Copy downloaded ${savedAgo(downloaded)}`; tip = 'Changes since then are only in this browser. Click Save to keep an updated file.'; kind = 'here'; }
    else { text = 'Only in this browser'; tip = 'Kept in this browser only — clearing browser data or switching computers will lose it. Click Save to keep a copy.'; kind = 'here'; }
  } else if (st.saving) { text = 'Saving\u2026'; tip = `Saving to ${where}`; kind = 'ok'; }
  else if (st.paused) { text = 'Not saved: ' + (saveTo.drive ? 'sign in again' : 'press Save'); tip = st.failed || 'Press to save.'; kind = 'bad'; }
  else if (st.failed) { text = 'Not saved yet: trying again soon'; tip = st.failed; kind = 'bad'; }
  else { text = `Saved ${st.savedAt ? savedAgo(st.savedAt) : ''}`.trim(); tip = `Saved to ${where}. Changes save by themselves.`; kind = 'ok'; }
  statusTxt.textContent = text; statusEl.dataset.tip = tip; statusEl.dataset.kind = kind;
  statusEl.setAttribute('aria-label', text + '. ' + tip);
}
setInterval(() => {
  paintStatus();
  if (!saveTo && !S.playing && nudge.due()) notify(`This app is only kept in this browser, which can be cleared. Press Save to keep a copy${Object.keys(drives).length ? ' in your drive or' : ''} on this computer.`);
}, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') auto.flush(); });
addEventListener('beforeunload', (e) => {
  const st = auto.state();
  // unsaved changes for the chosen file, or long work that is only in this browser: ask before leaving
  if ((saveTo && (st.pending || st.saving)) || (!saveTo && !downloaded && nudge.worked() >= 10 * 60e3)) { auto.flush(); e.preventDefault(); e.returnValue = ''; }
});
// After a reload, carry on saving to the same drive file (a file on this computer has to be chosen again)
try {
  const t = JSON.parse(store((ls) => ls.getItem(STORE_KEY + '.saveto')) || 'null');
  if (t?.drive && drives[t.drive]) { const { at, ...rest } = t; saveTo = rest; auto.reset(true, at || null); renderTop(); }
} catch { /* none */ }

// a shared link pasted into this same tab only changes the # part, which doesn't reload the page: start again
addEventListener('hashchange', () => { if (/^#(play|open|continue|template)=/.test(location.hash)) location.reload(); });

// ---------------- guided tutorial: Try the finished app ----------------
// The lesson's finished app, running in a player over the editor: the student's own app is never swapped out.
let getLessonFile = null;
async function playFinished(lesson, ref, { next = '', onNext } = {}) {
  let p;
  try { p = checkProject(await loadRef(lesson, ref, tutorialLink.url, getLessonFile)); } catch { notify('The finished app couldn\u2019t be opened.'); return; }
  await mediaStore.load(p);
  const host = h('div', { class: 'stage-host' }), area = h('div', { class: 'tut-play-stage' }, host);
  const dlg = h('dialog', { class: 'es-dlg tut-play-dlg', 'aria-label': 'The finished app' },
    h('div', { class: 'dlg-head' }, h('div', {}, h('strong', {}, 'The finished app'), h('div', { class: 'muted' }, 'Try it out. When you\u2019re ready, start building your own.')), h('span', { class: 'spacer' }),
      h('button', { class: 'btn', 'data-ab': 'tutorial-play-restart', onclick: () => start() }, '\u21BB Restart'),
      h('button', { class: 'btn primary', 'data-ab': 'tutorial-play-next', onclick: () => { dlg.close(); onNext?.(); } }, next ? 'Start building \u25B8' : 'Back to my app'),
      h('button', { class: 'icon', 'data-ab': 'tutorial-play-close', 'aria-label': 'Close the finished app', onclick: () => dlg.close() }, '\u2715')),
    area);
  document.body.append(dlg);
  dlg.showModal();
  const player = new Player(host, { store: localStore('appbuilder.tutorial.finished.' + tutorialLink.id), media: projectMedia(() => p, { soundBase: MEDIA_SOURCES.soundBase }) });
  player.stage.fitTo(area, () => innerHeight * 0.7);
  const start = () => { player.start(p); player.focus(); };
  start();
  dlg.addEventListener('close', () => { player.stop(); dlg.remove(); useMedia({ ...projectMedia(() => S.project), keepPdf: mediaStore.keepPdf, keepPicture: (data) => mediaStore.keepNow(data) }); refresh(); }); // then the editor's media lookups again, as at the top
}

// ---------------- boot ----------------
let initial = null;
const hadSaved = !!store((ls) => ls.getItem(STORE_KEY));
try { const saved = store((ls) => ls.getItem(STORE_KEY)); if (saved) initial = JSON.parse(saved); } catch { /* ignore */ }
// ?code=<project JSON>: a lesson step's starter (Waypoints playgrounds pass their starter this way)
let codeStart = null;
try { if (QS.get('code')) { const p = JSON.parse(QS.get('code')); codeStart = () => structuredClone(p); } } catch { queueMicrotask(() => notify('The starter project for this step could not be read.')); }
let lessonStart = codeStart || (lessonId && sampleById(lessonId) ? () => sampleById(lessonId) : null);
if (lessonId && !lessonStart) queueMicrotask(() => notify(`There is no lesson called "${lessonId}". Opening your last project instead.`));
// No lesson link: a playground, so everything is offered (Level 4), like MakeCode or Construct. Lessons set their own level.
const playground = () => ({ ...SAMPLES['Minutes and goal (two screens)'](), features: { level: 4 } });
// Async only to load media first (IndexedDB answers later); everything after it runs as before.
boot();
async function boot() {
// a shared link (#play=…): just the working app, no editor (play-page.js)
if (location.hash.startsWith('#play=')) { S.playing = true; await startPlay(location.hash.slice(6), { soundBase: MEDIA_SOURCES.soundBase }); return; }
let lesson = null;
if (tutorialLink?.error) notify(tutorialLink.error);
else if (tutorialLink) {
  try {
    const get = getLessonFile = async (url) => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status === 404 ? 'There is no lesson at that address.' : 'The lesson couldn\u2019t be loaded.'); return r.text(); };
    lesson = parseSource(await get(tutorialLink.url));
    const starter = await loadStarter(lesson, tutorialLink.url, get);
    if (starter) lessonStart = () => structuredClone(starter);
    if (!params.level && lesson.level) params.level = lesson.level;
  } catch (e) {
    lesson = null;
    notify(`The tutorial couldn\u2019t be opened: ${/fetch|network/i.test(e.message) ? 'check the internet connection and reload.' : e.message}${hadSaved ? ' Your work on it is still here.' : ''}`);
  }
}
if (!lessonStart && QS.get('trial') === 'jam-pad') {
  try {
    const response = await fetch('jampad-pure.events.md');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { project, errors } = readEventText(await response.text());
    if (errors.length) throw new Error(errors[0].message);
    lessonStart = () => structuredClone(project);
  } catch {
    if (!initial) notify('Jam Pad Pure couldn’t be opened. Reload the page to try again.');
  }
}
if (!initial && !lessonStart && templateId) {
  if (templateById(templateId)) {
    const loaded = await loadTemplate(templateId);
    if (loaded) {
      initial = loaded.project;
      if (loaded.warning) queueMicrotask(() => notify(loaded.warning));
    }
  } else {
    queueMicrotask(() => notify(`There is no template called "${templateId}". Opening your last project instead.`));
  }
}
initial = checkProject(initial || (lessonStart ? lessonStart() : playground()));
applyParams(initial);
const before = JSON.stringify(initial);
await prepareMedia(initial);
setProject(initial);
if (hadSaved && JSON.stringify(S.project) !== before) store((ls) => ls.setItem(STORE_KEY, history.current)); // uploads moved out
mediaStore.tidy(S.project).catch(() => {});
// ?site=<ticket>: it came from a website in Site Builder, so it can go back there
const siteTicket = !S.locked && isTicket(QS.get('site')) ? QS.get('site') : null;
const searchWithoutSite = () => { const q = new URLSearchParams(location.search); q.delete('site'); const t = q.toString(); return t ? '?' + t : ''; };
const FROM_SITE = 'This is a copy of the app in your site. When you\u2019ve changed it, press Update my site at the top. The app you had here before is in File › Recent.';
// #open=…: "Open a copy in App Builder" from a shared app. Your current app goes to Recent (loadProject).
if (location.hash.startsWith('#open=')) {
  const code = location.hash.slice(6);
  window.history.replaceState(null, '', location.pathname + searchWithoutSite());
  try {
    const p = await decodeApp(code), was = appIdOf(p);
    await loadProject(p, { records: 'new' });
    if (siteTicket) { toSite.start(siteTicket, was); notify(FROM_SITE); }
    else notify('This is your own copy of the shared app. The app you had before is in File › Recent.');
  } catch { notify('That link couldn\u2019t be opened: it may have been cut short.'); }
}
// ?site=<ticket>#from-site: the same, for an app too big for a link. Site Builder left it in this browser for us
if (siteTicket && location.hash === '#from-site') {
  window.history.replaceState(null, '', location.pathname + searchWithoutSite());
  try {
    const bytes = await toSite.collect(siteTicket);
    if (!bytes) throw new Error('Go back to your site and press Edit in App Builder again.');
    const { project } = await readProjectFile(bytes), was = appIdOf(project);
    await loadProject(project, { records: 'new' });
    toSite.start(siteTicket, was); notify(FROM_SITE);
  } catch (e) { notify('Your app couldn\u2019t be brought over. ' + (e?.message || '')); }
}
// #template=<id> (21 Dec 2026): "Open it" on the For teachers page (teachers.html). Opens a fresh copy of that template,
// as picking it in Templates does; your current app goes to Recent.
if (location.hash.startsWith('#template=')) {
  const id = decodeURIComponent(location.hash.slice(10));
  window.history.replaceState(null, '', location.pathname + location.search);
  const res = S.locked ? null : await loadTemplate(id);
  if (res?.project) { await loadProject(res.project, { records: 'new' }); notify(`This is your own copy of ${templateById(id)?.title || 'the template'}. The app you had before is in File › Recent.`); }
  else notify(res?.warning || 'That template couldn\u2019t be found. Try Create › Templates in the top bar.');
}
// #continue=…: "Continue on another device" from this student's own app (carry.js): the app, what it kept, and the
// tutorial step. The tutorial (started below) reads the step it brought. Your current app goes to Recent.
let carried = null;
if (location.hash.startsWith('#continue=')) {
  const code = location.hash.slice(10);
  window.history.replaceState(null, '', location.pathname + location.search);
  try {
    carried = await decodeCarry(code);
    putBack(carried.project, carried.remembered);
    await loadProject(carried.project);
    if (carried.progress && lesson && carried.progress.tutorial === tutorialLink.id) { writeProgress(store, carried.progress); carried = null; }
    notify('Carrying on from the other device. The app you had here before is in File › Recent.');
  } catch { carried = null; notify('That link couldn\u2019t be opened: it may have been cut short.'); }
}
refresh();
const tab = new URLSearchParams(location.search).get('tab');
if (tab && tabViews[tab] !== undefined) setTab(tab);
window.__app = { S, setTab, loadProject }; // handy for debugging and tests

// A page-local API, explicitly requested by the maker. Not a network or browser-session bridge.
const agentAllowed = () => QS.get('agent') === '1' && self === top && !S.locked && !tutorialLink &&
  !lessonId && !storeId && !params.allow && !S.rf?.custom && S.rf?.level >= 4 && !S.playing;
if (agentAllowed()) {
  const agent = createAgentApi({
    allowed: agentAllowed, getProject: () => S.project,
    applyProject: (p, guard) => loadProject(S.project.plan ? { ...p, plan: S.project.plan } : p, { guard, records: 'same' }),
    start: (id) => { if (id) S.screenId = id; setTab('run', { stop: true }); },
    stop: () => { if (S.tab === 'run') setTab('design'); },
    getRunner: () => S.tab === 'run' ? run.getRunner() : null,
    review: ({ before, after, approve, reject }) => {
      const text = (value, label) => h('textarea', { class: 'paste-text', readonly: true, rows: 8, 'aria-label': label, value });
      const m = modal('Review agent changes', [
        h('p', {}, 'The agent proposes replacing this app with the Event Text below. Your current app stays in File › Recent and Undo.'),
        h('details', {}, h('summary', {}, 'Current Event Text'), text(before, 'Current Event Text')),
        h('p', {}, 'Proposed Event Text'), text(after, 'Proposed Event Text'),
      ], [
        h('button', { class: 'btn', type: 'button', onclick: () => { reject(); m.close(); } }, 'Reject'),
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'agent-approve', onclick: async (e) => {
          e.target.disabled = true;
          await approve(); m.close();
        } }, 'Apply changes'),
      ]);
      m.dlg.addEventListener('close', reject);
    },
  });
  window.AppBuilder = Object.freeze({ agent });
  notify('Agent interface enabled for this tab. Changes require your review.');
}

if (lesson) tutorialTitle = lesson.title || '';
if (carried?.progress) carryOn(carried); // a step for a tutorial that isn't open here
if (lesson) tutorial = startTutorial({ tutorial: lesson, id: tutorialLink.id, lessonUrl: tutorialLink.url, getSheet: () => checkText(S.project), getTab: () => S.tab, getProject: () => S.project, store,
  getNav: () => ({ tab: S.tab, screenId: S.screenId, sheet: S.sheet, selId: S.selId }),
  onTutorials: () => tutorialList(), onShare: () => shareApp(), onCheckIn: (finished) => checkIn(lesson, finished),
  onRestore: (p) => loadProject(p, { toRecent: false }),
  onRestartStep: async (ref) => { const p = await loadRef(lesson, ref, tutorialLink.url, getLessonFile); if (p) await loadProject(p, { toRecent: false }); },
  setNav: (n) => { S.screenId = n.screenId; S.sheet = n.sheet; S.selId = n.selId; setTab(n.tab); },
  onPlay: (ref, opts) => playFinished(lesson, ref, opts), onStepDone: () => auto.flush(),
  getSolution: async (step) => { try { return await loadRef(lesson, solutionRef(lesson, step), tutorialLink.url, getLessonFile); } catch { return null; } } });

// An embedding page (a lesson) can start, reset and read the project. See src/embed.js.
embed.start({
  start: (p) => { if (!hadSaved) loadProject(p); else reportChange(); }, // a student's own work wins over the starter
  reset: (p) => loadProject(p),
  get: () => S.project,
});

// Several copies of App Builder can share one project (a lesson's build steps pass the same ?store=). When another
// copy saves it, take its version, so moving to the next step carries on from the same app.
window.addEventListener('storage', async (e) => {
  if (e.key !== STORE_KEY || !e.newValue || e.newValue === JSON.stringify(S.project)) return;
  try {
    const p = checkProject(JSON.parse(e.newValue)); applyParams(p);
    await mediaStore.load(p); // files the other copy just kept
    const tab = S.tab;
    setProject(p); // keeps the open screen when it still exists
    S.selId = null;
    refresh();
    setTab(tab); // restarts the open view's preview on the new project
    reportChange();
  } catch { /* a broken copy elsewhere: keep ours */ }
});
}
