// New app from event text (2.4.0; extended in §17 with Copy errors for AI + Embed HTML fence extraction):
// paste an app written as event text (from the Text view, a lesson or an AI chat), press Read it, and if every line
// reads, Make the app. A line that can't be read stops it. Lines written an old way still read, with a note and Fix
// these. The app you had goes into Recent, as with New.
// Built with text nodes only (the pasted text is shown back).
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { readEventText, applyFixes } from '../core/event-text-read.js';
import { extractEmbedBlocks, formatErrorsForAi, attachEmbedPages } from '../core/ai-prompt.js';
import { copyText } from './event-text-view.js';

const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function events(list) { let n = 0; for (const e of list || []) if (e.comment == null) n += 1 + events(e.children); return n; }

// Shared paste-and-validate panel reused by both openPasteText and the Create with AI dialog.
export function buildPastePanel({ onMake, onDone }) {
  let read = null;
  let extractedEmbeds = [];
  let parsedText = '';
  const box = h('textarea', { class: 'paste-text', 'data-ab': 'paste-text', rows: 13, spellcheck: 'false', 'aria-label': 'Event text',
    placeholder: '# App My app\n\n# Screen Home\n\n- SaveButton: button "Save"\n\n## SaveButton clicked\n- Show SaveButton' });
  const out = h('div', { class: 'paste-out', 'data-ab': 'paste-out', 'aria-live': 'polite' });
  const readBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-read' }, 'Read it');
  const fixBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-fix', hidden: true, title: 'Rewrite the old lines the new way' }, 'Fix these');
  const copyErrBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'paste-copy-errors', hidden: true, title: 'Copy the error list to paste back into your AI chat' }, 'Copy errors for AI');
  const makeBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'paste-make', disabled: true }, 'Make the app');

  const line = (cls, item, extra) => h('li', { class: cls },
    h('span', { class: 'paste-where' }, `Line ${item.line}`), ' ', h('code', {}, item.text.trim()), h('br'), item.message, extra || '');

  const show = () => {
    const raw = box.value;
    if (!raw.trim()) { out.replaceChildren(h('p', { class: 'muted' }, 'Paste some event text first.')); return; }
    const { text, embeds } = extractEmbedBlocks(raw);
    extractedEmbeds = embeds;
    parsedText = text;
    read = readEventText(text);
    const { project, errors, notes, uploads } = read;
    const parts = [];
    if (errors.length) {
      parts.push(h('p', { class: 'paste-bad' }, `${count(errors.length, 'line')} can’t be read yet. Fix ${errors.length === 1 ? 'it' : 'them'} in the box (or copy the errors back to your AI chat) and press Read it again.`),
        h('ul', { class: 'paste-list' }, ...errors.map((e) => line('bad', e))));
    } else {
      const objects = project.screens.reduce((n, s) => n + s.objects.length, 0);
      const evs = project.screens.reduce((n, s) => n + events(s.events), events(project.allScreens.events)) + project.functions.reduce((n, f) => n + events(f.events), 0);
      const embedNote = embeds.length ? ` and ${count(embeds.length, 'embedded HTML page')}` : '';
      parts.push(h('p', { class: 'paste-ok' }, `Ready: “${project.name}”, with ${count(project.screens.length, 'screen')}, ${count(objects, 'object')}, ${count(evs, 'event')}${embedNote}.`));
    }
    if (notes.length) {
      parts.push(h('p', { class: 'muted' }, `${count(notes.length, 'line')} ${notes.length === 1 ? 'is' : 'are'} written an older way. ${notes.length === 1 ? 'It still works' : 'They still work'}; Fix these writes ${notes.length === 1 ? 'it' : 'them'} the new way.`),
        h('ul', { class: 'paste-list' }, ...notes.map((n) => line('note', n, n.fix != null ? h('span', { class: 'paste-fix' }, h('br'), '→ ', h('code', {}, n.fix.trim())) : ''))));
    }
    const embedNames = new Set(embeds.map((e) => e.name));
    const missingUploads = uploads.filter((u) => !(u.kind === 'page' && embedNames.has(u.name)));
    if (missingUploads.length) {
      parts.push(h('p', { class: 'muted' }, `The text names uploads, but their files aren’t in it: ${missingUploads.map((u) => `${u.kind} ${u.name}`).join(', ')}. Upload them again with the same names after the app is made.`));
    }
    out.replaceChildren(...parts);
    fixBtn.hidden = !raw.includes(parsedText) || !notes.some((n) => n.fix != null);
    copyErrBtn.hidden = !errors.length;
    copyErrBtn.textContent = 'Copy errors for AI';
    makeBtn.disabled = errors.length > 0;
  };

  readBtn.addEventListener('click', show);
  fixBtn.addEventListener('click', () => {
    box.value = box.value.replace(parsedText, () => applyFixes(parsedText, read.notes));
    show();
  });
  copyErrBtn.addEventListener('click', async () => {
    if (!read?.errors?.length) return;
    const ok = await copyText(formatErrorsForAi(read.errors, read.notes));
    copyErrBtn.textContent = ok ? 'Copied errors' : 'Couldn’t copy';
  });
  box.addEventListener('input', () => { read = null; extractedEmbeds = []; makeBtn.disabled = true; fixBtn.hidden = true; copyErrBtn.hidden = true; });
  makeBtn.addEventListener('click', () => {
    if (!read || read.errors.length) return;
    attachEmbedPages(read.project, extractedEmbeds);
    onDone?.();
    onMake(read.project);
  });

  return {
    box, out,
    buttons: [readBtn, fixBtn, copyErrBtn, h('span', { class: 'spacer' }), makeBtn],
    focus: () => box.focus(),
  };
}

export function openPasteText({ onMake }) {
  let closeFn = null;
  const panel = buildPastePanel({ onMake, onDone: () => closeFn?.() });
  const { close } = modal('New app from event text', [
    h('p', { class: 'muted' }, 'Paste an app written as event text: from the Text view, a lesson or an AI chat. It becomes a new app, and the one you have now goes into Recent.'),
    panel.box, panel.out,
  ], panel.buttons);
  closeFn = close;
  panel.focus();
}
