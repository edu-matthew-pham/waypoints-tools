// What Site Builder shows of a lesson: only the steps done here, in the lesson's own words. A step is one of ours when its step
// block says so:
//   tool: site-builder          or, to say more,
//   tool: { name: site-builder, starter: page.html#plant, done: "My page has four things in the list." }
// starter (on the first one that has it): the HTML the lesson opens with, typed on Home, or a saved site (.site.json). `starter: typed` is an empty page to type on.
// from: the lesson before, in the same course. Their page from it is brought across, and the starter is only for when there isn't one.
// ask, with no check: the question is the whole step.
// ask: 2: the step's own question (check:) is asked here, as its part 2, once the parts before it are done. Messages about their
// code wait while it's showing, until it's answered, so they look at the page first.
// done: the words beside its tick. Without it, the words of its own check are used, or a plain line: a question is for the website.
// check: what ticks the step by itself (core/lesson-checks.js). Without it, students tick the step themselves.
// uses: what the step works on that an earlier step made, for someone who skipped ahead. Nothing is locked: while it isn't there the panel
//   says so, with a way back.   uses: [{ has: p, step: Add a sentence, say: "This step needs a sentence under your heading." }]
// end-tags: typed: while this step is open they type their own end tags. Otherwise the tool adds them (ui/end-tags.js).
// example: page.html#cards: HTML kept beside the lesson, drawn small as a page and shown with the hints. shows: the same, but in the step itself.
//   It's drawn by the tool, so it never goes out of date.
// starter: bush-club is the example site, as in Start with an example.
// stand-in: Bush Club: beside from, whose page the starter is. While they're on it, the panel says so on every step.
// plan: a table to fill in, kept with their progress: a row for each, { ask: "Who is it for?", goes: "Under the heading" }. given: is filled in for them,
//   and like: is a pale example in an empty box. The step is done when every box has something in it. What they wrote is never judged.
// from-plan: [3, 4]: later on, the rows of the plan this step uses. From the step after it, the whole plan is there to open as well.
// guide: where each numbered part is done, for the ring (core/lesson-guide.js).
// A step with two or more tasks (### headings, with their settings in tasks:) is a step each, as on App Builder's card.
import { hintList, lessonSource, readLesson, region } from '../../shared/lesson.js';
import { readCheck, readRules } from './core/lesson-checks.js';
import { readGuide } from './core/lesson-guide.js';
import { readSet } from './core/levels.js';
import { exampleProject, newProject, readProject } from './core/tree.js';

const ours = (config) => { const t = config?.tool; return t === 'site-builder' ? {} : t?.name === 'site-builder' ? t : null; };
export function readSteps(text, yaml) {
  const { md, files } = lessonSource(text), l = readLesson(md, yaml), all = l.sections.map((s) => ({ ...s, tool: ours(s.config) })).filter((s) => s.tool);
  if (!all.length) throw new Error('This lesson has no steps for Site Builder.');
  const rawLevel = all.find((s) => s.tool.level !== undefined)?.tool.level;
  const level = rawLevel === undefined || rawLevel === null || rawLevel === '' ? null : readSet(rawLevel);
  if (rawLevel !== undefined && rawLevel !== null && rawLevel !== '' && level === null) throw new Error(`This lesson asks for level “${rawLevel}”, which isn’t 1 to 4.`);
  const tips = all.some((s) => s.tool.tips === true);
  const lesson = { title: String(l.meta.title || 'Lesson'), files: { ...files, ...l.files }, starter: String(all.find((s) => s.tool.starter)?.tool.starter || ''), from: String(all.find((s) => s.tool.from)?.tool.from || ''), whose: String(all.find((s) => s.tool['stand-in'])?.tool['stand-in'] || ''), level, tips,
    steps: all.flatMap(({ n, title, body, config, tool }) => {
      const [lead, ...parts] = body.split(/^### /m);
      if (parts.length < 2) return [oneStep(String(n), title, body, config, tool)];
      return parts.map((p, i) => {
        const [name, ...rest] = p.split('\n'), task = (Array.isArray(config.tasks) && config.tasks[i]) || {}; // (what's above the first task is for it)
        return { ...oneStep(`${n}.${i + 1}`, name.trim(), [i ? '' : lead.trim(), rest.join('\n').trim()].filter(Boolean).join('\n\n'), { hint: task.hint ?? (i ? null : config.hint), check: task.check }, { done: task.done, ...ours(task) }), part: title };
      });
    }) };
  const plan = lesson.steps.find((s) => s.plan)?.plan;
  for (const s of lesson.steps) if (s.fromPlan.some((n) => !plan?.[n - 1])) throw new Error(`This lesson’s step “${s.title}” uses a row that isn’t in its plan.`);
  for (const s of lesson.steps) for (const u of s.uses) if (!lesson.steps.some((x) => x.title === u.step)) throw new Error(`This lesson says a step uses “${u.step}”, but there’s no step called that.`);
  return lesson;
}
const oneStep = (key, title, body, { hint, check }, tool) => ({ key, title, body: body.trim(), hints: hintList(hint), ticks: tool.plan ? { page: 'any', needs: [{ did: 'plan', say: 'Fill in what’s left in the plan.' }] } : tool.ask && !tool.check ? { page: 'any', needs: [] } : readCheck(tool.check), example: String(tool.shows || tool.example || ''), shown: Boolean(tool.shows), guide: readGuide(tool.guide), uses: readUses(tool), byHand: tool['end-tags'] === 'typed', ask: tool.ask ? question(check, tool) : null, plan: readPlan(tool.plan), fromPlan: [].concat(tool['from-plan'] ?? []).map(Number), done: String(tool.done || (['reflect', 'code'].includes(check?.type) && check.text) || 'I’ve done this step.') });
function readPlan(rows) {
  if (!rows) return null;
  if (!Array.isArray(rows) || !rows.length || rows.some((r) => !r?.ask || !r.goes)) throw new Error('This lesson has a plan Site Builder can’t read: each row says ask and goes.');
  return rows.map((r) => ({ ask: String(r.ask), goes: String(r.goes), given: String(r.given ?? ''), like: String(r.like ?? '') }));
}
function readUses({ uses, check }) {
  if (!uses) return [];
  const wrong = (what) => { throw new Error(`This lesson has a uses Site Builder can’t read: ${what}.`); };
  if (!check) wrong('the step needs a check too, to say which page');
  return [].concat(uses).map(({ step, ...rule }) => { if (!step) wrong('each part says step'); readRules(rule, wrong); return { ...rule, step: String(step) }; });
}
function question(check, { ask }) {
  if (check?.type !== 'question' || !Array.isArray(check.options) || !Number.isInteger(check.answer)) throw new Error('This lesson has an ask Site Builder can’t use: it needs a question.');
  return { part: Number(ask), q: String(check.q), options: check.options.map(String), answer: check.answer, feedback: [].concat(check.feedback || []).map((f) => String(f ?? '')), explain: String(check.explain || '') };
}
// The pages its examples draw. One that can't be fetched is only left out
export const readExamples = (lesson, getFile) => Promise.all(lesson.steps.filter((s) => s.example).map(async (s) => {
  const [file, name] = s.example.split('#'); let html = ''; try { html = region(lesson.files[file] ?? await getFile(file), name); } catch { /* no picture */ }
  s.example = html;
}));
// The site a lesson starts from, with the lesson's name, so its file and its place in Recent aren't just another "My site". getFile(name) fetches a file kept beside the lesson
export async function starterSite(lesson, getFile) {
  const project = newProject(); if (lesson.title) project.name = lesson.title;
  if (!lesson.starter) return project;
  if (lesson.starter === 'bush-club') return Object.assign(exampleProject(), { name: project.name });
  if (lesson.starter === 'typed') { project.pages[0].html = ''; return project; }
  const [file, name] = lesson.starter.split('#'), text = region(lesson.files[file] ?? await getFile(file), name);
  if (/\.json$/.test(file)) return readProject(JSON.parse(text));
  project.pages[0].html = text; return project;
}
