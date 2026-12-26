// Prompt evals for Site Builder's "Create with text / AI", like app-builder/tests/evals/run.mjs. No AI is called from here.
//
//   node tests/evals/run.mjs prompts [outDir]     write one prompt file per case (default: tests/evals/out/)
//   node tests/evals/run.mjs grade <repliesDir>   grade <id>.md replies in that folder
//
// Loop: `prompts`, give each prompt to the model you want to test (a chat, or a helper that can't see this repo), save each
// reply as <id>.md, then `grade` it. A reply passes first time when the site and its app read with no errors and nothing
// breaks when the app is used. A pass doesn't say the page does what was asked: make it in the tool and press every button.
// A failing reply gets one repair: send `grade`'s "Copy errors for AI" text back, and save the answer as <id>.repair.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPrompt, errorsForAi } from '../../src/core/ai-prompt.js';
import { buildCombinedPrompt, combinedErrorsForAi, readCombinedReply } from '../../src/core/site-app-ai.js';
import { readSiteText } from '../../src/core/site-text-read.js';
import { appAi } from '../../src/app-ai-bundle.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CASES = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8'));
export const promptFor = (c) => (c.includeApp ? buildCombinedPrompt(c, appAi) : buildPrompt(c));

const events = (project) => (project?.pages || []).reduce((n, p) => n + (p.events?.length || 0), 0);
const say = (e) => `L${e.line}: ${String(e.text || '').trim()} -> ${e.message}`;

// `first`: the reply a repair answers. As in the window, the half that read the first time is kept
export function gradeReply(c, reply, first = null) {
  if (!c.includeApp) {
    const r = readSiteText(reply);
    return { ok: !r.errors.length, errors: r.errors.map(say), notes: r.notes.map(say), events: events(r.project), project: r.project, repair: r.errors.length ? errorsForAi(r.errors) : '' };
  }
  const kept = {};
  if (first) {
    const was = readCombinedReply(first, {}, appAi);
    if (was.site.project && !was.site.errors.length) kept.keptSite = was.site;
    if (was.app.project && !was.app.errors.length) kept.keptApp = was.app;
  }
  const r = readCombinedReply(reply, kept, appAi);
  return { ok: r.makeMode === 'both', errors: [...r.site.errors.map((e) => 'site ' + say(e)), ...r.app.errors.map((e) => 'app ' + say(e)), ...(r.app.problems || []).map((e) => 'app problem ' + say(e))],
    notes: [...r.site.notes, ...r.linkNotes].map(say), events: events(r.linkedProject), project: r.linkedProject, app: r.app.project, repair: combinedErrorsForAi(r, appAi) };
}

function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'prompts') {
    const dir = arg || path.join(HERE, 'out');
    fs.mkdirSync(dir, { recursive: true });
    for (const c of CASES) fs.writeFileSync(path.join(dir, `prompt-${c.id}.txt`), promptFor(c));
    console.log(`Wrote ${CASES.length} prompts to ${dir}`);
  } else if (cmd === 'grade' && arg) {
    for (const c of CASES) {
      const file = path.join(arg, c.id + '.md');
      if (!fs.existsSync(file)) continue;
      const first = fs.readFileSync(file, 'utf8'), again = path.join(arg, c.id + '.repair.md');
      const show = (name, r) => {
        console.log(`${r.ok ? 'PASS' : 'FAIL'} | ${name.padEnd(17)} | errors=${r.errors.length} notes=${r.notes.length} events=${r.events}`);
        for (const e of r.errors) console.log('   ERROR ' + e);
        for (const n of r.notes) console.log('   NOTE  ' + n);
      };
      const r = gradeReply(c, first);
      show(c.id, r);
      if (fs.existsSync(again)) show(c.id + ' repair', gradeReply(c, fs.readFileSync(again, 'utf8'), first));
      else if (r.repair) console.log('\n--- Copy errors for AI ---\n' + r.repair);
    }
  } else console.log('Usage: node tests/evals/run.mjs prompts [outDir] | grade <repliesDir>');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
