// App Spec (.md) and Dev/AI Handoff prompt generator (ROADMAP §17).
// Pure core module (no DOM): combines overview metadata, Mermaid screen flow (core/map.js),
// data model summary, full Event Text (core/event-text.js), and optional resolved Embed HTML.
import { computedIn, inSteps } from '../../../event-core/computed.js';
import { stepLines } from '../../../event-core/computed-text.js';
import { isReadyMade, titleOf } from './ready-made.js';
import { DEVICES, THEMES } from './project.js';
import { EXTENSIONS, enabledExtensions } from './extensions.js';
import { screenMap, linkSummary, mapProblems, menuSays } from './map.js';
import { eventText } from './event-text.js';
import { isOwn } from './supabase.js';
import { allSheets } from './functions.js';

export const HANDOFF_STACKS = [
  { id: 'vanilla', label: 'Vanilla HTML / CSS / JS', desc: 'Clean, dependency-free HTML, CSS, and JavaScript (no build step).' },
  { id: 'react', label: 'React + Tailwind CSS', desc: 'Component-based React app styled with Tailwind CSS.' },
  { id: 'python', label: 'Python (Flask + HTML)', desc: 'Python Flask web app with Jinja templates and simple JSON/SQLite storage.' },
  { id: 'brief', label: 'General developer brief', desc: 'Stack-agnostic product & engineering handoff prompt.' },
];

const escMermaid = (s) => String(s ?? '').replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();

// Builds a valid Mermaid flowchart LR from screenMap(project).
export function buildMermaidFlow(map) {
  const screens = map?.screens || [];
  if (!screens.length) return '';
  const idOf = new Map(screens.map((s, i) => [s.id, `S${i + 1}`]));
  const lines = ['flowchart LR'];
  for (const s of screens) {
    const id = idOf.get(s.id);
    const tag = s.first ? ' (Start)' : '';
    lines.push(`  ${id}["${escMermaid(s.name + tag)}"]`);
  }
  for (const l of map.links || []) {
    const from = idOf.get(l.from);
    const to = idOf.get(l.to);
    if (!from || !to) continue;
    const label = escMermaid(linkSummary(l));
    lines.push(`  ${from} -->|"${label}"| ${to}`);
  }
  return lines.join('\n');
}

function dataModelLines(project) {
  const vars = project.variables || [];
  if (!vars.length) return ['_No app-level variables, lists, or tables._'];
  const out = [];
  for (const v of vars) {
    const rem = v.remember ? ' _(remembered in localStorage)_' : '';
    if (v.table) {
      const fields = (v.table.fields || []).map((f) => {
        if (f.computed) return `\`${f.name}\` (${f.type}, computed for each row${inSteps(f.computed) ? ' in steps, below' : `: \`${f.computed.f}\``})`;
        if (f.type === 'link') return `\`${f.name}\` (links to ${f.to})`;
        return `\`${f.name}\` (${f.type || 'text'})`;
      }).join(', ');
      const rows = (v.value || []).length;
      const online = !!v.source?.kind;
      out.push(`- **Table \`${v.name}\`**: ${fields || '(no fields)'} — ${isOwn(v) ? 'rows kept in Supabase, where people sign in and each reads and changes only their own; ' : online ? 'rows from a public Google Sheet, read only; ' : ''}${rows} ${online ? 'example' : 'initial'} row${rows === 1 ? '' : 's'}${rem}`);
    } else if (v.computed) {
      out.push(`- **Computed \`${v.name}\`**: ${inSteps(v.computed) ? 'in steps, below' : `\`${v.computed.f}\``}, always up to date`);
    } else if (Array.isArray(v.value)) {
      out.push(`- **List \`${v.name}\`**: ${v.value.length} initial item${v.value.length === 1 ? '' : 's'} (\`${JSON.stringify(v.value)}\`)${rem}`);
    } else {
      out.push(`- **Variable \`${v.name}\`**: starts at \`${JSON.stringify(v.value)}\`${rem}`);
    }
  }
  for (const i of computedIn(project)) if (inSteps(i.computed)) out.push('', `**How \`${i.label}\` is computed:**`, '', '```', ...stepLines(i.computed.steps), '```');
  return out;
}

// Builds a structured, human-readable Markdown specification of the whole app.
// embedHtml: optional map of { [pageName]: rawHtmlString } resolved by the caller from mediaStore / data URLs.
// extraLines: Markdown lines to put after the Data Model (core/ can't import edu/, so the caller adds them).
export function buildAppSpec(project, { embedHtml = {}, extraLines = [] } = {}) {
  const name = project?.name || 'Untitled app';
  const dev = DEVICES[project?.device] || DEVICES.web;
  const th = THEMES[project?.theme]?.label || project?.theme || 'Light';
  const exts = enabledExtensions(project).map((id) => `${EXTENSIONS[id].name} (\`${id}\`)`);
  const perms = [
    project?.allowCamera ? 'Camera' : null,
    project?.allowMic ? 'Microphone' : null,
    project?.allowYoutube ? 'YouTube links' : null,
    project?.allowAnyEmbed ? 'External websites in Embed' : null,
  ].filter(Boolean);

  const map = screenMap(project);
  const probs = mapProblems(map);
  const nameById = new Map((map.screens || []).map((s) => [s.id, s.name]));

  const out = [
    `# ${name} — App Spec`,
    '',
    '## Overview',
    `- **Screen size:** ${dev.label} (${dev.w} × ${dev.h} px)`,
    `- **Theme:** ${th}`,
    `- **Screens:** ${(project.screens || []).length}`,
    `- **Extensions:** ${exts.length ? exts.join(', ') : 'None (Core only)'}`,
  ];
  if (perms.length) out.push(`- **Permissions:** ${perms.join(', ')}`);

  out.push('', '## Screen Flow');
  if (map.screens.length <= 1) {
    out.push(`Single-screen app: **${map.screens[0]?.name || 'Home'}**.`);
  } else {
    out.push('', '```mermaid', buildMermaidFlow(map), '```', '');
    if (map.links.length) {
      for (const l of map.links) {
        out.push(`- **${nameById.get(l.from) || l.from}** → **${nameById.get(l.to) || l.to}**: ${linkSummary(l)}`);
      }
    } else if (!map.menus.length) {
      out.push('_No navigation transitions between screens yet._');
    }
    for (const t of menuSays(map)) out.push(`- ${t}`);
    if (probs.length) {
      out.push('', '**Navigation notes:**');
      for (const p of probs) out.push(`- ${p}`);
    }
  }

  out.push('', '## Data Model', '', ...dataModelLines(project));
  out.push(...extraLines); // e.g. use cases and data flow from the app's tests (edu/data-flow.js testSpecLines)

  const purpose = allSheets(project).map(({ where, events }) => ({
    where,
    comments: events.filter((ev) => ev.comment != null).map((ev) => ev.comment),
  })).filter(({ comments }) => comments.length);
  if (purpose.length) {
    const heading = (text) => text.replace(/\s+/g, ' ').replace(/[\\`*_\[\]<>#&!]/g, '\\$&');
    out.push('', '## Event Sheet Logic');
    for (const { where, comments } of purpose) {
      out.push('', `### ${heading(where)}`);
      for (const comment of comments) out.push('', `#### ${heading(comment)}`);
    }
  }

  out.push('', '## Screens, Components & Events (Event Text)', '', '```markdown', eventText(project).trimEnd(), '```');

  const pages = project.pages || [];
  const assets = project.assets || [];
  const sounds = project.sounds || [];
  const hasModel = !!project.model?.name;
  if (pages.length || assets.length || sounds.length || hasModel) {
    out.push('', '## Embedded Pages & Assets');
    if (assets.length) out.push(`- **Uploaded pictures:** ${assets.map((a) => `\`${a.name}\``).join(', ')}`);
    if (sounds.length) out.push(`- **Uploaded sounds:** ${sounds.map((s) => `\`${s.name}\``).join(', ')}`);
    if (hasModel) out.push(`- **Pattern Trainer model:** \`${project.model.name}\``);
    for (const pg of pages) {
      if (isReadyMade(pg)) {
        out.push('', `### Ready-made component: \`${pg.name}\``, '', `${titleOf(pg)} ${pg.version}, from https://github.com/edu-matthew-pham/waypoints-components, with these settings:`, '', '```json', JSON.stringify(pg.settings, null, 2), '```');
        continue;
      }
      if (pg.kind === 'model') { out.push(`- **3D file (.glb):** \`${pg.name}\``); continue; }
      const html = embedHtml[pg.name];
      if (html) {
        out.push('', `### Embed page: \`${pg.name}\``, '', '```html', String(html).trimEnd(), '```');
      } else {
        out.push(`- **Embed page:** \`${pg.name}\` _(HTML file stored in project)_`);
      }
    }
  }

  return out.join('\n') + '\n';
}

// Wraps the App Spec in a clear, stack-targeted Dev / AI handoff prompt.
export function buildHandoffPrompt(project, { stack = 'vanilla', embedHtml = {}, extraLines = [] } = {}) {
  const chosen = HANDOFF_STACKS.find((s) => s.id === stack) || HANDOFF_STACKS[0];
  const spec = buildAppSpec(project, { embedHtml, extraLines });
  if (chosen.id === 'brief') return spec;

  return [
    `Implement the following prototyped app in **${chosen.label}** (${chosen.desc})`,
    '',
    'Requirements:',
    '- Preserve every screen, navigation transition, data structure (variables, lists, tables, and linked fields), and interactive behaviour described in the spec below.',
    '- Write clean, idiomatic, maintainable code for the target stack (do NOT recreate an event-sheet interpreter).',
    '- Use semantic responsive layout matching the containers, tabs, and groupings described in the Event Text.',
    '- Persist any `(remembered)` data appropriately (e.g. localStorage on the client, or database/storage if using a backend).',
    '- If the spec includes any Embed HTML widgets, integrate their behaviour natively or cleanly preserve their `postMessage` interface.',
    '',
    '---',
    '',
    spec.trimEnd(),
    '',
  ].join('\n');
}
