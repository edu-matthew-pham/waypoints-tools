// Regrade saved self-eval replies. No AI services called.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { planIn, readSitePlan, sitePlanGaps, starterSiteText, finishSiteGoal, checkSitePlan } from '../../src/core/site-plan.js';
import { readSiteText } from '../../src/core/site-text-read.js';
import { buildPrompt } from '../../src/core/ai-prompt.js';
import { buildCombinedPrompt } from '../../src/core/site-app-ai.js';
import { appAi } from '../../src/app-ai-bundle.js';
import { packed, readProject } from '../../src/core/tree.js';
import { gradeReply } from '../../tests/evals/run.mjs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const cases = JSON.parse(read('cases.json'));
const plan = id => readSitePlan(planIn(read(id + '.reply.md')));
const finished = id => read(id + '.finished.md');
for (const c of cases) {
  const raw = planIn(read(c.id + '.reply.md'));
  assert.ok(raw, c.id);
  const p = readSitePlan(raw);
  assert.deepEqual(sitePlanGaps(p), []);
  const starter = starterSiteText(p, c);
  const r = readSiteText(starter);
  assert.deepEqual(r.errors, []);
  r.project.plan = raw;
  assert.equal(readProject(packed(r.project)).plan, raw);
  const goal = finishSiteGoal({ starterText: starter, planText: raw, includeApp: c.includeApp });
  const prompt = c.includeApp ? buildCombinedPrompt({ ...c, finishFrom: goal }, appAi) : buildPrompt({ ...c, finishFrom: goal });
  assert.ok(prompt.includes(raw) && prompt.includes(starter.trim()));
  const f = gradeReply(c, finished(c.id));
  assert.ok(f.ok, JSON.stringify(f.errors));
  assert.deepEqual(checkSitePlan(p, f.project).missing, []);
  console.log('PASS', c.id, p.pages.length + ' pages, saved plan, finish, no missing checks');
}
const checker = fileURLToPath(new URL('../../../app-builder/checker.mjs', import.meta.url));
const app = fileURLToPath(new URL('fundraiser.finished.md', import.meta.url));
for (const [a, b, expected] of [[2,3,'$35.00'],[0,0,'$0.00'],[1,0,'$10.00'],[0,2,'$10.00'],[-1,3,'Enter whole numbers'],[1.5,2,'Enter whole numbers']]) {
  const r = JSON.parse(execFileSync(process.execPath, [checker, app, '--type', 'AdultInput=' + a, '--type', 'ChildInput=' + b, '--click', 'CalculateButton', '--json'], { encoding:'utf8' }));
  assert.ok(r.ok && !r.runtimeErrors.length && r.texts.TotalText.includes(expected), JSON.stringify(r));
  console.log('PASS calculator', a, b, r.texts.TotalText);
}
// Deliberately broken examples: report results without asserting known gaps must remain.
const mutate = (id, tag, raw) => {
  const r = gradeReply(cases.find(c => c.id === id), raw);
  assert.ok(r.ok, JSON.stringify(r.errors));
  console.log('CONTROL', tag, checkSitePlan(plan(id), r.project).missing);
};
mutate('club','missing meeting section',finished('club').replace(/^- Text section\n  - Heading 2: Meeting details\n  - Paragraph:.*\n/m,''));
mutate('club','missing gallery',finished('club').replace(/^- Gallery\n(  - Image.*\n)+/m,''));
mutate('bookings','missing in-page button but menu remains',finished('bookings').replace(/^  - Button to services.html: View services\n/m,''));
mutate('fundraiser','app on different page',finished('fundraiser').replace(/^- App ticket-calculator: Estimate your ticket cost\n/m,'').replace('- Footer\n  - Paragraph: School fundraiser\n','- Footer\n  - Paragraph: School fundraiser\n# Page Calculator\n- App ticket-calculator: Estimate your ticket cost\n'));
const skipped = readSitePlan('# Plan Unwalked journey\n## Page Home\n- Hero: Welcome\n- Button Read info: goes to Info\n## Page Info\n- not in the menu\n- Hero: Info\n- Table Prices: Price\n- Button Back: goes to Home\n## How people use it\n- Find prices\n  - Open Home\n  - See Prices on Info');
console.log('CONTROL skipped navigation',sitePlanGaps(skipped));
const twoForms = readSitePlan('# Plan Forms\n## Page Home\n- Form Booking form: Name\n- Form Feedback form: Message');
const oneForm = readSiteText('# Site Forms\n# Page Home\n- Form: Send\n  - Short text: Name');
console.log('CONTROL one of two forms',checkSitePlan(twoForms,oneForm.project).missing);
