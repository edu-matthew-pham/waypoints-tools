// Opt-in, page-local API for browser-capable coding agents. No transport, model calls or remote access.
// The same parser and interpreter are used by the editor and the portable checker.
import { eventText } from './core/event-text.js';
import { readEventText } from './core/event-text-read.js';
import { extractEmbedBlocks, attachEmbedPages } from './core/ai-prompt.js';
import { Runtime } from './core/runtime.js';
import { keepSources, isConnected } from './core/online-source.js';
import { isOwn } from './core/supabase.js';
import { problemsIn, tryApp } from './core/try-app.js';

const copy = (value) => structuredClone(value);
const fail = (message) => ({ ok: false, message });
const error = (message) => ({ line: null, text: '', message });

// Preserve uploaded media by name when round-tripping Event Text. Do not silently install missing files.
function readCandidate(raw, current) {
  if (typeof raw !== 'string' || !raw.trim()) return { errors: [error('Provide the complete app Event Text.')], notes: [] };
  const { text, embeds } = extractEmbedBlocks(raw);
  if (!/^# App\s+\S/m.test(text) || !/^# Screen\s+\S/m.test(text)) {
    return { errors: [error('Provide the complete Event Text, including # App and at least one # Screen.')], notes: [] };
  }
  const parsed = readEventText(text);
  const { project, errors, uploads } = parsed;
  if (errors.length) return parsed;
  attachEmbedPages(project, embeds);
  keepSources(project, current);
  for (const { kind, name } of uploads) {
    if (kind === 'model') {
      if (current.model?.name === name) project.model = copy(current.model);
      else errors.push(error('Missing uploaded model: ' + name));
      continue;
    }
    const key = { picture: 'assets', sound: 'sounds', page: 'pages' }[kind];
    if (!key || project[key]?.some((a) => a.name === name)) continue;
    const asset = current[key]?.find((a) => a.name === name);
    if (asset) (project[key] ??= []).push(copy(asset));
    else errors.push(error('Missing uploaded ' + kind + ': ' + name));
  }
  return parsed;
}

// Rows from a Google Sheet or a Supabase project aren't an agent's to read: it gets how many there are.
function runtimeState(rt) {
  const now = rt.watch(), sheets = rt.project.variables.filter(isConnected).map((v) => [v.name, `${rt.globals.get(v.name).length} rows from ${isOwn(v) ? 'Supabase' : 'a Google Sheet'}`]);
  return copy({
    ...now, ...(sheets.length ? { vars: { ...now.vars, ...Object.fromEntries(sheets) } } : {}),
    time: rt.time,
    errors: rt.errors,
    objects: rt.allInstances.map((i) => ({
      id: i.id, name: i.object, kind: i.kind, visible: rt.isEffectivelyVisible(i),
      props: i.props, selected: i.selected ?? null,
    })),
  });
}

// These are logical inputs to the interpreter, not DOM pointer/keyboard or media/device tests.
// Names must identify one instance; when there are copies, use an instance ID from runtimeState.
function input(rt, action, { headless = false } = {}) {
  if (!action || typeof action !== 'object') throw new Error('Provide an action object.');
  const { op, target, value, row, col, index, key, down, ms, onto } = action;
  if (op === 'advance') {
    if (!headless) throw new Error('The live preview uses real time; advance is for test() only.');
    if (!Number.isFinite(ms) || ms < 0 || ms > 60000) throw new Error('advance ms must be between 0 and 60000.');
    rt.advance(ms); return;
  }
  if (op === 'key') {
    if (typeof key !== 'string' || typeof down !== 'boolean') throw new Error('key needs key and boolean down.');
    rt.key(key, down); return;
  }
  const byId = rt.byId.get(target);
  const matches = byId ? [byId] : rt.instancesOf(target);
  if (matches.length !== 1) throw new Error(matches.length ? 'Multiple instances; use an instance ID: ' + target : 'No object on the current screen: ' + target);
  const inst = matches[0];
  if (!rt.isEffectivelyVisible(inst) || inst.props.disabled) throw new Error('Object is hidden or disabled: ' + target);
  switch (op) {
    case 'click': rt.click(inst.id); break;
    case 'type':
      if (inst.kind !== 'input') throw new Error('type requires a text input.');
      rt.typeInto(inst.id, String(value ?? '')); break;
    case 'drag': {
      const places = rt.dropTargets(inst.id), to = places.filter((t) => t.id === onto || t.object === onto);
      if (!rt.dragMode(inst)) throw new Error('This object cannot be dragged: ' + target);
      if (onto != null && to.length !== 1) throw new Error(to.length ? 'Multiple instances; use an instance ID: ' + onto : `${target} cannot be dropped on ${onto}.`);
      rt.dropOnto(inst.id, to[0]?.id ?? null); break;
    }
    case 'change': rt.userChange(inst.id, value); break;
    case 'submit': rt.submit(inst.id); break;
    case 'itemClick':
      if (!Number.isInteger(index) || index < 0) throw new Error('itemClick needs a non-negative index.');
      rt.itemClick(inst.id, index); break;
    case 'gridClick':
      if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || col < 0) throw new Error('gridClick needs non-negative row and col.');
      rt.gridClick(inst.id, row, col); break;
    default: throw new Error('Unknown input op: ' + op);
  }
}

export function createAgentApi({ getProject, allowed, review, applyProject, start, stop, getRunner }) {
  let snapshot = '', revision = 0, proposalId = 0, pending = null;
  const current = () => {
    if (!allowed()) throw new Error('Agent API is unavailable in this editor mode.');
    const project = getProject();
    const json = JSON.stringify(project);
    if (json !== snapshot) { snapshot = json; revision++; }
    return project;
  };
  const parse = (raw, project) => readCandidate(raw, project);
  const result = (parsed) => ({ ok: !parsed.errors.length, errors: copy(parsed.errors), notes: copy(parsed.notes) });
  const guarded = (fn) => (...args) => {
    try { current(); return fn(...args); }
    catch (e) { return fail(e.message || String(e)); }
  };

  return Object.freeze({
    version: 1,
    getProject: guarded(() => {
      const project = current();
      return { ok: true, revision, name: project.name, eventText: eventText(project) };
    }),
    validate: guarded((raw) => result(parse(raw, current()))),
    // A separate, deterministic runtime. No remembered values, browser permissions or real embeds/audio.
    test: guarded(({ eventText: raw, actions = [], screen } = {}) => {
      if (!Array.isArray(actions) || actions.length > 200) return fail('actions must be an array of at most 200 inputs.');
      const project = current();
      const parsed = raw === undefined ? { project: copy(project), errors: [], notes: [] } : parse(raw, project);
      const report = result(parsed);
      if (!report.ok) return report;
      // the layout, and every control tried, as Read it does; its own actions come after
      const tried = raw === undefined ? { problems: [], dead: [] } : tryApp(parsed.project);
      const warnings = tried.dead.map((d) => d.message); // buttons that do nothing yet
      const problems = problemsIn(tried, parsed).map((p) => ({ line: p.line ?? null, text: String(p.text || '').trim(), message: p.did ? `When ${p.did}: ${p.message}` : p.message }));
      const toasts = [];
      const rt = new Runtime(parsed.project, { hooks: {
        toast: (msg) => toasts.push(String(msg)), synth: () => {}, sendToEmbed: () => {},
        dialog: () => {}, download: () => {}, openLink: () => {},
        runCode: ({ name }) => rt.reportError(null, `Code isn't run in this test, so ${name} never finishes. Run the app to try it`),
      } });
      const sc = screen === undefined ? undefined : parsed.project.screens.find((s) => s.name === screen);
      if (screen !== undefined && !sc) return fail('Unknown screen: ' + screen);
      rt.start(sc?.id);
      const inputErrors = [];
      for (let i = 0; i < actions.length; i++) {
        try { input(rt, actions[i], { headless: true }); }
        catch (e) { inputErrors.push({ index: i, message: e.message }); break; }
      }
      const state = runtimeState(rt);
      return { ...report, ok: !state.errors.length && !inputErrors.length && !problems.length, problems, warnings, inputErrors, state, toasts };
    }),
    // Stage a replacement, never approve it from the API. Revision must come from getProject().
    apply: guarded((raw, expectedRevision) => {
      const project = current();
      if (pending?.status === 'pending' || pending?.status === 'applying') return fail('A change is already awaiting review.');
      if (expectedRevision !== revision) return fail('Project changed; read it again before proposing an edit.');
      const parsed = parse(raw, project), report = result(parsed);
      if (!report.ok) return report;
      if (parsed.project.features?.level !== 4 || parsed.project.features?.allow) return fail('Agent edits must remain at unlocked Level 4.');
      const id = ++proposalId;
      pending = { id, status: 'pending' };
      const sameRevision = () => { current(); return revision === expectedRevision; };
      review({
        before: eventText(project), after: raw,
        reject: () => { if (pending?.id === id && pending.status === 'pending') pending.status = 'rejected'; },
        approve: async () => {
          if (pending?.id !== id || pending.status !== 'pending') return;
          pending.status = 'applying';
          try {
            if (!sameRevision()) throw new Error('Project changed; read it again before proposing an edit.');
            await applyProject(parsed.project, sameRevision);
            current();
            pending.status = 'applied'; pending.revision = revision;
          } catch (e) {
            pending.status = 'failed'; pending.message = e.message || String(e);
          }
        },
      });
      return { ...report, proposalId: id, status: 'pending' };
    }),
    getProposalStatus: guarded((id) => pending?.id === id ? { ok: true, ...pending } : fail('Unknown proposal.')),
    start: guarded((screen) => {
      const project = current();
      const sc = screen === undefined ? null : project.screens.find((s) => s.name === screen);
      if (screen !== undefined && !sc) return fail('Unknown screen: ' + screen);
      start(sc?.id); return { ok: true, state: runtimeState(getRunner().rt) };
    }),
    stop: guarded(() => { stop(); return { ok: true }; }),
    getRuntimeState: guarded(() => {
      const rt = getRunner()?.rt;
      return rt ? { ok: true, state: runtimeState(rt) } : fail('Start the Run preview first.');
    }),
    interact: guarded((action) => {
      const runner = getRunner(), rt = runner?.rt;
      if (!rt) return fail('Start the Run preview first.');
      input(rt, action); runner.draw();
      return { ok: true, state: runtimeState(rt) };
    }),
  });
}
