// Unified Share & Export dialog (ROADMAP §17):
// - Locked links / Levels 1–3: simple Share by link only (exact beginner experience).
// - Unlocked Level 4: "Share & export" with 3 tabs:
//   1. Link (default): #play= working app, #open= remix link, optional Classroom starter (?level=, &lock=1)
//   2. Web app (.html): Construct-style standalone playable single-file HTML (reuses player-shell.html)
//   3. Spec (.md): App Spec (.md) + Dev/AI handoff prompt (Vanilla / React / Python / Brief)
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { encodeApp, encodePlay, canShareByLink, embedLink, embedCode } from '../core/share-link.js';
import { sizeOf } from '../core/project.js';
import { LEVELS } from '../edu/features.js';
import { buildAppSpec, buildHandoffPrompt, HANDOFF_STACKS } from '../core/spec-export.js';
import { loadFilesUsed } from '../core/ready-made.js';
import { loadScanFile } from './scan-file.js';
import { testSpecLines } from '../edu/data-flow.js'; // use cases and data flow from the app's own tests (2.8.0)
import { inlineProjectMedia, resolveEmbedHtmlMap, buildStandaloneHtml } from '../standalone-export.js';
import { copyText } from './event-text-view.js';
import { getFile } from '../media-store.js';
import { hasExtension } from '../core/extensions.js';
import { isConnected, isSheet } from '../core/online-source.js';
import { signsIn } from '../core/supabase.js';

const fileSlug = (name, ext) => (String(name || 'app').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'app') + ext;

function triggerDownload(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const cachedShells = new Map();
async function fetchPlayerShell(project) {
  const graphs = project.screens.some(s => s.objects.some(o => o.kind === 'lineargraph'));
  const name = graphs ? 'player-shell-graphs.html' : 'player-shell.html';
  if (cachedShells.has(name)) return cachedShells.get(name);
  const r = await fetch(new URL(name, location.href), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Could not load ${name} (${r.status})`);
  const shell = await r.text(); cachedShells.set(name, shell);
  return shell;
}

// A fold in the Link dialog keeps sharing simple for beginners, but makes embedding available at every level.
function embedOptions(project, playUrl) {
  const { w, h: height } = sizeOf(project);
  const dimension = (name, value) => h('input', { class: 'ctl share-dimension', type: 'number', min: '1', max: '10000', step: '1', value, 'aria-label': 'Embed ' + name, 'data-ab': 'embed-' + name });
  const width = dimension('width', w), tall = dimension('height', height);
  const url = embedLink(playUrl);
  const urlBox = h('input', { class: 'ctl share-link', readonly: '', value: url, 'aria-label': 'Embed URL', 'data-ab': 'embed-url', onfocus: (e) => e.target.select() });
  const codeBox = h('textarea', { class: 'ctl share-link', readonly: '', rows: '3', 'aria-label': 'Embed code', 'data-ab': 'embed-code', onfocus: (e) => e.target.select() });
  const status = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const copyCode = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'embed-copy-code', onclick: async () => {
    status.textContent = (await copyText(codeBox.value)) ? 'Copied embed code.' : 'Select the code and copy it.';
  } }, 'Copy embed code');
  const copyUrl = h('button', { class: 'btn', type: 'button', 'data-ab': 'embed-copy-url', onclick: async () => {
    status.textContent = (await copyText(url)) ? 'Copied embed URL.' : 'Select the URL and copy it.';
  } }, 'Copy embed URL');
  const update = () => {
    try {
      codeBox.value = embedCode(playUrl, project.name, width.valueAsNumber, tall.valueAsNumber);
      copyCode.disabled = false;
      status.textContent = '';
    } catch (e) {
      codeBox.value = '';
      copyCode.disabled = true;
      status.textContent = e.message;
    }
  };
  width.addEventListener('input', update);
  tall.addEventListener('input', update);
  update();
  return h('details', { class: 'share-fold', 'data-ab': 'share-embed' },
    h('summary', {}, 'Embed in a website'),
    h('p', { class: 'small' }, 'Google Sites: Insert → Embed → By URL, then paste the embed URL. Resize the embed on the page. Other websites may accept the HTML code below.'),
    urlBox, copyUrl,
    h('div', { class: 'share-actions-row' },
      h('label', {}, 'Width (px) ', width), h('label', {}, 'Height (px) ', tall)),
    codeBox, copyCode, status,
    h('p', { class: 'muted small' }, 'The app keeps its design and scales to fit. Fullscreen and opening new tabs depend on the host website. Remembered values may be separate in each website or blocked by browser privacy settings.'));
}

// Sharing an app that reads a Google Sheet shares the sheet too
const sheetNote = (what) => h('p', { class: 'online-warn', 'data-ab': 'share-sheet' }, `${what} also shares your Google Sheet’s address. Anyone with the app can open the whole spreadsheet.`);

// People can sign in on a page of the maker's own, not on a link to App Builder's address
const signInNote = () => h('p', { class: 'online-warn', 'data-ab': 'share-signin' }, 'This link shows the example rows, and nobody can sign in. To use your Supabase project, export the Web app (.html).');

// linked: the project as a play link carries it, with the app's name (records.js), so a later link finds its records
export async function openShareDialog({ project, linked = project, locked, level, onSaveFile, notify }) {
  const online = project.variables.some((v) => isSheet(v) && isConnected(v)), signIn = !!signsIn(project);
  const full = !locked && (level ?? 4) >= 4;

  // --- Simple student Link-only dialog (locked or Levels 1–3) ---
  if (!full) {
    if (!canShareByLink(project)) {
      const { close } = modal('Share',
        h('p', {}, 'This app has pictures, sounds or web pages of its own (uploaded, recorded or pasted), and they can’t go in a link. Save it and share the file instead: the other person opens it with Open… in App Builder.'),
        [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { close(); onSaveFile(); } }, 'Save the file')]);
      return;
    }
    let url;
    try { url = location.origin + location.pathname + '#play=' + await encodePlay(linked); }
    catch (e) { notify('Could not make a link: ' + (e?.message || 'unknown problem')); return; }
    const box = h('input', { class: 'ctl share-link', readonly: '', value: url, 'aria-label': 'Link to your app', 'data-ab': 'share-link', onfocus: (e) => e.target.select() });
    const copy = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'share-copy', onclick: async () => {
      copy.textContent = (await copyText(url)) ? 'Copied' : 'Press Ctrl+C to copy';
    } }, 'Copy link');
    const { close } = modal('Share by link',
      h('div', {},
        h('p', {}, 'Anyone with this link can use your app, and open their own copy to look inside. Your app stays as it is; if you change it later, share a new link.'),
        box, online ? sheetNote('This link') : null, signIn ? signInNote() : null,
        url.length > 8000 ? h('p', { class: 'muted small' }, `A long link (${Math.round(url.length / 1000)}k characters). Email or a class page is safest; some chat apps cut long links short.`) : null,
        h('p', { class: 'muted small' }, `Nothing is uploaded: the app is inside the link itself${online ? ', and its rows come from your Google Sheet' : ''}. What the app remembers stays in each person’s own browser.`),
        embedOptions(project, url)),
      [h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Close'),
        h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener', 'data-ab': 'share-open' }, 'Try the link'), copy]);
    return;
  }

  // --- Full unlocked Level 4 "Share & export" dialog ---
  let closeFn = null;
  let encoded = null, encodedPlay = null;
  const canLink = canShareByLink(project);
  if (canLink) {
    try { encoded = await encodeApp(linked); encodedPlay = online ? await encodePlay(linked) : encoded; } catch { encoded = null; }
  }
  const baseUrl = location.origin + location.pathname;

  // Tabs
  const tLink = h('button', { class: 'dlg-tab on', type: 'button', role: 'tab', 'aria-selected': 'true', 'data-ab': 'share-tab-link' }, 'Link');
  const tHtml = h('button', { class: 'dlg-tab', type: 'button', role: 'tab', 'aria-selected': 'false', 'data-ab': 'share-tab-html' }, 'Web app (.html)');
  const tSpec = h('button', { class: 'dlg-tab', type: 'button', role: 'tab', 'aria-selected': 'false', 'data-ab': 'share-tab-spec' }, 'Spec (.md)');
  const tabBar = h('div', { class: 'dlg-tabs', role: 'tablist' }, tLink, tHtml, tSpec);

  // --- Tab 1: Link ---
  let linkPanel;
  if (!canLink || !encoded) {
    linkPanel = h('div', { class: 'share-panel' },
      h('p', {}, 'This app has uploaded pictures, recordings, or custom HTML Embed pages, so it can’t fit inside a link.'),
      h('p', { class: 'muted small' }, 'To share it as a working app anyone can open in a browser, export a standalone Web app (.html). To share an editable project, use Save.'),
      h('div', { class: 'share-actions-row' },
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'share-goto-html', onclick: () => setTab('html') }, 'Export Web app (.html) →'),
        h('button', { class: 'btn', type: 'button', onclick: () => { closeFn?.(); onSaveFile(); } }, 'Save project file')));
  } else {
    const playUrl = baseUrl + '#play=' + encodedPlay;
    const playBox = h('input', { class: 'ctl share-link', readonly: '', value: playUrl, 'aria-label': 'Play link', 'data-ab': 'share-link', onfocus: (e) => e.target.select() });
    const copyPlayBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'share-copy', onclick: async () => {
      copyPlayBtn.textContent = (await copyText(playUrl)) ? 'Copied play link' : 'Press Ctrl+C';
      setTimeout(() => { copyPlayBtn.textContent = 'Copy play link'; }, 2000);
    } }, 'Copy play link');

    // Remix / Classroom starter link (#open=)
    const starterLvl = h('select', { class: 'ctl', 'data-ab': 'share-starter-level', 'aria-label': 'Starter level' },
      h('option', { value: '' }, 'Unlocked (Level 4)'),
      Object.entries(LEVELS).map(([n, d]) => h('option', { value: n }, `Level ${n}: ${d.name}`)));
    const starterLock = h('input', { type: 'checkbox', 'data-ab': 'share-starter-lock' });
    const remixUrlOf = () => {
      const params = [];
      if (starterLvl.value) params.push('level=' + starterLvl.value);
      if (starterLock.checked) params.push('lock=1');
      return baseUrl + (params.length ? '?' + params.join('&') : '') + '#open=' + encoded;
    };
    const remixBox = h('input', { class: 'ctl share-link', readonly: '', value: remixUrlOf(), 'aria-label': 'Editable copy link', 'data-ab': 'share-remix-link', onfocus: (e) => e.target.select() });
    const updateRemix = () => { remixBox.value = remixUrlOf(); };
    starterLvl.addEventListener('change', updateRemix);
    starterLock.addEventListener('change', updateRemix);

    const copyRemixBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'share-copy-remix', onclick: async () => {
      copyRemixBtn.textContent = (await copyText(remixBox.value)) ? 'Copied copy link' : 'Press Ctrl+C';
      setTimeout(() => { copyRemixBtn.textContent = 'Copy editable link'; }, 2000);
    } }, 'Copy editable link');

    linkPanel = h('div', { class: 'share-panel' },
      h('p', {}, 'Anyone with this link can run your app right away (and optionally open their own copy). Nothing is uploaded: ' + (online ? 'the app lives inside the link, and its rows come from your Google Sheet.' : 'everything lives inside the link.')),
      online ? sheetNote('This link') : null, signIn ? signInNote() : null,
      playBox,
      h('div', { class: 'share-actions-row' },
        copyPlayBtn,
        h('a', { class: 'btn', href: playUrl, target: '_blank', rel: 'noopener', 'data-ab': 'share-open' }, 'Try the link')),
      playUrl.length > 8000 ? h('p', { class: 'muted small' }, `A long link (${Math.round(playUrl.length / 1000)}k characters). Some chat apps cut long links short — consider exporting Web app (.html) instead.`) : null,
      embedOptions(project, playUrl),
      h('details', { class: 'share-fold' },
        h('summary', {}, 'Editable copy / classroom starter link'),
        h('p', { class: 'muted small' }, 'Opens directly in App Builder as the viewer’s own copy. Optionally set a level or lock the toolbar for a class starter.'),
        h('div', { class: 'share-starter-row' },
          h('label', {}, 'Level ', starterLvl),
          h('label', { class: 'ai-check' }, starterLock, ' Lock toolbar (hide Create & Extensions)')),
        remixBox,
        h('div', { class: 'share-actions-row' }, copyRemixBtn)));
  }

  // --- Tab 2: Standalone Web app (.html) ---
  const htmlStatus = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const dlHtmlBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'export-html-btn' }, 'Download Web app (.html)');
  dlHtmlBtn.addEventListener('click', async () => {
    dlHtmlBtn.disabled = true;
    htmlStatus.textContent = 'Packaging standalone web app…';
    try {
      const [shell, inlined] = await Promise.all([fetchPlayerShell(project), inlineProjectMedia(linked, getFile), loadFilesUsed(project), loadScanFile(project)]);
      const html = buildStandaloneHtml(inlined.project, shell);
      const fname = fileSlug(project.name, '.html');
      triggerDownload(fname, html, 'text/html;charset=utf-8');
      const warn = inlined.missing ? ` (${inlined.missing} missing media file${inlined.missing === 1 ? '' : 's'} skipped)` : '';
      htmlStatus.textContent = `Downloaded ${fname} (${Math.round(html.length / 1024)} KB)${warn}.`;
      notify?.(`Exported ${fname}`);
    } catch (e) {
      htmlStatus.textContent = 'Could not export: ' + (e?.message || e);
    } finally {
      dlHtmlBtn.disabled = false;
    }
  });
  const usesModel = hasExtension(project, 'model');
  const htmlPanel = h('div', { class: 'share-panel', hidden: true },
    h('p', {}, 'Downloads one self-contained ', h('code', {}, '.html'), ' file that runs your app anywhere (GitHub Pages, Netlify, school intranet, or double-clicked from disk) with no editor chrome and a subtle “Made with App Builder” credit.'),
    h('ul', { class: 'share-bullets' },
      h('li', {}, 'Includes your screens, events, themes, uploaded pictures/sounds, and sandboxed Embed pages.'),
      h('li', {}, usesModel
        ? 'Built-in sounds and Pattern Trainer AI models load from tools.learningwaypoints.com (needs internet).'
        : online || signIn ? 'Built-in sounds load from tools.learningwaypoints.com.' : 'Runs completely offline except for built-in sounds, which load from tools.learningwaypoints.com.'),
      online ? h('li', {}, 'The Google Sheet’s rows need the internet, and only load once the file is on a website. Double-clicked from a folder, the app shows the example rows.') : null,
      signIn ? h('li', {}, 'People sign in to your Supabase project, so it needs the internet. It works on a website, or opened from a folder.') : null,
      project.codes?.some((c) => c.lang === 'python') ? h('li', {}, 'Python loads from tools.learningwaypoints.com (about 10 MB, and the browser keeps it), so it needs the internet the first time.') : null,
      h('li', {}, 'Need to edit later? Keep your ', h('code', {}, '.app.json'), ' / ', h('code', {}, '.app.zip'), ' (or use File › Open… on the exported ', h('code', {}, '.html'), ' as a backup).')),
    online ? sheetNote('This file') : null,
    signIn ? h('p', { class: 'online-warn', 'data-ab': 'share-signin-file' }, 'Give this file to the people you’ve added, or put it on your own website. It holds your project’s address and its publishable key, which are safe to share. Its example rows are in the file too, so keep them made up.') : null,
    h('div', { class: 'share-actions-row' }, dlHtmlBtn),
    htmlStatus);

  // --- Tab 3: Spec (.md) & Dev/AI Handoff ---
  const stackSel = h('select', { class: 'ctl', 'data-ab': 'export-spec-stack', 'aria-label': 'Target stack for handoff' },
    HANDOFF_STACKS.map((s) => h('option', { value: s.id }, s.label)));
  const specStatus = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const getEmbeds = () => resolveEmbedHtmlMap(project, getFile);

  const dlSpecBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'export-spec-dl' }, 'Download App Spec (.md)');
  dlSpecBtn.addEventListener('click', async () => {
    const md = buildAppSpec(project, { embedHtml: await getEmbeds(), extraLines: testSpecLines(project) });
    const fname = fileSlug(project.name, '-spec.md');
    triggerDownload(fname, md, 'text/markdown;charset=utf-8');
    specStatus.textContent = `Downloaded ${fname}.`;
    notify?.(`Exported ${fname}`);
  });

  const copySpecBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'export-spec-copy' }, 'Copy App Spec');
  copySpecBtn.addEventListener('click', async () => {
    const md = buildAppSpec(project, { embedHtml: await getEmbeds(), extraLines: testSpecLines(project) });
    const ok = await copyText(md);
    specStatus.textContent = ok ? 'Copied App Spec Markdown to clipboard.' : 'Couldn’t copy to clipboard.';
  });

  const copyHandoffBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'export-handoff-copy' }, 'Copy Dev / AI handoff prompt');
  copyHandoffBtn.addEventListener('click', async () => {
    const prompt = buildHandoffPrompt(project, { stack: stackSel.value, embedHtml: await getEmbeds(), extraLines: testSpecLines(project) });
    const ok = await copyText(prompt);
    const label = HANDOFF_STACKS.find((s) => s.id === stackSel.value)?.label || stackSel.value;
    specStatus.textContent = ok ? `Copied handoff prompt (${label}).` : 'Couldn’t copy to clipboard.';
  });

  const specPanel = h('div', { class: 'share-panel', hidden: true },
    h('p', {}, 'Export a readable Markdown specification of your prototype: overview, Mermaid screen flow, data model, full Event Text, and any Embed HTML.'),
    h('div', { class: 'share-actions-row' }, dlSpecBtn, copySpecBtn),
    h('hr', { class: 'share-hr' }),
    h('p', { class: 'small' }, h('strong', {}, 'Hand off to a developer or AI coding tool')),
    h('p', { class: 'muted small' }, 'Wraps your spec with a target-stack brief so an AI coding tool (or developer) can build a clean production codebase.'),
    h('div', { class: 'share-actions-row' }, stackSel, copyHandoffBtn),
    specStatus);

  const panels = { link: linkPanel, html: htmlPanel, spec: specPanel };
  const tabBtns = { link: tLink, html: tHtml, spec: tSpec };
  const setTab = (id) => {
    for (const k of Object.keys(panels)) {
      panels[k].hidden = k !== id;
      tabBtns[k].classList.toggle('on', k === id);
      tabBtns[k].setAttribute('aria-selected', String(k === id));
    }
  };
  tLink.addEventListener('click', () => setTab('link'));
  tHtml.addEventListener('click', () => setTab('html'));
  tSpec.addEventListener('click', () => setTab('spec'));

  const { close } = modal('Share & export', [tabBar, linkPanel, htmlPanel, specPanel],
    [h('button', { class: 'btn', type: 'button', onclick: () => closeFn?.() }, 'Close')]);
  closeFn = close;
}
