// Reading a Waypoints lesson (waypoints-tutorials content/<course>/<lesson>/lesson.md), so a tool can show its steps beside
// the editor and the lesson stays the one source. This knows the lesson format and nothing about any tool: which steps are
// a tool's own, how they're checked and what's drawn are the tool's to say (App Builder: app-builder/src/edu/tutorial.js).
// No DOM and no dependencies: the tool passes in its YAML reader (js-yaml).

// ---- Finding it ----
// ?lesson=code/apps/practice-tracker reads that lesson as published on the tutorials site (its source.json), so the tutorial
// matches the page students see. ?tutorial=<url>: a lesson.md or source.json on an allowed site (Waypoints, the tutorials
// repo on GitHub, or a local copy while writing one); a lesson page's own address (ending in /) means its source.json.
//   -> { url, id }, { error } in plain words, or null when the link names no lesson
export const LESSON_BASE = 'https://tutorials.learningwaypoints.com/';
const ALLOWED = [/^https:\/\/([a-z0-9-]+\.)*learningwaypoints\.com\//, /^https:\/\/raw\.githubusercontent\.com\/edu-matthew-pham\//, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//];
export function lessonFromLink(params, here, { example = 'code/apps/practice-tracker' } = {}) {
  const lesson = params.get('lesson');
  if (lesson) {
    if (!/^[\w-]+(\/[\w-]+)+$/.test(lesson)) return { error: `"${lesson}" isn’t a lesson name like ${example}.` };
    return { url: LESSON_BASE + lesson + '/source.json', id: lesson };
  }
  const t = params.get('tutorial');
  if (!t) return null;
  let url;
  try { url = new URL(t, here).href; if (url.endsWith('/')) url += 'source.json'; } catch { return { error: 'That tutorial link couldn’t be read.' }; }
  if (!ALLOWED.some((re) => re.test(url))) return { error: 'Tutorials open only from Learning Waypoints or its tutorials repo.' };
  return { url, id: url.replace(/^https?:\/\//, '').replace(/\/(lesson\.md|source\.json)$/, '') };
}

// ---- Reading it ----
// What a link fetches: a lesson.md, or the lesson's source.json from the tutorials site ({ title, files }, written beside
// each lesson page for Create's "Make your own version"). -> { md, files }: the lesson, and the files beside it
export function lessonSource(text) {
  const t = String(text);
  if (!t.trimStart().startsWith('{')) return { md: t, files: {} };
  let src;
  try { src = JSON.parse(t); } catch { throw new Error('The lesson file couldn’t be read.'); }
  const md = src?.files?.['lesson.md'];
  if (typeof md !== 'string') throw new Error('That isn’t a lesson.');
  return { md, files: Object.fromEntries(Object.entries(src.files).filter(([name, body]) => name !== 'lesson.md' && typeof body === 'string')) };
}

const STEP_RE = /```step[ \t]*\n([\s\S]*?)\n```[ \t]*\n?/;
const TEACHER_RE = /^```teacher[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm;
// lesson.md -> { meta, files, teacher, goals, sections, quiz }
//   meta      the frontmatter
//   files     code written inside the lesson, by file name
//   teacher   its teacher notes, read (students never see them); goals: their "I can …" lines, which students do
//   sections  every "## Title": { n (counting from 1, as the website does), title, body (without its step block), config }.
//             config: what its step block says, or null when it has none that can be read
//   quiz      the lesson's own multiple-choice questions
export function readLesson(raw, yaml) {
  const text = String(raw).replace(/\r\n/g, '\n'), fm = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!fm) throw new Error('This isn’t a lesson: it should start with --- frontmatter ---.');
  const meta = yaml.load(fm[1]) || {};
  let { files, rest } = inlineFiles(text.slice(fm[0].length));
  const teacher = [...rest.matchAll(TEACHER_RE)].map((m) => { try { return yaml.load(m[1]); } catch { return null; } });
  rest = rest.replace(/^```teacher[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, ''); // teacher notes never reach students
  rest = rest.replace(/^```test[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, ''); // nor do behaviour tests
  const quiz = [];
  const sections = rest.split(/^## /m).slice(1).map((chunk, i) => {
    const nl = chunk.indexOf('\n'), title = (nl === -1 ? chunk : chunk.slice(0, nl)).trim(), body = nl === -1 ? '' : chunk.slice(nl + 1), m = body.match(STEP_RE);
    let config = null;
    if (m) try { config = yaml.load(m[1]) || {}; } catch { /* left out */ }
    for (const c of config ? [config.check, ...(Array.isArray(config.tasks) ? config.tasks.map((k) => k?.check) : [])] : []) {
      if (c?.type === 'question' && c.q && Array.isArray(c.options) && Number.isInteger(c.answer)) {
        quiz.push({ q: String(c.q), options: c.options.map(String), answer: c.answer, feedback: Array.isArray(c.feedback) ? c.feedback.map((f) => (f == null ? '' : String(f))) : [], explain: String(c.explain || '') });
      }
    }
    return { n: i + 1, title, body: m ? body.replace(m[0], '') : body, config };
  });
  return { meta, files, teacher, goals: teacher.map(goalsOf).filter(Boolean).at(-1) || [], sections, quiz };
}

// "I can …" lines from teacher notes, or null
export function goalsOf(notes) { const g = notes?.goals; return Array.isArray(g) && g.length ? g.map(String) : null; }
// A step's or task's hint: (one, or a list from a nudge to the answer), as on the lesson page
export const hintList = (x) => (x == null ? [] : [].concat(x).map((v) => String(typeof v === 'object' && v ? v.text ?? '' : v)).filter(Boolean));

// A ```code file#region block inside the lesson is that file's region (the tutorials' inline code).
export function inlineFiles(text) {
  const files = {};
  const rest = text.replace(/^```code[ \t]+([\w.\-/]+)#([\w-]+)[ \t]*\n([\s\S]*?)\n```[ \t]*$\n?/gm, (_, file, name, body) => {
    files[file] = (files[file] || '') + `// region: ${name}\n${body}\n// endregion\n`;
    return '';
  });
  return { files, rest };
}

// file#region: the lines between `// region: name` and `// endregion` (any comment style the tutorials use)
export function region(text, name) {
  const marker = /^\s*(?:#|\/\/|<!--|\/\*|%%)\s*(end)?region\b\s*:?\s*([\w-]*)/;
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  if (!name) return lines.filter((l) => !marker.test(l)).join('\n').trim();
  const out = [];
  let on = false;
  for (const line of lines) {
    const m = line.match(marker);
    if (m && !m[1] && m[2] === name) { on = true; continue; }
    if (m && m[1] && on) break;
    if (on) out.push(line);
  }
  if (!out.length) throw new Error(`region "${name}" not found`);
  return out.join('\n').trim();
}

