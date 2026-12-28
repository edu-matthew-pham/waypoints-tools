// The Scanner's reader (scanner/1/reader.js, built from scan-worker.js): fetched when it's first needed, from beside App
// Builder or its own site. An exported app that has a Scanner carries it, so it works offline.
import { partFiles } from '../core/ready-made.js';
const FILE = 'scanner/1/reader.js';
let asked = null, text = null;
export const hasScanner = (project) => (project?.screens || []).some((s) => (s.objects || []).some((o) => o.kind === 'scanner'));
export function scanFile() {
  if (globalThis.__AB_SCANNER__) return Promise.resolve(globalThis.__AB_SCANNER__);
  asked ||= fetch(new URL(partFiles.base + FILE, document.baseURI)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); }).then((t) => (text = t));
  asked.catch(() => { asked = null; }); // so trying again asks again
  return asked;
}
// Before an export, then what goes in it
export const loadScanFile = async (project) => { if (hasScanner(project)) await scanFile(); };
export const scanFileFor = (project) => (hasScanner(project) ? text : null);
