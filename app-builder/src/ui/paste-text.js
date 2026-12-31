// New app from event text (2.4.0; extended in §17 with Copy errors for AI + Embed HTML fence extraction):
// paste an app written as event text (from the Text view, a lesson or an AI chat), press Read it, and if every line
// reads, Make the app. A line that can't be read stops it. Lines written an old way still read, with a note and Fix
// these. The app you had goes into Recent, as with New.
// Small slips that can only mean one thing are put right in the box, and shown (core/mend.js); Put them back undoes it.
// An app that reads is then tried (2.9.0, core/try-app.js): it only says Ready if nothing broke. It can still be made.
// Built with text nodes only (the pasted text is shown back).
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { readEventText, applyFixes } from '../core/event-text-read.js';
import { readAndMend, saysMended } from '../core/mend.js';
import { extractEmbedBlocks, hasNoApp, formatErrorsForAi, formatProblemsForAi, attachEmbedPages } from '../core/ai-prompt.js';
import { problemsIn, saysTried, tryApp } from '../core/try-app.js';
import { keepReadyMade } from '../core/ready-made.js';
import { useExtensions } from '../core/extensions.js';
import { keepSources } from '../core/online-source.js';
import { copyText } from './event-text-view.js';
import { planIn, readPlan, planGaps, gapsForAi, starterText, checkPlan, missingForAi } from '../core/app-plan.js';
import { planView, planCheckView, planPieceView } from './plan-view.js';
import { planHowto, stopWords, checkPiece } from '../edu/plan-howto.js';
import { rememberStore } from '../run-engine.js';

const listed = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// What the open app has kept while running that this one also remembers, by name
function keptNames(project, current) {
  const st = rememberStore();
  return project.variables.filter((v) => v.remember && current.variables.some((c) => c.name === v.name && c.remember && !!c.table === !!v.table) && st.load(v.name) !== undefined).map((v) => v.name);
}
function events(list) { let n = 0; for (const e of list || []) if (e.comment == null) n += 1 + events(e.children); return n; }

// Shared paste-and-validate panel reused by both openPasteText and the Create with AI dialog.
// keepExtensions: from an AI, only the extensions its app uses are turned on, beside these (the open app's). null: also any the text names
// readyMade: the app whose ready-made components are kept when the text names them (their settings aren't in the text)
// project: the open app, whose records the new one can use. sameApp(): true when this is known to be a new version of it; an
// app with its name is taken to be one too. When there are records, a tick box shows which, to change
// open: the open app. A table "(from a Google Sheet)" with the same name as one of its tables keeps that sheet
// A plan (core/app-plan.js) instead of an app: it's drawn, and Make these screens makes its starter app. look(): the size and theme for it.
// An app made from a plan is checked against it when a new version of it comes back. piece(): the one job that was asked for, or '' for all of it
export function buildPastePanel({ onMake, onDone, keepExtensions = null, open = null, readyMade = open, project: current = open, sameApp = () => false, look = () => ({}), piece = () => '' }) {
  let plan = null, gaps = [], lost = []; // the plan pasted and what's worth sorting out in it, or what an app has left out of its plan
  let read = null, problems = [];
  let extractedEmbeds = [];
  let mended = [], before = ''; // the slips put right, and what the box said before
  let asWritten = false; // Put them back was pressed: read it exactly as it is
  let keep = false; // use the open app's records
  let parsedText = '';
  const box = h('textarea', { class: 'paste-text', 'data-ab': 'paste-text', rows: 13, spellcheck: 'false', 'aria-label': 'Event text',
    placeholder: '# App My app\n\n# Screen Home\n\n- SaveButton: button "Save"\n\n## SaveButton clicked\n- Show SaveButton' });
  const out = h('div', { class: 'paste-out', 'data-ab': 'paste-out', 'aria-live': 'polite' });
  const readBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-read' }, 'Read it');
  const fixBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-fix', hidden: true, title: 'Rewrite the old lines the new way' }, 'Fix these');
  const copyErrBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-copy-errors', hidden: true, title: 'Copy the error list to paste back into your AI chat' }, 'Copy errors for AI');
  const makeBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'paste-make', disabled: true }, 'Make the app');

  const line = (cls, item, extra) => h('li', { class: cls },
    h('span', { class: 'paste-where' }, `Line ${item.line}`), ' ', h('code', {}, item.text.trim()), h('br'), item.message, extra || '');

  // with something broken, sending it back is the button to press; making it is still there
  const offer = () => {
    const wrong = problems.length + lost.length;
    makeBtn.textContent = plan ? 'Make these screens' : wrong ? 'Make it anyway' : 'Make the app';
    makeBtn.classList.toggle('primary', !wrong); copyErrBtn.classList.toggle('primary', !!wrong);
  };

  // what was put right: what it said, and what it says now. In the box too, so what's there is what gets made
  const mendedView = () => h('div', { 'data-ab': 'paste-mended' },
    h('p', { class: 'muted' }, saysMended(mended), ' ', before ? h('button', { class: 'paste-back', type: 'button', 'data-ab': 'paste-put-back', onclick: () => { box.value = before; mended = []; before = ''; asWritten = true; show(); } }, `Put ${mended.length === 1 ? 'it' : 'them'} back`) : ''),
    h('ul', { class: 'paste-list' }, ...mended.map((m) => h('li', { class: 'mended' }, h('span', { class: 'paste-where' }, `Line ${m.line}`), ' ', h('del', {}, h('code', {}, m.was.trim())), h('br'),
      m.now.trim() ? h('span', { class: 'paste-fix' }, '→ ', h('code', {}, m.now.trim()), h('br')) : '', `${m.message}.`))));
  // a likely change to a line that can't be read: only made if it's pressed
  const maybeView = (e) => (e.maybe && box.value.includes(parsedText) ? h('span', { class: 'paste-maybe' }, h('br'), `${e.maybe.message}${/[.?]$/.test(e.maybe.message) ? '' : '.'} `,
    h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-maybe', onclick: () => { before ||= box.value; box.value = box.value.replace(parsedText, () => e.maybe.text); show(); } }, 'Change it to ', h('code', {}, e.maybe.now.trim()))) : '');

  const show = () => {
    let raw = box.value;
    if (!raw.trim()) { out.replaceChildren(h('p', { class: 'muted' }, 'Paste some event text first.')); return; }
    plan = null; gaps = []; lost = [];
    const planned = planIn(raw);
    if (planned) { showPlan(planned); return; }
    const { text, embeds } = extractEmbedBlocks(raw);
    extractedEmbeds = embeds;
    parsedText = text;
    read = asWritten ? readEventText(text) : readAndMend(text); problems = [];
    if (read.mended?.length) {
      mended = [...mended.filter((m) => !read.mended.some((x) => x.line === m.line)), ...read.mended].sort((a, b) => a.line - b.line);
      if (raw.includes(text)) { before ||= raw; box.value = raw = raw.replace(text, () => read.text); parsedText = read.text; }
    }
    const { project, errors, notes, uploads } = read;
    const parts = [];
    const noApp = errors.length > 0 && hasNoApp(text);
    if (noApp) {
      parts.push(h('p', { class: 'paste-bad', 'data-ab': 'paste-no-app' }, 'There’s no app in this yet. If your AI is asking you something, answer it in the AI chat, then paste the reply that has the app. An app starts with a line like ', h('code', {}, '# App My app'), '.'));
    } else if (errors.length) {
      parts.push(h('p', { class: 'paste-bad' }, `${count(errors.length, 'line')} can’t be read yet. Fix ${errors.length === 1 ? 'it' : 'them'} in the box (or copy the errors back to your AI chat) and press Read it again.`),
        errors.some((e) => /^There's no (function|screen) called/.test(e.message)) ? h('p', { 'data-ab': 'paste-cut' }, 'Part of the app is missing. If the reply stopped early, or was copied before it finished, copy it again first.') : '',
        h('ul', { class: 'paste-list' }, ...errors.map((e) => line('bad', e, maybeView(e)))));
    } else {
      const objects = project.screens.reduce((n, s) => n + s.objects.length, 0);
      const evs = project.screens.reduce((n, s) => n + events(s.events), events(project.allScreens.events)) + project.functions.reduce((n, f) => n + events(f.events), 0);
      const embedNote = embeds.length ? ` and ${count(embeds.length, 'embedded HTML page')}` : '';
      attachEmbedPages(project, embeds);
      keepReadyMade(project, readyMade, uploads);
      const sheets = keepSources(project, open);
      const uses = useExtensions(project, keepExtensions || project.extensions || []);
      const tried = tryApp(project);
      problems = problemsIn(tried, read);
      const what = `“${project.name}”, with ${count(project.screens.length, 'screen')}, ${count(objects, 'object')}, ${count(evs, 'event')}${embedNote}.`;
      if (problems.length) {
        parts.push(h('p', { class: 'paste-bad' }, `It reads, but ${problems.length === 1 ? 'something isn’t' : `${problems.length} things aren’t`} right yet. Fix ${problems.length === 1 ? 'it' : 'them'} in the box (or copy the errors back to your AI chat) and press Read it again.`),
          h('ul', { class: 'paste-list' }, ...problems.map((p) => { const message = p.did ? `When ${p.did}: ${p.message}` : p.message; return p.line ? line('bad', { ...p, message }) : h('li', { class: 'bad' }, message); })));
      } else parts.push(h('p', { class: 'paste-ok' }, `Ready: ${what}`), h('p', { class: tried.dead.length ? '' : 'muted', 'data-ab': 'paste-tried' }, saysTried(tried)));
      if (open?.plan && (sameApp() || sameName(project.name, open.name))) {
        project.plan = open.plan;
        const agreed = readPlan(open.plan), check = checkPlan(agreed, project), used = planHowto(agreed, project);
        // the steps from the plan, now in this app. A how-to someone has changed is theirs, so it stays
        const howto = open.howto && open.howto !== planHowto(agreed, open).script ? open.howto : used.script;
        if (howto) project.howto = howto;
        if (piece()) { const part = checkPiece(agreed, project, open, piece()); lost = part.missing; parts.push(planPieceView(piece(), part)); }
        else {
          check.found.push(...used.works.map((w) => `“${w}”, step by step`)); check.missing.push(...used.stops.map(stopWords));
          lost = check.missing;
          parts.push(planCheckView(check));
        }
      }
      if (sheets.kept.length) parts.push(h('p', { class: 'muted', 'data-ab': 'paste-sheets' }, `${listed(sheets.kept)} still read${sheets.kept.length === 1 ? 's' : ''} the Google Sheet you connected.`));
      if (sheets.missing.length) parts.push(h('p', { class: 'muted', 'data-ab': 'paste-sheets' }, `${listed(sheets.missing)} read${sheets.missing.length === 1 ? 's' : ''} a Google Sheet, but none is connected yet. Make the app, then choose Set up beside the table.`));
      const kept = current ? keptNames(project, current) : [];
      keep = !!current && (sameApp() || sameName(project.name, current.name));
      if (kept.length) parts.push(h('label', { class: 'ai-check', 'data-ab': 'paste-records' },
        h('input', { type: 'checkbox', checked: keep, 'data-ab': 'paste-keep-records', onchange: (e) => { keep = e.target.checked; } }),
        h('span', {}, `Keep the records you’ve added to “${current.name}” (${listed(kept)}). Untick this if it’s a different app.`)));
      if (uses.length) parts.push(h('p', { class: 'muted', 'data-ab': 'paste-extensions' }, `It uses ${listed(uses)}, so ${uses.length === 1 ? 'that extension is' : 'those extensions are'} turned on.`));
    }
    if (mended.length && !noApp) parts.push(mendedView());
    if (notes.length && !noApp) {
      parts.push(h('p', { class: 'muted' }, `${count(notes.length, 'line')} ${notes.length === 1 ? 'is' : 'are'} written an older way. ${notes.length === 1 ? 'It still works' : 'They still work'}; Fix these writes ${notes.length === 1 ? 'it' : 'them'} the new way.`),
        h('ul', { class: 'paste-list' }, ...notes.map((n) => line('note', n, n.fix != null ? h('span', { class: 'paste-fix' }, h('br'), '→ ', h('code', {}, n.fix.trim())) : ''))));
    }
    const embedNames = new Set([...embeds, ...(project?.pages || [])].map((e) => e.name));
    const missingUploads = uploads.filter((u) => !(u.kind === 'page' && embedNames.has(u.name)));
    if (missingUploads.length) {
      parts.push(h('p', { class: 'muted' }, `The text names uploads, but their files aren’t in it: ${missingUploads.map((u) => `${u.kind} ${u.name}`).join(', ')}. Upload them again with the same names after the app is made.`));
    }
    out.replaceChildren(...parts);
    fixBtn.hidden = noApp || !raw.includes(parsedText) || !notes.some((n) => n.fix != null);
    copyErrBtn.hidden = noApp || (!errors.length && !problems.length && !lost.length);
    offer();
    copyErrBtn.textContent = copyWords();
    makeBtn.disabled = errors.length > 0;
  };

  const copyWords = () => (plan ? 'Copy these for AI' : !problems.length && lost.length ? 'Copy what’s missing for AI' : 'Copy errors for AI');
  function showPlan(text) {
    plan = readPlan(text); gaps = planGaps(plan);
    const made = plan.screens.length ? readEventText(starterText(plan, look())) : null; // it can always be read: tests/app-plan.test.js
    read = made && !made.errors.length ? made : null;
    if (read) { read.project.plan = text; const { script } = planHowto(plan, read.project); if (script) read.project.howto = script; }
    out.replaceChildren(planView(plan, gaps));
    fixBtn.hidden = true; copyErrBtn.hidden = !gaps.length; copyErrBtn.textContent = copyWords();
    offer(); makeBtn.disabled = !read;
    out.scrollIntoView({ block: 'start' });
  }

  readBtn.addEventListener('click', show);
  fixBtn.addEventListener('click', () => {
    box.value = box.value.replace(parsedText, () => applyFixes(parsedText, read.notes));
    show();
  });
  copyErrBtn.addEventListener('click', async () => {
    if (!read?.errors?.length && !problems.length && !gaps.length && !lost.length) return;
    const ok = await copyText(gaps.length ? gapsForAi(gaps) : problems.length ? [formatProblemsForAi(problems, mended), ...(lost.length ? [missingForAi(lost)] : [])].join('\n\n') : lost.length ? missingForAi(lost) : formatErrorsForAi(read.errors, read.notes, mended));
    copyErrBtn.textContent = !ok ? 'Couldn’t copy' : gaps.length || (lost.length && !problems.length) ? 'Copied' : 'Copied errors';
  });
  box.addEventListener('input', () => { read = null; problems = []; plan = null; gaps = []; lost = []; extractedEmbeds = []; mended = []; before = ''; asWritten = false; makeBtn.disabled = true; offer(); fixBtn.hidden = true; copyErrBtn.hidden = true; });
  makeBtn.addEventListener('click', () => {
    if (!read || read.errors.length) return;
    attachEmbedPages(read.project, extractedEmbeds);
    onDone?.();
    onMake(read.project, { records: !plan && keep ? 'same' : 'new' }, { fromPlan: !!plan, piece: !plan && open?.plan ? piece() : '' });
  });

  return {
    box, out,
    buttons: [readBtn, fixBtn, copyErrBtn, h('span', { class: 'spacer' }), makeBtn],
    focus: () => box.focus(),
  };
}

export function openPasteText({ onMake, open = null, readyMade = open, project = open }) {
  let closeFn = null;
  const panel = buildPastePanel({ onMake, open, readyMade, project, onDone: () => closeFn?.() });
  const { close } = modal('New app from event text', [
    h('p', { class: 'muted' }, 'Paste an app written as event text: from the Text view, a lesson or an AI chat. It becomes a new app, and the one you have now goes into Recent.'),
    panel.box, panel.out,
  ], panel.buttons);
  closeFn = close;
  panel.focus();
}
