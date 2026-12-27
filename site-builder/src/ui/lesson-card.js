// A lesson's steps beside the tool: a column that folds to a strip. It starts on the left, next to where they type, and a button moves
// it to the right. It's never over the page or the code. On a page typed by hand the settings make room for it; folding it brings them back.
// Back and Next always work. A step the lesson can check ticks itself, part by part, at a pause in the work, and says what's left.
// The rest have a box to tick by hand, so a box always means it's theirs to press.
// A tick is live while its step is open: nothing is done while there's a mistake in the code, half a line included, and breaking it takes
// the tick away. Once they go on it stays (gone), as a later step may ask them to break what an earlier one asked for. Steps can be done in any order: one that works on something they haven't made yet says so, with a way back.
import { h } from './dom.js';
import { markdown } from '../../../shared/lesson-text.js';
import { buttonLook } from './lesson-buttons.js';
import { isWritten } from '../core/generate.js';
import { guide, mountGuide } from './guide.js';
import { pagePicture, sizePictures } from './templates.js';
import { newProject } from '../core/tree.js';
import { typeByHand } from './end-tags.js';
import { checkNow, holdMessages, isWrong, mistake, whenMistake } from './write.js';
import { lacks, lookAt } from '../core/lesson-checks.js';
import { lessonLink } from '../lesson-link.js';
import { onChange, openSettings, page, pickedNode, state } from '../state.js';

let app, card, key, lesson = null, trouble = '', at = 0, moved = 0, done = new Set(), gone = new Set(), folded = false, again, hints = new Map(), hinting = false;
let start = null, seen = {}, parts = [], left = '', ask = false, picked = -1, wrong = '', news, timer, guiding = true, onRight = false; // start: the site the lesson began with; seen: how far each in-order check has got; parts: the numbered parts of this step that are done; left: what it still needs; ask: its question is showing; picked, wrong: the answer they chose, and what was said
let standIn = false, planOpen = false; // standIn: this is somebody else's site, as theirs wasn't here
const SIDE = 'site-builder.lesson-side', GUIDE = 'site-builder.guide'; // off stays off, in every lesson, until they turn it on
const parse = (text) => new DOMParser().parseFromString(text, 'text/html');
const keep = () => { try { localStorage.setItem(key, JSON.stringify({ step: lesson.steps[at].key, done: [...done], left: [...gone], seen, folded, standIn })); } catch { /* this visit only */ } };

export function mountLesson(root, id) {
  app = root; key = `site-builder.lesson.${id}.card`; app.classList.add('lesson');
  card = h('aside', { class: 'step', 'aria-label': 'Lesson' }); news = h('p', { class: 'step-news', role: 'status' }); app.append(news);
  try { onRight = localStorage.getItem(SIDE) === 'right'; } catch { /* the left */ } putSide();
  onChange((what) => { if (what !== 'project' || !lesson) return; clearTimeout(timer); const wait = isWritten(page()) ? 700 : typingBox() || document.activeElement?.name === 'page-name' ? 1000 : 0; if (wait) timer = setTimeout(pause, wait); else look(); }); // typing gets a pause, as mistake messages do
  try { guiding = localStorage.getItem(GUIDE) !== 'off'; } catch { /* on */ }
  onChange(noteDone); for (const e of ['click', 'keyup']) document.addEventListener(e, () => setTimeout(noteDone)); // a tab or the settings opening isn't a change to the site
  // Choosing the default picture counts too: adding an Image alone does not.
  for (const e of ['click', 'change']) document.addEventListener(e, (event) => {
    if (event.target.matches?.('.props input[type=radio][name=picture]') && pickedNode()?.type === 'image' && didNow('picture')) { keep(); look(); }
  }, true);
  whenMistake(() => { if (!lesson) return; const now = JSON.stringify(slip()); if (now === shownSlip) return; if (now === 'null' && hinting === 'slip') hinting = false; redraw(); });
  mountGuide((check) => lookAt(check, { project: state.project, start, parse }).ok);
  folded = innerWidth <= 900; draw();
}
// In the page's own order too, so Tab goes across the screen
function putSide() { app.classList.toggle('step-right', onRight); if (onRight) app.querySelector('.right').after(card); else app.querySelector('.left').before(card); }
function swap() { onRight = !onRight; try { localStorage.setItem(SIDE, onRight ? 'right' : 'left'); } catch { /* this visit only */ } const was = card.querySelector('main')?.scrollTop; putSide(); draw(); if (was) card.querySelector('main').scrollTop = was; card.querySelector('[data-do=swap-side]').focus(); }
// fresh: the site has just been put here. stoodIn: there wasn't one of theirs to bring, or that one was a stand-in too
export const reportLesson = () => lesson && ({ title: lesson.title, step: at + 1 });
let siteKey = null;
export function showLesson(l, first, restart, fresh) {
  lesson = l; start = structuredClone(first); /* theirs changes */ again = restart; trouble = '';
  try {
    const was = JSON.parse(localStorage.getItem(key) || '{}'); done = new Set((was.done || []).filter((k) => l.steps.some((s) => s.key === k)));
    gone = new Set(was.left || was.done || []); seen = { ...was.seen }; at = Math.max(0, l.steps.findIndex((s) => s.key === was.step)); folded = was.folded ?? folded; standIn = fresh ? stoodIn(l) : Boolean(was.standIn);
  } catch { /* from the start */ }
  siteKey = state.key; onChange(() => { if (state.key !== siteKey) { siteKey = state.key; if (standIn) { standIn = false; keep(); redraw(); } } }); // they've opened another
  keep(); draw(); look();
}
const stoodIn = (l) => { if (!l.from) return false; if (!l.brought) return true; try { return Boolean(JSON.parse(localStorage.getItem(`site-builder.lesson.${lessonLink.id.replace(/[^/]+$/, l.from)}.card`)).standIn); } catch { return false; } };
// It couldn't be opened: say so, with a way to try again. The site is as it was
export function lessonTrouble(text, retry) { trouble = text; again = retry; draw(); }

// Words being typed on the page. An empty box there is one they've cleared to type again, so nothing is judged until it has words or they leave it
const typingBox = () => (document.activeElement?.classList.contains('editor') ? document.activeElement : null);
function pause() { if (typingBox()?.value.trim() === '') timer = setTimeout(pause, 500); else look(); }
// Has anything been done? What's done and then put back counts only while its own step is open
function look() {
  const s = lesson.steps[at], had = JSON.stringify(seen), won = [], was = left + parts;
  const live = s.ticks?.needs && done.has(s.key) && !gone.has(s.key), bad = isWrong(); let lost = false;
  for (const x of lesson.steps) {
    if (!x.ticks || (done.has(x.key) && !(x === s && live)) || (x.ticks.order && x !== s)) continue;
    const is = lookAt(x.ticks, { project: state.project, start, parse, seen: seen[x.key], did: didIn(x) }), right = Boolean(seen[x.key + '.ask']), asking = x.ask && !right && (is.ok || x.ask.part < is.next);
    if (is.seen) seen[x.key] = is.seen;
    if (x === s) { parts = right ? [...is.parts, x.ask.part] : is.parts; left = asking ? 'Choose an answer.' : is.say; ask = asking || right; }
    const half = is.ok && bad && aboutCode(x), ok = is.ok && !half && (right || !x.ask);
    if (x === s && half) left = 'Finish the line you’re on.';
    if (ok && !done.has(x.key)) { done.add(x.key); won.push(x); } else if (!ok && x === s && live) { done.delete(x.key); lost = true; }
  }
  if (won.length || lost || JSON.stringify(seen) !== had) keep();
  if (won.length) { redraw(); news.textContent = `Done: ${won.map((x) => x.title).join(', ')}.`; } else if (lost || left + parts !== was) { redraw(); if (s.ticks && !done.has(s.key)) news.textContent = whatsLeft(s); }
}
// A step about what they type, and not one that's only about looking round or saving
const aboutCode = (x) => x.ticks.page === 'typed' && Boolean(x.ticks.needs?.some((r) => r.has || r.changed));
// What's been done while this step is open, which the site itself can't show. Kept with the lesson's progress as '6.preview': 1
const didIn = (x) => new Set((x.ticks.needs || []).map((r) => r.did).filter((d) => d && seen[`${x.key}.${d}`]));
function didNow(d) {
  const s = lesson?.steps[at], asks = (what) => s?.ticks?.needs?.some((r) => r.did === what);
  if (!asks(d) || done.has(s.key) || seen[`${s.key}.${d}`]) return false;
  seen[`${s.key}.${d}`] = 1; return true;
}
const NOW = { events: () => state.view === 'behaviour', 'class card': () => state.view === 'behaviour' && Boolean(document.querySelector('.class-card')),
  'page picked': () => state.view !== 'preview' && !state.picked && document.querySelector('#panel-outline')?.getAttribute('aria-selected') === 'true', 'last page': () => page() === state.project.pages.at(-1),
  'style.css': () => document.querySelector('#panel-code')?.getAttribute('aria-selected') === 'true' && document.querySelector('#tab-css')?.getAttribute('aria-selected') === 'true', 'card row': () => state.view !== 'preview' && pickedNode()?.type === 'cards', // is it so at the moment, on the kind of page the step is about?
  preview: () => state.view === 'preview', back: (key) => seen[key + '.preview'] && state.view !== 'preview', style: () => state.settings === 'site' && state.view !== 'preview',
  code: () => document.querySelector('#panel-code')?.getAttribute('aria-selected') === 'true', outline: () => document.querySelector('#panel-outline')?.getAttribute('aria-selected') === 'true',
};
function noteDone() {
  const s = lesson?.steps[at]; if (!s?.ticks || isWritten(page()) !== (s.ticks.page === 'typed')) return;
  if (Object.keys(NOW).filter((d) => NOW[d](s.key) && didNow(d)).length) { keep(); look(); }
}
// An event has run on the page: a click there is inside its frame, so nothing here hears it
export function didRun() { if (lesson && didNow('event run')) { keep(); look(); } }
export function didSave() { if (didNow('save')) { keep(); look(); } }
// The step's own question, inside its numbered part, once the parts before it are done
function question(s) {
  const right = Boolean(seen[s.key + '.ask']), says = h('p', { class: 'answer', role: 'status' }, right ? s.ask.explain : wrong);
  return h('fieldset', { class: 'ask' }, h('legend', { class: 'unseen' }, s.ask.q), s.ask.options.map((o, i) => (!right || i === s.ask.answer) && h('label', {}, h('input', { type: 'radio', name: 'lesson-ask', 'data-do': 'ask-' + i, checked: right ? i === s.ask.answer : i === picked, disabled: right && i !== s.ask.answer, onchange: () => {
    picked = i; wrong = i === s.ask.answer ? '' : s.ask.feedback[i] || 'Look again.'; if (i === s.ask.answer) { seen[s.key + '.ask'] = 1; keep(); } look(); redraw();
  } }), o)), (right || wrong) && says);
}
// A mistake in what they've typed that's stopping this step, in place of what's left: "close your heading" doesn't help someone who
// thinks they have. An in-order step may ask them to break something, and nothing's said while a question is showing: left to them
let shownSlip = 'null', showFix = false;
function slip() { const s = lesson?.steps[at]; return s && after(s) || (s?.ticks && aboutCode(s) && !(s.ask && ask) && !done.has(s.key) && !folded ? mistake() : null); }
// Done, and since broken: still done, but say which line. Not in a step about breaking it, until it's over
const after = (s) => (s.ticks?.page === 'typed' && done.has(s.key) && !folded ? mistake(true) : null);
const missing = (s) => (s.uses?.length && !done.has(s.key) && !parts.length ? lacks(s.uses, s.ticks.page, { project: state.project, start, parse }) : null);
const goBack = (u) => h('p', { class: 'bring' }, u.say, ' ', h('button', { type: 'button', 'data-do': 'uses-step', onclick: () => go(lesson.steps.findIndex((x) => x.title === u.step)) }, `Go to ${u.step}`));
const isNext = (x) => Boolean(x?.never) && left.includes(`</${x.never}>`); // what's left to do says the same
const slipWords = (s, x) => (isNext(x) ? whatsLeft(s) : [h('b', {}, `${x.line}: `), x.say]);
const codeLine = (name, bits) => h('div', { class: 'fix-line' }, h('b', {}, name), h('code', {}, bits.map(([t, changed]) => (changed && t ? h('mark', {}, t) : t))));
const slipHint = (x) => h('div', { class: 'hints', role: 'status' }, h('p', {}, h('b', {}, `${x.line}: `), x.say), x.fixed && (showFix ? [codeLine('Yours', x.now), codeLine('Fixed', x.fixed), h('p', {}, 'Change yours to match.')] : h('button', { type: 'button', 'data-do': 'show-me', onclick: () => { showFix = true; redraw(); } }, 'Show me')));
const howMany = (s) => new Set([...(s.ticks.needs || s.ticks.order).map((r) => r.part), s.ask?.part].filter(Boolean)).size;
const whatsLeft = (s) => `${parts.length && howMany(s) > 1 ? `${parts.length} of ${howMany(s)} done. ` : ''}${left}`;
// Draw again without taking the keyboard from where it is
function redraw() {
  const on = card.contains(document.activeElement) && document.activeElement, was = on && on.dataset.do; draw();
  if (was) (card.querySelector(`[data-do="${was}"]`) || card.querySelector('h2'))?.focus({ preventScroll: true });
}
// Kept in a saved file, and read back from one. Opening it in its own lesson carries on from there; anywhere else, say how to
// A lesson's file opened outside its lesson still has its step and ticks, so saving it again keeps them. key: which site it is
const KEPT = 'site-builder.kept-lesson'; let kept = null;
try { // after a refresh the site has a new key, so go by the one it was last saved under
  kept = JSON.parse(localStorage.getItem(KEPT)); if (kept && kept.key === localStorage.getItem((lessonLink?.id ? 'site-builder.lesson.' + lessonLink.id : 'site-builder.project') + '.key')) kept.key = state.key;
} catch { /* none */ }
const keptPart = () => (kept?.key === state.key ? kept.part : null);
export const lessonPart = () => keptPart() || (lesson ? { id: lessonLink.id, step: lesson.steps[at].key, done: [...done], seen } : null);
// The lesson to go to for the site that's open, when it's from another one: only one of ours
export const lessonFor = () => { const id = keptPart()?.id; return /^code\/[a-z0-9-]+\/[a-z0-9-]+$/.test(id || '') ? `?lesson=${id}` : ''; };
export function openedLesson(part) {
  if (!part) return '';
  if (lesson?.from && part.id === lessonLink.id.replace(/[^/]+$/, lesson.from)) { redraw(); return ''; } // the page this lesson carries on from
  const mine = lesson && part.id === lessonLink?.id; kept = mine ? null : { key: state.key, part };
  try { if (kept) localStorage.setItem(KEPT, JSON.stringify(kept)); } catch { /* this visit only */ }
  if (!mine) return ' It’s from a lesson. To carry on with the steps, open the lesson’s link, then open this file there.';
  done = new Set(part.done.filter((k) => lesson.steps.some((s) => s.key === k))); gone = new Set(done); seen = part.seen; at = Math.max(0, lesson.steps.findIndex((s) => s.key === part.step));
  hinting = false; parts = []; left = ''; hints.clear(); clearTimeout(timer); keep(); draw(); look(); return '';
}

// The next step's button is in the same place, so a second press of a double-click would skip one
const press = (i) => (e) => { if (e.detail > 1 || Date.now() - moved < 400) return; go(i); };
function go(i) { const from = lesson.steps[at].key; if (done.has(from)) gone.add(from); moved = Date.now(); at = i; hinting = false; parts = []; left = ''; ask = false; picked = -1; wrong = ''; news.textContent = ''; keep(); draw(); look(); noteDone(); card.querySelector('h2').focus({ preventScroll: true }); }
function fold(on) { folded = on; if (!on && covering()) openSettings('page'); if (lesson) keep(); draw(); card.querySelector('[data-do=fold-step]').focus(); }
const covering = () => isWritten(page()) && state.settings === 'site'; // they've asked for settings that the card is in place of
export function settingsWanted() { if (card && !folded && covering() && state.view === 'edit') { folded = true; if (lesson) keep(); draw(); } }

function draw() {
  const wrong = slip(), was2 = shownSlip; shownSlip = JSON.stringify(wrong); if (shownSlip !== was2) showFix = false;
  app.classList.toggle('step-folded', folded); card.classList.toggle('folded', folded);
  const folder = h('button', { type: 'button', 'data-do': 'fold-step', 'aria-expanded': String(!folded), 'aria-label': folded ? 'Show the step' : 'Fold the step away', title: folded ? 'Show the step' : 'Fold the step away, for more room', onclick: () => fold(!folded) }, folded === onRight ? '◂' : '▸');
  if (!lesson) {
    return card.replaceChildren(h('header', {}, h('b', {}, 'Lesson'), folder), ...(folded ? [] : [h('main', {}, h('p', { role: 'status' }, trouble || 'Opening the lesson…'), trouble && again && h('button', { type: 'button', 'data-do': 'try-lesson', onclick: again }, 'Try again'), leave())].filter(Boolean)));
  }
  const { steps } = lesson, s = steps[at], count = `Step ${at + 1} of ${steps.length}`;
  const dots = h('div', { class: 'dots', role: 'group', 'aria-label': 'Steps' }, steps.map((x, i) => h('button', { type: 'button', class: done.has(x.key) ? 'ok' : '', 'aria-current': i === at ? 'step' : null, title: x.title, 'aria-label': `Step ${i + 1}: ${x.title}${done.has(x.key) ? ', done' : ''}`, onclick: () => { if (folded) folded = false; go(i); } })));
  if (folded) guide(null); // no words for the ring to go with
  if (folded) return card.replaceChildren(h('header', {}, folder), dots, h('span', {}, `${count}: ${s.title}`));
  const lack = missing(s);
  const tick = h('input', { type: 'checkbox', name: 'step-done', checked: done.has(s.key), onchange: () => { if (tick.checked) done.add(s.key); else done.delete(s.key); keep(); draw(); card.querySelector('[name=step-done]').focus(); } });
  const was = card.querySelector('main')?.scrollTop, same = card.dataset.step === s.key; card.dataset.step = s.key;
  const main = h('main', {}, hinting && (wrong ? slipHint(wrong) : hintBox(s)), s.part && h('p', { class: 'part' }, s.part), h('h2', { tabindex: '-1' }, s.title), dots, standIn && notTheirs(), lack && goBack(lack), fromPlan(s), h('div', { class: 'words' }, s.example && s.shown && example(s), withCopy(markdown(s.body, { full: true, button: buttonLook }))));
  card.replaceChildren(...[h('header', {}, h('b', {}, count), s.hints.length || (s.example && !s.shown) || wrong ? h('button', { type: 'button', 'data-do': 'hint', 'aria-expanded': String(hinting), onclick: () => { if (!hinting && s.ticks?.page === 'typed' && isWritten(page())) { clearTimeout(timer); look(); checkNow(); } hinting = hinting ? false : slip() ? 'slip' : 'hint'; draw(); card.querySelector('[data-do=hint]').focus(); card.querySelector('main').scrollTop = 0; } }, '💡 Hint') : null, h('button', { type: 'button', 'data-do': 'swap-side', title: 'Move this to the other side', 'aria-label': 'Move the lesson to the other side', onclick: swap }, '⇆'), folder), main,
    s.ticks ? h('p', { class: 'to-go' + (wrong ? ' slip' : done.has(s.key) ? ' ok' : '') }, done.has(s.key) && wrong ? `You finished this step, but ${wrong.line.replace(/^L/, 'l')} needs fixing now.` : done.has(s.key) ? [h('b', {}, 'Done.'), at < steps.length - 1 ? ' Press Next when you’re ready.' : ''] : wrong ? slipWords(s, wrong) : whatsLeft(s))
      : h('label', { class: 'tick' }, tick, h('span', {}, s.done)), // straight under the words, and always in view: a long step's words scroll above it
    at === steps.length - 1 && done.has(s.key) && stillToDo(),
    h('div', { class: 'ways-out' }, startAgain(), leave()),
    h('footer', {}, h('button', { type: 'button', 'data-do': 'step-back', disabled: !at, onclick: press(at - 1) }, 'Back'), s.guide && h('button', { type: 'button', class: 'guide', 'data-do': 'guide', 'aria-pressed': String(guiding), title: guiding ? 'The ring shows where to go. Press to turn it off' : 'Show where to go, with a ring', onclick: () => { guiding = !guiding; try { localStorage.setItem(GUIDE, guiding ? 'on' : 'off'); } catch { /* this visit only */ } redraw(); } }, `Guide: ${guiding ? 'on' : 'off'}`), at < steps.length - 1 ? h('button', { type: 'button', class: done.has(s.key) ? 'main-button' : '', 'data-do': 'step-next', onclick: press(at + 1) }, 'Next') : h('span', {}, done.size === steps.length ? 'All done' : 'Last step'))].filter(Boolean));
  main.querySelectorAll('.words > ol > li').forEach((li, i) => { if (s.ticks && (done.has(s.key) || parts.includes(i + 1))) { li.classList.add('ok'); li.prepend(h('span', { class: 'unseen' }, 'Done: ')); } });
  if (s.ask && (ask || done.has(s.key))) main.querySelector(`.words > ol > li:nth-child(${s.ask.part})`)?.append(question(s));
  typeByHand(Boolean(s.byHand)); holdMessages(Boolean(s.ask) && ask && s.ticks.page === 'typed' && !seen[s.key + '.ask'] && !done.has(s.key));
  sizePictures(main); main.scrollTop = same ? was : 0;
  guide(guiding && !done.has(s.key) && !lack ? s.guide : null, card, parts, Array.from({ length: s.ticks ? howMany(s) : 0 }, (_, i) => i + 1).find((n) => !parts.includes(n)), wrong && { ...wrong, next: isNext(wrong) });
  const on = main.querySelector('li.now'), on1 = on?.getBoundingClientRect(), m = main.getBoundingClientRect(); // the part they're on, if it's out of sight in the panel
  if (on && (on1.bottom > m.bottom || on1.top < m.top)) main.scrollTop += on1.height > m.height - 20 || on1.top < m.top ? on1.top - m.top - 8 : on1.bottom - m.bottom + 14;
  const more = () => main.classList.toggle('more', main.scrollTop + main.clientHeight < main.scrollHeight - 6); // a shadow while there's more to read
  main.addEventListener('scroll', more); new ResizeObserver(more).observe(main); more();
}
// One at a time, as on the lesson's page
function hintBox(s) {
  const used = Math.min(hints.get(s.key) || 1, s.hints.length);
  return h('div', { class: 'hints', role: 'status' }, s.hints.slice(0, used).map((t) => h('div', {}, markdown(t, { full: true, button: buttonLook }))), s.example && !s.shown && example(s), used < s.hints.length && h('button', { type: 'button', 'data-do': 'another-hint', onclick: () => { hints.set(s.key, used + 1); draw(); card.querySelector('[data-do=hint]').focus(); } }, 'Another hint'));
}
// They've done the last step, and skipped some on the way: which, with a way back to each. Nothing's locked, so this is the place to say it
function stillToDo() {
  const left = lesson.steps.map((x, i) => [x, i]).filter(([x]) => !done.has(x.key)); if (!left.length) return null;
  return h('div', { class: 'still-to-do' }, h('p', {}, left.length > 1 ? `${left.length} steps aren’t finished yet. Go back to:` : 'One step isn’t finished yet. Go back to:'), left.map(([x, i]) => h('button', { type: 'button', 'data-do': `unfinished-${i + 1}`, onclick: () => go(i) }, `${i + 1}. ${x.title}`)));
}
// A finished page drawn small, on another topic, and larger when it's pressed. It's to look at, not to copy
function example(s) {
  const site = newProject(); site.pages[0].html = s.example;
  return h('figure', { class: 'example' }, h('button', { type: 'button', 'data-do': 'example', 'aria-label': 'An example. See it larger', onclick: () => {
    const win = h('dialog', { class: 'window example-window', 'aria-label': 'An example', onclick: (e) => { if (e.target === win) win.close(); }, onclose: () => win.remove() }), pic = pagePicture(site, site.pages[0]).firstChild; pic.removeAttribute('tabindex'); pic.title = 'An example page';
    win.append(h('div', { class: 'window-in' }, h('header', {}, h('h2', {}, 'An example'), h('button', { type: 'button', onclick: () => win.close() }, 'Close')), pic)); document.body.append(win); win.showModal();
  } }, pagePicture(site, site.pages[0])), h('figcaption', {}, 'An example. Press to see it larger.'));
}
// Code to use, more than a line of it, gets a Copy button. Not an outline, nor code that shows where to look
function withCopy(words) {
  for (const pre of words.querySelectorAll('pre')) {
    const code = pre.textContent; if (!/\n/.test(code) || !/<[a-z]/i.test(code) || pre.querySelector('mark')) continue;
    const b = h('button', { type: 'button', class: 'copy-code', 'data-do': 'copy-code', onclick: async () => {
      try { await navigator.clipboard.writeText(code); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(pre); b.textContent = 'Now press Ctrl + C'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 3000);
    } }, 'Copy'); pre.before(b);
  }
  return words;
}
// They've no site from the lesson before, so this is somebody else's. Said on every step, as the steps say "your page"
const notTheirs = () => h('p', { class: 'bring' }, `This is ${lesson.whose ? `${lesson.whose}’s site` : 'an example site'}. `, at ? 'Practise on it, or press ' : 'Yours isn’t in this browser. Press ', buttonLook('File'), ', then ', buttonLook('Open'), at ? ' to use your own.' : ', and choose the file you saved, or practise on this one.');
// The rows of the plan this step builds from, and all of it to open
function fromPlan(s) {
  if (!s.fromPlan.length) return null;
  const row = (r, all) => [h('dt', {}, r.ask), h('dd', {}, r.answer, all && h('span', {}, r.goes))];
  return h('div', { class: 'my-plan' }, h('b', {}, 'From the plan'), h('dl', {}, s.fromPlan.flatMap((n) => row(lesson.plan[n - 1]))),
    s.fromPlan.length < lesson.plan.length && h('details', { open: planOpen, ontoggle: (e) => { planOpen = e.target.open; } }, h('summary', {}, 'See the whole plan'), h('dl', {}, lesson.plan.flatMap((r) => row(r, true)))));
}
function startAgain() {
  const b = h('button', { type: 'button', class: 'quiet', 'data-do': 'lesson-again', onclick: () => {
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Sure? Your work goes into Recent. Press again'; return; }
    done.clear(); gone.clear(); hints.clear(); seen = {}; parts = []; left = ''; ask = false; picked = -1; wrong = ''; at = 0; again().then(() => { siteKey = state.key; standIn = stoodIn(lesson); keep(); redraw(); }); keep(); draw(); card.querySelector('h2').focus({ preventScroll: true });
  } }, 'Start the lesson again');
  return b;
}
const leave = () => h('a', { class: 'leave', href: location.pathname, title: 'Your work on the lesson stays in this browser' }, 'Leave the lesson');
