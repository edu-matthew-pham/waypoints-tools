// Events tab: the editable event sheet beside a live preview of the app.
// Edit a row and the preview restarts (unless switched off); rows flash as they fire;
// the pick button on object dropdowns lets you click the object in the preview.
import { computedNotes } from '../core/computed.js';
import { h } from '../ui/dom.js';
import { Runner } from '../run-engine.js';
import { scopeFor, exprScopeFor } from '../core/project.js';
import { allObjectsScreen, sharedEventsFor } from '../core/shared.js';
import { showsAsList, givesValue, missingObjectNotes } from '../core/functions.js';
import { newEvent } from '../core/project.js';
import { renameParam, addParam, removeParam, paramNamesTaken, nameProblem } from '../core/rename.js';
import { renameInput } from '../ui/rename-input.js';
import { openPasteText } from '../ui/paste-text.js';
import { openAiCreateDialog } from '../ui/ai-create-dialog.js';
import { S, screen, hooks, showAllScreens, showFunctions, showText, openFunction, openCode } from '../state.js';
import { eventText, sheetEventText } from '../core/event-text.js';
import { applyFixes } from '../core/event-text-read.js';
import { drawEventText, copyText } from '../ui/event-text-view.js';
import { nestLevels, TEXT_LEVELS } from '../core/sheet-hints.js';
import { createEventTextEditor, buildSnippetPalette } from '../ui/event-text-editor.js';
import { createCodePartEditor } from '../ui/code-part-editor.js';
import { createRulesPanel } from '../ui/rules-panel.js';
import { createHowItWorks } from '../ui/how-it-works.js';
import { appTests } from '../edu/app-tests.js';
import { History } from '../edu/history.js';
import { historyView } from '../ui/history-view.js';

export function initEvents(root) {
  // the app's own tests (Tests tab): how many pass, shortly after each edit; click to see them
  const testsBadge = h('button', { class: 'tests-badge', type: 'button', 'data-ab': 'tests-badge', hidden: true, title: 'Your tests: open the Tests tab', onclick: () => hooks.setTab('tests') });
  let badgeTimer = null;
  const drawBadge = () => {
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => {
      const run = appTests(S.project);
      testsBadge.hidden = !run.results.length && !run.sketches.length;
      if (testsBadge.hidden) return;
      const all = run.results.length > 0 && run.passed === run.results.length;
      testsBadge.classList.toggle('ok', all && !run.sketches.length);
      testsBadge.textContent = [run.results.length ? `Tests ${run.passed} of ${run.results.length}${all ? ' ✓' : ''}` : 'Tests', run.sketches.length ? `${run.sketches.length} planned` : ''].filter(Boolean).join(' · ');
    }, 300);
  };
  const hint = h('p', { class: 'hint' });
  // which sheet: this screen's, or the All screens sheet (Level 3+)
  const whichBar = h('div', { class: 'which-sheet', role: 'group', 'aria-label': 'Which event sheet' });
  const drawWhich = (fn, code) => {
    whichBar.hidden = !showAllScreens() && !fn && !code;
    const btn = (id, label, title, ab = 'sheet:' + id) => h('button', { class: 'seg' + (S.sheet === id ? ' on' : ''), type: 'button', 'data-ab': ab, 'aria-pressed': String(S.sheet === id), title,
      onclick: () => { if (S.sheet !== id) { S.sheet = id; hooks.refresh(); } } }, label);
    whichBar.replaceChildren(...[
      btn('screen', `This screen: ${screen().name}`, 'Events that run only on this screen'),
      showAllScreens() ? btn('all', 'All screens', 'Events that run on every screen (like a Home button), before each screen’s own') : null,
      fn ? btn('fn:' + fn.id, `Function: ${fn.name}`, 'The actions this function does when an event calls it', 'sheet:function') : null,
      code ? btn('code:' + code.id, `Code: ${code.name}`, 'The function you write in Python or JavaScript', 'sheet:code') : null].filter(Boolean));
  };
  // A function's name line: its parameters (click one to rename it) and + Parameter. Below, small quiet buttons open
  // up the extra parts when a student needs them: + Condition, Give back a value, Only the picked ones.
  const fnBar = h('div', { class: 'fn-bar', hidden: true });
  let renamingParam = null, addingParam = false;
  const drawFnBar = (fn) => {
    fnBar.hidden = !fn;
    if (!fn) { fnBar.replaceChildren(); return; }
    const chip = (p) => (renamingParam === p
      ? renameInput({ value: p, label: 'Parameter name', notify: hooks.notify, taken: paramNamesTaken(S.project, fn),
        onDone: () => { renamingParam = null; hooks.refresh(); },
        onSave: (v) => { renameParam(S.project, fn.name, p, v); renamingParam = null; hooks.commit(); } })
      : h('span', { class: 'param-chip' },
        h('button', { class: 'link-name', type: 'button', 'data-ab': 'param-name:' + p, title: 'Click to rename (the function and its calls are updated too)', onclick: () => { renamingParam = p; hooks.refresh(); } }, p),
        h('button', { class: 'icon danger', type: 'button', 'data-ab': 'param-remove:' + p, title: `Remove ${p} (calls lose its value)`, 'aria-label': `Remove parameter ${p}`,
          onclick: () => { removeParam(S.project, fn.name, p); hooks.commit(); } }, '\u00d7')));
    const adder = addingParam ? (() => {
      const input = h('input', { class: 'ctl rename', placeholder: 'name', 'aria-label': 'New parameter name', 'data-ab': 'param-new', spellcheck: 'false', autocomplete: 'off' });
      let done = false;
      const finish = (save) => {
        if (done) return; done = true; addingParam = false;
        const v = input.value.trim();
        if (save && v) {
          const why = nameProblem(v, paramNamesTaken(S.project, fn));
          if (why) { hooks.notify(why); hooks.refresh(); return; }
          addParam(S.project, fn.name, v); hooks.commit(); return;
        }
        hooks.refresh();
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } });
      input.addEventListener('blur', () => finish(true));
      queueMicrotask(() => input.focus());
      return input;
    })() : h('button', { class: 'mini', type: 'button', 'data-ab': 'add-param', title: 'A value the call gives the function, like the text to save', onclick: () => { addingParam = true; hooks.refresh(); } }, '+ Parameter');
    const list = showsAsList(fn);
    const extra = (ab, label, title, onclick) => h('button', { class: 'fn-extra', type: 'button', 'data-ab': ab, title, onclick }, label);
    fnBar.replaceChildren(
      h('div', { class: 'fn-sig' }, h('strong', { class: 'fn-name' }, fn.name), h('span', { class: 'lbl' }, '('), ...fn.params.map(chip), adder, h('span', { class: 'lbl' }, ')')),
      h('div', { class: 'fn-extras' }, ...[
        list ? extra('fn-add-check', '+ Condition', 'Only do some actions if something is true. The function becomes a small event sheet (with sub-events and Otherwise).',
          () => { fn.asSheet = true; hooks.commit(); }) : null,
        !givesValue(fn) ? extra('fn-give-value', '+ Give back a value', `Lets ${fn.name}(…) be used in a value box, like Total(price, qty). Adds a "Set return value" action to fill in.`,
          () => { const event = fn.events.findLast((row) => row.comment == null) || newEvent();
            if (!fn.events.includes(event)) fn.events.push(event);
            event.actions.push({ type: 'setReturn', value: '' });
            hooks.commit(); }) : null,
        h('label', { class: 'fn-extra check' + (fn.copyPicked ? ' on' : ''), title: 'Ticked: the function works only on the objects the calling event picked (like the clicked Tile). Not ticked: it starts with every copy.' },
          h('input', { type: 'checkbox', 'data-ab': 'copy-picked', checked: !!fn.copyPicked, onchange: (e) => { if (e.target.checked) fn.copyPicked = true; else delete fn.copyPicked; hooks.commit(); } }),
          'Only the picked ones'),
      ].filter(Boolean)));
  };
  // Blocks / Text (Level 4, or a lesson turns it on): the text is read-only for now (ROADMAP § 14, step 1)
  const viewBar = h('div', { class: 'view-switch', role: 'group', 'aria-label': 'Show the events as' });
  const drawView = () => {
    viewBar.hidden = !showText();
    const btn = (id, label, title) => h('button', { class: 'seg' + (S.sheetView === id ? ' on' : ''), type: 'button', 'data-ab': 'view:' + id, 'aria-pressed': String(S.sheetView === id), title,
      onclick: () => { if (S.sheetView !== id) { S.sheetView = id; jumping = true; try { hooks.refresh(); } finally { jumping = false; } } } }, label); // reading it another way: the app, and its history, carry on
    viewBar.replaceChildren(
      btn('blocks', 'Blocks', 'Edit the events as blocks'),
      btn('text', 'Text', 'Read the events as text, and copy them'),
      btn('how', 'How it works', 'Read the whole app in plain words, with no AI'));
  };
  const textOut = h('div', { class: 'event-text', 'data-ab': 'event-text', role: 'region', 'aria-label': 'Events as text', tabindex: '0' });
  const textEditorHost = h('div', { class: 'event-text-ed', 'data-ab': 'event-text-editor', hidden: true });
  const textStatus = h('div', { class: 'et-status', 'data-ab': 'text-status', hidden: true });
  let shownText = '', curTarget = null, textEditor = null, fromTextEdit = false;
  const currentTarget = () => {
    const fn = openFunction();
    return fn ? { fn } : S.sheet === 'all' ? { all: true } : { screen: screen() };
  };
  const palette = buildSnippetPalette((code) => textEditor?.insertSnippet(code));
  const ensureEditor = () => {
    if (textEditor) return textEditor;
    textEditor = createEventTextEditor(textEditorHost, {
      getCtx: () => ({ project: S.project, target: curTarget || currentTarget(), readonly: !!S.textWhole }),
      onStatus: (res, text) => {
        if (!res || S.textWhole) { textStatus.hidden = true; return; }
        shownText = text;
        if (res.errors.length) {
          textStatus.hidden = false;
          textStatus.className = 'et-status bad';
          textStatus.replaceChildren(h('span', {}, `${res.errors.length} ${res.errors.length === 1 ? 'problem' : 'problems'} (line ${res.errors[0].line}: ${res.errors[0].message}) — fix to update blocks.`));
        } else if (res.notes.length) {
          const fixable = res.notes.some((n) => n.fix != null);
          textStatus.hidden = false;
          textStatus.className = 'et-status warn';
          textStatus.replaceChildren(
            h('span', {}, `${res.notes.length} ${res.notes.length === 1 ? 'note' : 'notes'}: ${res.notes[0].message}`),
            fixable ? h('button', { class: 'btn small', type: 'button', onclick: () => textEditor.setText(applyFixes(text, res.notes)) }, 'Fix these') : null);
        } else {
          textStatus.hidden = false;
          textStatus.className = 'et-status ok';
          textStatus.textContent = '✓ Valid — synced with Blocks and Preview';
        }
      },
      onApply: (res) => {
        const tgt = curTarget || currentTarget();
        if (tgt.fn) { tgt.fn.events = res.events; if (res.asSheet) tgt.fn.asSheet = true; }
        else if (tgt.all) { (S.project.allScreens ||= { events: [] }).events = res.events; }
        else if (tgt.screen) { tgt.screen.events = res.events; }
        fromTextEdit = true;
        hooks.commit('text');
        fromTextEdit = false;
      },
    });
    return textEditor;
  };
  const wholeBox = h('input', { type: 'checkbox', 'data-ab': 'text-whole', onchange: (e) => { S.textWhole = e.target.checked; hooks.refresh(); } });
  const copyBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'text-copy', title: 'Copy this text, to paste into a document or a chat',
    onclick: async () => hooks.notify((await copyText(shownText)) ? 'Copied the text.' : 'Couldn’t copy. Select the text and press Ctrl+C.') }, 'Copy');
  // New app from text (2.4.0): paste event text, read it, make it a new app (ui/paste-text.js)
  const pasteBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'text-paste', title: 'Paste an app written as event text (from a lesson or an AI chat) and make it a new app',
    onclick: () => openPasteText({ readyMade: S.project, project: S.project, onMake: hooks.madeApp }) }, 'New app from text…');
  const aiEditBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'text-ai-edit', title: 'Copy an AI prompt with this app’s Event Text to request changes, or paste an updated reply',
    onclick: () => openAiCreateDialog({ project: S.project, mode: 'edit', notify: hooks.notify, onMake: (p, opts, how) => hooks.madeApp(p, opts, how, 'Loaded updated app from text. The app you had is in Recent.') }) }, 'Edit with AI…');
  const textBar = h('div', { class: 'text-bar' },
    h('label', { class: 'check-inline', title: 'The app’s settings, variables, objects and every sheet' }, wholeBox, 'Whole app'), aiEditBtn, pasteBtn, copyBtn);
  const textPane = h('div', { class: 'text-pane', hidden: true }, textBar, palette, textStatus, textEditorHost, textOut);
  const codePane = h('div', { class: 'code-pane', 'data-ab': 'code-pane', hidden: true });
  let codeEditor = null; // made the first time a code part is opened
  const sheet = document.createElement('event-sheet');
  const rulesPanel = createRulesPanel({
    onCommit: () => hooks.commit(),
    onOpenObject: (obj) => { if (obj?.instances?.[0]) { S.selId = obj.instances[0].id; hooks.setTab('design'); } },
    onJumpEvent: (eventId) => {
      const row = sheet.querySelector(`[data-id="${eventId}"], [data-event-id="${eventId}"]`);
      row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      sheet.flash(eventId);
    },
    onNotify: (msg) => hooks.notify(msg),
  });
  const howView = createHowItWorks({ onNotify: (msg) => hooks.notify(msg) });
  const banner = h('div', { class: 'pick-banner', hidden: true }, 'Click an object in the preview to choose it. Esc to cancel.');
  const stageHost = h('div', { class: 'stage-host' });
  const problems = h('div', { class: 'problems' });
  let active = false, auto = true, timer = 0, pickCancel = null;

  // What just happened: everything the running app did, to look back through (a list, or a trace table)
  let jumping = false;
  const history = new History({ onChange: () => past.draw() });
  const past = historyView(history, { notify: hooks.notify,
    canAsk: () => !S.locked && (S.rf?.level ?? 4) >= 4, // as Edit with AI
    onPaste: () => openAiCreateDialog({ project: S.project, mode: 'edit', tab: 'paste', notify: hooks.notify, onMake: (p, opts, how) => hooks.madeApp(p, opts, how, 'Loaded the changed app. The app you had is in Recent.') }),
    onOpen: (at) => {
    jumping = true; // only the sheet changes: the app, and its history, carry on
    if (at.screen) S.screenId = at.screen;
    S.sheet = at.sheet; S.sheetView = 'blocks';
    try { hooks.refresh(); } finally { jumping = false; }
    const row = sheet.querySelector(`.ev[data-id="${CSS.escape(at.id)}"]`);
    row?.scrollIntoView({ block: 'center' }); row?.classList.add('found');
    setTimeout(() => row?.classList.remove('found'), 2500);
  } });
  const runner = new Runner(stageHost, { history, problems, flash: (id) => sheet.flash(id), falseAt: (id, i) => sheet.falseAt(id, i) });
  const restart = () => { if (active) { cancelPick(); runner.start(S.project, S.screenId); } };
  const later = () => { if (jumping) return; clearTimeout(timer); if (auto) timer = setTimeout(restart, 250); };

  const autoBox = h('input', { type: 'checkbox', checked: true, onchange: (e) => { auto = e.target.checked; } });
  const modeBtn = h('button', { class: 'seg', type: 'button', 'aria-pressed': 'true' });
  const drawMode = () => {
    modeBtn.textContent = S.guided ? 'Guided \u2713 \u00b7 switch to quick edit' : 'Quick edit \u00b7 switch to guided';
    modeBtn.setAttribute('aria-pressed', String(S.guided));
  };
  modeBtn.addEventListener('click', () => {
    S.guided = !S.guided;
    try { localStorage.setItem('appbuilder.guided', S.guided ? 'guided' : 'quick'); } catch { /* ignore */ }
    drawMode(); hooks.refresh();
  });
  drawMode();
  // The guide, "Blocks and event text" (guide/, built with App Builder by tools/build.mjs): what every block does, as a
  // block and as event text, with a Try it app. The copy beside this page on the tools site (so it matches this
  // version); the live one when App Builder runs from somewhere else (a lesson's copy).
  const guideLink = h('a', { class: 'guide-link', 'data-ab': 'blocks-guide', target: '_blank', rel: 'noopener',
    href: /\/app-builder\/(index\.html)?$/.test(location.pathname) ? 'guide/' : 'https://tools.learningwaypoints.com/app-builder/guide/',
    title: 'Every block: what it does, as a block and as event text, with a Try it app (opens in a new tab)' }, 'Blocks guide ↗');
  root.append(
    h('div', { class: 'sheet-col' }, viewBar, whichBar, fnBar, h('div', { class: 'sheet-bar' }, hint, testsBadge, guideLink, modeBtn), rulesPanel.el, sheet, textPane, howView.el, codePane),
    h('div', { class: 'preview-col' },
      h('div', { class: 'run-bar' },
        h('button', { class: 'btn', 'data-ab': 'restart', onclick: restart }, '↻ Restart'),
        h('label', { class: 'check-inline' }, autoBox, 'Restart when I edit')),
      banner, stageHost,
      problems), past.el);

  runner.stage.fitTo(root.querySelector('.preview-col'), () => Math.max(220, innerHeight - 200 - (past.el.classList.contains('shut') ? 0 : past.el.offsetHeight - 30)));
  sheet.addEventListener('sheetchange', () => hooks.commit('sheet'));
  sheet.addEventListener('pickobject', (e) => beginPick(e.detail));

  function beginPick({ kinds, apply, cancel }) {
    if (!active || !runner.rt) { cancel?.(); return; }
    pickCancel = cancel;
    banner.hidden = false;
    runner.stage.setPick((id) => {
      const rt = runner.rt;
      const inst = rt?.byId.get(id);
      if (!inst) return;
      if (rt.screenId !== screen().id) { hooks.notify('The preview is on a different screen. Press Restart, then pick again.'); endPick(); return; }
      if (kinds && !kinds.includes(inst.kind)) { hooks.notify(`That isn’t the right kind of object here (needs: ${kinds.join(', ')}).`); return; }
      pickCancel = null; endPick();
      apply(inst.object);
    });
  }
  function endPick() { banner.hidden = true; runner.stage.setPick(null); }
  function cancelPick() { const c = pickCancel; pickCancel = null; endPick(); c?.(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !banner.hidden) cancelPick(); });

  return {
    render(source) {
      drawBadge();
      const fn = openFunction(), code = openCode();
      if ((S.sheet === 'all' && !showAllScreens()) || (S.sheet.startsWith('fn:') && !fn) || (S.sheet.startsWith('code:') && !code)) S.sheet = 'screen';
      codePane.hidden = !code;
      if (code) {
        viewBar.hidden = sheet.hidden = modeBtn.hidden = textPane.hidden = rulesPanel.el.hidden = howView.el.hidden = true;
        drawWhich(null, code); drawFnBar(null);
        hint.textContent = `${code.name} is a function you write yourself. Your events give it values and use its answer. It can’t see the screen or use the internet.`;
        codeEditor ||= createCodePartEditor(codePane);
        codeEditor.show(code);
        if (active) later();
        return;
      }
      codeEditor?.hide();
      if ((S.sheetView === 'text' || S.sheetView === 'how') && !showText()) S.sheetView = 'blocks';
      const asText = S.sheetView === 'text', asHow = S.sheetView === 'how';
      drawView();
      drawWhich(fn);
      drawFnBar(asText || asHow ? null : fn);
      const all = S.sheet === 'all';
      const showRules = !asText && !asHow && !fn && !all && (!S.rf || (S.rf.level ?? 4) >= 4);
      sheet.hidden = asText || asHow; modeBtn.hidden = asText || asHow; textPane.hidden = !asText; howView.el.hidden = !asHow; rulesPanel.el.hidden = !showRules;
      whichBar.classList.toggle('dim', (asText && S.textWhole) || asHow);
      if (asHow) {
        hint.textContent = 'A plain-language read-through of every rule and event in this app.';
        howView.render(S.project);
        if (active) later();
        return;
      }
      if (asText) {
        wholeBox.checked = S.textWhole;
        aiEditBtn.hidden = !!S.locked || (S.rf?.level ?? 4) < 4;
        curTarget = fn ? { fn } : all ? { all } : { screen: screen() };
        if (S.textWhole) {
          shownText = eventText(S.project);
          textEditorHost.hidden = true; delete textEditorHost.dataset.ab;
          palette.hidden = true; textStatus.hidden = true;
          textOut.hidden = false; textOut.dataset.ab = 'event-text';
          drawEventText(textOut, shownText);
          hint.textContent = 'The whole app as text (read-only). Untick “Whole app” to edit this sheet’s events directly, or use New app from text…';
        } else {
          const fresh = sheetEventText(S.project, curTarget);
          textOut.hidden = true; delete textOut.dataset.ab;
          textEditorHost.hidden = false; textEditorHost.dataset.ab = 'event-text';
          palette.hidden = false;
          const ed = ensureEditor();
          if (!fromTextEdit) { shownText = fresh; ed.setText(fresh); }
          hint.textContent = 'Edit events directly as text: Ctrl+Space for autocomplete, red underlines show errors. Valid changes sync straight to Blocks and Preview.';
        }
        // 22: event text has 5 heading levels; deeper sub-events print at level 5 and read as if less nested
        const lists = S.textWhole ? [...S.project.screens.map((s) => s.events), S.project.allScreens?.events, ...(S.project.functions || []).map((f) => f.events)]
          : [fn ? fn.events : all ? S.project.allScreens.events : screen().events];
        if (lists.some((l) => nestLevels(l) > TEXT_LEVELS)) hint.textContent += ` Some sub-events are nested more than ${TEXT_LEVELS} levels deep, and the text shows them at level ${TEXT_LEVELS}: check the blocks to see where they really sit.`;
        if (active) later();
        return;
      }
      const shared = all || fn ? [] : sharedEventsFor(S.project, screen());
      // a function shows as a plain list of actions until its "+ Condition" button (or it already has conditions)
      const sequence = !!fn && showsAsList(fn);
      hint.textContent = fn
        ? (sequence
          ? `What ${fn.name} does when an event calls it, top to bottom. Its parameters are plain names in the value boxes. It works on any screen: an action on an object the screen doesn’t have is skipped there.`
          : `What ${fn.name} does when an event calls it. Its events are checked top to bottom, like sub-events. Its parameters are plain names in the value boxes. An object the screen doesn’t have counts as having no copies.`)
          + ' The preview shows the screen you are on.'
        : all
        ? 'Events for all screens. They run on every screen, before that screen’s own. An event is skipped on a screen that doesn’t have every object it mentions. The preview shows the screen you are on.'
        : `Events for “${screen().name}”. ⚡ events run the moment something happens; the others are checked every tick, top to bottom.`
          + (shared.length ? ` ${shared.length === 1 ? '1 event' : shared.length + ' events'} from All screens run${shared.length === 1 ? 's' : ''} here first.` : '');
      if (showRules) rulesPanel.render(S.project, screen(), screen().events);
      if (source !== 'sheet') {
        const scr = all || fn ? allObjectsScreen(S.project) : screen();
        // what the add menus offer: functions once Level 4 has them or the project does
        const features = S.rf && { ...S.rf, functions: showFunctions() };
        sheet.setData({ events: fn ? fn.events : all ? S.project.allScreens.events : screen().events, scope: scopeFor(S.project, scr, fn), exprScope: exprScopeFor(S.project, scr, fn),
          mode: S.guided ? 'guided' : 'edit', canPick: true, features, where: fn ? 'function' : all ? 'all' : 'screen', sequence,
          notes: [...(fn ? missingObjectNotes(S.project, fn) : []), ...computedNotes(S.project, fn ? fn.events : all ? S.project.allScreens.events : screen().events)] });
      }
      if (active) later();
    },
    activate() { active = true; restart(); },
    deactivate() { active = false; codeEditor?.hide(); clearTimeout(timer); cancelPick(); runner.stop(); },
  };
}
