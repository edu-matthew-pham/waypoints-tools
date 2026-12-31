// Lazy loader for PDF.js (legacy build, Apache 2.0): fetched only in apps that use a PDF object.
// Built by tools/build.mjs into pdf/1/pdf.min.mjs and pdf/1/pdf.worker.min.mjs beside App Builder.
import { partFiles } from '../core/ready-made.js';

const LIB_FILE = 'pdf/1/pdf.min.mjs';
const WORKER_FILE = 'pdf/1/pdf.worker.min.mjs';

let loading = null;

export const hasPdf = (project) => (project?.screens || []).some((s) => (s.objects || []).some((o) => o.kind === 'pdf'));

export async function loadPdfJs() {
  if (globalThis.__AB_PDFJS__) return globalThis.__AB_PDFJS__;
  loading ||= (async () => {
    const libUrl = new URL(partFiles.base + LIB_FILE, document.baseURI).href;
    const workerUrl = new URL(partFiles.base + WORKER_FILE, document.baseURI).href;
    try {
      const mod = await import(/* @vite-ignore */ libUrl);
      const lib = mod?.getDocument ? mod : (globalThis.pdfjsLib || mod?.default);
      if (!lib?.getDocument) throw new Error('PDF viewer library did not initialise.');
      if (lib.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc = workerUrl;
      return lib;
    } catch (e) {
      loading = null;
      throw new Error('This browser could not start the PDF viewer. Update your browser or open the PDF directly on your device. (' + (e?.message || e) + ')');
    }
  })();
  return loading;
}
