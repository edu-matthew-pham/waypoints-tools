// Tests tab: the student writes what the app should do, as tests, and sees which pass (Project doc
// claude/use-cases-and-dfd-proposal.md, 21 Dec 2026). The text is saved in the app (project.tests, edu/app-tests.js),
// in the same form as a lesson's tests. Each test runs the app from a fresh start, away from the running app and its
// remembered data, so writing tests never changes the app.
// A tool, not a method: tests can be written before the events (test-first) or after them.
import { h } from '../ui/dom.js';
import { S, hooks } from '../state.js';
import { appTests, testNames, stepFor, starterTest, SKETCH } from '../edu/app-tests.js';
import { stepFor as recordedStep, addStep, expectChoices, recordedTest, refineSketch } from '../edu/test-recorder.js';
import { Player } from '../player.js';
import { createTestsEditor } from '../ui/tests-editor.js';
import { testLayers } from '../edu/data-flow.js';

const WAIT = 400; // ms after the last edit before the tests run (and the text is saved)

export function initTests(root) {
  const summary = h('span', { class: 'muted', 'data-ab': 'tests-summary' });
  const editorHost = h('div', { class: 'tests-editor', 'data-ab': 'tests-editor' });
  let timer = null;
  const editor = createTestsEditor(editorHost, {
    getProject: () => S.project,
    onInput: () => { clearTimeout(timer); timer = setTimeout(save, WAIT); },
    onBlur: () => { if (timer) save(); },
    placeholderText: 'Test: Save adds the minutes\nI type how many minutes I practised and press Save. The total shows.\n- Type "25" in MinutesInput\n- Click SaveButton\nExpect:\n- Minutes == 25',
  });
  const problems = h('ul', { class: 'tests-problems', 'data-ab': 'tests-problems' });
  const names = h('div', { class: 'tests-names' });
  const results = h('div', { class: 'tests-results', 'data-ab': 'tests-results', 'aria-live': 'polite' });
  const bar = h('div', { class: 'tests-bar' },
    h('p', { class: 'hint' }, 'Write what your app should do. Each test does what a user does (click, type), then checks what should be true. It runs your app from the start, so it never changes your app or what it remembers.'),
    h('div', { class: 'tests-tools' },
      h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-sketch', title: 'Plan a test in your own words: what the user does, and what should happen. Make it runnable once your app is built.', onclick: () => addTest(SKETCH) }, '+ Sketch'),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-new', title: 'Add a test to change, made from the names in your app', onclick: () => addTest() }, '+ New test'),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-record', title: 'Use your app like a user would: what you do becomes the test\'s steps', onclick: () => recordStart() }, '● Record a test'),
      summary));
  const recorder = h('div', { class: 'tests-recorder', 'data-ab': 'tests-recorder', hidden: true });
  root.append(bar, h('div', { class: 'tests-cols' },
    h('div', { class: 'tests-write' }, editorHost, problems, names),
    results, recorder));
  let active = false;

  const save = () => {
    clearTimeout(timer); timer = null;
    const text = editor.value.replace(/\s+$/, '');
    if ((S.project.tests || '') === text) return;
    if (text) S.project.tests = text; else delete S.project.tests;
    hooks.commit('tests');
  };

  // put a line in at the cursor, on a line of its own
  function insertLine(line) {
    const v = editor.value, at = editor.cursor ?? v.length;
    const end = v.indexOf('\n', at), cut = end < 0 ? v.length : end;
    const before = v.slice(0, cut), after = v.slice(cut);
    const add = (before && !before.endsWith('\n') ? '\n' : '') + line;
    editor.edit(before + add + after, before.length + add.length);
    editor.focus();
    save();
  }
  function setText(text) { editor.edit(text); editor.focus(); save(); }
  function addTest(text = starterTest(S.project)) {
    const v = editor.value.replace(/\s+$/, '');
    setText((v ? v + '\n\n' : '') + text);
  }

  let namesKey = null;
  function drawNames() {
    const { objects, data, texts } = testNames(S.project);
    const key = JSON.stringify([objects, data, texts]);
    if (key === namesKey) return; // unchanged: keep the chips (and any press on one)
    namesKey = key;
    // pressing a chip mustn't take the focus from the box: its blur would save, redraw these chips and lose the click
    const chip = (label, line, title, ab) => h('button', { class: 'tests-chip', type: 'button', 'data-ab': ab, title, onmousedown: (e) => e.preventDefault(), onclick: () => insertLine(line) }, label);
    names.replaceChildren(...[
      objects.length ? h('div', {}, h('span', { class: 'lbl' }, 'Steps: '), ...objects.map((o) => chip(stepFor(o), '- ' + stepFor(o), `Add this step (${o.name} is on the ${o.screen} screen)`, 'tests-step:' + o.name))) : null,
      data.length ? h('div', {}, h('span', { class: 'lbl' }, 'Expect: '), ...data.map((d) => {
        const line = d.kind === 'number' ? `${d.name} == 0` : d.kind === 'list' || d.kind === 'table' ? `length(${d.name}) == 1` : `${d.name} == ""`;
        return chip(line, '- ' + line, 'Add this check under Expect:, then change the value', 'tests-expect:' + d.name);
      })) : null,
      data.length || texts.length ? h('div', {}, h('span', { class: 'lbl' }, data.length ? '' : 'Expect: '),
        ...texts.map((t) => chip(`${t} shows "…"`, `- ${t} shows ""`, `Checks what ${t} shows: type the text between the quotes`, 'tests-expect-shows:' + t)),
        chip('The screen shows "…"', '- The screen shows ""', 'Checks that some text on the screen shows this', 'tests-expect:shows')) : null,
      h('p', { class: 'muted small' }, 'Steps: Click X, Click X 3 times, Type "…" in X, Switch X on, Choose "…" in X, Click X row 0, Wait 2 seconds, Press Space, Close and reopen the app. Expect: something true (Minutes == 25, Total > 0), TotalText shows "…", The screen shows "…", The screen is Home. Test data: put {minutes} in a step, then a table under Test data: (| minutes | total |, one row per value) runs the test once per row.')].filter(Boolean));
  }

  // ---------- ● Record a test: play the app from a fresh start; what's done becomes steps ----------
  let player = null, steps = [], skipped = [];
  const stageHost = h('div', { class: 'stage-host tests-rec-stage' });
  const stepsOut = h('pre', { class: 'tests-rec-steps', 'data-ab': 'tests-rec-steps' });
  const recNote = h('p', { class: 'muted small', 'data-ab': 'tests-rec-note' });
  const showSteps = () => {
    stepsOut.textContent = steps.length ? steps.map((x) => '- ' + x).join('\n') : '(Nothing yet: click and type in your app.)';
    recNote.textContent = skipped.length ? `Not recorded (tests can't do these yet): ${[...new Set(skipped)].join(', ')}.` : '';
  };
  function recordStart() {
    if (timer) save();
    steps = []; skipped = [];
    results.hidden = true; recorder.hidden = false;
    recorder.replaceChildren(
      h('div', { class: 'tests-rec-head' }, h('strong', {}, '● Recording'), h('span', { class: 'muted' }, 'Your app, from the start. Click and type like a user would.'),
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'tests-rec-stop', onclick: () => recordStop() }, '■ Stop'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-rec-cancel', onclick: () => recordEnd() }, 'Cancel')),
      stageHost, h('div', { class: 'lbl' }, 'Steps so far'), stepsOut, recNote);
    showSteps();
    // its own player with nothing remembered: as a test runs, never touching the app's saved data
    if (!player) {
      player = new Player(stageHost, { store: () => ({ load: () => undefined, save: () => {} }), examples: true });
      player.stage.fitTo(recorder, () => Math.max(260, Math.min(innerHeight - 300, 520)), () => 1);
    }
    player.start(S.project, S.project.screens[0]?.id);
    const rt = player.rt, down = new Set();
    const note = (line) => { if (!line) return; if (typeof line === 'object') skipped.push(line.skip); else addStep(steps, line); showSteps(); };
    const wrap = (name, before) => { const orig = rt[name].bind(rt); rt[name] = (...a) => { try { before(...a); } catch { /* recording never breaks the app */ } return orig(...a); }; };
    wrap('click', (id) => note(recordedStep(rt, 'click', rt.byId.get(id))));
    wrap('itemClick', (id, i) => note(recordedStep(rt, 'row', rt.byId.get(id), i)));
    wrap('userChange', (id, v) => note(recordedStep(rt, 'change', rt.byId.get(id), v)));
    wrap('gridClick', (id) => skipped.push(`a grid click on ${rt.byId.get(id)?.object}`));
    wrap('key', (k, isDown) => { if (!isDown) { down.delete(k); return; } if (down.has(k)) return; down.add(k); note(recordedStep(rt, 'key', { object: '' }, k)); });
    player.focus();
  }
  function recordEnd() {
    player?.stop();
    recorder.hidden = true; recorder.replaceChildren();
    results.hidden = false;
  }
  function recordStop() {
    player?.stop();
    if (!steps.length) { recordEnd(); return; }
    const { lines, error } = expectChoices(S.project, steps);
    const sketches = appTests(S.project).sketches;
    const nameBox = h('input', { type: 'text', class: 'tests-rec-name', 'data-ab': 'tests-rec-name', value: '', placeholder: 'What should happen, e.g. Save adds the minutes', 'aria-label': 'Test name' });
    // a recording can make a sketch runnable: its steps and checks go under the sketch's words
    const forSel = h('select', { 'data-ab': 'tests-rec-for', 'aria-label': 'This recording is for' },
      h('option', { value: '' }, 'A new test'), ...sketches.map((k, i) => h('option', { value: String(i) }, `Sketch: ${k.name}`)));
    if (sketches.length) forSel.value = '0';
    const nameRow = h('div', {}, h('div', { class: 'lbl' }, 'Name the test'), nameBox);
    const sketchNote = h('p', { class: 'muted small' });
    const syncFor = () => {
      const k = sketches[+forSel.value];
      nameRow.hidden = !!k && forSel.value !== '';
      sketchNote.textContent = k && forSel.value !== '' ? (k.notes.length ? `Your plan: ${k.notes.join(' ')}` : '') : '';
    };
    forSel.addEventListener('change', syncFor);
    const boxes = lines.map((l) => ({ l, box: h('input', { type: 'checkbox', 'data-ab': 'tests-rec-expect:' + l.text }) }));
    const extra = h('input', { type: 'text', class: 'tests-rec-extra', placeholder: 'Or write your own, e.g. Minutes == 25', 'data-ab': 'tests-rec-extra', 'aria-label': 'Your own Expect line' });
    const warn = h('p', { class: 'tests-problems', hidden: true, 'data-ab': 'tests-rec-warn' });
    recorder.replaceChildren(
      h('div', { class: 'tests-rec-head' }, h('strong', {}, 'Your recording')),
      h('div', { class: 'lbl' }, 'Steps'), h('pre', { class: 'tests-rec-steps' }, steps.map((x) => '- ' + x).join('\n')), recNote,
      ...(error ? [h('p', { class: 'tests-problems' }, `When these steps ran: ${error}`)] : []),
      ...(sketches.length ? [h('div', { class: 'lbl' }, 'This recording is for'), forSel, sketchNote] : []), nameRow,
      h('div', { class: 'lbl' }, 'What should happen? This is what did happen: tick only what should.'),
      lines.length ? h('ul', { class: 'tests-rec-choices' }, boxes.map(({ l, box }) => h('li', {}, h('label', {}, box, ' ', h('code', {}, l.text))))) : h('p', { class: 'muted small' }, 'Nothing changed that a test can check. Write what should happen below.'),
      extra, warn,
      h('div', { class: 'tests-tools' },
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'tests-rec-add', onclick: () => {
          const expect = [...boxes.filter((b) => b.box.checked).map((b) => b.l.text), ...(extra.value.trim() ? [extra.value.trim()] : [])];
          if (!expect.length) { warn.textContent = 'Tick at least one thing that should happen, or write one.'; warn.hidden = false; return; }
          const k = forSel.value !== '' ? sketches[+forSel.value] : null;
          const v = editor.value.replace(/\s+$/, '');
          setText(k ? refineSketch(v, k.line, steps, expect) : (v ? v + '\n\n' : '') + recordedTest(nameBox.value, steps, expect));
          recordEnd();
        } }, 'Add this test'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-rec-again', onclick: () => recordStart() }, 'Record again'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'tests-rec-discard', onclick: () => recordEnd() }, 'Discard')));
    syncFor();
    (nameRow.hidden ? forSel : nameBox).focus();
  }

  function drawResults() {
    const run = appTests(S.project);
    problems.replaceChildren(...run.errors.map((e) => h('li', {}, e.line ? `Line ${e.line}: ${e.message}` : e.message)));
    problems.hidden = !run.errors.length;
    const planned = run.sketches.length ? `${run.sketches.length} planned` : '';
    summary.textContent = [run.results.length ? `${run.passed} of ${run.results.length} ${run.results.length === 1 ? 'test passes' : 'tests pass'}` : '', planned].filter(Boolean).join(' · ');
    const sketchCards = run.sketches.map((k) => h('div', { class: 'tests-result planned', 'data-ab': 'tests-sketch:' + k.name },
      h('div', { class: 'tests-result-head' }, h('span', { class: 'tests-mark', 'aria-hidden': 'true' }, '○'), h('strong', {}, k.name), h('span', { class: 'muted small' }, ' planned')),
      k.notes.length ? h('p', { class: 'tests-notes' }, k.notes.join(' ')) : null,
      h('p', { class: 'muted small' }, 'When your app can do this, make it runnable: ● Record it, or add steps (- Click …) and Expect: lines under the words.')));
    if (!run.results.length && run.sketches.length) { results.replaceChildren(...sketchCards, sketchTip()); return; }
    if (!run.results.length) {
      results.replaceChildren(h('div', { class: 'tests-empty' },
        h('p', {}, h('strong', {}, 'No tests yet.'), ' A test is a short story of someone using your app, and what should happen. Start with a ', h('strong', {}, 'sketch'), ' in your own words (+ Sketch), then make it runnable once your app is built:'),
        h('pre', {}, 'Test: Reset clears the minutes\n- Type "25" in MinutesInput\n- Click SaveButton\n- Click ResetButton\nExpect:\n- Minutes == 0\n- The screen doesn\'t show "25"'),
        h('p', { class: 'muted small' }, 'Or press + New test to start a runnable one with the names in your app, or ● Record a test.'), sketchTip()));
      return;
    }
    results.replaceChildren(...run.results.map((r) => h('div', { class: 'tests-result' + (r.pass ? ' ok' : ' fail'), 'data-ab': 'tests-result:' + r.name },
      h('div', { class: 'tests-result-head' }, h('span', { class: 'tests-mark', 'aria-hidden': 'true' }, r.pass ? '✓' : '✗'), h('strong', {}, r.name), h('span', { class: 'sr-only' }, r.pass ? ' passes' : ' fails')),
      r.lines.length && !layerOf.get(r.name) ? h('ul', { class: 'tests-why' }, r.lines.map((l) => h('li', {}, l))) : null,
      layerBar(r), layerView(r))), ...sketchCards, ...(sketchCards.length ? [sketchTip()] : []));
  }
  // ---------- the layers of one test: from what happened (concrete) to the whole app (abstract) ----------
  const layerOf = new Map(); // test name -> 'table' | 'flow'
  function layerBar(r) {
    const btn = (key, label, title) => h('button', { class: 'tests-layer-btn', type: 'button', 'aria-pressed': String(layerOf.get(r.name) === key), 'data-ab': `tests-layer-${key}:${r.name}`, title,
      onclick: () => { layerOf.set(r.name, layerOf.get(r.name) === key ? null : key); drawResults(); } }, label);
    return h('div', { class: 'tests-layers' },
      btn('table', 'Table', 'What happened, step by step, with the real values: input, event, data, output, then expected against actual'),
      btn('flow', 'Flow', 'The same steps as a picture: what the user did, which event ran, what it changed and showed'),
      h('button', { class: 'tests-layer-btn', type: 'button', 'data-ab': 'tests-layer-app:' + r.name, title: 'The whole app\'s data flow (Map › Data), with the events this test runs picked out',
        onclick: () => { S.mapMode = 'data'; S.dfdFocus = { name: r.name, events: testLayers(r.raw).events }; hooks.setTab('map'); } }, 'In the whole app →'));
  }
  const inputText = (parts) => parts.map((p) => (p.data ? h('strong', { class: 'tests-data', title: 'Test data' }, p.text) : p.text));
  function layerView(r) {
    const which = layerOf.get(r.name);
    if (!which) return null;
    const L = testLayers(r.raw);
    if (which === 'table') {
      return h('div', { class: 'tests-layer', 'data-ab': 'tests-table:' + r.name },
        h('table', { class: 'tests-table' },
          h('thead', {}, h('tr', {}, ...['Step', 'Input', 'Event', 'Data', 'Output'].map((t) => h('th', {}, t)))),
          h('tbody', {}, ...L.rows.map((x, i) => h('tr', {},
            h('td', {}, String(i + 1)), h('td', {}, ...inputText(x.input)), h('td', {}, x.process.join(', ') || 'no event ran'),
            h('td', {}, x.data.join(', ') || '—'), h('td', { class: x.error ? 'bad' : '' }, [...x.output, ...(x.error ? ['✗ ' + x.error] : [])].join(', ') || '—'))))),
        h('table', { class: 'tests-table' },
          h('thead', {}, h('tr', {}, h('th', {}, 'Expected'), h('th', {}, 'Actual'), h('th', {}, ''))),
          h('tbody', {}, ...L.expect.map((e) => h('tr', { class: e.pass ? '' : 'bad' }, h('td', {}, e.expected), h('td', {}, e.actual), h('td', {}, e.pass ? '✓' : '✗'))))));
    }
    // flow: each step left to right (the user, the event, then what it changed and showed), steps one under another
    const fails = L.expect.filter((e) => !e.pass);
    return h('div', { class: 'tests-layer tests-flow', 'data-ab': 'tests-flow:' + r.name },
      ...L.rows.map((x, i) => h('div', { class: 'tf-step' },
        h('span', { class: 'tf-n' }, String(i + 1)),
        h('div', { class: 'tf-box tf-user' }, h('span', { class: 'tf-k' }, 'User'), ...inputText(x.input)),
        h('span', { class: 'tf-arrow', 'aria-hidden': 'true' }, '→'),
        h('div', { class: 'tf-box tf-event' + (x.process.length ? '' : ' bad') }, x.process.join(', ') || 'no event ran'),
        h('div', { class: 'tf-outs' },
          ...x.data.map((d) => h('div', { class: 'tf-box tf-data' }, h('span', { class: 'tf-k' }, 'Data'), d)),
          ...x.output.map((o) => h('div', { class: 'tf-box tf-out' }, h('span', { class: 'tf-k' }, 'Shows'), o)),
          ...(x.error ? [h('div', { class: 'tf-box bad' }, '✗ ' + x.error)] : []),
          ...(!x.data.length && !x.output.length && !x.error ? [h('div', { class: 'tf-box tf-none' }, 'nothing changed')] : [])))),
      fails.length ? h('div', { class: 'tf-box bad tf-fails' }, fails.map((e) => h('div', {}, '✗ ' + e.actual))) : null);
  }

  // what a useful sketch says: a hint, not a rule
  const sketchTip = () => h('details', { class: 'tests-tip' }, h('summary', {}, 'What makes a useful sketch?'),
    h('ul', {}, h('li', {}, 'Who does what: "I type how many minutes I practised and press Save."'),
      h('li', {}, 'What they should see or the app should remember: "The total goes up and shows on the screen."'),
      h('li', {}, 'One thing per sketch. Odd cases get their own: "If I type a word, it asks for a number."')));

  return {
    render(source) {
      if (!active) return;
      // keep what's being typed: only fill the box from the app when it isn't being edited (undo, open, a new app)
      if (source !== 'tests' && !editor.hasFocus && !timer) editor.value = S.project.tests || '';
      editor.redraw(); // the app's names may have changed: colour them again
      drawNames();
      drawResults();
    },
    activate() { active = true; this.render(); },
    deactivate() { if (timer) save(); if (!recorder.hidden) recordEnd(); active = false; },
  };
}
