// The editable file: the project as readable JSON, and reading one back with a plain reason when it can't be opened.
import { packed, readProject, slug } from './tree.js';

export const ENDING = '.site.json';
export const ZIP_ENDING = '.site.zip';
export const savesAsZip = (project) => Boolean(project?.uploads?.length || project?.sounds?.length || project?.apps?.length);
export const saveName = (project, zip = savesAsZip(project)) => (slug(project.name) || 'my-site') + (zip ? ZIP_ENDING : ENDING);
export const saveText = (project) => JSON.stringify(packed(project), null, 2) + '\n';

// Open takes files up to MOST; Save says so well before a site gets there. (The limit only stops a huge wrong file freezing the tab)
export const MOST = 500e6, LARGE = 100e6;
export const sizeNote = (bytes) => { const mb = Math.round(bytes / 1e6); return bytes > MOST ? ` It’s ${mb} MB, too big to open again here. Take out some large pictures or apps, then save once more.` : bytes > LARGE ? ` It’s ${mb} MB, so it may be slow to open. Smaller pictures would help.` : ''; };
// bytes (Uint8Array) -> the project, or an Error whose message can be shown as it is
export function readSaved(bytes) {
  const look = `Look for the file you saved, ending in ${ENDING} or ${ZIP_ENDING}.`;
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) throw new Error(`That’s a zip, so it’s probably an exported website. Exports can’t be opened here. ${look}`);
  const text = new TextDecoder().decode(bytes).trim();
  if (text.startsWith('<')) throw new Error(`That’s a finished web page, not an editable site. ${look}`);
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`That file can’t be read as a site. ${look}`); }
  if (Array.isArray(data?.screens)) throw new Error('That’s an App Builder app. Open it in App Builder.');
  if (data?.tool !== 'site-builder') throw new Error(`That isn’t a Site Builder file. ${look}`);
  return readProject(data);
}
