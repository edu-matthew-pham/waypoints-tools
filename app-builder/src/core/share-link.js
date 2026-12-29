// Share by link: the whole app travels inside the link, after the #, compressed, so there's no server and nothing is
// stored anywhere. index.html#play=… opens just the working app; index.html#open=… opens a copy in App Builder.
// Pictures and sounds of the app's own (uploads, recordings) are too big for a link: those apps are shared as a file.
// So are apps with web pages of their own (Embed): any HTML can be pasted, and it shouldn't get a learningwaypoints.com link.
// A ready-made component is fine: the link carries its name and settings, and the HTML is App Builder's own.
import { embedSource } from './assets.js';
import { isReadyMade } from './ready-made.js';
import { withoutExamples, withoutSignIn } from './online-source.js';
// No DOM; CompressionStream exists in browsers and in Node 18+.

const b64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

// What a shared app leaves out: nothing it needs to run (uploads are checked separately).
// An Embed linking a site off the usual list (Allow any website) is shared as a file too.
export const canShareByLink = (project) => !(project.assets || []).length && !(project.sounds || []).length && (project.pages || []).every(isReadyMade)
  && !(project.screens || []).some((sc) => (sc.objects || []).some((o) => o.kind === 'embed' && o.instances.some((i) => embedSource(project, i.page).kind === 'blocked')));

// What a play link carries. A table that reads a Google Sheet leaves its example rows out.
export const encodePlay = (project) => encodeApp(withoutExamples(project));

// project -> "z.<base64url of deflated JSON>" (or "j.<base64url of JSON>" where compression isn't available)
// Also carries { carry, project } (../carry.js). Neither way takes a Supabase project along
const plain = (p) => { const { plan, ...rest } = withoutSignIn(p); return rest; }; // nor the plan it was made from
const bare = (d) => (d?.carry ? { ...d, project: plain(d.project) } : plain(d));
export async function encodeApp(project) {
  const json = new TextEncoder().encode(JSON.stringify(bare(project)));
  if (typeof CompressionStream === 'function') return 'z.' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
  return 'j.' + b64url(json);
}
export async function decodeApp(text) {
  const [kind, data] = [String(text).slice(0, 2), String(text).slice(2)];
  let bytes = unb64url(data);
  if (kind === 'z.') {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser can’t open shared apps');
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  } else if (kind !== 'j.') throw new Error('This link isn’t a shared app');
  return bare(JSON.parse(new TextDecoder().decode(bytes)));
}
// a short, stable name for a shared app's own "remember between visits" storage in the viewer's browser
export function linkKey(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// Dimensions are the iframe's outer viewport, not changes to the app's design.
export function embedLink(playUrl) {
  const url = new URL(playUrl);
  url.searchParams.set('embed', '1');
  return url.href;
}
const escapeAttribute = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function embedCode(playUrl, title, width, height) {
  if (![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= 10000)) throw new Error('Enter a width and height between 1 and 10000 pixels.');
  return `<iframe src="${escapeAttribute(embedLink(playUrl))}" title="${escapeAttribute(title || 'App Builder app')}" width="${width}" height="${height}" style="border:0;max-width:100%" allow="fullscreen" allowfullscreen></iframe>`;
}
