// What Site Builder shows of a lesson: only the steps done here, in the lesson's own words. A step is one of ours when its step
// block says so:
//   tool: site-builder          or, to say more,
//   tool: { name: site-builder, starter: page.html#plant, done: "My page has four things in the list." }
// starter (on the first one that has it): the HTML the lesson opens with, typed on Home, or a saved site (.site.json).
// done: the words beside its tick. Without it, a step's own "reflect" words are used, or a plain line.
import { hintList, lessonSource, readLesson, region } from '../../shared/lesson.js';
import { newProject, readProject } from './core/tree.js';

const ours = (config) => { const t = config?.tool; return t === 'site-builder' ? {} : t?.name === 'site-builder' ? t : null; };
export function readSteps(text, yaml) {
  const { md, files } = lessonSource(text), l = readLesson(md, yaml), all = l.sections.map((s) => ({ ...s, tool: ours(s.config) })).filter((s) => s.tool);
  if (!all.length) throw new Error('This lesson has no steps for Site Builder.');
  return { title: String(l.meta.title || 'Lesson'), files: { ...files, ...l.files }, starter: String(all.find((s) => s.tool.starter)?.tool.starter || ''),
    steps: all.map(({ n, title, body, config, tool }) => ({ n, title, body: body.trim(), hints: hintList(config.hint), done: String(tool.done || (config.check?.type === 'reflect' && config.check.text) || 'I’ve done this step.') })) };
}
// The site a lesson starts from. getFile(name) fetches a file kept beside the lesson
export async function starterSite(lesson, getFile) {
  if (!lesson.starter) return newProject();
  const [file, name] = lesson.starter.split('#'), text = region(lesson.files[file] ?? await getFile(file), name);
  if (/\.json$/.test(file)) return readProject(JSON.parse(text));
  const project = newProject(); project.pages[0].html = text; return project;
}
