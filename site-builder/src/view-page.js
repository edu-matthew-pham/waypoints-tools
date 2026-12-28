// The read-only view for a shared link (index.html#view=…): shows the finished site full size in a sandboxed iframe
// with no scripts, no forms sent, and no external fetches. A slim bar at the top always shows the site's name,
// "Made with Site Builder", and a link to open an editable copy (#open=…). Never touches localStorage.
import { runPageBehaviour } from './behaviour-runtime.js';
import { bindFullScreen } from './full-screen.js';
import { bindOneChosen } from './one-chosen.js';
import { chosenClasses } from './core/behaviours.js';
import { bindSiteValues } from './site-values.js';
import { heldHere } from './core/site-values.js';
import { blockedCss } from './core/custom-css.js';
import { h } from './ui/dom.js';
import { linesToText, pageHtml, siteCss, usedWebPictures } from './core/generate.js';
import { usesFullScreen } from './core/full-screen-script.js';
import { followLink } from './core/pages.js';
import { PICTURES, pictureNamed } from './core/pictures.js';
import { parseWebImageUrl } from './core/web-pictures.js';
import { canShareByLink, decodeSite, shareUrls } from './core/share-link.js';

// What Send says: this page never sends, whatever the finished website does
const formNote = (at) => (/^https:\/\/docs\.google\.com\/forms\//.test(at?.closest?.('form')?.getAttribute('action') || '') ? 'Forms don’t send in a shared preview. On the finished website, this one goes to a Google Form.' : 'Forms don’t send anywhere in a shared preview.');
const STYLE_ID = 'sb-view-style';
const VIEW_CSS = `
.sb-view-root { position: fixed; inset: 0; display: grid; grid-template-rows: auto auto 1fr; background: #fff; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #1b2430; z-index: 1; }
.sb-view-bar { display: flex; align-items: center; gap: 12px; padding: 8px 14px; background: #f6f8fa; border-bottom: 1px solid #d0d7de; min-height: 44px; box-sizing: border-box; position: relative; z-index: 10; }
.sb-view-web-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 8px 14px; background: #fff8e6; border-bottom: 1px solid #e5c97b; font-size: 13px; color: #4a3700; }
.sb-view-web-bar[hidden] { display: none; }
.sb-view-web-btn { padding: 5px 11px; border-radius: 6px; border: 1px solid #b58a14; background: #fff; color: #4a3700; font: inherit; font-weight: 600; cursor: pointer; margin-left: auto; white-space: nowrap; }
.sb-view-web-btn:hover { background: #fff3cf; }
.sb-view-name { font-weight: 700; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sb-view-credit { font-size: 13px; color: #57606a; white-space: nowrap; }
.sb-view-spacer { flex: 1; }
.sb-view-open { display: inline-block; padding: 6px 12px; border-radius: 6px; background: #1f6feb; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; white-space: nowrap; }
.sb-view-open:hover { background: #1a5cc8; }
.sb-view-frame { width: 100%; height: 100%; border: 0; display: block; background: #fff; }
.sb-view-note { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); max-width: min(92vw, 680px); padding: 10px 14px; border-radius: 8px; background: #1b2430; color: #fff; font-size: 14px; box-shadow: 0 4px 16px rgba(0,0,0,.22); z-index: 20; }
.sb-view-error { max-width: 480px; margin: 12vh auto 0; padding: 24px; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #1b2430; }
.sb-view-error h1 { font-size: 22px; margin: 0 0 10px; }
.sb-view-error p { margin: 0 0 14px; line-height: 1.5; }
.sb-view-error .muted { color: #57606a; font-size: 13px; }
`;

const frameSrcdoc = (allowWeb) => `<!DOCTYPE html><html lang="en"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${allowWeb ? 'data: blob: https:' : 'data: blob:'}; style-src 'unsafe-inline'"><style></style><style></style><style></style></head><body></body></html>`;
const FRAME_EXTRA_CSS = '[data-off] { display: none !important; } .sb-web-placeholder { display: grid; place-items: center; min-height: 6rem; padding: 1rem; text-align: center; border: 1px dashed var(--line, #cbd5e1); border-radius: var(--radius, 8px); background: var(--soft, #f6f8fa); color: var(--text, #1b2430); opacity: .85; font-size: .9rem; box-sizing: border-box; }';

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = VIEW_CSS;
  document.head.append(s);
}

const builtinSrc = (id) => (id && PICTURES[id]?.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PICTURES[id].svg) : '');

export async function startView(code, { root = document.getElementById('app'), baseUrl = location.href } = {}) {
  ensureStyles();
  const cleanBase = new URL(baseUrl).origin + new URL(baseUrl).pathname;
  let project;
  try {
    project = await decodeSite(code);
    if (!canShareByLink(project)) throw new Error('This site has uploaded files that can’t open from a link.');
  } catch (e) {
    document.title = 'Site Builder: shared site';
    root.replaceChildren(h('div', { class: 'sb-view-error', 'data-view-error': '1' },
      h('h1', {}, 'This link doesn’t open a site'),
      h('p', {}, 'It may have been cut short when it was copied. Ask for the link again.'),
      h('p', { class: 'muted' }, String(e?.message || e)),
      h('a', { class: 'sb-view-open', href: cleanBase }, 'Open Site Builder')));
    return null;
  }

  const { open: openUrl } = shareUrls(baseUrl, code);
  const nameEl = h('strong', { class: 'sb-view-name' }, project.name || 'Shared site');
  const bar = h('header', { class: 'sb-view-bar', 'data-sb': 'view-bar' },
    nameEl,
    h('span', { class: 'sb-view-credit' }, 'Made with Site Builder'),
    h('span', { class: 'sb-view-spacer' }),
    h('a', { class: 'sb-view-open', 'data-sb': 'view-open-copy', href: openUrl }, 'Open a copy in Site Builder'));
  let allowWeb = false;
  const hasWeb = usedWebPictures(project).length > 0;
  const webBar = h('div', { class: 'sb-view-web-bar', 'data-sb': 'view-web-bar', hidden: !hasWeb },
    h('span', {}, 'This site has pictures from other websites that haven’t been checked. Only show them if you know and trust who made this link.'),
    h('button', { type: 'button', class: 'sb-view-web-btn', 'data-do': 'view-show-web', onclick: () => {
      if (allowWeb) return;
      allowWeb = true;
      webBar.hidden = true;
      frame.addEventListener('load', () => attachAndRender(currentPage), { once: true });
      frame.srcdoc = frameSrcdoc(true);
    } }, 'Show web pictures'));
  const note = h('div', { class: 'sb-view-note', role: 'status', 'data-sb': 'view-note', hidden: true });
  // allow-same-origin lets the viewer switch pages and intercept clicks; without allow-scripts, allow-forms,
  // allow-popups or allow-top-navigation, nothing in the shared page can run scripts, submit forms or navigate away.
  const frame = h('iframe', { class: 'sb-view-frame', 'data-sb': 'view-frame', title: `${project.name || 'Shared site'} preview`, sandbox: 'allow-same-origin', srcdoc: frameSrcdoc(false) });
  const cssIssue = blockedCss(project);
  const wrap = h('div', { class: 'sb-view-root' }, bar, webBar, cssIssue && h('p', {class:'sb-view-web-bar'}, 'Your CSS is not shown: it tries to load a resource on line ' + cssIssue.line + '.'), frame, note);
  root.replaceChildren(wrap);

  let currentPage = project.pages[0], noteTimer = null, behaviourRun = null, fullScreen = null, siteValues = null, oneChosen = null;
  const held = { visit: heldHere(), kept: heldHere() }; // site values last while the link is open, and are never stored
  const showNote = (text) => {
    clearTimeout(noteTimer);
    note.textContent = text;
    note.hidden = !text;
    if (text) noteTimer = setTimeout(() => { note.hidden = true; }, 6000);
  };

  const renderPage = (p, anchorId = '') => {
    currentPage = p;
    const doc = frame.contentDocument, styles = doc?.head?.querySelectorAll('style');
    if (!styles || styles.length < 3) return;
    const parsed = new DOMParser().parseFromString(linesToText(pageHtml(p, project, { preview: true }).lines), 'text/html');
    // Remove anything that could try to run, frame, redirect, or change base URLs
    parsed.querySelectorAll('script, iframe, frame, object, embed, link, meta, base').forEach((el) => el.remove());
    for (const img of [...parsed.images]) {
      img.removeAttribute('srcset');
      const raw = img.getAttribute('src') || '';
      const src = builtinSrc(pictureNamed(raw, []));
      if (src) {
        img.setAttribute('src', src);
      } else {
        const web = parseWebImageUrl(raw);
        if (web.ok) {
          if (allowWeb) {
            img.setAttribute('src', web.url);
            img.setAttribute('referrerpolicy', 'no-referrer');
            img.dataset.webImg = '1';
          } else {
            const ph = parsed.createElement('div');
            ph.className = 'sb-web-placeholder';
            ph.dataset.webHidden = '1';
            const alt = (img.getAttribute('alt') || '').trim();
            ph.textContent = alt ? `Picture from the web (hidden): ${alt}` : 'Picture from the web (hidden)';
            img.replaceWith(ph);
          }
        } else {
          img.removeAttribute('src');
        }
      }
    }
    styles[1].textContent = parsed.head.querySelector('style')?.textContent || '';
    styles[0].textContent = linesToText(siteCss(project, { preview: true }));
    styles[2].textContent = FRAME_EXTRA_CSS;
    siteValues?.dispose(); siteValues = null;
    fullScreen?.dispose(); fullScreen = null;
    behaviourRun?.dispose(); behaviourRun = null;
    oneChosen?.dispose(); oneChosen = null;
    doc.body.replaceChildren(...[...parsed.body.childNodes].map((n) => doc.importNode(n, true)));
    for (const img of [...doc.images]) {
      if (img.dataset.webImg !== '1') continue;
      const onBroken = () => {
        if (!img.isConnected) return;
        const ph = doc.createElement('div');
        ph.className = 'sb-web-placeholder';
        ph.dataset.webBroken = '1';
        const alt = (img.getAttribute('alt') || '').trim();
        ph.textContent = (alt ? `${alt} — ` : '') + 'This web picture couldn’t load — the link may be broken or offline.';
        img.replaceWith(ph);
      };
      img.onerror = onBroken;
      if (img.complete && img.naturalWidth === 0) onBroken();
    }
    if (project.values?.length) { siteValues = bindSiteValues(doc, project.values, 'view', held); siteValues.draw(); }
    if (p.events?.length) behaviourRun = runPageBehaviour(doc, project, p);
    if (chosenClasses(p).length) oneChosen = bindOneChosen(doc, chosenClasses(p));
    if (usesFullScreen(p, project)) fullScreen = bindFullScreen(doc);
    document.title = `${p.title || project.name || 'Site'} (made with Site Builder)`;
    if (anchorId) doc.getElementById(anchorId)?.scrollIntoView();
    else frame.contentWindow?.scrollTo(0, 0);
  };

  const attachAndRender = (p) => {
    const doc = frame.contentDocument;
    doc.addEventListener('click', (e) => {
      const a = e.target?.closest?.('a[href], area[href]');
      if (a) {
        e.preventDefault();
        e.stopPropagation();
        const to = followLink(project, currentPage, a.getAttribute('href'));
        if (to.why) return showNote(to.why);
        if (to.web) return showNote(`This link goes to ${to.web.slice(0, 120)} (external links don’t open here).`);
        if (!to.page) return showNote(`Opens ${to.file} in the exported site.`);
        if (to.page !== currentPage) renderPage(to.page, to.id || '');
        else if (to.id) doc.getElementById(to.id)?.scrollIntoView();
        else frame.contentWindow?.scrollTo(0, 0);
        return;
      }
      const sub = e.target?.closest?.('button:not([type="button"]):not([type="reset"]), input[type="submit"]');
      if (sub && sub.closest('form')) {
        e.preventDefault();
        e.stopPropagation();
        showNote(formNote(e.target));
      }
    }, true);
    doc.addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showNote(formNote(e.target));
    }, true);
    renderPage(p);
  };

  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && fullScreen?.close()) e.preventDefault(); }); // pressed on the bar

  await new Promise((resolve) => {
    frame.addEventListener('load', () => { attachAndRender(project.pages[0]); resolve(); }, { once: true });
  });

  return { project, frame, bar };
}
