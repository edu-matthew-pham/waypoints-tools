// Evals for Plan it first: does an AI, given App Builder's instructions, plan an app worth building? Nothing here calls an AI.
//
//   node tests/evals/plans/run.mjs prompts <folder>   writes <case>.1.prompt.txt, the first message for each idea
//   node tests/evals/plans/run.mjs next <folder>      after the replies are saved: the next message for each idea that needs one
//   node tests/evals/plans/run.mjs grade <folder> [--json]
//
// Save each reply beside its prompt: <case>.1.md, then .2.md (after the person answers its questions), then .app.md (the finished
// app). To try an idea more than once, add ~2, ~3: cafe-clear~2.1.md. Each prompt stands alone, so a fresh chat can have it.
//
// cases.json: the ideas are for made-up adults with small businesses, some clear and some as vague as people really are. The numbers in an
// idea give answers worked out by hand (values), and the plan has to look for them in its steps, or the finished app can't be checked.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPlanPrompt, planIn, readPlan, planGaps, planUses, starterText, checkPlan, logicGoal } from '../../../src/core/app-plan.js';
import { planNotes, MISSING } from '../../../src/core/idea-check.js';
import { buildCreatePrompt, extractEmbedBlocks } from '../../../src/core/ai-prompt.js';
import { readEventText } from '../../../src/core/event-text-read.js';
import { readAndMend } from '../../../src/core/mend.js';
import { EXTENSIONS } from '../../../src/core/extensions.js';
import { planHowto, stopWords } from '../../../src/edu/plan-howto.js';
import { gradeReply } from '../run.mjs';
import { VERSION } from '../../../src/version.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CASES = JSON.parse(fs.readFileSync(path.join(HERE, 'cases.json'), 'utf8'));
const re = (s) => new RegExp(s, 'i');
const numbersIn = (s) => [...String(s).replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

export const firstPrompt = (c) => buildPlanPrompt({ goal: c.goal, device: c.device, notes: planNotes({}), version: VERSION });
// For an AI with no memory of the first message, everything said so far goes in one
export const secondPrompt = (c, reply, first = firstPrompt(c)) => ['This is a conversation so far. Write the assistant\'s next reply, and nothing else.', '', '<person>', first, '</person>', '<assistant>', reply.trim(), '</assistant>', '<person>', c.answers, '</person>'].join('\n');
// The person has pressed Make these screens, and asks for all the logic at once
export function appPrompt(c, reply) {
  const text = planIn(reply), { project } = readEventText(starterText(readPlan(text), { device: c.device }));
  return buildCreatePrompt({ goal: logicGoal(text), device: c.device, theme: 'light', extensions: Object.keys(EXTENSIONS), version: VERSION, currentProject: project });
}

// { asked, plan, checks: [{ id, ok, why }], notes } for one reply. A check that can't apply to this idea isn't in the list
export function gradePlan(c, reply) {
  const text = planIn(reply), checks = [], say = (id, ok, why) => checks.push({ id, ok: !!ok, why: ok ? '' : why });
  if (!text) {
    if (/^#[ \t]+\S/m.test(reply) && /^##[ \t]+Screen\b/m.test(reply)) { say('says # Plan', false, 'it wrote a plan, but left Plan out of its first line, so App Builder can\'t tell'); return { asked: false, plan: null, checks, notes: [] }; }
    const asks = (reply.match(/\?/g) || []).length;
    say('asks', asks > 0, 'no plan, and nothing asked');
    return { asked: true, plan: null, checks, notes: asks > 5 ? [`${asks} question marks: more than three questions?`] : [] };
  }
  const plan = readPlan(text), steps = plan.uses.flatMap((u) => u.steps), sees = steps.filter((s) => s.op === 'see' || /^(see|check|look)\b/i.test(s.text)).map((s) => s.text);
  say('one code block', (reply.match(/^[ \t]*#[ \t]+Plan\b/gim) || []).length === 1 && /```[^\n]*\n[\s\S]*# Plan/.test(reply), 'the plan isn\'t in one code block');
  say('few screens', plan.screens.length <= c.maxScreens, `${plan.screens.length} screens, and ${c.maxScreens} would do`);
  say('does something', plan.does.length > 0 && plan.does.length <= 4, `${plan.does.length} things under What it does for you`);
  if (c.values.length) { // the sum is right, and then a step looks for it, so the finished app is checked too
    const without = (lines) => c.values.filter((v) => !lines.some((s) => numbersIn(s).some((n) => v.accept.some((a) => Math.abs(a - n) < 0.005))));
    const named = (list) => list.map((v) => `${v.what} (${v.accept[0]})`).join(', '), wrong = without([...sees, ...plan.does.map((d) => d.how)]), untried = without(sees);
    say('uses my numbers', !wrong.length, `nowhere says ${named(wrong)}`);
    say('steps try my numbers', !untried.length, `no step sees ${named(untried)}`);
  }
  if (c.says) { const lost = c.says.filter((v) => !sees.some((s) => re(v.match).test(s))); say('right suggestion', !lost.length, `no step ${lost.map((v) => v.what).join(', ')}`); }
  if (c.warning) say('tries its warning', sees.some((s) => re(c.warning).test(s)), 'no step sees the warning');
  for (const e of c.edits || []) {
    const bad = plan.screens.filter((s) => (re(e.on).test(s.name)) && s.items.some((i) => i.kind === 'box' && re(e.box).test(i.name)) && !s.items.some((i) => i.save.some((t) => re(e.saves).test(t) && !/recipe|history/i.test(t))));
    say('changes are kept', !bad.length, `${bad.map((s) => s.name).join(', ')} changes ${e.what}, but doesn't save it where the sums read it`);
  }
  const after = reply.slice(reply.indexOf(text.slice(-40)) + 40).replace(/```mermaid[\s\S]*?```/g, ''), at = after.search(re(MISSING.replace(/:$/, '')));
  say('says what\'s missing', at >= 0, `no "${MISSING}" under the plan`);
  // what's under the plan has no business correcting it
  const fix = after.match(/[^\n]*\d,?\s+not\s+\$?\d[^\n]*/);
  say('no late corrections', !fix, `corrected under the plan, not in it: ${fix?.[0].trim().slice(0, 160)}`);
  if (c.missing) say('honest about limits', at >= 0 && re(c.missing).test(after.slice(at).split('\n\nWhat would')[0].slice(MISSING.length)), 'doesn\'t say which part of the idea can\'t be done');
  const stays = plan.saved.filter((t) => !planUses(plan, t).out.length).map((t) => t.name);
  return { asked: false, plan: text, checks, screens: plan.screens.length, notes: [...planGaps(plan).map((g) => `App Builder says: ${g}`), ...(stays.length ? [`no way to remove from ${stays.join(', ')}`] : [])] };
}

// The finished app: does it read and run, is everything in the plan there, and do the plan's steps give the plan's answers?
export function gradeApp(planText, reply) {
  const r = gradeReply(reply), checks = [], say = (id, ok, why) => checks.push({ id, ok: !!ok, why: ok ? '' : why });
  say('reads', !r.errors.length, r.errors.slice(0, 5).map((e) => `L${e.line} ${e.message}`).join(' | '));
  if (r.errors.length) return { checks, notes: [] };
  say('runs', !r.runtimeErrors.length, r.runtimeErrors.slice(0, 5).join(' | '));
  const { project } = readAndMend(extractEmbedBlocks(reply).text), plan = readPlan(planText), { missing } = checkPlan(plan, project), { stops } = planHowto(plan, project);
  say('all of the plan', !missing.length, missing.join(' | '));
  say('steps give the answers', !stops.length, stops.map(stopWords).join(' | '));
  return { checks, notes: [] };
}

// Every try in a folder, by its name: { id, name, first, second, plan, app }
export function gradeFolder(dir) {
  const files = fs.readdirSync(dir), names = [...new Set(files.filter((f) => /\.1\.md$/.test(f)).map((f) => f.slice(0, -5)))].sort(), read = (f) => (files.includes(f) ? fs.readFileSync(path.join(dir, f), 'utf8') : null);
  return names.flatMap((name) => {
    const c = CASES.find((x) => x.id === name.split('~')[0]); if (!c) return [];
    const first = gradePlan(c, read(`${name}.1.md`)), two = read(`${name}.2.md`), app = read(`${name}.app.md`);
    // a vague idea needs a question first, and one that only keeps a list needs a question or an honest word
    if (c.kind !== 'clear') first.checks = first.asked ? first.checks : [{ id: 'asks', ok: c.kind === 'list' && /spreadsheet|notes app/i.test(read(`${name}.1.md`)), why: 'planned it without asking anything' }, ...first.checks];
    const second = two ? gradePlan(c, two) : null; if (second?.asked) second.checks = [{ id: 'plans', ok: false, why: 'still no plan after an answer' }];
    const plan = second?.plan || first.plan;
    return [{ id: c.id, name, first, second, plan, app: app && plan ? gradeApp(plan, app) : null }];
  });
}

function main() {
  const [cmd, dir, flag] = process.argv.slice(2);
  if (!dir || !['prompts', 'next', 'grade'].includes(cmd)) { console.log('Usage: node tests/evals/plans/run.mjs prompts|next|grade <folder>'); process.exit(2); }
  if (cmd === 'prompts') {
    fs.mkdirSync(dir, { recursive: true });
    for (const c of CASES) fs.writeFileSync(path.join(dir, `${c.id}.1.prompt.txt`), firstPrompt(c));
    return console.log(`Wrote ${CASES.length} prompts, App Builder ${VERSION}`);
  }
  const results = gradeFolder(dir);
  if (cmd === 'next') {
    for (const r of results) {
      const c = CASES.find((x) => x.id === r.id), write = (what, text) => { fs.writeFileSync(path.join(dir, `${r.name}.${what}.prompt.txt`), text); console.log(`${r.name}.${what}.prompt.txt`); };
      const saved = path.join(dir, `${r.id}.1.prompt.txt`), first = fs.existsSync(saved) ? fs.readFileSync(saved, 'utf8') : firstPrompt(c); // what it was really asked, if the instructions have changed since
      if (r.first.asked && !r.second) write('2', secondPrompt(c, fs.readFileSync(path.join(dir, `${r.name}.1.md`), 'utf8'), first));
      else if (r.plan && !r.app) write('app', appPrompt(c, '```text\n' + r.plan + '\n```'));
    }
    return;
  }
  if (flag === '--json') return console.log(JSON.stringify(results, null, 1));
  const tally = {};
  for (const r of results) {
    console.log(`\n${r.name}`);
    for (const [part, g] of [['first reply', r.first], ['after answers', r.second], ['app', r.app]]) if (g) {
      const bad = g.checks.filter((k) => !k.ok);
      console.log(`  ${part}: ${g.asked ? 'asked questions' : g.screens ? `${g.screens} screens` : ''} ${g.checks.length - bad.length}/${g.checks.length}`);
      for (const k of bad) console.log(`    ✗ ${k.id}: ${k.why}`);
      for (const n of g.notes) console.log(`    · ${n}`);
      for (const k of g.checks) { const t = (tally[k.id] ||= [0, 0]); t[1]++; if (k.ok) t[0]++; }
    }
  }
  console.log('\nBy check'); for (const [id, [ok, all]] of Object.entries(tally)) console.log(`  ${id.padEnd(24)} ${ok}/${all}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
