#!/usr/bin/env node
// Portable App Builder Event Text checker & headless test runner (ROADMAP §9 step 3, §17).
// Zero external dependencies (Node 20+). Also bundled by tools/build.mjs into app-builder/checker.mjs
// so an external LLM with a Node sandbox can validate and simulate its own Event Text.
//
// It always looks at the layout and uses the app, as the AI window does before it says Ready. The options add steps of your own.
//
// Usage:
//   node check-app.mjs <file.md | -> [--click Obj] [--type Input=hello] [--advance 1000] [--json]
import { readFileSync } from 'node:fs';
import { extractEmbedBlocks, attachEmbedPages } from '../src/core/ai-prompt.js';
import { readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';
import { problemsIn, saysTried, tryApp } from '../src/core/try-app.js';

function parseArgs(argv) {
  const actions = [];
  let file = null, asJson = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') asJson = true;
    else if (a === '--click' && argv[i + 1]) actions.push({ op: 'click', target: argv[++i] });
    else if (a === '--type' && argv[i + 1]) {
      const pair = argv[++i];
      const eq = pair.indexOf('=');
      if (eq > 0) actions.push({ op: 'type', target: pair.slice(0, eq), value: pair.slice(eq + 1) });
    } else if (a === '--advance' && argv[i + 1]) actions.push({ op: 'advance', ms: Number(argv[++i]) || 0 });
    else if (a === '--help' || a === '-h') return { help: true };
    else if (!file) file = a;
  }
  return { file, actions, asJson };
}

function findInstId(rt, name) {
  return rt.instancesOf(name)?.[0]?.id ?? null;
}

function run() {
  const { file, actions, asJson, help } = parseArgs(process.argv.slice(2));
  if (help || !file) {
    console.log('Usage: node check-app.mjs <file.md | -> [--click ObjName] [--type InputName=text] [--advance ms] [--json]');
    process.exit(help ? 0 : 2);
  }

  const raw = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
  const { text, embeds } = extractEmbedBlocks(raw);
  const parsed = readEventText(text);

  const report = {
    ok: false,
    app: parsed.project?.name || '',
    screens: parsed.project?.screens?.map((s) => s.name) || [],
    embeds: embeds.map((e) => e.name),
    errors: parsed.errors.map((e) => ({ line: e.line, text: e.text.trim(), message: e.message })),
    notes: parsed.notes.map((n) => ({ line: n.line, text: n.text.trim(), message: n.message, fix: n.fix?.trim() ?? null })),
    problems: [], // what's wrong with its layout, and what broke when it was used (core/try-app.js), as the AI window finds them
    warnings: [], // buttons that do nothing: not wrong in an app that's half made, but wrong in a finished one
    tried: '',
    runtimeErrors: [],
    toasts: [],
    variables: {},
    texts: {},
  };

  if (!parsed.errors.length) {
    attachEmbedPages(parsed.project, embeds);
    try {
      const tried = tryApp(parsed.project);
      report.problems = problemsIn(tried, parsed).map((p) => ({ line: p.line ?? null, text: String(p.text || '').trim(), message: p.did ? `When ${p.did}: ${p.message}` : p.message }));
      report.warnings = problemsIn({ problems: tried.dead }, parsed).map((p) => ({ line: p.line ?? null, text: String(p.text || '').trim(), message: p.message }));
      if (!report.problems.length) report.tried = saysTried(tried);
      const rt = new Runtime(parsed.project, {
        hooks: {
          synth: () => {},
          sendToEmbed: () => {},
          toast: (msg) => report.toasts.push(String(msg)),
          dialog: () => {},
          download: () => {},
          openLink: () => {},
        },
      });
      rt.start();
      for (const act of actions) {
        if (act.op === 'advance') {
          rt.advance(act.ms);
        } else if (act.op === 'click') {
          const id = findInstId(rt, act.target);
          if (!id) report.runtimeErrors.push(`--click: no object "${act.target}" on screen "${rt.screen?.name}"`);
          else rt.click(id);
        } else if (act.op === 'type') {
          const id = findInstId(rt, act.target);
          if (!id) report.runtimeErrors.push(`--type: no object "${act.target}" on screen "${rt.screen?.name}"`);
          else rt.typeInto(id, act.value);
        }
      }
      for (const e of rt.errors || []) report.runtimeErrors.push(e.message || String(e));
      const w = rt.watch();
      report.screen = w.screen || '';
      for (const [name, value] of Object.entries(w.vars)) {
        report.variables[name] = w.tables.includes(name) ? `${value.length} rows` : value;
      }
      for (const [name, obj] of rt.objects) {
        const t = obj.instances?.[0]?.props?.text;
        if (typeof t === 'string' && t !== '') report.texts[name] = t;
      }
    } catch (e) {
      report.runtimeErrors.push(e?.message || String(e));
    }
  }

  report.ok = report.errors.length === 0 && report.problems.length === 0 && report.runtimeErrors.length === 0;

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`${report.ok ? 'PASS' : 'FAIL'}${report.ok && report.warnings.length ? `, but ${report.warnings.length === 1 ? 'a button does' : `${report.warnings.length} buttons do`} nothing` : ''}: ${report.app || '(unnamed)'} (${report.screens.length} screen${report.screens.length === 1 ? '' : 's'}${report.embeds.length ? `, ${report.embeds.length} embed` : ''})`);
    for (const e of report.errors) console.log(`  ERROR Line ${e.line}: ${e.text} -> ${e.message}`);
    for (const n of report.notes) console.log(`  NOTE  Line ${n.line}: ${n.text} -> ${n.message}${n.fix ? ` (fix: ${n.fix})` : ''}`);
    for (const p of report.problems) console.log(`  PROBLEM ${p.line ? `Line ${p.line}: ${p.text} -> ` : ''}${p.message}`);
    for (const w of report.warnings) console.log(`  WARNING ${w.line ? `Line ${w.line}: ${w.text} -> ` : ''}${w.message}`);
    if (report.tried) console.log(`  ${report.tried}`);
    for (const re of report.runtimeErrors) console.log(`  RUNTIME ERROR: ${re}`);
    if (report.ok && actions.length) {
      console.log(`  Screen: ${report.screen}`);
      if (Object.keys(report.variables).length) console.log(`  Variables: ${JSON.stringify(report.variables)}`);
      if (Object.keys(report.texts).length) console.log(`  Texts: ${JSON.stringify(report.texts)}`);
      if (report.toasts.length) console.log(`  Toasts: ${JSON.stringify(report.toasts)}`);
    }
  }
  process.exit(report.ok ? 0 : 1);
}

run();
