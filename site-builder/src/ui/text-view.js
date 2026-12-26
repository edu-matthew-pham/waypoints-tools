// The Text tab: the whole site as text, to read, copy and change. What's typed goes onto the page at a pause, once every line can be
// read; until then the page stays as it was and the lines to fix are listed. The apps can be included, in App Builder's own text.
// The rules are in core/site-text.js; reading it back onto the open site is core/site-text-read.js with { base }.
import { h } from './dom.js';
import { appsText, readApps, splitApps, writeApps } from '../core/apps-text.js';
import { uploadFileName } from '../core/pictures.js';
import { siteText } from '../core/site-text.js';
import { readSiteText } from '../core/site-text-read.js';
import { packed, slug } from '../core/tree.js';
import { makeZip } from '../../../shared/zip.js';
import { keep, uploadBytes } from '../media.js';
import { commit, goToPage, page, pick, say, showBehaviour, state } from '../state.js';
import { loadAppAi } from './app-ai-loader.js';
import { pickPictures } from './upload.js';

const PAUSE = 500;
let area, bar, box, shade, scroller, status, list, appsBox, appsLabel, copyB, saveB;
let shown = () => false; // is the tab open?
let synced = null;       // the site's text when the box last matched it. null: not read yet
let failed = '';         // why the site can't be written or changed as text
let places = [], usual = new Set(), errors = [], notes = [], clash = false, readOnly = false;
let withApps = false, appAi = null, apps = new Map(), lost = []; // apps: an app's data -> its project
let own = false, turn = 0, burst = 0, last = 0, timer = 0, marked = '';

export function mountText(el, isOpen) {
  area = el; shown = isOpen;
  box = h('textarea', { class: 'text-typing', 'aria-label': 'Your site as text', 'aria-describedby': 'text-keys', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'soft', oninput: typed, onkeydown: keys, onclick: pickLine, onblur: () => { if (timer) apply(); } });
  box.setAttribute('autocorrect', 'off');
  shade = h('div', { class: 'shade', 'aria-hidden': 'true' });
  scroller = h('div', { class: 'paper' }, h('div', { class: 'yours' }, shade, box));
  status = h('p', { class: 'hint', 'aria-live': 'polite' }); list = h('div', { class: 'found', 'aria-label': 'Things to check', role: 'group', hidden: true });
  appsBox = h('input', { type: 'checkbox', 'data-do': 'text-apps', onchange: async () => { if (await useApps(appsBox.checked)) renderText(); } });
  appsLabel = h('label', { title: 'Each app’s screens and events, in App Builder’s own text, after the site' }, appsBox, ' With its apps');
  copyB = h('button', { type: 'button', 'data-do': 'text-copy', onclick: copy }, 'Copy');
  saveB = h('button', { type: 'button', 'data-do': 'text-download', title: 'The text, with its pictures and sounds beside it', onclick: download }, 'Download');
  bar = h('div', { class: 'text-bar' }, copyB, saveB, appsLabel);
  area.append(bar, h('p', { class: 'hint', id: 'text-keys' }, 'Change the text and the page follows. Tab indents; press Escape then Tab to leave.'), status, scroller, list);
}

// ---- The site, written ----
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, sorted(v[k])])) : v);
const alike = (a, b) => JSON.stringify(sorted(packed(a))) === JSON.stringify(sorted(packed(b)));
async function appFiles(project) {
  const files = new Map(); lost = [];
  for (const a of project.apps || []) {
    if (!apps.has(a.data)) { const f = await uploadBytes(a); if (f) try { apps.set(a.data, JSON.parse(new TextDecoder().decode(f.bytes))); } catch { /* listed as lost */ } }
    if (apps.has(a.data)) files.set(a.slug, apps.get(a.data)); else lost.push(a.name);
  }
  return files;
}
async function written(project) {
  const text = siteText(project); if (!withApps) return { text };
  const files = await appFiles(project), texts = writeApps(files, appAi);
  return { text: text + appsText(texts), files, texts };
}
async function useApps(on) {
  if (on && !appAi) {
    status.textContent = 'Getting App Builder’s text…';
    try { appAi = await loadAppAi(); } catch { appsBox.checked = false; status.textContent = 'An app’s text needs the web version of Site Builder.'; return false; }
  }
  if (withApps === on) return true;
  withApps = on; appsBox.checked = on;
  if (dirty() && !(on && splitApps(box.value).apps.length)) { withApps = !on; appsBox.checked = !on; say('Fix the lines listed under the text first.'); return false; }
  return true;
}

// ---- Keeping the box and the site the same ----
const dirty = () => synced !== null && box.value !== synced && (errors.length > 0 || timer > 0 || clash);
// The site changed, here or anywhere else in the tool
export async function renderText() {
  if (!shown() || own) return;
  appsLabel.hidden = !state.project.apps?.length;
  if (withApps && !state.project.apps?.length) withApps = appsBox.checked = false;
  const now = ++turn, project = state.project; let text;
  try { ({ text } = await written(project)); failed = ''; } catch (e) { if (now === turn) stop(e); return; }
  if (now !== turn || own) return;
  if (text === synced && !clash) return markPicked();
  if (dirty()) { clash = true; return draw(); }
  show(text, project);
}
function show(text, project = state.project) {
  synced = text; clash = false; clearTimeout(timer); timer = 0; errors = []; notes = [];
  const at = box.selectionStart, first = box.value === '';
  if (box.value !== text) { box.value = text; burst++; if (!first) box.setSelectionRange(Math.min(at, text.length), Math.min(at, text.length)); }
  // Read once as it is. Nothing may be lost by going through text, so if this site would come back different, it's only to read and copy
  const r = readSiteText(splitApps(text).site, { base: project });
  places = r.places || []; usual = new Set(r.notes.map((n) => n.message)); errors = r.errors;
  readOnly = !!r.project && !alike(r.project, project); box.readOnly = readOnly;
  draw(); marked = ''; markPicked();
}
function stop(e) {
  failed = e.message; synced = null; box.value = ''; places = []; errors = []; notes = []; clash = false;
  shade.replaceChildren(); scroller.hidden = true; copyB.disabled = saveB.disabled = true; status.textContent = '';
  list.hidden = false; list.replaceChildren(h('p', {}, e.message), e.page && !state.locked ? h('button', { type: 'button', 'data-do': 'text-behaviour', onclick: () => { goToPage(e.page); showBehaviour(true); } }, 'Open Behaviour') : '');
}

// A pause or a new line starts a new undo step, so Undo takes back a bit at a time
function typed(e) {
  const now = Date.now(); if (now - last > 1200 || e?.inputType === 'insertLineBreak' || /Paste|Cut|Drop/.test(e?.inputType || '')) burst++; last = now;
  clearTimeout(timer); timer = setTimeout(apply, PAUSE); drawLines();
}
async function apply() {
  clearTimeout(timer); timer = 0;
  if (clash || failed) return;
  const text = box.value, { site, apps: parts } = splitApps(text);
  if (parts.length && !withApps && !await useApps(true)) { errors = [{ line: parts[0].line, text: `# App ${parts[0].name}`, message: 'An app’s text can’t be read here, only in the web version of Site Builder.' }]; return draw(); }
  let base = state.project, read = { errors: [], notes: [], changed: [] };
  if (withApps) { const { files, texts } = await written(base); read = readApps(base, parts, files, texts, appAi); base = { ...base, apps: read.apps }; }
  const r = readSiteText(site, { base });
  if (box.value !== text) return; // they've typed more, so another turn is coming
  errors = [...read.errors, ...r.errors].sort((a, b) => a.line - b.line); notes = [...read.notes, ...r.notes.filter((n) => !usual.has(n.message))];
  if (errors.length) return draw();
  places = r.places;
  if (read.changed.length || !alike(r.project, state.project)) {
    for (const s of read.changed) { const a = r.project.apps.find((x) => x.slug === s), file = read.files.get(s); a.data = (await keep(a.data)).data; apps.set(a.data, file); }
    if (box.value !== text) return;
    own = true;
    commit(() => { state.project = r.project; if (state.picked && !places.some((p) => p.node === state.picked)) state.picked = null; }, { key: 'text' + burst });
  }
  synced = (await written(state.project)).text; own = false; // the box keeps what they typed, even where the site would write it another way
  draw(); marked = ''; markPicked();
}

// ---- What's drawn ----
const BLOCK = /^( *)(?:- css|@inline-css|- html|- custom html):\s*$/i;
function drawLines() {
  let block = -1; const bad = new Set(errors.map((e) => e.line));
  shade.replaceChildren(...box.value.split('\n').map((text, i) => {
    const indent = /^ */.exec(text)[0].length;
    if (block >= 0 && text.trim() && indent < block) block = -1;
    const plain = block >= 0, head = BLOCK.exec(text); if (!plain && head) block = head[1].length + 2;
    return h('div', { class: 'row-line' + (bad.has(i + 1) ? ' to-fix' : ''), 'data-line': i + 1 }, h('span', { class: 'n' }, String(i + 1)), h('span', { class: 't' }, ...(plain ? [text] : colour(text)), text ? '' : '\u200b'));
  }));
}
function colour(text) {
  if (/^\s*\/\//.test(text)) return [h('span', { class: 'c-note' }, text)];
  if (/^\s*#/.test(text)) return [h('span', { class: 'c-tag' }, text)];
  const act = /^(\s*- )(Add class|Remove class|Toggle(?: class)?|Clear classes from|Match|Send to)(?= .*)(.*)$/.exec(text); // an event's action
  const [, lead, name, rest] = act || /^(\s*(?:[-*] )?)(@[\w-]+:|[A-Za-z][\w ]*?(?=[,:]|\s+(?:to|\S*[.\d"/])|$))?(.*)$/.exec(text) || [null, '', '', text];
  return [lead, name ? h('span', { class: /^@/.test(name) ? 'c-note' : 'c-tag' }, name) : '', ...rest.split(/("(?:[^"\\]|\\.)*")/).map((s, i) => (i % 2 ? h('span', { class: 'c-value' }, s) : s))];
}
function draw() {
  scroller.hidden = false; copyB.disabled = saveB.disabled = false; drawLines();
  const needs = errors.filter((e) => e.picture !== undefined), wrong = errors.filter((e) => e.picture === undefined), many = (n, one, more) => (n === 1 ? `1 ${one}` : `${n} ${more}`);
  status.textContent = clash ? '' : readOnly ? 'This site has something that text can’t hold yet, so this is only to read and copy.' : errors.length ? `${[wrong.length && many(wrong.length, 'line to fix', 'lines to fix'), needs.length && many(needs.length, 'picture to add', 'pictures to add')].filter(Boolean).join(' and ')}. The page stays as it was until then.`
    : lost.length && withApps ? `The file for ${lost.join(' and ')} isn’t in this browser, so its text isn’t here.` : '';
  const line = (e) => h('li', {}, h('button', { type: 'button', onclick: () => goTo(e.line) }, h('strong', {}, `Line ${e.line}`), ' ', e.message));
  list.replaceChildren(
    clash ? h('div', { class: 'text-clash' }, h('p', {}, 'The site changed while this text still had lines to fix. Which do you want to go on with?'), h('button', { type: 'button', 'data-do': 'text-site', onclick: () => { errors = []; clash = false; synced = null; box.value = ''; renderText(); } }, 'The site as it is now'), ' ', h('button', { type: 'button', 'data-do': 'text-mine', onclick: () => { clash = false; apply(); } }, 'My text')) : '',
    needs.length ? h('div', { class: 'text-needs' }, h('p', {}, h('strong', {}, 'Pictures this text needs')),
      h('ul', {}, needs.map((e) => h('li', {}, h('button', { type: 'button', onclick: () => goTo(e.line) }, h('strong', {}, `Line ${e.line}`), ' ', [e.picture, e.alt].filter(Boolean).join(': ')), h('button', { type: 'button', class: 'see', 'data-do': 'text-add-picture', onclick: () => add([e]) }, 'Add…')))),
      h('p', {}, needs.length > 1 ? h('button', { type: 'button', class: 'see', 'data-do': 'text-add-all', title: 'Files with the same names go in the right places', onclick: () => add(needs) }, 'Add several at once…') : '', ' ', h('button', { type: 'button', class: 'see', 'data-do': 'text-drawing', title: 'A ready-made drawing in each place, to change later', onclick: () => swapPictures(needs.map((e) => [e, 'river'])) }, 'Use a drawing for now'))) : '',
    wrong.length ? h('ul', {}, wrong.slice(0, 20).map((e) => line(e))) : '',
    notes.length && !clash ? h('ul', { class: 'text-notes' }, notes.slice(0, 10).map((n) => line(n))) : '');
  list.hidden = !list.childNodes.length || ![...list.childNodes].some((n) => n.textContent);
}
function goTo(n) {
  const all = box.value.split('\n'), from = all.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0);
  box.focus({ preventScroll: true }); box.setSelectionRange(from, from + (all[n - 1]?.length || 0)); see(n);
}
function see(n) { const row = shade.children[n - 1]; if (row) { const y = row.offsetTop; if (y < scroller.scrollTop || y > scroller.scrollTop + scroller.clientHeight - 60) scroller.scrollTop = Math.max(0, y - 60); } }
// The picked part's line is marked, and a click on a line picks its part
export function markPicked() {
  if (!shown() || failed || errors.length) return;
  const at = state.picked ? places.findIndex((p) => p.node === state.picked) : places.findIndex((p) => !p.node && p.page === page().id), key = `${state.picked} ${page().id}`;
  shade.querySelectorAll('.on').forEach((r) => r.classList.remove('on'));
  if (at < 0) return;
  shade.children[places[at].line - 1]?.classList.toggle('on', !!state.picked);
  if (key !== marked && document.activeElement !== box) see(places[at].line);
  marked = key;
}
function pickLine() {
  if (box.selectionStart !== box.selectionEnd || errors.length || timer) return;
  const n = box.value.slice(0, box.selectionStart).split('\n').length, at = places.findLast((p) => p.line <= n); if (!at) return;
  if (at.page && at.page !== page().id) goToPage(at.page);
  if (at.node !== state.picked) pick(at.node);
}

// ---- Keys: Tab indents, and Enter starts another line like the one above ----
let leaving = false;
const put = (text, a, b) => { box.setSelectionRange(a, b); if (!document.execCommand('insertText', false, text)) { box.setRangeText(text, a, b, 'end'); typed(); } }; // (so the browser's own undo still works)
function keys(e) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key)) { if (dirty()) e.stopPropagation(); return; } // take back typing that isn't on the page yet
  if (e.key === 'Escape') { leaving = true; return; }
  const out = leaving; leaving = false;
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || readOnly) return;
  const { selectionStart: a, selectionEnd: b, value } = box, from = value.lastIndexOf('\n', a - 1) + 1;
  if (e.key === 'Enter' && !e.shiftKey) {
    const [lead, dash] = /^ *(- )?/.exec(value.slice(from, a)), line = value.slice(from, a);
    e.preventDefault(); if (dash && line === lead && a === b && /^$/m.test(value.slice(a, a + 1).replace('\n', ''))) return put('', from, a); // Enter on an empty dash ends the list
    return put('\n' + (/^\s*(#|\/\/)/.test(line) ? '- ' : lead), a, b);
  }
  if (e.key !== 'Tab' || out) return;
  e.preventDefault();
  const end = value.indexOf('\n', b > a && value[b - 1] === '\n' ? b - 1 : b), to = end < 0 ? value.length : end, was = value.slice(from, to), now = e.shiftKey ? was.replace(/^ {1,2}/gm, '') : was.replace(/^(?=.)/gm, '  ');
  if (now === was) return;
  put(now, from, to); if (a === b) { const at = Math.max(from, a + now.length - was.length); box.setSelectionRange(at, at); } else box.setSelectionRange(from, from + now.length);
}

// ---- Pictures the text names that aren't in the site ----
function swapPictures(list) { // [[need, name]]: the name goes on its line
  const lines = box.value.split('\n');
  for (const [need, name] of list) lines[need.line - 1] = lines[need.line - 1].replace(/^(\s*\S+\s*image)\b[^,:]*/i, `$1 ${name}`);
  box.value = lines.join('\n'); burst++; apply();
}
const bare = (name) => slug(name.replace(/\.\w+$/, ''));
function add(needs) {
  pickPictures(needs.length > 1, async (files) => {
    const done = [], extra = [];
    for (const { fileName, data } of files) {
      const mine = needs.length === 1 ? needs : needs.filter((n) => bare(n.picture || n.alt) === bare(fileName)); if (!mine.length) { extra.push(fileName); continue; }
      const kept = await keep(data), file = uploadFileName(mine[0].picture || mine[0].alt.slice(0, 40) || fileName, kept.type, state.project.uploads);
      commit(() => { state.project.uploads = [...(state.project.uploads || []), { file, data: kept.data, type: kept.type, size: kept.size }]; });
      done.push(...mine.map((n) => [n, file]));
    }
    if (done.length) swapPictures(done);
    if (extra.length) say(`No line asks for ${extra.join(', ')}. The names have to match.`);
  }, say);
}

// ---- Out ----
async function copy() {
  let ok = true;
  try { await navigator.clipboard.writeText(box.value); } catch { const { selectionStart: a, selectionEnd: b } = box; box.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } box.setSelectionRange(a, b); }
  copyB.textContent = ok ? 'Copied' : 'Couldn’t copy'; setTimeout(() => { copyB.textContent = 'Copy'; }, 2500);
}
async function download() {
  const files = [], bytes = new TextEncoder().encode(box.value), name = slug(state.project.name) || 'my-site'; let missing = 0;
  for (const [folder, things] of [['images', state.project.uploads], ['sounds', state.project.sounds]]) for (const u of things || []) { const f = await uploadBytes(u); if (f) files.push({ name: `${folder}/${u.file}`, bytes: f.bytes }); else missing++; }
  const blob = files.length ? new Blob([makeZip([{ name: 'site.txt', bytes }, ...files])], { type: 'application/zip' }) : new Blob([bytes], { type: 'text/plain' }), file = files.length ? `${name}-text.zip` : `${name}.txt`;
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: file }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  say(`Downloaded ${file}.${files.length ? ' The text is in site.txt, with the pictures and sounds beside it.' : ''}${missing ? ` ${missing} ${missing === 1 ? 'file was' : 'files were'} missing from this browser.` : ''}`);
}
