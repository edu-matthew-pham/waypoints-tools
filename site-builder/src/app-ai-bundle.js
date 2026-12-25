// Lazy-loaded App Builder AI bundle (built by site-builder/tools/build.mjs into site-builder/app-ai.js).
// Uses App Builder's own prompt builder, Event Text reader and tryApp checker directly so they can never drift apart.
import { SPACE } from '../../shared/app-size.js';
import { buildCreatePrompt, extractEmbedBlocks, formatErrorsForAi, formatProblemsForAi, attachEmbedPages } from '../../app-builder/src/core/ai-prompt.js';
import { readEventText } from '../../app-builder/src/core/event-text-read.js';
import { tryApp, problemsIn, saysTried } from '../../app-builder/src/core/try-app.js';
import { AI_EXTENSIONS, useExtensions } from '../../app-builder/src/core/extensions.js';
import { DEVICES } from '../../app-builder/src/core/project.js';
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
    return { found: true, text: lines.slice(bareAt, end).join('\n').trimEnd(), lineOffset: bareAt };
  }

  return { found: false, text: '', lineOffset: 0 };
}

export function readApp(rawText) {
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
  const read = readEventText(extracted.text);
  const offset = extracted.lineOffset;
  const errors = read.errors.map((e) => ({ ...e, pasteLine: e.line + offset }));
  const notes = read.notes.map((n) => ({ ...n, pasteLine: n.line + offset }));

  if (errors.length) {
    return {
      found: true,
      project: null,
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

export const appAi = {
  version: VERSION,
  devices: DEVICES,
  allExtensions: AI_EXTENSIONS.map((e) => e.id),
  buildCreatePrompt,
  formatErrorsForAi,
  formatProblemsForAi,
  readApp,
};

if (typeof globalThis !== 'undefined') globalThis.__siteBuilderAppAi = appAi;
