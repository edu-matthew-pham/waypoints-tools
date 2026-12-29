// Lazy-loaded App Builder AI bundle (built by site-builder/tools/build.mjs into site-builder/app-ai.js).
// Uses App Builder's own prompt builder, Event Text reader and tryApp checker directly so they can never drift apart.
import { SPACE } from '../../shared/app-size.js';
import { buildCreatePrompt, extractEmbedBlocks, formatErrorsForAi, formatProblemsForAi, attachEmbedPages } from '../../app-builder/src/core/ai-prompt.js';
import { withoutMissing } from '../../app-builder/src/core/idea-check.js';
import { readEventText } from '../../app-builder/src/core/event-text-read.js';
import { readAndMend, saysMended } from '../../app-builder/src/core/mend.js';
import { tryApp, problemsIn, saysTried } from '../../app-builder/src/core/try-app.js';
import { AI_EXTENSIONS, useExtensions } from '../../app-builder/src/core/extensions.js';
import { DEVICES, checkProject } from '../../app-builder/src/core/project.js';
import { eventText } from '../../app-builder/src/core/event-text.js';
import { VERSION } from '../../app-builder/src/version.js';

function countEvents(list) {
  let n = 0;
  for (const e of list || []) if (e.comment == null) n += 1 + countEvents(e.children);
  return n;
}

// Extracts the App Builder block from a combined reply, keeping its 0-based line offset in the pasted text
// so clicking "Line N" jumps to the exact line in the reply box.
function extractAppSection(raw) {
  const src = String(raw ?? '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n');
  const blocks = [];
  let block = null;
  for (let i = 0; i < lines.length; i++) {
    const m = /^[ \t]*(```|~~~)([a-zA-Z0-9_-]*)[ \t]*$/.exec(lines[i]);
    if (m) {
      if (block) { blocks.push(block); block = null; }
      else block = { lang: (m[2] || '').toLowerCase(), startLine: i + 1, lines: [] };
    } else if (block) {
      block.lines.push(lines[i]);
    }
  }
  if (block) blocks.push(block);

  const isAppLine = (l) => /^\s*#\s+App\b/i.test(l);
  const isSiteLine = (l) => /^\s*#+\s*(site|every page|page)\b/i.test(l);

  const appBlock = blocks.find((b) => b.lines.some(isAppLine) && !b.lines.some(isSiteLine));
  if (appBlock) {
    const trimmedStart = appBlock.lines.findIndex((l) => l.trim() !== '');
    const sliceFrom = trimmedStart >= 0 ? trimmedStart : 0;
    const text = appBlock.lines.slice(sliceFrom).join('\n').trimEnd();
    return { found: true, text, lineOffset: appBlock.startLine + sliceFrom };
  }

  // Fallback: unfenced # App line
  const bareAt = lines.findIndex(isAppLine);
  if (bareAt >= 0) {
    const nextSite = lines.findIndex((l, i) => i > bareAt && /^\s*#\s+Site\b/i.test(l));
    const end = nextSite > bareAt ? nextSite : lines.length;
    return { found: true, text: withoutMissing(lines.slice(bareAt, end).join('\n')).trimEnd(), lineOffset: bareAt };
  }

  return { found: false, text: '', lineOffset: 0 };
}

// asWritten: read it exactly as it is, with no slips put right
export function readApp(rawText, { asWritten = false } = {}) {
  const extracted = extractAppSection(rawText);
  if (!extracted.found) {
    return {
      found: false,
      project: null,
      errors: [{ line: 1, pasteLine: 1, text: '', message: 'There’s no app here. It starts with # App <name> in a ```markdown code block.' }],
      notes: [],
      problems: [],
      tried: null,
      saysTried: '',
      uses: [],
      missingUploads: [],
      counts: null,
    };
  }

  const { embeds } = extractEmbedBlocks(rawText);
  const read = asWritten ? { ...readEventText(extracted.text), text: extracted.text, mended: [] } : readAndMend(extracted.text); // small slips put right: the window shows them, and puts read.text in the box
  const offset = extracted.lineOffset;
  const errors = read.errors.map((e) => ({ ...e, pasteLine: e.line + offset }));
  const notes = read.notes.map((n) => ({ ...n, pasteLine: n.line + offset }));
  const mended = read.mended.map((m) => ({ ...m, pasteLine: m.line + offset }));
  const changed = { mended, from: extracted.text, text: read.text };

  if (errors.length) {
    return {
      found: true,
      project: null,
      ...changed,
      errors,
      notes,
      problems: [],
      tried: null,
      saysTried: '',
      uses: [],
      missingUploads: [],
      counts: null,
    };
  }

  const project = read.project;
  project.fit ??= SPACE; // an app made with a page is only as tall as it needs, unless its text says how much space
  attachEmbedPages(project, embeds);
  const uses = useExtensions(project, project.extensions || []);
  const tried = tryApp(project);
  const problems = problemsIn(tried, read).map((p) => ({ ...p, pasteLine: p.line ? p.line + offset : 0 }));
  const embedNames = new Set(embeds.map((e) => e.name));
  const missingUploads = (read.uploads || []).filter((u) => !(u.kind === 'page' && embedNames.has(u.name)));
  const objects = project.screens.reduce((n, s) => n + s.objects.length, 0);
  const events = project.screens.reduce((n, s) => n + countEvents(s.events), countEvents(project.allScreens?.events))
    + (project.functions || []).reduce((n, f) => n + countEvents(f.events), 0);

  return {
    found: true,
    project,
    ...changed,
    errors: [],
    notes,
    problems,
    tried,
    saysTried: saysTried(tried),
    uses,
    missingUploads,
    counts: { screens: project.screens.length, objects, events, embeds: embeds.length },
  };
}

// One of the site's apps as text, and its changed text read back. Files are only named in the text, and so is which Google Sheet a table
// comes from: they come back from the app as it was.
export const writeApp = (project) => eventText(checkProject(structuredClone(project)));
export function readAppText(text, old = null) {
  const { project, errors, notes, uploads } = readEventText(text);
  if (errors.length) return { project: null, errors, notes };
  const from = { picture: 'assets', sound: 'sounds', page: 'pages' }, line = (u) => text.split('\n').findIndex((l) => new RegExp(`^\\s*-\\s*uploaded ${u.kind}\\b`, 'i').test(l) && l.includes(u.name)) + 1;
  for (const u of uploads) {
    const kept = u.kind === 'model' ? (old?.model?.name === u.name ? old.model : null) : (old?.[from[u.kind]] || []).find((x) => x.name === u.name);
    if (!kept) notes.push({ line: line(u) || 1, text: `uploaded ${u.kind} ${u.name}`, message: `The file for this ${u.kind} isn’t in the site. Open the app in App Builder and upload it with the same name.` });
    else if (u.kind === 'model') project.model = structuredClone(kept);
    else (project[from[u.kind]] ||= []).push({ ...structuredClone(kept), ...(u.title ? { title: u.title } : {}) });
  }
  for (const v of project.variables) {
    const source = v.source && old?.variables?.find((o) => o.name === v.name)?.source;
    if (source) v.source = structuredClone(source);
  }
  if (!old) project.fit ??= SPACE;
  useExtensions(project, project.extensions || []);
  return { project, errors, notes };
}

export const appAi = {
  version: VERSION,
  devices: DEVICES,
  allExtensions: AI_EXTENSIONS.map((e) => e.id),
  buildCreatePrompt,
  formatErrorsForAi,
  saysMended,
  formatProblemsForAi,
  readApp,
  writeApp,
  readAppText,
};

if (typeof globalThis !== 'undefined') globalThis.__siteBuilderAppAi = appAi;
