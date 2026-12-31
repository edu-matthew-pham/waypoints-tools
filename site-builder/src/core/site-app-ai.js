// Combined Site Builder + App Builder AI prompt and reply reader (Part 3 of plans/site-and-app-ai-plan.md).
// Pure core module (no DOM, imports only ./). App Builder's prompt/reader/tryApp helper (`appAi`) is passed in
// so this stays testable in Node while the browser lazy-loads site-builder/app-ai.js only when needed.
import { buildPrompt, errorsForAi } from './ai-prompt.js';
import { addEvents, readSiteText } from './site-text-read.js';
import { appSlug, messageFacts } from './apps.js';
import { uid, walk } from './tree.js';

export function appThemeForSite(colours = 'ocean') {
  if (colours === 'night') return 'dark';
  if (colours === 'solarized' || colours === 'forest') return 'warm';
  return 'light';
}

export function hasSiteBlock(text) {
  return /^#+\s*(site|every page|page)\b/im.test(String(text ?? ''));
}

export function hasAppBlock(text) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n');
  let fence = '';
  let fenceHasSite = false;
  let fenceHasApp = false;
  for (const line of lines) {
    const marker = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker && (!fence || (marker[2][0] === fence[0] && marker[2].length >= fence.length && !marker[3].trim()))) {
      if (fence) {
        if (fenceHasApp && !fenceHasSite) return true;
        fence = ''; fenceHasSite = false; fenceHasApp = false;
      } else {
        fence = marker[2]; fenceHasSite = false; fenceHasApp = false;
      }
      continue;
    }
    if (fence) {
      if (/^#+\s*(site|every page|page)\b/i.test(line)) fenceHasSite = true;
      if (/^#\s+App\b/i.test(line)) fenceHasApp = true;
    } else if (/^#\s+App\b/i.test(line)) {
      return true;
    }
  }
  return Boolean(fence) && fenceHasApp && !fenceHasSite;
}

// A site that puts an app on a page (- App jam-planner: ...), whether or not the app itself came with it. The reader finds the line, so
// words around the site and a line with a slip in it are both told apart.
export function hasAppLine(text) {
  if (!hasSiteBlock(text)) return false;
  const { appRefs = [], errors } = readSiteText(text, { allowApp: true });
  return appRefs.length > 0 || errors.some((e) => /^\s*(?:[-*•+]|\d+[.)])\s+App\b/i.test(e.text));
}

export function buildCombinedPrompt({ what = '', who = '', style = 'clean', colours = 'ocean', appWhat = '', device = 'web', includeCss = false, finishFrom = '' } = {}, appAi) {
  const sitePart = buildPrompt({ what, who, style, colours, includeApp: true, includeCss, finishFrom }).trimEnd();
  const appPart = appAi.buildCreatePrompt({
    goal: appWhat,
    device,
    theme: appThemeForSite(colours),
    extensions: appAi.allExtensions,
    allowEmbed: false,
    agentTesting: true,
    version: appAi.version,
  }).trimEnd();

  return `You are helping someone make a small website in Site Builder with one interactive App Builder app embedded inside it.

## Your reply (combined)
1. First, 3 to 5 short bullets in plain language covering both the site and the app: what a visitor sees first, what each page is for, how the app works, and **everything you made up** (names, dates, prices, places, sample data), so it can be checked.
2. Then the whole site in one \`\`\`text code block starting with \`# Site <name>\`.
3. Then the whole app in one \`\`\`markdown code block starting with \`# App <name>\`.
4. Place the app on a page in the site with \`- App <slug>: <short title for screen readers>\`, where \`<slug>\` is the app's name in small letters with dashes (for example, \`# App Tool finder\` matches \`- App tool-finder: Find a tool to borrow\`). One app to a site. The page’s events can send the app messages, and act on what it sends (see Messages in Part 1).

---

# Part 1: The site (Site Builder)

${sitePart}

---

# Part 2: The app (App Builder)

(Follow the combined reply format above: put the overview bullets once at the top, then the \`\`\`text site block, then the \`\`\`markdown app block.)
The site’s events in Part 1 are what join any messages to the page, so write both halves to match.

${appPart}
`;
}

const formFields = (project) => project.pages.flatMap((p) => [...walk(p)]).flatMap(({ node: n }) => (n.type === 'form' ? n.props.fields : []));
// Removes all App parts from a site project (used for "Make the site without the app").
export function stripAppNodes(project) {
  const out = structuredClone(project);
  const prune = (list) => (list || []).filter((n) => n.type !== 'app').map((n) => (n.children ? { ...n, children: prune(n.children) } : n));
  for (const p of out.pages || []) p.children = prune(p.children);
  if (out.footer?.children) out.footer.children = prune(out.footer.children);
  for (const f of formFields(out)) delete f.from; // nothing left to fill it in
  out.apps = [];
  return out;
}

function uniqueAppSlugs(appRefs = []) {
  const seen = [], bySlug = new Map();
  for (const ref of appRefs) {
    if (!ref.slug) continue;
    if (!bySlug.has(ref.slug)) { seen.push(ref.slug); bySlug.set(ref.slug, ref); }
  }
  return { seen, bySlug };
}

// Connects the one App Builder app to the Site Builder project:
// - If the site names two different apps -> error.
// - If the site has no App line -> places the app at the end of the first page (before a trailing footer) with a note.
// - If the site's App name doesn't match the app's slug -> connects them automatically with a note.
// - Events in the site's text name the app too, so they're read once it's in place, under whichever name they used.
export function attachAppToSite(siteProject, appRefs = [], appProject, eventText = []) {
  const linked = structuredClone(siteProject);
  const actualSlug = appSlug(appProject?.name || 'My app', []);
  const appName = (appProject?.name || 'My app').trim() || 'My app';
  const { seen } = uniqueAppSlugs(appRefs);
  if (seen.length > 1) {
    const extra = appRefs.find((r) => r.slug && r.slug !== seen[0]);
    return {
      project: null,
      slug: actualSlug,
      errors: [{ line: extra?.line || 1, text: extra?.text || '', message: `One app to a site for now. Use the same name (${seen[0]}) or remove the extra App line.` }],
      notes: [],
    };
  }

  const refById = new Map((appRefs || []).map((r) => [r.id, r]));
  const appNodes = [];
  for (const p of linked.pages || []) {
    for (const { node } of walk(p)) if (node.type === 'app') appNodes.push(node);
  }

  const notes = [];
  if (!appNodes.length) {
    const firstPage = linked.pages[0];
    const node = { id: uid(), type: 'app', props: { app: actualSlug, title: appName } };
    const at = firstPage.children.at(-1)?.type === 'footer' ? firstPage.children.length - 1 : firstPage.children.length;
    firstPage.children.splice(at, 0, node);
    notes.push({
      line: 0,
      text: '',
      message: `The site didn’t say where the app goes, so it’s been placed at the end of ${firstPage.name}.`,
    });
  } else {
    let mismatchNoted = false;
    for (const node of appNodes) {
      const ref = refById.get(node.id);
      node.props.app = actualSlug;
      if (!node.props.title) node.props.title = appName;
      if (!mismatchNoted && ref?.slug && ref.slug !== actualSlug) {
        mismatchNoted = true;
        notes.push({
          line: ref.line,
          text: ref.text,
          message: `The site asked for ${ref.slug}, and the app is ${actualSlug} — connected them automatically.`,
        });
      }
    }
  }
  const wanted = seen[0] && seen[0] !== actualSlug && new RegExp(`(^\\s*##\\s*|\\bto\\s+)${seen[0]}(?=[\\s:[])`, 'i');
  const rows = eventText.map(({ page, rows: r, fills }) => ({ page, rows: r.map((l) => (wanted ? { ...l, text: l.text.replace(wanted, `$1${actualSlug}`) } : l)), ...(fills ? { fills: fills.map((f) => (f.app === seen[0] ? { ...f, app: actualSlug } : f)) } : {}) }));
  for (const f of formFields(linked)) if (f.from?.app === seen[0]) f.from.app = actualSlug;
  const apps = linked.apps || [], errors = addEvents(Object.assign(linked, { apps: [...apps, { slug: actualSlug, name: appName, ...messageFacts(appProject || {}) }] }), rows, notes);
  linked.apps = apps;
  return { project: errors.length ? null : linked, slug: actualSlug, errors, notes };
}

export function readCombinedReply(rawText, { keptSite = null, keptApp = null } = {}, appAi) {
  const foundSite = hasSiteBlock(rawText);
  const foundApp = hasAppBlock(rawText);

  let site;
  if (foundSite) {
    const res = readSiteText(rawText, { allowApp: true });
    site = { ...res, kept: false, missing: false };
  } else if (keptSite?.project) {
    site = { project: keptSite.project, errors: [], notes: [...(keptSite.notes || [])], cssReview: [...(keptSite.cssReview || [])], appRefs: [...(keptSite.appRefs || [])], eventText: keptSite.eventText, kept: true, missing: false };
  } else {
    site = {
      project: null,
      errors: [{ line: 1, text: '', message: 'There’s no site here. It starts with a line like # Site My site, then # Page Home.' }],
      notes: [],
      appRefs: [],
      kept: false,
      missing: true,
    };
  }

  // Flag more than one distinct App slug right away even if the app half is missing or broken
  if (site.project) {
    const { seen } = uniqueAppSlugs(site.appRefs);
    if (seen.length > 1) {
      const extra = site.appRefs.find((r) => r.slug && r.slug !== seen[0]);
      site.errors = [...site.errors, { line: extra?.line || 1, text: extra?.text || '', message: `One app to a site for now. Use the same name (${seen[0]}) or remove the extra App line.` }];
      site.project = null;
    }
  }

  let app;
  if (foundApp) {
    const res = appAi.readApp(rawText);
    app = { ...res, kept: false, missing: false };
  } else if (keptApp?.project) {
    app = { ...keptApp, kept: true, missing: false };
  } else {
    app = {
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
      kept: false,
      missing: true,
    };
  }

  let linkedProject = null;
  let slug = '';
  let linkNotes = [];
  if (site.project && app.project && !site.errors.length && !app.errors.length) {
    const attached = attachAppToSite(site.project, site.appRefs, app.project, site.eventText);
    if (attached.errors.length) {
      site.errors = [...site.errors, ...attached.errors];
      site.project = null;
    } else {
      linkedProject = attached.project;
      slug = attached.slug;
      linkNotes = attached.notes;
    }
  }

  const hasSiteErrors = site.errors.length > 0;
  const hasAppReadErrors = app.errors.length > 0;
  const hasAppProblems = (app.problems || []).length > 0;

  let makeMode = 'none';
  if (!hasSiteErrors && site.project) {
    if (!hasAppReadErrors && app.project && linkedProject) {
      makeMode = hasAppProblems ? 'anyway' : 'both';
    } else {
      makeMode = 'site-only';
      if (site.eventText?.length) site.notes = [...site.notes, { ...site.eventText[0].rows[0], message: 'The page’s events are left out until the app can be read.' }];
    }
  }

  return {
    site,
    app,
    linkedProject,
    appSlug: slug,
    linkNotes,
    siteWithoutApp: !hasSiteErrors && site.project ? stripAppNodes(site.project) : null,
    makeMode,
    hasErrors: hasSiteErrors || hasAppReadErrors || hasAppProblems,
  };
}

// `teach`: the AI chat may never have had App Builder's instructions (the prompt it answered was for a site alone), so asking for a
// missing app sends them too. Without them it would have to guess how an app is written.
export function combinedErrorsForAi(result, appAi, { teach = false, goal = '', device = 'web' } = {}) {
  const siteBroken = result.site.errors.length > 0;
  const appBroken = result.app.errors.length > 0 || (result.app.problems || []).length > 0;
  if (!siteBroken && !appBroken) return '';

  let siteMsg = '';
  if (siteBroken) {
    if (result.site.missing && result.app.project) {
      const s = appSlug(result.app.project.name || 'My app', []);
      siteMsg = `The site part was missing from your reply. Please give me just the site in one \`\`\`text code block starting with \`# Site <name>\`, with \`- App ${s}: ${result.app.project.name || 'My app'}\` on the page where the app belongs. You don't need to send the app again.`;
    } else {
      siteMsg = errorsForAi(result.site.errors).trimEnd();
    }
  }

  let appMsg = '';
  if (appBroken) {
    if (result.app.missing) {
      const ref = result.site.appRefs?.find((r) => r.slug), name = ref ? ref.slug.replace(/-/g, ' ') : '';
      const start = `\`\`\`markdown code block starting with \`# App ${name || '<name>'}\``;
      appMsg = `The app part was missing from your reply. Please give me ${siteBroken ? `the app too, in its own ${start}. Keep the site's App line.` : `just the app in one ${start}. You don't need to send the site again.`}`;
      if (teach) {
        const about = goal.trim() || [name, ref?.title].filter(Boolean).join(': ');
        appMsg += ` It goes on the site you made, so it has to match any messages the page sends it or acts on. Here is how to write it:\n\n${appAi.buildCreatePrompt({
          goal: about, device, theme: appThemeForSite(result.site.project?.look?.colours), extensions: appAi.allExtensions, allowEmbed: false, agentTesting: true, version: appAi.version,
        }).trimEnd()}`;
      }
    } else if (result.app.errors.length) {
      appMsg = appAi.formatErrorsForAi(result.app.errors, result.app.notes, result.app.mended).trimEnd();
    } else {
      appMsg = appAi.formatProblemsForAi(result.app.problems, result.app.mended).trimEnd();
    }
  }

  if (siteBroken && appBroken) {
    return `Please fix these problems and return both blocks:\n\n## The site\n\n${siteMsg}\n\n## The app\n\n${appMsg}\n`;
  }
  return (siteBroken ? siteMsg : appMsg) + '\n';
}
