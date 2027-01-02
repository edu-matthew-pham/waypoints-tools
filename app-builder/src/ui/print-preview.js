// Preview the page: what a Container prints, in a box over Design, with the app's starting rows (core/print-preview.js)
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { qrShape } from './scan-view.js';
import { mapTile } from './map-view.js';
import { imageData } from '../core/assets.js';
import { previewPage } from '../core/print-preview.js';

export function showPrintPreview(project, screen, name) {
  const { html, problem } = previewPage(project, screen, name, { pictureUrl: (v) => imageData(project, v) || v, qrShape, mapTile });
  // no scripts can run in it: the page is only words and pictures
  const page = html && h('iframe', { class: 'print-sheet', title: `The page ${name} prints`, sandbox: 'allow-same-origin', srcdoc: html, 'data-ab': 'print-preview',
    onload: (e) => { const d = e.target.contentDocument; if (d) e.target.style.height = `${Math.max(1040, d.documentElement.scrollHeight)}px`; } });
  modal('Preview the page', h('div', {},
    html ? h('p', { class: 'hint' }, 'This uses the app’s starting rows and answers. A long page is split over several sheets when it’s printed.') : h('p', { class: 'hint', 'data-ab': 'print-preview-problem' }, problem),
    page ? h('div', { class: 'print-scroll', tabindex: '0', role: 'region', 'aria-label': 'The page' }, page) : null));
}
