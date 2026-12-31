// Plan a website with an AI before it's built (plans/plan-it-first-plan.md, mirroring app-builder/src/core/app-plan.js).
// Pure core module (no DOM, imports only ./). The AI writes a short plan as plain lines, Site Builder draws a rough
// sketch of the pages and links, makes real starter pages with no AI, and later checks the finished site against it.
import { COLOURS, STYLES } from './looks.js';
import { fileFor, slug, walk } from './tree.js';

const PLAN_LINE = /^[ \t]*#[ \t]+Plan\b/im;
const SITE_OR_APP_LINE = /^[ \t]*#[ \t]+(?:Site|App)\b/im;
const LONGEST = 20000;
const key = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const same = (a, b) => key(a) === key(b);
const bare = (s) => String(s ?? '').replace(/\*\*|__|`/g, '').trim();
const cleanLine = (s) => String(s ?? '').replace(/\s*\n\s*/g, ' ').trim();
const listed = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const pageName = (s) => bare(s).replace(/^["“]|["”]$/g, '').replace(/^(?:the|a)\s+(?=.*\bpage$)/i, '').replace(/\s+page$/i, '').replace(/[.;]+$/, '').trim();
const alike = (a, b) => {
  const x = key(a), y = key(b);
  return Boolean(x && y && (x === y || (x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x)))));
};

export { key as planKey, same as samePlanName };

// Extracts a # Plan block from an AI reply. If the reply already has # Site or # App, that wins (the build step).
export function planIn(raw) {
  const src = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!PLAN_LINE.test(src) || SITE_OR_APP_LINE.test(src)) return null;
  const blocks = [...src.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)]
    .map((m) => m[1])
    .filter((b) => PLAN_LINE.test(b));
  const text = blocks.length
    ? blocks.at(-1)
    : src.slice(src.search(PLAN_LINE)).split(/^[ \t]*```/m)[0].split(/^[ \t]*What Site Builder can['’]t do\b/im)[0];
  return text.trim().slice(0, LONGEST);
}

const KIND_MAP = {
  hero: 'hero',
  'text section': 'section',
  section: 'section',
  'card row': 'cards',
  cards: 'cards',
  gallery: 'gallery',
  table: 'table',
  form: 'form',
  'show more': 'details',
  details: 'details',
  button: 'button',
  link: 'link',
  'action button': 'action',
  action: 'action',
  app: 'app',
};

function itemOf(before, after) {
  const m = before.match(/^(Hero|Text section|Section|Card row|Cards|Gallery|Table|Form|Show more|Details|Action button|Action|Button|Link|App)\b\s*(.*)$/i);
  const said = m ? m[1].toLowerCase() : 'words';
  const kind = KIND_MAP[said] || 'words';
  let name = m ? m[2].trim() : before;
  let note = after;
  if (m && !name && kind !== 'hero') {
    const p = note.match(/^([^(]*)\((.*)\)\s*$/);
    if (p) { name = p[1].trim(); note = p[2].trim(); }
  }
  let go = '';
  if (kind === 'button' || kind === 'link') {
    const gm = after.match(/\b(?:goes|go|opens|links)\s+(?:back\s+)?(?:to\s+)?([^,;.]+)/i);
    if (gm) go = pageName(gm[1]);
  }
  return { kind, name: name || (kind === 'hero' ? 'Hero' : bare(before) || said), note, go };
}

function stepOf(words) {
  const text = words.trim();
  const clean = text.replace(/["“”]/g, '').replace(/[.;]+$/, '');
  let m;
  if ((m = clean.match(/^(?:open|visit|go to|start on)\s+(?:the\s+)?(.+)$/i))) {
    return { op: 'open', name: pageName(m[1]), on: '', text };
  }
  if ((m = clean.match(/^(?:press|click|tap|follow)\s+(?:on\s+)?(?:the\s+)?(.+?)(?:\s+(?:button|link))?$/i))) {
    return { op: 'press', name: m[1].trim(), on: '', text };
  }
  if ((m = clean.match(/^(?:see|find|check|view)\s+(?:the\s+)?(.+?)\s+(?:on|in)\s+(?:the\s+)?(.+)$/i))) {
    return { op: 'see', name: m[1].trim(), on: pageName(m[2]), text };
  }
  return { op: '', name: '', on: '', text };
}

export function readSitePlan(text) {
  const plan = { name: 'My site', about: '', pages: [], app: null, apps: [], uses: [] };
  let at = null;
  let use = null;

  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = bare(raw).replace(/^(\d+)[.)]\s+/, '- ');
    let m;
    if ((m = line.match(/^#+\s*Plan\b\s*[:–-]?\s*(.*)$/i))) {
      if (m[1]) plan.name = m[1].trim();
      at = 'top';
      continue;
    }
    if ((m = line.match(/^#+\s*Page\b\s*[:–-]?\s*(.+)$/i))) {
      const name = pageName(m[1]);
      at = plan.pages.find((p) => same(p.name, name));
      if (!at) plan.pages.push(at = { name, menu: true, items: [] });
      continue;
    }
    if ((m = line.match(/^#+\s*App\b\s*[:–-]?\s*(.*)$/i))) {
      const name = m[1].trim() || plan.app?.name || 'My app';
      if (!plan.app) plan.app = { name, onPage: '', what: '', screens: [], messages: '' };
      else if (m[1].trim()) plan.app.name = name;
      at = 'app';
      continue;
    }
    if (/^#+\s*(?:How|Visitor)\b/i.test(line)) { at = 'uses'; use = null; continue; }
    if (/^#/.test(line)) { at = null; continue; }
    if (!at || !(m = line.match(/^[-*•]\s+(.+)$/))) continue;

    if (at === 'uses') {
      const far = raw.search(/\S/);
      if (use && far > use.indent) { use.steps.push(stepOf(m[1])); continue; }
      plan.uses.push(use = { name: m[1].replace(/[:.]+$/, '').trim(), steps: [] });
      Object.defineProperty(use, 'indent', { value: far, enumerable: false });
      continue;
    }

    const said = m[1].trim();
    if (typeof at === 'object' && /^not in (?:the )?menu$/i.test(said)) {
      at.menu = false;
      continue;
    }

    const colon = said.indexOf(':');
    const before = (colon < 0 ? said : said.slice(0, colon)).trim();
    const after = colon < 0 ? '' : said.slice(colon + 1).trim();

    if (at === 'top') {
      if (/^(?:for|about)$/i.test(before)) plan.about = after;
      continue;
    }
    if (at === 'app') {
      if (/^what\b/i.test(before)) plan.app.what = after;
      else if (/^screens?\b/i.test(before)) plan.app.screens = listed(after);
      else if (/^messages?\b/i.test(before)) plan.app.messages = after;
      continue;
    }

    const item = itemOf(before, after);
    at.items.push(item);
    if (item.kind === 'app') {
      const appName = item.name || 'My app';
      plan.apps.push({ name: appName, page: at.name, note: item.note });
      if (!plan.app) {
        plan.app = { name: appName, onPage: at.name, what: item.note, screens: [], messages: '' };
      } else {
        if (!plan.app.onPage) plan.app.onPage = at.name;
        if (!plan.app.what && item.note) plan.app.what = item.note;
      }
    }
  }

  // Normalise link targets to the exact planned page name
  for (const p of plan.pages) {
    for (const i of p.items) {
      if (i.go) i.go = plan.pages.find((x) => same(x.name, i.go))?.name ?? i.go;
    }
  }
  return plan;
}

// Every explicit in-page link between two different pages: [{ from, to, by: ['Browse tools'] }]
export function sitePlanLinks(plan) {
  const out = [];
  for (const p of plan.pages) {
    for (const i of p.items) {
      if (!i.go || same(i.go, p.name)) continue;
      const existing = out.find((l) => same(l.from, p.name) && same(l.to, i.go));
      if (!existing) out.push({ from: p.name, to: i.go, by: [i.name] });
      else if (!existing.by.includes(i.name)) existing.by.push(i.name);
    }
  }
  return out;
}

// Walk one visitor journey on paper to catch broken steps before building.
export function walkSitePlan(plan, use) {
  if (!plan.pages.length) return '';
  let on = plan.pages[0];
  const hasMenu = plan.pages.filter((p) => p.menu !== false).length > 1;
  for (const s of use.steps) {
    const no = (why) => `“${use.name}” gets stuck at “${s.text}”: ${why}.`;
    if (s.op === 'open') {
      const target = plan.pages.find((p) => same(p.name, s.name));
      if (!target) return no(`there’s no page called ${s.name}`);
      on = target;
      continue;
    }
    if (s.op === 'press') {
      const item = on.items.find((i) => ['button', 'link', 'action'].includes(i.kind) && alike(i.name, s.name));
      if (item) {
        if (item.go) {
          const target = plan.pages.find((p) => same(p.name, item.go));
          if (target) on = target;
        }
        continue;
      }
      // Pressing a page name in the shared Navbar also works if that page is in the menu
      const menuPage = hasMenu && plan.pages.find((p) => p.menu !== false && same(p.name, s.name));
      if (menuPage) { on = menuPage; continue; }
      return no(`there’s no button or link called ${s.name} on ${on.name}`);
    }
    if (s.op === 'see') {
      const target = plan.pages.find((p) => same(p.name, s.on));
      if (!target) return no(`there’s no page called ${s.on}`);
      const hasIt = target.items.some((i) => alike(i.name, s.name) || alike(i.note, s.name));
      if (!hasIt) return no(`${target.name} doesn’t have ${s.name}`);
      on = target;
    }
  }
  return '';
}

export function sitePlanGaps(plan) {
  const out = [];
  if (!plan.pages.length) return ['The plan has no pages yet.'];
  const links = sitePlanLinks(plan);
  const known = (n) => plan.pages.some((p) => same(p.name, n));
  const menuPages = plan.pages.filter((p) => p.menu !== false);
  const hasMenu = menuPages.length > 1;

  if (plan.pages.length > 6) {
    out.push(`The plan has ${plan.pages.length} pages, which is a lot to look after. Some of them could share a page.`);
  }
  for (const p of plan.pages) {
    if (!p.items.length) out.push(`${p.name} has nothing on it yet.`);
  }
  for (const l of links) {
    if (!known(l.to)) out.push(`${l.by[0]}, on ${l.from}, goes to ${l.to}, which isn’t in the plan.`);
  }
  plan.pages.forEach((p, idx) => {
    if (idx > 0 && p.menu === false && !links.some((l) => same(l.to, p.name))) {
      out.push(`${p.name} is marked “not in the menu”, and no page links to it yet.`);
    }
    if (plan.pages.length > 1 && !hasMenu && idx > 0 && !links.some((l) => same(l.to, p.name))) {
      out.push(`Nothing links to ${p.name}, so visitors couldn’t reach it.`);
    }
    if (plan.pages.length > 1 && !hasMenu && !links.some((l) => same(l.from, p.name))) {
      out.push(`There’s no link out of ${p.name}.`);
    }
  });

  const uniqueApps = [...new Set(plan.apps.map((a) => key(a.name)).filter(Boolean))];
  if (uniqueApps.length > 1) {
    out.push('The plan names more than one app. Site Builder supports one app per site.');
  }

  for (const u of plan.uses) {
    const stuck = walkSitePlan(plan, u);
    if (stuck) out.push(stuck);
  }
  return [...new Set(out)];
}

export const gapsForAi = (gaps) => [
  'I looked at the plan. Please sort these out, and send the whole plan again in one code block. If one of them is meant to be that way, say so.',
  '',
  ...gaps.map((g) => `- ${g}`),
].join('\n');

// ---- Starter site text (valid Site Builder text, 0 read errors) ----

function formBoxLine(rawField) {
  const label = cleanLine(rawField) || 'Your answer';
  if (/\bemail\b/i.test(label)) return `  - Email: ${label}`;
  if (/\b(message|comment|notes?|details?|story|reason|describe)\b/i.test(label)) return `  - Long text: ${label}`;
  if (/\b(number|age|count|qty|quantity|amount|price|days?|hours?)\b/i.test(label)) return `  - Number: ${label}`;
  return `  - Short text: ${label}`;
}

export function starterSiteText(plan, { style = 'clean', colours = 'ocean' } = {}) {
  const styleLabel = STYLES[style]?.label || STYLES.clean.label;
  const colourLabel = COLOURS[colours]?.label || COLOURS.ocean.label;
  const siteName = cleanLine(plan.name).replace(/^#+/, '').trim() || 'My site';

  // Compute each page's file name the same way Site Builder does
  const pageFiles = [];
  for (let i = 0; i < plan.pages.length; i++) {
    const p = plan.pages[i];
    const file = i === 0 ? 'index.html' : fileFor(pageFiles, p.name);
    pageFiles.push({ name: p.name, file });
  }
  const fileOf = (targetName) => pageFiles.find((p) => same(p.name, targetName))?.file || 'index.html';

  const out = [
    `# Site ${siteName}`,
    `- style: ${styleLabel}`,
    `- colours: ${colourLabel}`,
  ];

  const multi = plan.pages.length > 1;
  if (multi) {
    out.push('', '# Every page', '- Navbar', '- Footer', `  - Paragraph: ${siteName}`);
  }

  const galleryPics = ['forest', 'river', 'mountain'];
  for (let i = 0; i < plan.pages.length; i++) {
    const p = plan.pages[i];
    const pName = cleanLine(p.name) || `Page ${i + 1}`;
    out.push('', `# Page ${pName}`, `- title: ${i === 0 ? siteName : `${pName} — ${siteName}`}`);
    if (p.menu === false) out.push('- not in the menu');

    const hasHero = p.items.some((it) => it.kind === 'hero');
    if (!hasHero) {
      out.push('- Hero', `  - Heading 1: ${pName}`);
      if (i === 0 && plan.about) out.push(`  - Paragraph: ${cleanLine(plan.about)}`);
    }

    for (const it of p.items) {
      const title = cleanLine(it.name) || pName;
      const note = cleanLine(it.note);
      if (it.kind === 'hero') {
        out.push('- Hero', `  - Heading 1: ${note || title || pName}`);
        if (note && title && !same(title, 'hero') && !same(title, note)) {
          out.push(`  - Paragraph: ${title}`);
        } else if (i === 0 && plan.about && !same(plan.about, note)) {
          out.push(`  - Paragraph: ${cleanLine(plan.about)}`);
        }
      } else if (it.kind === 'section') {
        out.push('- Text section', `  - Heading 2: ${title}`, `  - Paragraph: ${note || 'Write this section here.'}`);
      } else if (it.kind === 'cards') {
        const cardTitles = listed(note).slice(0, 4);
        const cards = cardTitles.length >= 2 ? cardTitles : [cardTitles[0] || title || 'First item', 'Second item'];
        out.push('- Card row');
        for (const c of cards) {
          out.push('  - Card', `    - Heading 3: ${cleanLine(c)}`, '    - Paragraph: Add details here.');
        }
      } else if (it.kind === 'gallery') {
        const captions = listed(note).slice(0, 3);
        const items = captions.length >= 2 ? captions : [captions[0] || title || 'First photo', 'Second photo'];
        out.push('- Gallery');
        items.forEach((cap, idx) => {
          out.push(`  - Image ${galleryPics[idx % galleryPics.length]}: ${cleanLine(cap)}`);
        });
      } else if (it.kind === 'table') {
        const cols = listed(note).slice(0, 6);
        const headers = cols.length >= 2 ? cols : [cols[0] || 'Item', 'Details'];
        const esc = (v) => cleanLine(v).replace(/\|/g, '/');
        out.push('- Table', `  | ${headers.map(esc).join(' | ')} |`, `  | ${headers.map((_, idx) => (idx === 0 ? 'Example 1' : '—')).join(' | ')} |`, `  | ${headers.map((_, idx) => (idx === 0 ? 'Example 2' : '—')).join(' | ')} |`);
      } else if (it.kind === 'form') {
        const fields = listed(note).slice(0, 8);
        const boxes = fields.length ? fields : ['Your name', 'Email', 'Message'];
        out.push('- Form: Send', ...boxes.map(formBoxLine));
      } else if (it.kind === 'details') {
        out.push(`- Show more: ${title}`, `  - Paragraph: ${note || 'Add details here.'}`);
      } else if (it.kind === 'button') {
        out.push(`- Button to ${it.go ? fileOf(it.go) : 'index.html'}: ${title}`);
      } else if (it.kind === 'link') {
        out.push(`- Link to ${it.go ? fileOf(it.go) : 'index.html'}: ${title}`);
      } else if (it.kind === 'action') {
        out.push(`- Action button: ${title}`);
      } else if (it.kind === 'app') {
        out.push('- Text section', `  - Heading 2: App: ${title}`, `  - Paragraph: ${note || 'Embedded app placeholder — use Finish this site to build and attach it.'}`);
      } else {
        out.push(`- Paragraph: ${note ? `${title}: ${note}` : title}`);
      }
    }

    if (!multi) {
      out.push('- Footer', `  - Paragraph: ${siteName}`);
    }
  }

  return out.join('\n') + '\n';
}

// ---- Checking a finished site against the agreed plan ----

const PART_CHECK = {
  form: ['form', 'Form'],
  table: ['table', 'Table'],
  cards: ['cards', 'Card row'],
  gallery: ['gallery', 'Gallery'],
  details: ['details', 'Show more'],
  app: ['app', 'App'],
};

function pageHasLinkTo(project, fromPage, toPage) {
  if (project.navbar && toPage.menu !== false) return true;
  for (const { node } of walk(fromPage)) {
    if (node.type === 'button' || node.type === 'link') {
      const href = String(node.props?.href || '').split('#')[0].trim();
      if (href === toPage.file) return true;
    }
    if ((node.type === 'paragraph' || node.type === 'item') && typeof node.props?.text === 'string') {
      if (node.props.text.includes(`(${toPage.file})`) || node.props.text.includes(`(${toPage.file}#`)) return true;
    }
  }
  return false;
}

export function checkSitePlan(plan, project) {
  const found = [];
  const missing = [];
  const say = (ok, words) => (ok ? found : missing).push(words);
  const pageAt = (name) => (project?.pages || []).find((p) => same(p.name, name));

  for (const p of plan.pages) {
    say(Boolean(pageAt(p.name)), `The ${p.name} page`);
  }

  for (const l of sitePlanLinks(plan)) {
    const a = pageAt(l.from);
    const b = pageAt(l.to);
    if (a && b) {
      say(pageHasLinkTo(project, a, b), `A way from ${l.from} to ${l.to} (${l.by[0]})`);
    }
  }

  for (const p of plan.pages) {
    const real = pageAt(p.name);
    if (!real) continue;
    const typesOnPage = new Set([...walk(real)].map(({ node }) => node.type));
    const checkedKinds = new Set();
    for (const it of p.items) {
      const spec = PART_CHECK[it.kind];
      if (!spec || checkedKinds.has(`${it.kind}:${key(it.name)}`)) continue;
      checkedKinds.add(`${it.kind}:${key(it.name)}`);
      const [nodeType, label] = spec;
      const present = nodeType === 'app'
        ? typesOnPage.has('app') || (project.apps || []).length > 0
        : typesOnPage.has(nodeType);
      say(present, `${label} “${it.name}” on ${p.name}`);
    }
  }

  return { found, missing };
}

export const missingForAi = (missing) => [
  'Site Builder checked the site against the plan we agreed, and couldn’t find these. Please add them, and return the whole site again:',
  '',
  ...missing.map((m) => `- ${m}`),
  '',
  'Keep everything else as it is. If one is already there in another way, tell me how it works.',
].join('\n');

// ---- Prompts ----

export function buildSitePlanPrompt({ what = '', who = '', style = 'clean', colours = 'ocean', includeApp = false, appWhat = '' } = {}) {
  const styleLabel = STYLES[style]?.label || STYLES.clean.label;
  const colourLabel = COLOURS[colours]?.label || COLOURS.ocean.label;
  const lines = [
    'Help me plan a small website before anyone builds it. Don\'t write the site or any code yet.',
    '',
    '## My idea',
    `What it's for: ${String(what).trim() || '(I haven\'t said yet — ask me what the site is for.)'}`,
    `Who it's for, and what they should find or do: ${String(who).trim() || '(ask me who will visit and what they should find or do.)'}`,
    `Style: ${styleLabel}. Colours: ${colourLabel}.`,
    ...(includeApp ? [`Embedded app: ${String(appWhat).trim() || 'Include one interactive App Builder app inside the site.'}`] : []),
    '',
    '## What to do',
    '1. If something would change the plan, ask me up to three short questions in one message, and wait for my answers. If nothing would, go straight to the plan.',
    '2. Keep the site as simple as it can be: use as few pages as the site needs (one to four is usually enough). Put what visitors came for near the top of the Home page.',
    ...(includeApp ? ['3. Decide which page the embedded app belongs on, what it works out or does for the visitor, its screens, and whether it needs any messages with the page (for example, filling in a form).'] : []),
    `${includeApp ? '4' : '3'}. Before you send the plan, follow every journey in How people use it through your pages to make sure every button and link goes somewhere real.`,
    `${includeApp ? '5' : '4'}. Show me the plan in one \`\`\`text code block. Under it, outside the code block, write \`What Site Builder can't do:\` and in a line or two mention anything my idea asks for that a static website can't do (such as logins or online payments) and what the plan does instead, or \`nothing\`. Then ask what I'd change.`,
    `${includeApp ? '6' : '5'}. Each time I change something, send the whole plan again, starting with \`# Plan\`.`,
    '',
    'If this chat can show a flow chart, draw the pages and how they link together as well.',
    '',
    '## How to write the plan',
    'Put it in one code block, laid out like this example:',
    '```text',
    '# Plan Street tool library',
    '- For: neighbours who want to see what tools we lend, when we\'re open, and how to join',
    '## Page Home',
    '- Hero: Borrow tools from your street for free',
    '- Button Browse tools: goes to Tools',
    '- Card row How it works: Pick a tool, Book a slot, Return it clean',
    '- Text section Opening times: Saturdays 9–12 behind the hall',
    '- Link How to join: goes to Join',
    '## Page Tools',
    '- Hero: Tools you can borrow',
    ...(includeApp ? ['- App Tool finder: Search tools by name or category and log a loan'] : ['- Table Tools list: Tool, Category, Deposit']),
    '- Show more Borrowing rules: Loan length, broken tools, late returns',
    '## Page Join',
    '- Hero: Become a member',
    '- Form Membership form: Name, Street, Email',
    '- Button Back to home: goes to Home',
    ...(includeApp ? [
      '## App Tool finder',
      '- What it does: filters tools by category and warns if a tool is already out',
      '- Screens: Browse tools, Loan a tool',
      '- Messages with page: none',
    ] : []),
    '## How people use it',
    '- Find a tool',
    '  - Open Home',
    '  - Press Browse tools',
    `  - See ${includeApp ? 'Tool finder' : 'Tools list'} on Tools`,
    '- Join the library',
    '  - Open Home',
    '  - Press How to join',
    '  - See Membership form on Join',
    '```',
    `- Use only these kinds of line on a page: Hero, Text section, Card row, Gallery, Table, Form, Show more, Button, Link, Action button${includeApp ? ', and App (one app to a site)' : ''}.`,
    '- For pages that should stay out of the top menu (such as a Thanks page), put `- not in the menu` on the first line under `## Page <name>` and make sure another page links to it.',
    '- After a Button or Link that goes to another page, write `: goes to <Page name>`.',
    '- Under How people use it, write one to three main visitor journeys using `Open <Page>`, `Press <Button or Link>`, and `See <Part> on <Page>`.',
    '',
    'Don\'t build the site when I say the plan is right. I\'ll make the starter pages in Site Builder, then come back and ask you to finish it.',
  ];
  return lines.join('\n');
}

export function finishSiteGoal({ starterText = '', planText = '', extra = '', includeApp = false } = {}) {
  const lines = [
    'Finish this site from the starter pages and agreed plan below.',
    '- Keep the page names, links, and planned parts from the starter site and plan. Replace every placeholder with real, specific words in Australian English (unless asked otherwise).',
    '- Tidy the layout, add helpful details, and add page events only where they help a visitor.',
    ...(includeApp ? ['- Replace the "App: ..." placeholder section with the real `- App <slug>: <title>` line, and include the matching `# App <name>` block so both halves work together.'] : []),
    ...(String(extra).trim() ? ['', 'Also:', String(extra).trim()] : []),
    '',
    '## The starter site',
    '```text',
    String(starterText).trim(),
    '```',
    '',
    '## The agreed plan',
    '```text',
    String(planText).trim(),
    '```',
  ];
  return lines.join('\n');
}
