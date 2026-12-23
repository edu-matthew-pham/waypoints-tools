// Create with text / AI: a prompt to copy into any AI chat, and a place to paste the reply. There's no AI in here. It's laid out
// like App Builder's (app-builder/src/ui/ai-create-dialog.js), so knowing one is knowing the other. What's different: it asks who
// the site is for, and draws each page small before the site is made, as text can read well and still be the wrong design.
import { h } from './dom.js';
import { pagePicture, sizePictures } from './templates.js';
import { COLOURS, STYLES } from '../core/looks.js';
import { buildPrompt, errorsForAi } from '../core/ai-prompt.js';
import { readSiteText } from '../core/site-text-read.js';
import { openMade, setView, state, theirs } from '../state.js';

let win, show;
export function openAi() { win ||= build(); show(); }

function build() {
  let site = null;
  const box = h('dialog', { class: 'window ai', 'aria-labelledby': 'ai-title', onclick: (e) => { if (e.target === box) box.close(); } });
  const copy = async (text, button, done) => {
    const was = button.dataset.words ||= button.textContent; let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const all = h('textarea', { class: 'off-screen' }); all.value = text; box.append(all); all.select(); // in the window, as nothing outside it can be selected
      try { ok = document.execCommand('copy'); } catch { ok = false; } all.remove(); button.focus();
    }
    button.textContent = ok ? done : 'Couldn’t copy'; clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = was; }, 2500);
  };
  const note = h('p', { class: 'ai-note' }, h('strong', {}, 'Made for quick prototyping and classroom tools. '), 'If you’re trying to learn how websites are made, ask the AI to ', h('em', {}, 'guide you step by step'), ' rather than building the site for you, or start from a template. Use an AI tool your school allows, if your teacher says you can.');

  // 1. Copy prompt
  const field = (name, label, control) => h('label', { class: 'ai-field' }, label, Object.assign(control, { name }));
  const what = h('textarea', { rows: 2, placeholder: 'e.g. A site for our street’s tool library. You can borrow tools for free.' }), who = h('textarea', { rows: 2, placeholder: 'e.g. Neighbours. They should see what we lend, when we’re open and how to join.' });
  const choose = (list) => h('select', {}, Object.entries(list).map(([id, l]) => h('option', { value: id }, l.label))), style = choose(STYLES), colours = choose(COLOURS);
  const prompt = () => buildPrompt({ what: what.value, who: who.value, style: style.value, colours: colours.value });
  const whole = h('textarea', { rows: 9, readonly: true, 'aria-label': 'The whole prompt' }), preview = h('details', { ontoggle: () => { whole.value = prompt(); } }, h('summary', {}, 'Preview prompt'), whole);
  const copyB = h('button', { type: 'button', class: 'main-button', 'data-do': 'ai-copy', onclick: () => copy(prompt(), copyB, 'Copied') }, 'Copy prompt');
  const first = h('div', { role: 'tabpanel', 'aria-label': 'Copy prompt', oninput: () => { if (preview.open) whole.value = prompt(); } }, field('ai-what', 'What’s the site for?', what), field('ai-who', 'Who’s it for, and what should they find or do?', who),
    h('div', { class: 'ai-two' }, field('ai-style', 'Style', style), field('ai-colours', 'Colours', colours)), preview,
    h('div', { class: 'ai-foot' }, h('span', { class: 'gap' }), h('button', { type: 'button', 'data-do': 'ai-next', onclick: () => tab(1) }, 'Next: Paste reply →'), copyB));

  // 2. Paste & build
  const reply = h('textarea', { rows: 10, spellcheck: 'false', name: 'ai-reply', 'aria-label': 'The reply from your AI chat', placeholder: '# Site My site\n\n# Page Home\n- Hero\n  - Heading 1: Hello', oninput: clear });
  const found = h('div', { class: 'ai-found', role: 'status' });
  const readB = h('button', { type: 'button', 'data-do': 'ai-read', onclick: read }, 'Read it');
  const errorsB = h('button', { type: 'button', 'data-do': 'ai-errors', hidden: true, title: 'To paste back into your AI chat', onclick: () => copy(errorsForAi(readSiteText(reply.value).errors), errorsB, 'Copied') }, 'Copy errors for AI');
  const makeB = h('button', { type: 'button', class: 'main-button', 'data-do': 'ai-make', disabled: true, onclick: () => { const made = site; if (!made) return; box.close(); if (state.view !== 'edit') setView('edit'); openMade(made); reply.value = ''; clear(); } }, 'Make the site');
  const recent = h('p', { class: 'hint' });
  const second = h('div', { role: 'tabpanel', 'aria-label': 'Paste and build' }, recent, reply, found, h('div', { class: 'ai-foot' }, readB, errorsB, h('span', { class: 'gap' }), makeB));
  function clear() { site = null; found.replaceChildren(); makeB.disabled = true; errorsB.hidden = true; note.hidden = false; }
  const line = (kind, { line: n, text, message }) => h('li', { class: kind }, h('button', { type: 'button', class: 'quiet', title: 'Go to this line', onclick: () => goTo(n) }, `Line ${n}`), ' ', h('code', {}, text), h('br'), message);
  function goTo(n) { const all = reply.value.split('\n'), from = all.slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0); reply.focus(); reply.setSelectionRange(from, from + all[n - 1].length); reply.scrollTop = Math.max(0, (n - 4) * parseFloat(getComputedStyle(reply).lineHeight)); }
  function read() {
    clear();
    if (!reply.value.trim()) return found.replaceChildren(h('p', { class: 'hint' }, 'Paste the reply from your AI chat first.'));
    const { project, errors, notes } = readSiteText(reply.value), many = errors.length > 1;
    if (errors.length) found.replaceChildren(h('p', { class: 'ai-bad' }, `${errors.length} ${many ? 'lines' : 'line'} can’t be read yet. Fix ${many ? 'them' : 'it'} in the box, or copy the errors back to your AI chat, and press Read it again.`), h('ul', {}, errors.map((e) => line('bad', e))));
    else {
      const pages = project.pages.length; note.hidden = true;
      found.replaceChildren(h('p', { class: 'ai-ok' }, `Ready: “${project.name}”, with ${pages === 1 ? '1 page' : pages + ' pages'}. Check it looks right before you make it.`),
        h('div', { class: 'ai-pages' }, project.pages.map((p) => h('figure', {}, pagePicture(project, p), h('figcaption', {}, p.name)))), notes.length ? h('ul', {}, notes.map((n) => line('note', n))) : '');
      sizePictures(found);
    }
    site = project; makeB.disabled = !project; errorsB.hidden = !errors.length;
    found.scrollIntoView({ block: 'nearest' });
  }

  const tabs = ['1. Copy prompt', '2. Paste & build'].map((words, i) => h('button', { type: 'button', role: 'tab', 'data-do': `ai-tab-${i + 1}`, onclick: () => tab(i), onkeydown: (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); tab(1 - i); tabs[1 - i].focus(); } } }, words));
  function tab(at) {
    [first, second].forEach((panel, i) => { panel.hidden = i !== at; tabs[i].setAttribute('aria-selected', String(i === at)); tabs[i].tabIndex = i === at ? 0 : -1; });
    note.hidden = at === 1 && Boolean(site); if (at === 1) sizePictures(found); (at ? reply : what).focus();
  }
  box.append(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'ai-title' }, 'Create with text / AI'), h('button', { type: 'button', 'data-do': 'ai-close', onclick: () => box.close() }, 'Close')), note, h('div', { class: 'ai-tabs', role: 'tablist' }, tabs), first, second));
  document.body.append(box);
  show = () => { recent.textContent = 'Paste the whole reply from your AI chat, then press Read it.' + (theirs(state.project) ? ' The site you have now goes into Recent.' : ''); box.showModal(); tab(second.hidden ? 0 : 1); };
  second.hidden = true;
  return box;
}
