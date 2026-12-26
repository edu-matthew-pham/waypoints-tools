// The apps in a site as text, after the site's own: each is a "# App" part in App Builder's event text, written and read by App
// Builder's own code (src/app-ai-bundle.js, loaded when it's needed). A part belongs to the app with its name, or else to the next app
// that has no part. An app whose text hasn't changed keeps its file exactly. No DOM, and no files: whoever calls this has them.
import { bytesToDataUrl } from '../../../shared/media.js';
import { APP_SLUG_RE, appSlug, messageFacts, sizeFacts, withoutTyped } from './apps.js';

const START = /^# App\b/i;
// Where the apps begin, and each one's text: [{ line, name, text }]
export function splitApps(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n'), starts = lines.flatMap((l, i) => (START.test(l) ? [i] : []));
  const from = starts[0] ?? lines.length;
  return { site: lines.slice(0, from).join('\n'), apps: starts.map((at, i) => ({ line: at + 1, name: lines[at].replace(START, '').replace(/^\s*:/, '').trim(), text: lines.slice(at, starts[i + 1] ?? lines.length).join('\n').trimEnd() + '\n' })) };
}
// files: slug -> the app's project. -> slug -> its text
export const writeApps = (files, appAi) => new Map([...files].map(([slug, project]) => [slug, appAi.writeApp(withoutTyped(project).project).trimEnd() + '\n']));
export const appsText = (texts) => [...texts.values()].map((t) => '\n' + t).join('');

// -> { apps, files, errors, notes, changed }: the site's apps with what the text changed, ready for the site's own text to be read.
// changed: the slugs whose data has to be kept (put in the media store)
export function readApps(site, parts, files, texts, appAi) {
  const apps = (site.apps || []).map((a) => ({ ...a })), next = new Map(files), errors = [], notes = [], changed = [];
  const left = apps.filter((a) => files.has(a.slug)), owner = new Map();
  for (const p of parts) { const at = left.findIndex((a) => (files.get(a.slug).name || '').trim() === p.name); if (at >= 0) owner.set(p, left.splice(at, 1)[0]); }
  for (const p of parts) if (!owner.has(p) && left.length && parts.length <= files.size) owner.set(p, left.shift());
  for (const p of parts) {
    const app = owner.get(p);
    if (app && texts.get(app.slug) === p.text) continue;
    const old = app && files.get(app.slug), read = appAi.readAppText(p.text, old), here = (e) => ({ ...e, line: (e.line || 1) + p.line - 1 });
    errors.push(...read.errors.map(here)); notes.push(...read.notes.map(here));
    if (read.errors.length) continue;
    const { project } = read, name = (project.name || '').trim() || 'My app', bytes = new TextEncoder().encode(JSON.stringify(project));
    const entry = app || { slug: appSlug(name, apps) };
    if (!APP_SLUG_RE.test(entry.slug)) continue;
    for (const k of ['messages', 'fit', 'spare']) delete entry[k];
    Object.assign(entry, { name: app && old.name === project.name ? app.name : name, device: project.device || 'web', data: bytesToDataUrl(bytes, 'application/json'), size: bytes.byteLength, ...messageFacts(project), ...sizeFacts(project) });
    if (!app) { apps.push(entry); notes.push({ line: p.line, text: `# App ${p.name}`, message: `This is a new app. It goes on a page with a line like - App ${entry.slug}: ${name}` }); }
    next.set(entry.slug, project); changed.push(entry.slug);
  }
  return { apps, files: next, errors, notes, changed };
}
