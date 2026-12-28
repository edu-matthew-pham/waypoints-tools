// Standalone .html export & re-open helpers (ROADMAP §17).
// buildStandaloneHtml and extractProjectFromHtml are pure (no DOM) so unit tests run them directly in Node.
import { filesUsed } from './core/ready-made.js';
import { scanFileFor } from './ui/scan-file.js';
import { collectRefs, bytesToDataUrl } from './core/media.js';
import { VERSION } from './version.js';

export const PROJECT_PLACEHOLDER = '/*__AB_PROJECT__*/null';
export const TITLE_PLACEHOLDER = '__AB_TITLE__';
const START_MARK = '/*__AB_PROJECT_START__*/';
const END_MARK = '/*__AB_PROJECT_END__*/';

const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Safely serialises JSON for inline <script> embedding (escapes <script, </script, U+2028, U+2029).
function safeScriptJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// Clones `project` and replaces every `media:<id>` reference with an inline data: URL so the exported .html is self-contained.
export async function inlineProjectMedia(project, getFileFn) {
  const out = { appBuilder: VERSION, ...structuredClone(project) };
  const refs = [...collectRefs(out)];
  if (!refs.length) return { project: out, missing: 0 };
  const swap = new Map();
  let missing = 0;
  for (const ref of refs) {
    const f = await getFileFn(ref);
    if (!f) { missing++; continue; }
    const bytes = new Uint8Array(await f.blob.arrayBuffer());
    const type = String(f.type || '').split(';')[0] || 'application/octet-stream';
    swap.set(ref, bytesToDataUrl(bytes, type));
  }
  if (!swap.size) return { project: out, missing };
  let text = JSON.stringify(out);
  for (const [from, to] of swap) text = text.split(`"${from}`).join(`"${to}`);
  return { project: JSON.parse(text), missing };
}

// Resolves each Embed page in project.pages to its raw HTML text (for Spec export).
export async function resolveEmbedHtmlMap(project, getFileFn) {
  const map = {};
  for (const pg of project?.pages || []) {
    if (!pg?.name || typeof pg.data !== 'string' || pg.kind === 'model') continue;
    if (pg.data.startsWith('media:')) {
      const f = await getFileFn(pg.data);
      if (f?.blob) map[pg.name] = await f.blob.text();
    } else if (pg.data.startsWith('data:text/html')) {
      try {
        const comma = pg.data.indexOf(',');
        const meta = pg.data.slice(0, comma);
        const body = pg.data.slice(comma + 1);
        map[pg.name] = /;base64/i.test(meta) ? atob(body) : decodeURIComponent(body);
      } catch { /* ignore malformed data URL */ }
    }
  }
  return map;
}

// Injects `project` (already media-inlined) into `player-shell.html` to produce one standalone runnable .html file.
export function buildStandaloneHtml(project, shellHtml) {
  if (!shellHtml || !shellHtml.includes(PROJECT_PLACEHOLDER)) {
    throw new Error('Standalone player shell is missing its project placeholder.');
  }
  const tagged = { appBuilder: VERSION, ...project };
  const parts = filesUsed(project), reader = scanFileFor(project);
  const payload = `${START_MARK}${safeScriptJson(tagged)}${END_MARK}${parts ? `;window.__AB_READY_MADE__=${safeScriptJson(parts)}` : ''}${reader ? `;window.__AB_SCANNER__=${safeScriptJson(reader)}` : ''}`;
  const title = escHtml(project?.name || 'App');
  return shellHtml
    .replace(TITLE_PLACEHOLDER, () => title)
    .replace(PROJECT_PLACEHOLDER, () => payload);
}

// Re-open safety net: extracts the embedded App Builder project JSON from a standalone exported .html file (or null).
export function extractProjectFromHtml(htmlText) {
  const text = String(htmlText ?? '');
  const a = text.indexOf(START_MARK);
  if (a < 0) return null;
  const b = text.indexOf(END_MARK, a + START_MARK.length);
  if (b < 0) return null;
  const raw = text.slice(a + START_MARK.length, b).trim();
  if (!raw) return null;
  return JSON.parse(raw);
}
