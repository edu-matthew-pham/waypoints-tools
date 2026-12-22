// A photo dragged in from the desktop or a folder. Without this the browser opens the photo in place of Site Builder. On a built page
// it lands where the line shows, by the same rule as anything else that's dragged; on a typed page its tag goes in at the caret.
import { isWritten } from '../core/generate.js';
import { pictureFile, uploadFileName, uploadId } from '../core/pictures.js';
import { drop } from '../core/tree.js';
import { keep } from '../media.js';
import { commit, page, say, state } from '../state.js';
import { aimFrom, clearAim } from './drag.js';
import { looksLikePicture, readPicture } from './upload.js';
import { addPicture } from './write.js';

const IMAGE = { type: 'image' }, hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
const windowOpen = () => !!document.querySelector('dialog[open]');

export function mountPictureDrop() {
  addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    const can = !windowOpen() && state.view !== 'preview', aim = can && !isWritten(page()) ? aimFrom(IMAGE, e.clientX, e.clientY, e.shiftKey) : null;
    e.dataTransfer.dropEffect = can && (isWritten(page()) || (aim && 'where' in aim)) ? 'copy' : 'none';
  });
  addEventListener('dragleave', (e) => { if (hasFiles(e) && !e.relatedTarget) clearAim(); });
  addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); clearAim();
    if (windowOpen()) return;
    const files = [...e.dataTransfer.files], file = files.find(looksLikePicture);
    if (!file) return say('Only pictures can be dropped here. To open a saved site, use Open.');
    if (state.view === 'preview') return say('Go back to editing to add a picture.');
    const typed = isWritten(page()), on = page(), aim = typed ? null : aimFrom(IMAGE, e.clientX, e.clientY, e.shiftKey);
    clearAim();
    if (!typed && !(aim && 'where' in aim)) return say(aim?.why || 'Drop it on the page.');
    readPicture(file, async ({ fileName, data }) => {
      const kept = await keep(data), name = uploadFileName(fileName, kept.type, state.project.uploads);
      const upload = () => { state.project.uploads = [...(state.project.uploads || []), { file: name, data: kept.data, type: kept.type, size: kept.size }]; };
      if (page() !== on) return say('Drop it again: the page changed while it was being read.');
      const more = files.length > 1 ? ' One picture at a time, so only the first was added.' : '';
      if (typed) { commit(upload); addPicture(pictureFile(uploadId(name))); return say(`Added ${name}.${more}`); }
      let node = null;
      commit(() => {
        node = drop(page(), IMAGE, aim.id, aim.where); if (!node) return;
        upload(); Object.assign(node.props, { picture: uploadId(name), alt: '' }); state.picked = node.id; state.settings = 'page';
      }, { message: `Added ${name}.${more || ' Describe what’s in your picture, or tick “Just decoration”.'}` });
      if (!node) return say('Drop it on the page.');
      document.querySelector('.props [name=alt]')?.focus();
    }, say);
  });
}
