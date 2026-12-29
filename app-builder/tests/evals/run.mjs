// Prompt evals for "Create with text / AI" (ROADMAP §17). No AI is called from here and no keys are needed.
//
//   node tests/evals/run.mjs prompts [outDir] [--no-agent-testing]  write one prompt file per case (default: tests/evals/out/)
//   node tests/evals/run.mjs grade <repliesDir>    grade <id>.md replies in that folder
//
// Loop: `prompts`, give each prompt to the model you want to test (a chat, or a subagent that can't see this repo),
// save each reply as <id>.md in a folder, then `grade` it. A reply passes on its first try when readEventText() gives no
// errors, the headless Runtime runs it for a second with no runtime errors, and nothing breaks when it's used (core/try-app.js). Syntax and comment notes are advisory.
// Saved replies from the runs in ROADMAP §17 are in tests/evals/replies/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCreatePrompt, extractEmbedBlocks, attachEmbedPages } from '../../src/core/ai-prompt.js';
import { readEventText } from '../../src/core/event-text-read.js';
import { readAndMend } from '../../src/core/mend.js';
import { Runtime } from '../../src/core/runtime.js';
import { tryApp } from '../../src/core/try-app.js';
import { EXTENSIONS, usedExtensions } from '../../src/core/extensions.js';
import { VERSION } from '../../src/version.js';
import { allSheets } from '../../src/core/functions.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CASES = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8'));

// As the AI window makes it: every extension on offer, and testing instructions. A case's own extensions are the ones its app should use
export const promptFor = (c, { agentTesting = true } = {}) => buildCreatePrompt({ version: VERSION, agentTesting, goal: c.goal, device: c.device, theme: c.theme, extensions: Object.keys(EXTENSIONS), allowEmbed: c.allowEmbed });

// strict: as it was written, with no small slips put right (core/mend.js)
export function gradeReply(reply, { strict = false } = {}) {
  const { text, embeds } = extractEmbedBlocks(reply);
  const read = strict ? readEventText(text) : readAndMend(text);
  const runtimeErrors = [];
  if (!read.errors.length) {
    attachEmbedPages(read.project, embeds);
    try {
      const noop = () => {};
      const rt = new Runtime(read.project, { hooks: { synth: noop, sendToEmbed: noop, toast: noop, dialog: noop, download: noop, openLink: noop } });
      rt.start();
      rt.advance(1000);
      for (const e of rt.errors || []) runtimeErrors.push(e.message || String(e));
      for (const p of tryApp(read.project).problems) if (!runtimeErrors.includes(p.message)) runtimeErrors.push(p.did ? `When ${p.did}: ${p.message}` : p.message);
    } catch (e) { runtimeErrors.push(e?.message || String(e)); }
  }
  const sheets = [
    ...read.project.screens.map((sheet) => ({ sheet, kind: 'Screen' })),
    ...read.project.functions.map((sheet) => ({ sheet, kind: 'Function' })),
  ].filter(({ sheet }) => sheet.events.some((row) => row.comment == null));
  const missingOpeningComments = sheets
    .filter(({ sheet }) => !sheet.events[0].comment?.trim())
    .map(({ sheet, kind }) => `${kind} ${sheet.name}`);
  return { extensions: usedExtensions(read.project), named: read.project.extensions || [], ok: read.errors.length === 0 && runtimeErrors.length === 0, errors: read.errors, mended: read.mended || [], notes: read.notes, runtimeErrors, embeds: embeds.length,
    hasComments: allSheets(read.project).some(({ events }) => events.some((ev) => ev.comment != null)),
    sheetsWithEvents: sheets.length, missingOpeningComments };
}

// A folder of <id>.md replies -> one result per case that has a reply
export function gradeFolder(dir, how) {
  const out = [];
  for (const c of CASES) {
    const file = path.join(dir, c.id + '.md');
    if (fs.existsSync(file)) out.push({ id: c.id, ...gradeReply(fs.readFileSync(file, 'utf8'), how) });
  }
  return out;
}

function main() {
  const flags = process.argv.slice(2);
  const agentTesting = !flags.includes('--no-agent-testing');
  const [cmd, arg] = flags.filter((a) => !a.endsWith('agent-testing'));
  if (cmd === 'prompts') {
    const dir = arg || path.join(HERE, 'out');
    fs.mkdirSync(dir, { recursive: true });
    for (const c of CASES) fs.writeFileSync(path.join(dir, `prompt-${c.id}.txt`), promptFor(c, { agentTesting }));
    console.log(`Wrote ${CASES.length} prompts to ${dir}`);
  } else if (cmd === 'grade' && arg) {
    const results = gradeFolder(arg);
    if (!results.length) { console.log(`No <id>.md replies found in ${arg} (cases: ${CASES.map((c) => c.id).join(', ')})`); process.exit(2); }
    for (const r of results) {
      console.log(`${r.ok ? 'PASS' : 'FAIL'} | ${r.id.padEnd(14)} | errors=${r.errors.length} notes=${r.notes.length} runtime=${r.runtimeErrors.length} embeds=${r.embeds} extensions=${r.extensions.join('+') || 'none'}`);
      for (const e of r.errors) console.log(`   ERROR L${e.line}: ${e.text.trim()} -> ${e.message}`);
      for (const n of r.notes) console.log(`   NOTE  L${n.line}: ${n.text.trim()} -> ${n.message}`);
      if (!r.errors.length) {
        const openings = r.sheetsWithEvents - r.missingOpeningComments.length;
        console.log(`   COMMENT OPENINGS: ${openings}/${r.sheetsWithEvents} screens and functions with events`);
        for (const sheet of r.missingOpeningComments) console.log(`   NOTE  Missing opening comment: ${sheet}`);
      }
      for (const m of r.runtimeErrors) console.log(`   RUNTIME: ${m}`);
    }
    const passed = results.filter((r) => r.ok).length;
    console.log(`\nFirst-try clean: ${passed}/${results.length}`);
    process.exit(passed === results.length ? 0 : 1);
  } else {
    console.log('Usage:\n  node tests/evals/run.mjs prompts [outDir] [--agent-testing]\n  node tests/evals/run.mjs grade <repliesDir>');
    process.exit(2);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
