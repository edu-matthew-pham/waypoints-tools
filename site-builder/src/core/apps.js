// Embedded App Builder apps ("App" component). Pure core module (no DOM).
// Each app is stored in project.apps as { slug, name, device, data, size? } where `data` is a media:<8-hex> ref
// (in IndexedDB) or a data:application/json;base64,... fallback. Exported sites write apps/app-player.js once
// and apps/<slug>/index.html per app so exported sites work straight from a local unzipped folder (file://).

import { cleanMessages, messageFacts } from "../../../shared/app-messages.js";
import { sizeFacts } from "../../../shared/app-size.js";
export { messageFacts, sizeFacts };

// The two things kept about an app's size (shared/app-size.js works them out), each only when it's sensible
export function appSize({ fit, spare } = {}) {
  const side = (n) => Number.isInteger(n) && n > 0 && n <= 5000;
  if (Array.isArray(fit) && fit.length === 2 && fit.every(side)) return { fit: [fit[0], fit[1]] };
  return side(spare) ? { spare } : {};
}
// A fitted app's own class, which gives it its shape in style.css
export const fitClass = (app) => (app?.fit ? `app-fit-${app.slug}` : '');

// Size on the page, and staying at the top while the page scrolls: only for an app that sits straight on the page
export const APP_SIZES = ['wide', 'whole'];
export const appSizeOf = (node) => (APP_SIZES.includes(node?.props?.size) ? node.props.size : '');
export const keepsInView = (node) => node?.props?.keep === 'yes' && appSizeOf(node) !== 'whole'; // a whole-page app kept there would hide the rest
export const hasBox = (node, project) => node?.type === 'app' && Boolean(appBySlug(project, node.props.app)) && Boolean(appSizeOf(node) || keepsInView(node));
// `full`: it has a full screen button, which an app can have wherever it is
export const boxClasses = (node, full, placed) => ['app-part', ...(full ? ['can-fill'] : []), ...(placed && appSizeOf(node) ? [`app-part-${appSizeOf(node)}`] : []), ...(placed && keepsInView(node) ? ['app-part-keep'] : [])];
export const GROW = '#grow'; // on the iframe's address: this copy of the app may be drawn bigger than its own size

export const APP_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const APP_DEVICES = { web: 'Web', wide: 'Widescreen', phone: 'Phone' };

const slugify = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Clean, unique folder name inside apps/<slug>/index.html
export function appSlug(name, existing = []) {
  const base = slugify(name) || 'my-app';
  const used = new Set((existing || []).map((a) => a.slug));
  let out = base;
  for (let n = 2; used.has(out); n++) out = `${base}-${n}`;
  return out;
}

export const appPath = (slug) => `apps/${slug}/index.html`;
export const appBySlug = (project, slug) => (project?.apps || []).find((a) => a.slug === slug) || null;

// Replace an embedded app's file in place, keeping its folder slug so links and Custom HTML <iframe>s keep working.
// Updates props.title on built App parts across every page, shared navbar/footer and saved My components only when
// the title was blank or still matched the app's old name. Custom HTML <iframe> titles are left untouched.
export function replaceApp(project, slug, next) {
  const entry = appBySlug(project, slug);
  if (!entry || !next) return null;
  const oldName = entry.name;
  const newName = typeof next.name === 'string' && next.name.trim() ? next.name.trim() : oldName;
  entry.name = newName;
  entry.device = Object.hasOwn(APP_DEVICES, next.device) ? next.device : 'web';
  entry.data = next.data;
  delete entry.messages;
  const messages = cleanMessages(next.messages);
  if (messages) entry.messages = messages;
  if (typeof next.size === 'number' && next.size >= 0) entry.size = Math.round(next.size);
  else delete entry.size;
  delete entry.fit; delete entry.spare;
  Object.assign(entry, appSize(next));

  const updateTitles = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'app' && node.props?.app === slug) {
      if (!node.props.title || node.props.title === oldName) node.props.title = newName;
    }
    if (Array.isArray(node.children)) for (const c of node.children) updateTitles(c);
  };
  for (const p of project?.pages || []) if (Array.isArray(p.children)) for (const n of p.children) updateTitles(n);
  if (project?.navbar) updateTitles(project.navbar);
  if (project?.footer) updateTitles(project.footer);
  for (const c of project?.components || []) if (c?.template) updateTitles(c.template);
  return { slug: entry.slug, oldName, name: newName };
}

// What App Builder adds to a saved app that isn't the app: what was typed while running it (remembered), any photos and
// drawings in that (listed in mediaFiles), and someone's place in a tutorial (progress). A website is for other people, so none
// of it goes in one. The app's own file still has it. -> { project, left: was anything typed left out? }
export function withoutTyped(saved) {
  const { remembered, progress, mediaFiles, ...project } = saved;
  return { project, left: Boolean(remembered && typeof remembered === 'object' && Object.keys(remembered).length) };
}
// The same for the app's text on its way into a page: a site made before 0.39.1 may still hold it
function cleanText(jsonText) {
  try { return JSON.stringify(withoutTyped(JSON.parse(jsonText)).project); } catch { return jsonText; }
}

// Safely serialise JSON inside an inline <script type="application/json"> tag
export function safeInlineJson(jsonText) {
  return String(jsonText ?? '')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// The tiny page written to apps/<slug>/index.html in an exported website.
// Uses <script type="application/json" data-app-player${grow ? ' data-grow' : ''}> + ../app-player.js so it works from file:// without fetch().
export const APP_PREVIEW_ESCAPE = 'site-builder:preview-escape';
// The editor's live preview uses an opaque-origin sandbox. Only that preview needs this
// one-way request; an exported or AI-window app must keep its own keyboard behaviour.
export function appFrameHtml(app, projectJsonText, { playerSrc = '../app-player.js', inlinePlayerJs = '', previewEscape = false, grow = false } = {}) {
  const title = escHtml(app?.name || 'App');
  const scriptTag = inlinePlayerJs
    ? `<script>\n${inlinePlayerJs.replace(/<\/script/gi, '<\\/script')}\n</script>`
    : `<script src="${escHtml(playerSrc)}"></script>`;
  const escapeTag = previewEscape ? `<script>
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.isComposing || !e.isTrusted) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      parent.postMessage(${JSON.stringify(APP_PREVIEW_ESCAPE)}, '*');
    }, true);
  </script>` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>html, body { margin: 0; height: 100%; background: transparent; } .app-player { width: 100%; height: 100%; }</style>
</head>
<body>
  <script type="application/json" data-app-player>${safeInlineJson(cleanText(projectJsonText))}</script>
  ${scriptTag}${escapeTag ? '\n  '+escapeTag : ''}
</body>
</html>
`;
}

// Extract embedded App Builder project JSON from a standalone exported .html file (same markers as App Builder)
const START_MARK = '/*__AB_PROJECT_START__*/';
const END_MARK = '/*__AB_PROJECT_END__*/';
export function extractAppProjectFromHtml(htmlText) {
  const text = String(htmlText ?? '');
  const a = text.indexOf(START_MARK);
  if (a < 0) return null;
  const b = text.indexOf(END_MARK, a + START_MARK.length);
  if (b < 0) return null;
  const raw = text.slice(a + START_MARK.length, b).trim();
  return raw || null;
}

// Validate a parsed or raw JSON string as an App Builder project.
export function parseAppJson(text, fallbackName = 'My app') {
  let obj;
  try { obj = typeof text === 'string' ? JSON.parse(text) : text; } catch {
    throw new Error('That file isn’t a valid App Builder app.');
  }
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.screens) || !obj.screens.length) {
    throw new Error('That file isn’t an App Builder app (no screens found).');
  }
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallbackName;
  const device = Object.hasOwn(APP_DEVICES, obj.device) ? obj.device : 'web';
  return { name, device, ...withoutTyped(obj) };
}

// ---- Edit in App Builder (a copy, via an #open= link; passed over in the browser when it's too big
// for one or has media; or downloaded as .app.json when the browser can't do that) ----
const EMBED_ALLOWED_HOSTS = ['phet.colorado.edu', 'desmos.com', 'geogebra.org', 'commons.wikimedia.org'];
export const APP_EDIT_MAX_LINK = 20000;

function isBlockedEmbedLink(project, value) {
  const raw = String(value ?? '').trim();
  if (!raw) return false;
  if ((project.pages || []).some((a) => a?.name === raw)) return false;
  if (!/^https?:\/\//i.test(raw)) return false;
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  const host = u.hostname.toLowerCase();
  return !EMBED_ALLOWED_HOSTS.some((h) => host === h || host.endsWith('.' + h));
}

// Matches App Builder's canShareByLink(): no uploaded pictures, sounds, web pages, or non-standard Embed URLs.
export function canEditAppByLink(appProject) {
  if (!appProject || typeof appProject !== 'object') return false;
  if ((appProject.assets || []).length || (appProject.sounds || []).length || (appProject.pages || []).length) return false;
  return !(appProject.screens || []).some((sc) => (sc?.objects || []).some(
    (o) => o?.kind === 'embed' && (o.instances || []).some((i) => isBlockedEmbedLink(appProject, i?.page)),
  ));
}

const b64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
async function deflateRaw(bytes) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
}

// Same format as app-builder/src/core/share-link.js: "z.<base64url deflate-raw JSON>" (or "j.<base64url JSON>").
export async function encodeAppForLink(appProject) {
  const clean = withoutTyped(appProject).project;
  const json = new TextEncoder().encode(JSON.stringify(clean));
  if (typeof CompressionStream === 'function') return 'z.' + b64url(await deflateRaw(json));
  return 'j.' + b64url(json);
}

// How to open it in App Builder. ticket: says which app in which site it is, so Update my site there can send it back
// (shared/app-handoff.js). -> { mode: 'link' | 'pass', url } or, with no ticket and no fit in a link, { mode: 'download', jsonText }
export async function appEditPlan(appProject, appBuilderBaseUrl, ticket = null) {
  const clean = withoutTyped(appProject).project, base = appBuilderBaseUrl + (ticket ? `?site=${ticket}` : '');
  // App Builder opens a link without the maker's own Supabase project, so with a ticket that kind isn't sent as one: it would come back without it
  const keyed = Boolean(clean.supabase) || (clean.variables || []).some((v) => v?.source && Object.keys(v.source).length > 1);
  if (canEditAppByLink(clean) && !(ticket && keyed)) {
    try {
      const code = await encodeAppForLink(clean);
      const url = `${base}#open=${code}`;
      if (url.length <= APP_EDIT_MAX_LINK) return { mode: 'link', url };
    } catch { /* another way */ }
  }
  if (ticket) return { mode: 'pass', url: `${base}#from-site` };
  return { mode: 'download', jsonText: JSON.stringify(clean, null, 2) + '\n' };
}
