// Share by link: the whole site travels inside the link, after the #, compressed, so there's no server and nothing is
// stored anywhere. index.html#view=… opens a read-only view of the finished site; index.html#open=… opens an editable copy.
// Sites with uploaded pictures, sounds or embedded apps are too big for a link: those are shared as a file instead.
// No DOM; CompressionStream exists in browsers and in Node 18+.
import { blockedBehaviour } from './behaviour.js';
import { blockedCss } from './custom-css.js';
import { savesAsZip } from './file.js';
import { packed, readProject } from './tree.js';

export const WARN_LENGTH = 8000;
export const MAX_LENGTH = 20000;

const b64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = (s) => {
  const clean = String(s ?? '').replace(/-/g, '+').replace(/_/g, '/');
  if (!clean || /[^A-Za-z0-9+/=]/.test(clean)) throw new Error('This link isn’t a shared site.');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  try { return Uint8Array.from(atob(clean + pad), (c) => c.charCodeAt(0)); } catch { throw new Error("This link couldn’t be read. It may have been cut short."); }
};
async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

export const canShareByLink = (project) => Boolean(project) && !savesAsZip(project);

// Strip random node and page ids before compressing (readProject regenerates fresh ids on load).
// components[].id is kept so props.component references stay linked.
function stripNode(node) {
  if (!node || typeof node !== 'object') return node;
  const { id, children, ...rest } = node;
  return children ? { ...rest, children: children.map(stripNode) } : rest;
}
export function stripShareIds(project) {
  const p = packed(project);
  return {
    ...p,
    ...(p.navbar ? { navbar: stripNode(p.navbar) } : {}),
    ...(p.footer ? { footer: stripNode(p.footer) } : {}),
    ...(p.components?.length ? { components: p.components.map((c) => ({ ...c, template: stripNode(c.template) })) } : {}),
    pages: (p.pages || []).map(({ id, children, ...page }) => ({
      ...page,
      ...(children ? { children: page.events?.length ? children : children.map(stripNode) } : {}),
    })),
  };
}

// project -> "z.<base64url of deflated JSON>" (or "j.<base64url of JSON>" where compression isn't available)
export async function encodeSite(project) {
  if (!canShareByLink(project)) throw new Error('Sites with uploaded pictures, sounds or apps can’t go in a link.');
  const behaviour = blockedBehaviour(project);
  if (behaviour) throw new Error(behaviour.page.name + ": " + behaviour.message);
  const issue = blockedCss(project);
  if (issue) throw new Error("Your CSS, line " + issue.line + ": " + issue.message);
  const json = new TextEncoder().encode(JSON.stringify(stripShareIds(project)));
  if (typeof CompressionStream === 'function') return 'z.' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
  return 'j.' + b64url(json);
}

export async function decodeSite(text) {
  const raw = String(text ?? '');
  const kind = raw.slice(0, 2), data = raw.slice(2);
  if (kind !== 'z.' && kind !== 'j.') throw new Error('This link isn’t a shared site.');
  let bytes;
  bytes = unb64url(data);
  if (kind === 'z.') {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser can’t open shared sites.');
    try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); }
    catch { throw new Error('This link couldn’t be read. It may have been cut short.'); }
  }
  let parsed;
  try { parsed = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new Error('This link couldn’t be read. It may have been cut short.'); }
  if (parsed?.tool !== 'site-builder') throw new Error('This link isn’t a shared site.');
  return readProject(parsed);
}

// Build #view= and #open= links from a tool URL (stripping any existing ?lesson= or #hash).
export function shareUrls(baseUrl, encoded, { level = '', lock = false, webPictures = '' } = {}) {
  const u = new URL(baseUrl);
  const clean = u.origin + u.pathname;
  const view = `${clean}#view=${encoded}`;
  const params = [];
  if (level) params.push(`level=${encodeURIComponent(String(level))}`);
  if (lock) params.push('lock=1');
  if (webPictures) params.push(`web-pictures=${encodeURIComponent(String(webPictures))}`);
  const open = `${clean}${params.length ? '?' + params.join('&') : ''}#open=${encoded}`;
  const tooLong = view.length > MAX_LENGTH;
  const warn = !tooLong && view.length > WARN_LENGTH;
  return { view, open, tooLong, warn };
}
