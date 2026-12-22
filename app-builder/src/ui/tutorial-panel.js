// The guided tutorial beside the editor: a step card (bottom right, or a strip along the bottom on small screens)
// and an amber ring on the control to use next. The steps come from a lesson (edu/tutorial.js); this only shows them.
//
// Back and Next always work, and ticks are worked out from the whole project each time it changes, so a student who
// races ahead finds later steps already ticked, and undoing something un-ticks it.
// The ring follows the lesson clip's clicks in order; clicking (or typing into) the control it points at moves it on.
// While a step is being built and the ring points at something, that is the only thing that works (Matthew, 2 Dec
// 2026: highlights plus an unordered checklist was fiddly; "the only thing you can do is correct"). The rest of the
// screen is dimmed and ignores clicks and keys; a box only takes Enter or Tab once it says exactly what the lesson
// types, and the bubble offers to copy that. The card always works, and hiding it (✕) lifts the lock, so nobody is
// ever stuck. When the clip has shown its part and the step's text asks for more, there is no ring and no lock: the
// card gives one thing to do at a time ("Your turn"). A long step is shown a part at a time, split at the clip's
// captions. (A later, more independent level might keep the instructions and offer the highlight only on request.)
// If that control isn't on screen it points at the tab it lives on, or at the control that opens it.
// Once a step is built, it points at what to try in the running app (a "Try it" tick, from the clip's expect: lines)
// and then at the live value of any variable the step names, so students watch it change.
import { h } from './dom.js';
import { ticks, mentionedVariables, clipUrls, pictureUrl, hintsOf, todo, missingUsed, partsOf, partAt, introOf, nextInstruction, whatsMissing, tested, testItems, testGaps } from '../edu/tutorial.js';
import { COMPONENTS } from '../core/components.js';
import { closest } from '../../../event-core/names.js';
import { planNext, leftToAdd } from '../edu/plan-moves.js';

const OBJECTISH = /add-object|kind:|object-menu|menu:rename/; // clip moves that add or rename objects (a rename box only after menu:rename: functions are renamed in it too)
const VARISH = /new-variable-/; // clip moves that make a variable
// What the lesson typed into a box in a dialog (a value or a condition), compared without spaces, as the checks do
const flat = (x) => String(x ?? '').replace(/\s+/g, '');
const TYPED_IN_DIALOG = (t) => t.action === 'type' && /dialog/.test(t.selector) && String(t.text ?? '').trim() !== '';
// a table field's name typed by the clip (title, artist): a typo there breaks later moves that name the field
const FIELD_NAME = (t) => t.action === 'type' && /Field name/.test(t.selector) && /^[A-Za-z_]\w*$/.test(String(t.text ?? '').trim());
// clicks that add something each time (a row, a field, an action, an event, an object)
const ADDS = /add|new-table|new-list|new-variable|duplicate/i;
// the tab the clip is on at target i: its last tab click before i, else Design (lesson steps start there)
const clipTab = (t, i) => { for (let k = Math.min(i, t.length) - 1; k >= 0; k--) { const m = t[k].selector.match(/\[data-ab='tab:(design|events|map)'\]/); if (m) return m[1]; } return 'design'; };
const APP = (sel) => `.view-events .preview-col ${sel}, .view-run ${sel}`; // the running app: preview or Run tab

export function startTutorial({ tutorial, id, lessonUrl, getSheet, getTab, getProject, getNav = () => null, setNav = () => {}, onTutorials = null, onShare = null, onCheckIn = null, onRestore = null, onRestartStep = null, onPlay, onStepDone = () => {}, getSolution = null, store }) {
  const KEY = 'appbuilder.tutorial.' + id + '.step';
  const TRIED = 'appbuilder.tutorial.' + id + '.tried';
  let done = ticks(tutorial, getSheet(), getProject());
  // what has been tried in the running app ("<step>:<n>") or opened ("<step>:play"); kept, since the app's output moves on
  let tried; try { tried = new Set(JSON.parse(store((ls) => ls.getItem(TRIED)) || '[]')); } catch { tried = new Set(); }
  const mark = (k) => { tried.add(k); store((ls) => ls.setItem(TRIED, JSON.stringify([...tried]))); };
  const built = (i) => done[i] !== false; // ticked, or nothing to tick
  const triedAll = (i) => tutorial.steps[i].tries.every((_, n) => tried.has(`${i}:${n}`));
  const complete = (i) => { const s = tutorial.steps[i]; return s.play ? tried.has(`${i}:play`) : (s.check || s.tries.length) ? built(i) && triedAll(i) : false; };
  const saved = Number(store((ls) => ls.getItem(KEY)));
  let at = Number.isInteger(saved) && saved >= 0 && saved < tutorial.steps.length && store((ls) => ls.getItem(KEY)) !== null ? saved
    : Math.max(0, tutorial.steps.findIndex((_, i) => !complete(i)));
  let ptr = 0;            // which of this step's pointers is next
  // Undo and the pointer (29 Nov 2026, found by the lesson audit's --slips): where the pointer was after each change
  // to the app in this step, so Undo goes back to just after the change before (the clicks that made the undone change,
  // such as adding an action and typing its value, are led again) and Redo forward. Without it, Undo left the pointer
  // past moves that no longer had any effect, and the ring sent the student to check a value that wasn't there.
  let marks = [], redos = [], markAt = 0;
  let fixing = false, movedAt = 0;
  const unmark = () => { marks = []; redos = []; markAt = 0; };
  let open = true, small = innerWidth < 700, left = false, finished = false; // phones start with just the title
  let cheer = -1; // the step that has just been completed: a green "Step done" banner until the student moves on
  // the lock (see the top): what the ring points at now ({ el, caption, want?, also? }), and whether it's locked
  let cur = null, locked = false;
  let shown = { part: -1, own: false, locked: false, fix: '' }; // what the card was last drawn for (place() redraws when it changes)
  let wrongTry = false, copied = false; // Enter or Tab in a box that isn't right yet; the copy button was used
  let typedIn = null; // the box the student has typed into (input events), for "Not quite" and Copy
  let showing = false; // guide: open — the student asked to see the highlight (Show me), never locked
  let focus = null; // guide: open — the one checklist item Show me leads (its label); null: none
  const hintsUsed = new Map(); // how many hints each step has shown
  // Guided on/off (8 Dec 2026, Matthew): off, every step is like guide: open (no highlight unless asked, no lock); the
  // checklist, hints and Check my work stay. Kept per browser.
  const GKEY = 'appbuilder.tutorial.guided';
  let guidedOn = store((ls) => ls.getItem(GKEY)) !== 'off';
  // Guide me through this step (issue log 18, 21 Dec 2026): an open step stays independent until the student asks;
  // then it's led like a guided step, with moves worked out from the step's solution app (edu/plan-moves.js) in place
  // of a video's. guideHere: the step being led; theirs: the step's own moves, put back when the guiding stops.
  let guideHere = null, theirs = null;
  // The loop guard: if the student does what the ring asks at the same place three times with the step no further on
  // (adding a Button, then being asked to add a Button again), Guide me can't lead this part. It stops, unlocks, and
  // says so, rather than holding the student there. handedBack: that note, until the step changes.
  let loopCount = new Map(), loopProgress = -1, loopLeft = 0, handedBack = false, lostSince = 0;
  // a step's checklist: its text rules, or on a step with behaviour tests (issue log 26) the tests by name
  const itemsOf = (s) => (tested(s) ? testItems(s, getSheet(), getProject()) : todo(s.check?.rules, getSheet()));
  const okCount = () => itemsOf(tutorial.steps[at]).filter((i) => i.ok).length;
  const solutions = new Map(); // step key -> the step's solution app (null: none), loaded once
  const openStep = (s) => (guideHere != null && tutorial.steps[guideHere] === s ? false : s.guide === 'open' || !guidedOn);
  let hintOpen = false, checking = false; // the Hint panel is open; Check my work was pressed (this step)

  const ring = h('div', { class: 'tut-ring', 'aria-hidden': 'true' });
  const bubble = h('div', { class: 'tut-bubble', 'aria-hidden': 'true' });
  const card = h('aside', { class: 'tut', 'data-ab': 'tutorial', 'aria-label': 'Tutorial' });
  card.addEventListener('click', (e) => { if (small && !e.target.closest('button, a, input, select')) { small = false; draw(); } }); // the small bar opens again when you click it
  // ✕ keeps a copy of the app; reopening after changes offers it back (8 Dec 2026, Matthew: in case students get the app
  // into a state that's hard to fix). The step's own start is also there: Stuck? › Start this step again.
  let hiddenAt = null, changed = null;
  const hide = () => { open = false; try { hiddenAt = JSON.stringify(getProject()); } catch { hiddenAt = null; } draw(); };
  const reopen = h('button', { class: 'btn tut-reopen', 'data-ab': 'tutorial-open', onclick: () => {
    open = true;
    let now = null; try { now = JSON.stringify(getProject()); } catch { /* compare nothing */ }
    changed = hiddenAt && now !== hiddenAt && onRestore && !finished ? hiddenAt : null;
    hiddenAt = null; draw();
  } });
  document.body.append(card, reopen);

  const go = (i) => { stopGuide(false); handedBack = false; at = Math.max(0, Math.min(tutorial.steps.length - 1, i)); ptr = 0; unmark(); cur = null; locked = false; showing = false; focus = null; hintOpen = false; checking = false; madeEvent = null; clearedFor = new Set(); card.dataset.next = tutorial.steps[at].targets[0]?.selector || ''; finished = false; cheer = -1; wasAt = at; wasComplete = complete(at); store((ls) => ls.setItem(KEY, String(at))); draw(); };

  // Check in (2.7.10): opens My progress in a new tab with this tutorial and the steps done so far filled in
  const checkInBtn = (ab) => h('button', { class: 'btn', type: 'button', 'data-ab': ab,
    title: 'Write how it\u2019s going and what you\u2019ll try next, in My progress (opens a new tab). It stays private unless you show your teacher.',
    onclick: () => onCheckIn(tutorial.steps.filter((st, i) => complete(i)).map((st) => st.title)) }, 'Check in \u2197');
  // The end card (8 Dec 2026, Matthew: Finish did nothing): what they can do now (the lesson's goals), a quick check
  // from the lesson's own questions (feedback only, nothing marked or saved), then where to go next.
  const picked = new Map();
  function endCard() {
    const all = tutorial.steps.every((st, i) => st.play || complete(i) || !(st.check || st.tries.length));
    const out = [h('p', { class: 'tut-end-lead' }, all ? '\u2713 That\u2019s the whole tutorial done.' : 'That\u2019s the last step. Steps without a tick are still waiting for you.')];
    if (tutorial.goals?.length) out.push(h('h3', { class: 'tut-end-h' }, 'Now you can'), h('ul', { class: 'tut-goals' }, tutorial.goals.map((g) => h('li', {}, g))));
    const qs = (tutorial.quiz || []).slice(0, 3);
    if (qs.length) {
      out.push(h('h3', { class: 'tut-end-h' }, 'Quick check'));
      qs.forEach((q, n) => {
        const got = picked.get(n);
        const right = got === q.answer;
        out.push(h('div', { class: 'tut-quiz', 'data-ab': 'tutorial-quiz:' + (n + 1) },
          h('p', { class: 'tut-q' }, q.q),
          h('div', { class: 'tut-opts' }, q.options.map((o, i) => h('button', {
            class: 'tut-opt' + (got === i ? (right ? ' right' : ' wrong') : ''), type: 'button', 'data-ab': `tutorial-quiz:${n + 1}:${i + 1}`,
            disabled: right, onclick: () => { picked.set(n, i); draw(); },
          }, o))),
          got == null ? null : h('p', { class: 'tut-fb' + (right ? ' right' : ''), role: 'status' },
            right ? '\u2713 ' + (q.explain || 'That\u2019s it.') : (q.feedback[got] || 'Not quite.') + ' Try another.')));
      });
    }
    out.push(h('h3', { class: 'tut-end-h' }, 'What next?'), h('div', { class: 'tut-next' },
      onTutorials ? h('button', { class: 'btn primary', type: 'button', 'data-ab': 'tutorial-end-more', onclick: () => onTutorials() }, 'Another tutorial') : null,
      onShare ? h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-end-share', onclick: () => onShare() }, 'Share with your teacher') : null,
      onCheckIn ? checkInBtn('tutorial-end-checkin') : null,
      h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-end-keep', onclick: () => { open = false; hiddenAt = null; draw(); } }, 'Keep building')));
    return h('div', { class: 'tut-body tut-end' }, out);
  }

  function draw() {
    card.hidden = !open; reopen.hidden = open;
    card.classList.toggle('small', small); card.classList.toggle('left', left); card.classList.toggle('cheer', cheer === at);
    reopen.classList.toggle('cheer', cheer === at);
    reopen.textContent = cheer === at ? '\u2713 Step done: show the tutorial' : '\u{1F4D6} Tutorial';
    if (!open) { place(); return; }
    const s = tutorial.steps[at];
    const last = at === tutorial.steps.length - 1;
    const ok = complete(at);
    const dots = h('div', { class: 'tut-dots' }, tutorial.steps.map((st, i) => h('button', {
      class: 'tut-dot' + (i === at ? ' on' : '') + (complete(i) ? ' done' : ''), 'data-ab': 'tutorial-step:' + (i + 1),
      title: `Step ${i + 1}: ${st.title}${complete(i) ? ' (done)' : ''}`, 'aria-label': `Step ${i + 1}: ${st.title}${complete(i) ? ', done' : ''}`, onclick: () => go(i),
    })));
    const head = h('div', { class: 'tut-head' },
      h('span', { class: 'tut-count' }, `Step ${at + 1} of ${tutorial.steps.length}`),
      h('span', { class: 'tut-name' }, tutorial.title),
      h('span', { class: 'spacer' }),
      // Hint, always in sight (8 Dec 2026, Matthew: Stuck? was easy to miss; like MakeCode Arcade's hint button)
      s.check && !finished ? h('button', { class: 'btn tut-hint-btn' + (hintOpen ? ' on' : ''), type: 'button', 'data-ab': 'tutorial-hint-open', 'aria-expanded': String(hintOpen), title: 'Hints, a picture of the finished step and its video',
        onclick: () => { hintOpen = !hintOpen; if (hintOpen) small = false; draw(); } }, '\u{1F4A1} Hint') : null,
      h('button', { class: 'tut-guided' + (guidedOn ? ' on' : ''), type: 'button', 'data-ab': 'tutorial-guided', 'aria-pressed': String(guidedOn),
        title: guidedOn ? 'Guided: the highlight leads each move. Click to turn it off and work from the checklist.' : 'Not guided: work from the checklist, with Show me when you want it. Click to turn guiding back on.',
        onclick: () => { guidedOn = !guidedOn; store((ls) => ls.setItem(GKEY, guidedOn ? 'on' : 'off')); focus = null; showing = false; lastEl = null; draw(); } }, guidedOn ? 'Guided: on' : 'Guided: off'),
      h('button', { class: 'icon', 'data-ab': 'tutorial-side', title: 'Move to the other side', 'aria-label': 'Move the tutorial to the other side', onclick: () => { left = !left; draw(); } }, '⇆'),
      h('button', { class: 'icon', 'data-ab': 'tutorial-shrink', title: small ? 'Show the whole step' : 'Make smaller', 'aria-label': small ? 'Show the whole step' : 'Make the tutorial smaller', 'aria-expanded': String(!small), onclick: () => { small = !small; draw(); } }, small ? '▴' : '▾'),
      h('button', { class: 'icon', 'data-ab': 'tutorial-close', title: 'Hide the tutorial', 'aria-label': 'Hide the tutorial', onclick: hide }, '✕'));
    const check = [];
    if (s.play) check.push(h('button', { class: 'btn primary tut-play', 'data-ab': 'tutorial-play', onclick: () => { mark(`${at}:play`); celebrate(); draw(); onPlay(s.play, { next: at + 1 < tutorial.steps.length ? tutorial.steps[at + 1].title : '', onNext: () => go(at + 1) }); } }, '▶ Open the finished app'));
    if (s.check) {
      if (built(at)) check.push(h('p', { class: 'tut-check ok', role: 'status' }, '✓ Done: ', s.check.text));
      if (!built(at)) {
        check.push(h('button', { class: 'btn tut-checkwork', type: 'button', 'data-ab': 'tutorial-checkwork', onclick: () => { checking = true; draw(); } }, 'Check my work'));
        if (checking && tested(s)) {
          // behaviour tests: each test that doesn't pass yet, with what happened when it ran your app
          const fails = testGaps(s, getSheet(), getProject());
          if (fails.length) check.push(h('div', { class: 'tut-gaps', role: 'status', 'data-ab': 'tutorial-checkwork-result' },
            h('p', {}, fails.length === 1 ? 'Nearly. One thing doesn\u2019t work yet:' : `Not there yet. ${fails.length} things don\u2019t work yet:`),
            h('ul', {}, fails.map((f) => h('li', {}, f.name ? h('strong', {}, f.name) : null, h('ul', { class: 'tut-ran' }, f.lines.map((l) => h('li', {}, l))))))));
        }
        const gaps = checking && !tested(s) ? whatsMissing(s.check.rules, getSheet()) : [];
        if (gaps.length) check.push(h('div', { class: 'tut-gaps', role: 'status', 'data-ab': 'tutorial-checkwork-result' },
          h('p', {}, gaps.length === 1 ? 'Nearly. One thing to fix:' : `Not there yet. ${gaps.length} things to fix:`), h('ul', {}, gaps.map((g) => h('li', {}, g)))));
      }
      const typed = built(at) ? [] : typedMissing(s);
      if (typed.length && !document.querySelector('dialog[open]')) check.push(h('div', { class: 'tut-typed', 'data-ab': 'tutorial-typed' },
        h('p', {}, 'Check what you typed. The lesson\u2019s video types:'), h('ul', {}, typed.map((x) => h('li', {}, h('code', {}, x))))));
    }
    s.tries.forEach((t, n) => { const y = tried.has(`${at}:${n}`); check.push(h('p', { class: 'tut-check' + (y ? ' ok' : ''), role: 'status' }, (y ? '✓ ' : '') + tryText(t))); });
    // trying things needs the app on show: one button runs it (the Run tab, as the Run button does) and tucks the card down to its bar
    if (getTab() !== 'run' && s.tries.some((_, n) => !tried.has(`${at}:${n}`))) check.push(h('button', { class: 'btn tut-tryit', type: 'button', 'data-ab': 'tutorial-tryit',
      title: 'Run the app and shrink this card so you can see it',
      onclick: () => { find("[data-ab='tab:run']")?.click(); small = true; draw(); } }, '\u25B6 Try it'));
    if (!check.length) check.push(h('p', { class: 'tut-check none' }, 'When you’ve done this, choose Next.'));
    const nav = h('div', { class: 'tut-nav' },
      h('button', { class: 'btn', 'data-ab': 'tutorial-back', disabled: at === 0, onclick: () => go(at - 1) }, 'Back'),
      h('span', { class: 'spacer' }),
      last ? (finished ? null : h('button', { class: 'btn' + (ok || !(s.check || s.tries.length) ? ' primary' : ''), 'data-ab': 'tutorial-finish', onclick: () => { finished = true; small = false; picked.clear(); draw(); } }, 'Finish'))
        : h('button', { class: 'btn' + (ok || !(s.check || s.tries.length || s.play) ? ' primary' : ''), 'data-ab': 'tutorial-next', onclick: () => go(at + 1) }, 'Next')); // blue when there's nothing to wait for, as Finish is
    const body = finished ? endCard()
      : s.check ? stepBody(s) : h('div', { class: 'tut-body' }, markdown(s.body));
    const banner = cheer === at && !finished ? h('div', { class: 'tut-cheer', role: 'status' },
      h('strong', {}, '\u2713 Step done!'), last ? ' That was the last step.' : [' Next: ', tutorial.steps[at + 1].title,
        h('button', { class: 'btn', 'data-ab': 'tutorial-cheer-next', onclick: () => go(at + 1) }, 'Next \u25B8')]) : null;
    // Back and Next stay at the bottom of the card, however long the step's text is
    const backHere = away() ? h('div', { class: 'tut-away', role: 'status', 'data-ab': 'tutorial-away' },
      h('p', {}, 'You\u2019re looking around. To carry on building, come back to this step.'),
      h('button', { class: 'btn primary', 'data-ab': 'tutorial-come-back', onclick: () => { setNav(home); home = null; lastEl = null; draw(); } }, '\u21A9 Back to the step')) : null;
    const whileHidden = changed ? h('div', { class: 'tut-away', role: 'status', 'data-ab': 'tutorial-changed' },
      h('p', {}, 'You changed the app while the tutorial was hidden.'),
      h('div', { class: 'tut-next' },
        h('button', { class: 'btn primary', 'data-ab': 'tutorial-put-back', onclick: async () => { const p = JSON.parse(changed); changed = null; await onRestore(p); go(at); } }, 'Put it back how it was'),
        h('button', { class: 'btn', 'data-ab': 'tutorial-keep-changes', onclick: () => { changed = null; go(at); } }, 'Keep my changes')),
      h('p', { class: 'muted' }, 'Undo can bring back either one.')) : null;
    card.replaceChildren(head, h('div', { class: 'tut-main' }, whileHidden, backHere, banner,
      hintOpen && s.check && !finished ? hintPanel(s) : null,
      s.part ? h('p', { class: 'tut-part' }, s.part) : null,
      h('h2', { class: 'tut-title' }, s.title), dots, body, finished ? null : check), nav);
    place();
  }

  // The Hint panel: the lesson's hints one at a time (then how the video does it, then the next thing to add), what the
  // step looks like when it's done (the video's last frame), the video, and Start this step again.
  function hintPanel(s) {
    const caps = hintsOf(s), next = tested(s) ? null : nextInstruction(s.check.rules, getSheet()); // tested: any route, so no one next thing
    const ladder = [...(s.hints || []),
      ...(caps.length ? ['How the lesson video does it:\n\n' + caps.map((c, i) => `${i + 1}. ${c}`).join('\n')] : []),
      ...(next ? [next.item?.fix || `Next to add: ${next.label.replace(/^Add /, '')}`] : [])];
    const used = Math.min(hintsUsed.get(at) ?? 1, ladder.length); // the first one shows straight away
    const clip = clipUrls(s, lessonUrl);
    const where = h('div', { class: 'tut-video' });
    const watch = clip && h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-video', onclick: () => {
      const v = h('video', { controls: true, autoplay: true, muted: true, playsinline: true, crossorigin: 'anonymous', poster: clip.poster, src: clip.video },
        h('track', { kind: 'captions', srclang: 'en', label: 'Transcript', src: clip.captions }));
      v.muted = true;
      v.addEventListener('error', () => where.replaceChildren(h('p', { class: 'muted' }, 'There\u2019s no video for this step yet. The lesson page may have more help.')));
      where.replaceChildren(v, h('p', { class: 'muted' }, 'Turn the sound on for the voiceover.'));
      watch.remove();
    } }, '\u25B6 Watch how it\u2019s done');
    const picSrc = clip ? clip.poster : pictureUrl(s, lessonUrl); // no video: the build's picture of the step's solution
    const pic = picSrc && h('figure', { class: 'tut-pic' }, h('img', { src: picSrc, alt: 'The app when this step is done', loading: 'lazy', onerror: (e) => e.target.closest('figure')?.remove() }),
      h('figcaption', {}, 'When this step is done, it looks like this.'));
    const again = s.start && onRestartStep ? h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-restart', title: 'Load the lesson\u2019s app as this step begins',
      onclick: async () => {
        if (again.dataset.sure !== '1') { again.dataset.sure = '1'; again.textContent = 'Sure? Your changes in this step go. Click again'; return; }
        await onRestartStep(s.start); go(at);
      } }, '\u21BA Start this step again') : null;
    const guideHref = /\/app-builder\/(index\.html)?$/.test(location.pathname) ? 'guide/' : 'https://tools.learningwaypoints.com/app-builder/guide/';
    const guideLink = h('a', { class: 'btn', href: guideHref, target: '_blank', rel: 'noopener', 'data-ab': 'tutorial-guide', title: 'Blocks, event text and app features reference (opens in a new tab)' }, 'Blocks guide \u2197');
    return h('div', { class: 'tut-hintbox', 'data-ab': 'tutorial-stuck' },
      ladder.length ? h('div', { class: 'tut-hints', 'data-ab': 'tutorial-hints' }, ladder.slice(0, used).map((x, i) => h('div', { class: 'tut-hint' }, h('strong', {}, `Hint ${i + 1}: `), markdown(x)))) : null,
      used < ladder.length ? h('button', { class: 'btn', type: 'button', 'data-ab': 'tutorial-hint', onclick: () => { hintsUsed.set(at, used + 1); draw(); } }, 'Another hint') : null,
      pic, h('div', { class: 'tut-next' }, watch, again, guideLink, onCheckIn ? checkInBtn('tutorial-hint-checkin') : null), where);
  }

  // A build step, broken down: its opening words (what this is and why), then just the part being done now (the clip's
  // caption) or, once the clip has shown its part, the next thing to do on your own. The whole text is one click away.
  // guide: open (8 Dec 2026, Matthew: open steps felt like no guidance at all). Everything the step needs as a
  // checklist that ticks in any order; Hint steps up the lesson's own hints (a nudge, then where it was taught, then
  // the answer) and then says the next thing to add; Show me leads just that one part, then lets go again.
  const canShow = (it) => it.type === 'object' || it.type === 'variable';
  // the step's solution app (null until loaded, or none), which Guide me leads towards
  const solutionOf = (s) => {
    if (!getSolution || !s?.key) return null;
    if (!solutions.has(s.key)) { solutions.set(s.key, null); Promise.resolve(getSolution(s)).then((p) => { if (p) { solutions.set(s.key, p); draw(); } }, () => {}); }
    return solutions.get(s.key);
  };
  const canGuide = (s) => planNext(solutionOf(s), getProject(), getNav() || {}).length > 0;
  // the next part to make, as moves; [] when the student's app has all the solution's events
  function replan() {
    const s = tutorial.steps[at];
    s.targets = planNext(solutionOf(s), getProject(), getNav() || {});
    ptr = 0; unmark(); card.dataset.next = s.targets[0]?.selector || '';
    return s.targets.length > 0;
  }
  function startGuide() {
    theirs = tutorial.steps[at].targets; guideHere = at; focus = null; showing = false;
    loopCount = new Map(); loopProgress = okCount(); loopLeft = leftToAdd(solutionOf(tutorial.steps[at]), getProject()); handedBack = false;
    replan(); draw();
  }
  function handBack() { stopGuide(false); handedBack = true; draw(); }
  // a move the student made at the ring while Guide me leads: count it, and hand back if it's going round in circles
  function guideMove() {
    if (guideHere !== at || !cur) return;
    // the step moved on (something ticked, or there's less left to add): start counting again. Without the second, a step
    // that needs the same action in three events (Count what's done) was taken for a loop (22 Dec 2026)
    const now = okCount(), left = leftToAdd(solutionOf(tutorial.steps[at]), getProject());
    if (now > loopProgress || left < loopLeft) { loopProgress = Math.max(now, loopProgress); loopLeft = Math.min(left, loopLeft); loopCount = new Map(); }
    const key = (cur.el.dataset?.ab || cur.el.tagName) + '|' + cur.caption;
    const n = (loopCount.get(key) || 0) + 1;
    loopCount.set(key, n);
    if (n >= 3) setTimeout(handBack, 0);
  }
  function stopGuide(redraw = true) {
    if (guideHere == null) return;
    tutorial.steps[guideHere].targets = theirs || [];
    guideHere = null; theirs = null; ptr = 0; locked = false; document.body.classList.remove('tut-locked');
    if (redraw) draw();
  }
  const itemText = (it) => (it.type === 'event' ? 'An event: ' + it.frags.join(' \u2026 ') : it.label.replace(/^a /, 'A '));
  function openCard(s) {
    const items = itemsOf(s);
    const list = h('ul', { class: 'tut-list', 'data-ab': 'tutorial-list' }, items.map((it) => h('li', { class: it.ok ? 'ok' : '' },
      h('span', { class: 'tut-tick', 'aria-hidden': 'true' }, it.ok ? '\u2713' : '\u25CB'), h('span', {}, itemText(it)),
      !it.ok && canShow(it) ? h('button', { class: 'tut-show', type: 'button', 'data-ab': 'tutorial-show', onclick: () => { focus = focus === it.label ? null : it.label; showing = !!focus; draw(); } },
        focus === it.label ? 'Hide the highlight' : 'Show me') : null)));
    return h('div', { class: 'tut-now own', 'data-ab': 'tutorial-now' },
      h('p', { class: 'tut-now-head' }, 'Your turn'),
      h('p', { class: 'tut-now-more' }, tested(s) ? 'Build it your way. Each ticks when your app does it.' : 'Do these in any order. Each ticks when your app has it.'),
      list,
      handedBack ? h('p', { class: 'tut-now-more', 'data-ab': 'tutorial-handed-back' }, 'I can\u2019t show you the rest of this step. The list above and \u{1F4A1} Hint have what\u2019s left.')
        : canGuide(s) ? h('button', { class: 'btn tut-guide-me', type: 'button', 'data-ab': 'tutorial-guide-me', onclick: () => startGuide() }, 'Guide me through this step') : null,
      h('p', { class: 'tut-now-more' }, clipUrls(s, lessonUrl) ? 'Stuck? \u{1F4A1} Hint at the top has hints, a picture and the video.' : 'Stuck? \u{1F4A1} Hint at the top has hints, a picture and the Blocks guide.'));
  }

  function stepBody(s) {
    const intro = introOf(s.body), parts = partsOf(s.targets), out = [];
    if (intro) out.push(markdown(intro));
    // Guide me: a way out, above the rest of the card
    if (guideHere === at && !built(at)) out.push(h('button', { class: 'mini tut-stop-guide', type: 'button', 'data-ab': 'tutorial-stop-guide', onclick: () => stopGuide() }, 'Stop guiding: I\u2019ll do the rest'));
    if (!built(at) && openStep(s) && s.check) out.push(openCard(s));
    else if (!built(at)) {
      if (shown.own) {
        const n = nextInstruction(s.check.rules, getSheet());
        if (n) out.push(h('div', { class: 'tut-now own', 'data-ab': 'tutorial-now' },
          h('p', { class: 'tut-now-head' }, 'Your turn'), h('p', { class: 'tut-now-text' }, n.label),
          h('p', { class: 'tut-now-more' }, n.left ? `${n.left} more after this. The step\u2019s text below has the details.` : 'That\u2019s the last thing for this step.'),
          s.guide === 'open' ? h('button', { class: 'tut-show', 'data-ab': 'tutorial-show', onclick: () => { showing = !showing; draw(); } }, showing ? 'Hide the highlight' : 'Show me') : null));
      } else if (shown.fix) {
        out.push(h('div', { class: 'tut-now', 'data-ab': 'tutorial-now' },
          h('p', { class: 'tut-now-head' }, 'Now'), h('p', { class: 'tut-now-text' }, shown.fix),
          shown.locked ? h('p', { class: 'tut-now-more' }, 'Only the highlighted part works while the tutorial is open.') : null));
      } else if (parts.length) {
        const k = Math.min(Math.max(0, shown.part), parts.length - 1), p = parts[k]; // shown can still be the last step's part for a moment
        out.push(h('div', { class: 'tut-now', 'data-ab': 'tutorial-now' },
          h('p', { class: 'tut-now-head' }, parts.length > 1 ? `Part ${k + 1} of ${parts.length}` : 'Now'),
          h('p', { class: 'tut-now-text' }, p.caption || 'Follow the highlight.'),
          shown.locked ? h('p', { class: 'tut-now-more' }, 'Only the highlighted part works while the tutorial is open.') : null));
      }
    }
    out.push(h('details', { class: 'tut-whole', 'data-ab': 'tutorial-whole' }, h('summary', {}, 'The whole step'), h('div', {}, markdown(s.body))));
    return h('div', { class: 'tut-body' }, out);
  }

  // ---------------- the ring ----------------
  const visible = (el) => {
    if (!el || !el.getClientRects().length || el.closest('[hidden]')) return false;
    const modal = document.querySelector('dialog[open]');
    return !modal || modal.contains(el); // behind an open dialog it can't be reached
  };
  const find = (sel) => {
    try {
      const { css, nth } = parseSel(sel); const all = pick(css).filter(visible); const el = (nth == null ? all[0] : all[nth]) || null;
      if (el) return el;
      // in the top bar's ⋯ More menu (a narrow window): point at ⋯ first (ui/top-overflow.js)
      const more = document.querySelector("[data-ab='more']");
      return more && visible(more) && pick(css).some((x) => x.closest('.top-more')) ? more : null;
    } catch { return null; }
  };
  function target() {
    card.dataset.ptr = ptr; // (for tests and the lesson audit)
    fixing = false;
    if (!open || finished) return null;
    if (guideHere === at && !built(at) && ptr >= tutorial.steps[at].targets.length && !document.querySelector('dialog[open]')) replan();
    const s = tutorial.steps[at], t = s.targets;
    if (!built(at)) {
      // Building. What the step's check still needs comes first for objects (the clip may add them in another order,
      // or rename through a menu that only shows once the object is selected); the clip leads for the rest (events
      // and variables, where its exact clicks help most); then the check again, for whatever the clip didn't show.
      const items = todo(s.check?.rules, getSheet()).filter((i) => !i.ok).filter((i) => !(openStep(s) && focus) || i.label === focus);
      // a clip move to another screen comes first: objects and events belong on that screen
      if (ptr < t.length && /\[data-ab='screen:/.test(t[ptr].selector)) {
        const el = find(t[ptr].selector); if (el) return { el, caption: t[ptr].caption || 'Open this screen.' };
        // already on that screen (its button only shows for the others): nothing to click, so move on
        const name = t[ptr].selector.match(/screen:([^']+)'/)?.[1], nav = getNav();
        const here = nav && getProject().screens?.find((x) => x.id === nav.screenId)?.name;
        if (name && here === name) ptr++;
      }
      // objects one at a time, in the check's order, each finished (added, named, its text) before the next. 3 Dec 2026,
      // Matthew: the title was added but left blank, so the guide later renamed it TotalText and added the title last,
      // at the bottom of the screen.
      let obj = null;
      for (const o of items.filter((i) => i.type === 'object')) {
        if (!o.present) { obj = o; break; }
        if (o.text !== undefined && !textDone(o)) { const g = textGuide(o, items) || (!o.name && objectGuide(o, items)); if (g) return g; break; }
      }
      // then one this step's events use that the app hasn't got (e.g. still called TextInput)
      obj = obj || missingUsed(tutorial, s, getSheet(), projectNames())[0];
      // Guide me: an object the worked-out moves use that the app hasn't got yet (the solution app has it)
      if (!obj && guideHere === at) {
        const names = projectNames(), sol = solutionOf(s);
        const want = t.slice(ptr).map((x) => x.selector.match(/group:object:(\w+)/)?.[1]).find((n) => n && !names.has(n));
        const o = want && (sol?.screens || []).flatMap((sc) => sc.objects || []).find((x) => x.name === want);
        if (o && COMPONENTS[o.kind]) obj = { type: 'object', name: o.name, kind: o.kind, present: false, label: `a ${COMPONENTS[o.kind].label} called ${o.name}` };
      }
      if (obj) { const g = objectGuide(obj, items); if (g) return g; }
      // missing variables next (a clip's expressions may use one the step's text asks for), unless one exists by that name
      const names = new Set((getProject().variables || []).map((x) => x.name));
      const v = items.find((i) => i.type === 'variable' && !names.has(i.name));
      if (v && !document.querySelector('dialog[open]')) { const el = find("[data-ab='new-variable-name']"); if (el) return { el, want: v.name, also: find("[data-ab='new-variable-value']"), alsoWant: v.value !== '' ? v.value : null, caption: `Make a variable called ${v.name}${v.value !== '' ? `, starting at ${v.value}` : ''}: type its name here${v.value !== '' ? ` and ${v.value} in the box beside it` : ''}, then press Enter.` }; }
      // Guide me: a variable or list the worked-out moves choose that the app hasn't got yet (the solution app has it)
      if (guideHere === at && !document.querySelector('dialog[open]')) {
        const have = new Set((getProject().variables || []).map((x) => x.name));
        const need = t.slice(ptr).map((x) => x.needs).find((n) => n && !have.has(n.name));
        if (need?.kind === 'variable') { const el = find("[data-ab='new-variable-name']"); if (el) return { el, want: need.name, also: find("[data-ab='new-variable-value']"), alsoWant: need.value !== '' ? need.value : null, caption: `Make a variable called ${need.name}${need.value !== '' ? `, starting at ${need.value}` : ''}: type its name here${need.value !== '' ? ` and ${need.value} in the box beside it` : ''}, then press Enter.` }; }
        if (need?.kind === 'list') { const el = find("[data-ab='new-list-name']"); if (el) return { el, want: need.name, caption: `Make a list called ${need.name}: type its name here, then press Enter.` }; }
      }
      skipMade(t); // first: a part already made is skipped whole (the box below may still hold its name)
      if (ptr < t.length && t[ptr].closes && !document.querySelector('dialog[open]')) ptr++; // closed with Esc or ✕: same thing
      // a box that already holds what the clip types (a starter that set it): nothing to do, so move on
      // (not a box the student is typing in when the clip types into the same box again next, such as the next new
      // field's name: their Enter moves on, and skipping it here too would skip that next one; seen on a slow computer)
      const sameNext = (k) => t.slice(k + 1).some((x) => x.action === 'type' && x.selector === t[k].selector);
      while (ptr < t.length && (t[ptr].action === 'type' || t[ptr].choose != null)) {
        const el = find(t[ptr].selector);
        if (t[ptr].choose != null) { if (!el || el.value !== t[ptr].choose) break; ptr++; continue; } // a dropdown already on the right choice
        if (!el || el.value === undefined || (el === document.activeElement && sameNext(ptr)) || String(el.value).trim() !== String(t[ptr].text ?? '').trim()) break; ptr++;
      }
      let renaming = false; // done another way: skip that part (and the name typed after an object's Rename)
      while (ptr < t.length && ((!obj && (OBJECTISH.test(t[ptr].selector) || (renaming && /input\.rename/.test(t[ptr].selector)))) || (!v && VARISH.test(t[ptr].selector)))) { renaming = /menu:rename/.test(t[ptr].selector); ptr++; }
      // a box the student has typed into, still open, that doesn't say what the lesson typed: back to it before moving on
      const seen = new Set(); // the same box typed twice: only what was typed last counts
      for (let k = Math.min(ptr, t.length) - 1; k >= 0 && t[k].action === 'type'; k--) {
        if (seen.has(t[k].selector)) continue;
        seen.add(t[k].selector);
        if (!TYPED_IN_DIALOG(t[k])) continue;
        const box = find(t[k].selector);
        if (box && box.value !== undefined && String(box.value).trim() !== '' && flat(box.value) !== flat(t[k].text)) return { el: box, want: String(t[k].text), caption: `Not quite: it should be exactly this. Type: ${t[k].text}` };
      }
      // a field the clip named that isn't there, but one nearly the same is (a typo, ttle for title): rename it
      const fg = fieldGuide(t);
      fixing = !!fg; // the moves of a fix aren't the clip's moves (renaming uses the same box as adding a field)
      if (fg) return fg;
      skipMade(t);
      if (ptr < t.length && madeEvent && /\.ev\.sel/.test(t[ptr].selector)) {
        const row = find(`.view-events .ev[data-id='${CSS.escape(madeEvent)}']`);
        if (row && !row.classList.contains('sel')) {
          const selector = t[ptr].selector.replace('.ev.sel ', `.ev[data-id='${CSS.escape(madeEvent)}'] > .ev-main `);
          const el = find(selector);
          if (el) return { el, caption: captionFor(t[ptr], el), want: wantFor(t[ptr], el), clip: true, direct: true };
        }
      }
      if (ptr < t.length) {
        const el = find(t[ptr].selector);
        if (el) return { el, caption: captionFor(t[ptr], el), want: wantFor(t[ptr], el), clip: true };
        // not on this tab: the tab its selector names, else the one the clip was on (a student who wandered off)
        const tab = t[ptr].selector.match(/\.view-(\w+)/)?.[1] || (getTab() !== 'run' && !document.querySelector('dialog[open]') ? clipTab(t, ptr) : null);
        if (tab && getTab() !== tab) { const te = find(`[data-ab='tab:${tab}']`); if (te) return { el: te, caption: `Open the ${tab[0].toUpperCase() + tab.slice(1)} tab.`, clip: true }; }
        // not there yet, just after the click that opens it (a box still appearing): stay on that click a moment
        if (ptr > 0 && Date.now() - movedAt < 1500) { const back = find(t[ptr - 1].selector); if (back) return { el: back, caption: captionFor(t[ptr - 1], back), want: wantFor(t[ptr - 1], back), clip: true }; }
        // gone (a menu or box closed when the student clicked elsewhere): back to the nearest earlier click that opens
        // it again, never one that adds something (each click of + Row or + Action would add another)
        for (let k = ptr - 1; k >= Math.max(0, ptr - 3); k--) {
          if (t[k].action !== 'click' || ADDS.test(t[k].selector)) break;
          const back = find(t[k].selector);
          if (back) { ptr = k; card.dataset.next = t[k].selector; return { el: back, caption: captionFor(t[k], back), want: wantFor(t[k], back), clip: true }; }
        }
      }
      // an object that's there but needs its text (the check says text "Save"): select it, then its Text box
      const setText = items.find((i) => i.type === 'object' && i.present && i.text !== undefined);
      if (setText) { const g = textGuide(setText, items) || (!setText.name && objectGuide(setText, items)); if (g) return g; } // unnamed, and none spare: add one
      // a dialog open with nothing in it to point at (the clip pressed Enter to finish it): Done, when it can be chosen
      const dlg = document.querySelector('dialog[open]');
      if (dlg) { const d = [...dlg.querySelectorAll("[data-ab='done']")].find((x) => visible(x) && !x.disabled); return d ? { el: d, caption: 'When it says what you want, choose Done.' } : null; }
      // the clip has shown its part; the rest is in the step's text: no ring (and no lock), the card says what to do
      // next ("Your turn"). Never Add event, which would add another empty event each time it's clicked.
      return null;
    }
    const next = s.tries.find((_, n) => !tried.has(`${at}:${n}`)); // built: try it in the running app
    if (next) {
      const el = next.after && find(APP(`[data-ab='widget:${next.after}']`));
      if (el) return { el, caption: `Try it: click ${next.after}.` };
      if (!find(APP('.stage'))) { const te = find("[data-ab='tab:events']"); if (te) return { el: te, caption: 'Open Events to try it in the app.' }; }
      return null;
    }
    // a step with nothing to build, try or play (Look at it nested, Share it): no Watch ring to wait on; the card's
    // Next (blue) is the way on (progress audit, 21 Dec 2026)
    if (!(s.check || s.tries.length || s.play)) return null;
    const names = (getProject().variables || []).map((v) => v.name); // then watch the variables it names
    const watch = mentionedVariables(s.body, names);
    // Once it has changed (its live value is no longer what it starts at), the bubble says so and has a Next: watching
    // is the whole job here, and nothing else moves the student on (21 Dec 2026, Matthew).
    for (const n of watch) {
      const el = find(`.side [data-now='${CSS.escape(n)}']`);
      if (!el) continue;
      // its real value, not just what the side shows (a table sorted or searched keeps its row count): Next comes only
      // once the student has seen it change (Matthew, 21 Dec 2026: the point of watching is to see something change)
      const now = el.dataset.value || String(el.textContent ?? '').trim(), key = `${at}:${n}`;
      if (!watchedFrom.has(key)) watchedFrom.set(key, now); // what it was when the ring first pointed here
      if (now !== watchedFrom.get(key)) return { el, caption: `${n} changed. Try it a few more times, then go on.`, watched: true };
      return { el, caption: `Watch ${n} here while you use the app.` };
    }
    // live values show only while the app runs (Events preview or Run)
    if (watch.length && !find(APP('.stage'))) { const te = find("[data-ab='tab:events']"); if (te) return { el: te, caption: `Open Events to run the app and watch ${watch[0]} change.` }; }
    return null;
  }
  // what this step's clip typed into dialogs, in boxes the student has already passed, that isn't anywhere in their app:
  // most likely a typo (boxes still ahead aren't listed: those are just not done yet)
  const typedMissing = (s) => { const app = flat(getSheet()); return [...new Set(s.targets.slice(0, ptr).filter(TYPED_IN_DIALOG).map((t) => String(t.text).trim()))].filter((x) => !app.includes(flat(x))); };
  const projectNames = () => new Set((getProject().screens || []).flatMap((sc) => (sc.objects || []).map((o) => o.name)));
  // Pointing at what a missing object needs: the picker tile, renaming one the student added with its default name
  // (Button1 -> SaveButton), or Add object.
  // A part of the clip that makes something by name (a variable, an object's new name, a table or a field) when the
  // project already has it: skip the part, rather than lead making it again (3 Dec 2026: App Builder refuses a second
  // Minutes, and the lock would hold the student on that box). Only at a part's start, so a part in progress goes on.
  const NAMES = /new-variable-name|input\.rename|Field name|new-table-name/;
  const watchedFrom = new Map(); // step:variable -> its live value when the Watch ring first pointed at it
  let madeEvent = null; // the event a skipped part would have made: target its own control directly
  function skipMade(t) {
    const parts = partsOf(t);
    for (let guard = 0; guard < parts.length && ptr < t.length; guard++) {
      const part = parts[partAt(parts, ptr)];
      if (ptr !== part.from) return;
      const moves = t.slice(part.from, part.to);
      const pr = getProject();
      // a part that makes an event (+ Add event, then its condition) when that event is already there: skip it, and
      // lead selecting the one that's there, so the next part adds to it (not a second, empty event)
      if (moves.some((x) => /'add-event'/.test(x.selector))) {
        const target = moves.map((x) => x.selector.match(/group:object:(\w+)/)?.[1]).find(Boolean);
        const type = moves.map((x) => x.selector.match(/'entry:(\w+)'/)?.[1]).find(Boolean);
        const evs = (pr.screens || []).flatMap((sc) => sc.events || []).concat(pr.allScreens?.events || []);
        const there = type && evs.find((e) => (e.conds || []).some((c) => c.type === type && (!target || c.target === target)));
        if (!there) return;
        madeEvent = there.id; ptr = part.to; continue;
      }
      const names = moves.filter((x) => x.action === 'type' && NAMES.test(x.selector)).map((x) => String(x.text ?? '').trim());
      if (!names.length) return;
      const have = new Set([...(pr.variables || []).flatMap((v) => [v.name, ...((v.table?.fields) || []).map((f) => f.name)]),
        ...(pr.screens || []).flatMap((sc) => (sc.objects || []).map((o) => o.name))]);
      if (!names.every((n) => have.has(n))) return;
      ptr = part.to;
    }
  }
  // An object the guide may rename or give a text to: one the student has just added (still Button1), or one under a
  // name this lesson never uses (work saved before a lesson renamed it). Never one the lesson names elsewhere
  // (3 Dec 2026, Matthew: the Reset task offered to rename SaveButton to ResetButton).
  const lessonNames = () => new Set(tutorial.steps.flatMap((st) => todo(st.check?.rules, '').filter((i) => i.type === 'object' && i.name).map((i) => i.name)));
  const fresh = (o) => new RegExp(`^${COMPONENTS[o.kind]?.base || '\\W'}\\d+$`).test(o.name) || !lessonNames().has(o.name);
  // The objects that unnamed rules before this one in the check (a title: (text) text "Practice tracker") stand for,
  // so they're never renamed into a later named one: the one already saying that rule's text, else the oldest spare.
  function heldByUnnamed(item) {
    const all = todo(tutorial.steps[at].check?.rules, getSheet()).filter((i) => i.type === 'object');
    const objs = (getProject().screens || []).flatMap((sc) => sc.objects || []);
    const named = new Set(all.filter((i) => i.name).map((i) => i.name));
    const taken = new Set();
    for (const u of all) {
      if (u === item || (u.name === item.name && u.kind === item.kind)) break;
      if (u.name || u.kind !== item.kind) continue;
      const spare = objs.filter((o) => o.kind === u.kind && !named.has(o.name) && !taken.has(o));
      const o = (u.text !== undefined && spare.find((x) => (x.instances?.[0]?.text ?? '') === u.text)) || spare[0];
      if (o) taken.add(o);
    }
    return taken;
  }
  // A named object's text already says what the check asks (its other settings may still be to do)
  const textDone = (item) => {
    if (!item.name) return false; // unnamed and not ok: no object says it yet
    const o = (getProject().screens || []).flatMap((sc) => sc.objects || []).find((x) => x.name === item.name);
    return !!o && (o.instances?.[0]?.text ?? '') === item.text;
  };
  // Guide me: an object goes on the screen the solution app has it on, so open that screen first
  function screenFor(item) {
    if (guideHere !== at || !item.name || document.querySelector('dialog[open]')) return null;
    const sc = (solutionOf(tutorial.steps[at])?.screens || []).find((x) => (x.objects || []).some((o) => o.name === item.name));
    const mine = sc && (getProject().screens || []).find((x) => x.name === sc.name);
    if (!mine || mine.id === getNav()?.screenId || (getProject().screens || []).length < 2) return null;
    const el = find(`[data-ab='screen:${CSS.escape(sc.name)}']`);
    return el ? { el, caption: `Open the ${sc.name} screen: ${item.name} goes there.` } : null;
  }
  function objectGuide(item, items) {
    if (!item.present) { const g = screenFor(item); if (g) return g; }
    const c = COMPONENTS[item.kind];
    const tile = find(`[data-ab='kind:${item.kind}']`);
    if (tile) return { el: tile, caption: `Pick ${c.label}.` };
    if (document.querySelector('dialog[open]')) return null;
    if (item.name) {
      const wanted = new Set(items.filter((i) => i.type === 'object' && i.name).map((i) => i.name));
      const named = new Set(todo(tutorial.steps[at].check?.rules, '').filter((i) => i.name).map((i) => i.name));
      // only one that's free to rename (fresh, above)
      const taken = heldByUnnamed(item);
      // nor one the finished app still has: the student is using it (22 Dec 2026: Guide me had GlassText renamed Message,
      // then back again, adding the same action each time)
      const kept = new Set((solutionOf(tutorial.steps[at])?.screens || []).flatMap((sc) => (sc.objects || []).map((o) => o.name)));
      const free = (getProject().screens || []).flatMap((sc) => (sc.objects || []).map((o) => [o, sc])).filter(([o]) => o.kind === item.kind && fresh(o) && !kept.has(o.name) && !named.has(o.name) && !wanted.has(o.name) && !taken.has(o));
      // the newest (an earlier one may be for something else, a title), preferring one on the screen that's open (its
      // row is the one the student can rename) and one with its default name (Button1: just added). 21 Dec 2026: a
      // Button on another screen, under a name the lesson never uses, was picked; its row wasn't there, so the guide
      // asked for another Button, again and again.
      const here = getNav()?.screenId, isNew = (o) => new RegExp(`^${COMPONENTS[o.kind]?.base || '\\W'}\\d+$`).test(o.name);
      const cand = (free.filter(([o, sc]) => sc.id === here && isNew(o)).pop() || free.filter(([, sc]) => sc.id === here).pop() || free.pop())?.[0];
      if (cand) {
        const input = find('.side input.rename');
        if (input) return { el: input, want: item.name, caption: `Type ${item.name}, then press Enter.` };
        const ren = find("[data-ab='menu:rename']");
        if (ren) return { el: ren, caption: 'Choose Rename.' };
        const menu = find(`.side .obj.on [data-ab='object-menu']`);
        if (menu && menu.closest('.obj')?.querySelector(`[data-ab='object:${CSS.escape(cand.name)}']`)) return { el: menu, caption: `Click \u22EF to rename ${cand.name} to ${item.name}.` };
        const row = find(`.side [data-ab='object:${CSS.escape(cand.name)}']`);
        if (row) return { el: row, caption: `Select ${cand.name} so you can rename it ${item.name}.` };
      }
    }
    const add = find("[data-ab='add-object']");
    if (add) return { el: add, caption: `Add ${item.label.replace(/ called (\w+)$/, ', then name it $1')}.` };
    return null;
  }

  // A field name typed with a slip: the clip's later moves (cells, links) can't find it. Lead the rename back.
  function fieldGuide(t) {
    if (document.querySelector('dialog[open]')) return null;
    const tables = (getProject().variables || []).filter((v) => v.table);
    const have = new Set(tables.flatMap((v) => (v.table.fields || []).map((f) => f.name)));
    const want = [...new Set(t.slice(0, ptr).filter(FIELD_NAME).map((x) => String(x.text).trim()))].find((n) => !have.has(n));
    if (!want) return null;
    for (const tb of tables) {
      const c = closest(want, (tb.table.fields || []).map((f) => f.name));
      if (!c) continue;
      const box = find("input[aria-label='Field name']");
      if (box && String(box.value).trim() === c) return { el: box, want, caption: `Rename it ${want}, as the lesson does. Type: ${want}` };
      const ren = find("[data-ab='menu:rename']");
      if (ren) return { el: ren, caption: `Rename ${c} to ${want}.` };
      const m = find(`[data-ab='field-menu:${CSS.escape(tb.name)}.${CSS.escape(c)}']`);
      if (m) return { el: m, caption: `${c} should be ${want}, as the lesson types it: click \u22EF to rename it.` };
    }
    return null;
  }

  // Setting an object's text: the object (by name; unnamed, the newest of that kind no rule names), selected, then
  // the Text box in Properties.
  function textGuide(item) {
    const named = new Set(todo(tutorial.steps[at].check?.rules, '').filter((i) => i.name).map((i) => i.name));
    const objs = (getProject().screens || []).flatMap((sc) => sc.objects || []).filter((o) => o.kind === item.kind);
    // unnamed in the check: only one that's free (fresh, above), never one the lesson names for something else
    const o = item.name ? objs.find((x) => x.name === item.name) : objs.filter((x) => fresh(x) && !named.has(x.name)).pop();
    if (!o) return null;
    const row = find(`.side [data-ab='object:${CSS.escape(o.name)}']`);
    const selected = row?.getAttribute('aria-current') === 'true';
    const box = selected && find("[data-ab='prop:text']");
    if (box) return { el: box, want: item.text, caption: `${o.name}'s text. Type: ${item.text}` };
    if (row && !selected) return { el: row, caption: `Select ${o.name} to set its text.` };
    if (getTab() !== 'design') { const te = find("[data-ab='tab:design']"); if (te) return { el: te, caption: 'Open the Design tab.' }; }
    return null;
  }

  // Has the running app shown what a try asks for? Its text, or (for an object) anything but how it was designed,
  // since students type their own numbers rather than the clip's.
  function checkTries() {
    let changed = false;
    tutorial.steps[at].tries.forEach((t, n) => {
      if (tried.has(`${at}:${n}`)) return;
      const els = [...document.querySelectorAll(APP(t.widget ? `[data-ab='widget:${t.widget}']` : '.stage'))].filter(visible);
      const designed = t.widget ? designText(t.widget) : null;
      if (els.some((el) => { const x = el.textContent || ''; return (t.contains && x.includes(t.contains)) || (designed !== null && x.trim() !== designed.trim()); })) { mark(`${at}:${n}`); changed = true; }
    });
    if (changed) { celebrate(); draw(); }
  }
  // what the card shows that changes with the project: the ticks and this step's still-to-do list
  const sig = () => at + ':' + done.join() + '|' + itemsOf(tutorial.steps[at]).map((i) => +i.ok).join('') + '|' + missingUsed(tutorial, tutorial.steps[at], getSheet(), projectNames()).map((i) => i.name).join();
  let lastSig = '';
  // a step that has just become complete gets the banner; a hidden card's Tutorial button turns green
  let wasComplete = complete(at), wasAt = at;
  function celebrate() {
    const now = complete(at);
    if (wasAt === at && !wasComplete && now) { cheer = at; onStepDone(at); } // (auto-save saves straight away)
    if (!now && cheer === at) cheer = -1;
    wasComplete = now; wasAt = at;
  }
  const designText = (name) => { for (const sc of getProject().screens || []) for (const o of sc.objects || []) if (o.name === name) return String(o.instances?.[0]?.text ?? ''); return null; };
  let lastEl = null;
  function place() {
    const s = tutorial.steps[at];
    // Guide me: let go once the step (or the one event Show me was leading) is done
    if (guideHere === at && built(at)) { stopGuide(); return; }
    // Guide me with nothing it can point at for 3 seconds (not a box opening): it can't lead the rest, so hand back
    if (guideHere === at && open && !cur && !document.querySelector('dialog[open]')) { if (Date.now() - (lostSince ||= Date.now()) > 3000) { lostSince = 0; handBack(); return; } } else lostSince = 0;
    const isOpen = openStep(s);
    const building = open && !finished && !!s.check && !built(at);
    // guide: open — the part Show me was leading is done: let go again
    const listNow = isOpen && building ? itemsOf(s) : [];
    if (focus && !listNow.some((i) => i.label === focus && !i.ok)) { focus = null; showing = false; }
    // looked around (another tab, screen or sheet) while locked: the ring goes on the card's ↩ Back to the step
    const isAway = building && !isOpen && away();
    const backBtn = isAway && card.querySelector("[data-ab='tutorial-come-back']");
    const t = isAway ? (backBtn ? { el: backBtn, caption: 'Come back here to carry on building.' } : null)
      : isOpen && !showing ? null : target(); // guide: open shows the ring only when asked
    // Guide me pointing at something that can't be used (Done greyed out: the value uses a function the app hasn't
    // got, which Guide me doesn't make): hand back rather than hold the student on it
    if (guideHere === at && t?.el?.disabled) { handBack(); return; }
    // locked: building, and the ring points at a control (not something on the card); never on an open step
    locked = !!(building && t && (isAway || (!card.contains(t.el) && (!isOpen || focus)))); // Show me on an open step: locked for that part
    document.body.classList.toggle('tut-locked', locked);
    ring.classList.toggle('lock', locked);
    if (!t || t.el !== cur?.el || t.want !== cur?.want) { wrongTry = false; copied = false; if (typedIn !== t?.el) typedIn = null; }
    cur = t;
    // the card follows: which part of the step, or the student's turn (no ring left while building)
    // fix: the ring is on something the check still needs (an object, a text, a slip), not a move of the clip's part
    const fix = building && !isOpen && t && !t.clip && !card.contains(t.el) ? t.caption : '';
    const now = { part: partAt(partsOf(s.targets), ptr), own: building && (isOpen || (!t && ptr >= s.targets.length)), locked, fix, away: isAway, list: listNow.map((i) => (i.ok ? 1 : 0)).join('') + (focus || '') + (checking && building ? '|' + (tested(s) ? testGaps(s, getSheet(), getProject()).map((g) => g.name + g.lines.join()).join('|') : whatsMissing(s.check.rules, getSheet()).join('|')) : '') }; // an open step stays on Your turn, Show me or not
    if (now.part !== shown.part || now.own !== shown.own || now.locked !== shown.locked || now.fix !== shown.fix || now.away !== shown.away || now.list !== shown.list || (isAway && !backBtn)) { shown = now; draw(); return; }
    if (!t) { ring.remove(); bubble.remove(); return; }
    if (t.el !== lastEl) { lastEl = t.el; t.el.scrollIntoView({ block: 'center', inline: 'nearest' }); } // off-screen in a long panel (centre: clear of sticky headings)
    const layer = t.el.closest('dialog[open]') || document.body;
    if (ring.parentNode !== layer) layer.append(ring, bubble);
    const r = t.el.getBoundingClientRect();
    Object.assign(ring.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    say(t);
    const below = r.bottom + 60 < innerHeight;
    Object.assign(bubble.style, { left: Math.max(8, Math.min(innerWidth - 268, r.left)) + 'px', top: (below ? r.bottom + 10 : Math.max(8, r.top - 54)) + 'px' });
    keepClear(t.el, r);
  }
  // Keep the card off the thing the ring points at, without ever flip-flopping: move to the other side only if that
  // side is clear of it, and only once for each thing; if both sides would cover it, shrink the card to its title line
  // (the student can open it again). Never for the card's own checklist: moving would move the ring too.
  let clearedFor = new Set(); // things already decided this step: each gets one decision, so nothing can flip-flop
  function keepClear(el, r) {
    if (!open || card.hidden || card.contains(el) || clearedFor.has(el)) return;
    const c = card.getBoundingClientRect();
    const hits = (x0, x1, y0, y1) => r.right > x0 && r.left < x1 && r.bottom > y0 && r.top < y1;
    if (!hits(c.left, c.right, c.top, c.bottom)) return;
    clearedFor.add(el);
    const w = c.width, other = left ? [innerWidth - 16 - w, innerWidth - 16] : [16, 16 + w];
    if (innerWidth > 700 && !hits(other[0], other[1], c.top, c.bottom)) { left = !left; card.classList.toggle('left', left); return; }
    if (!small) { small = true; draw(); }
  }
  // What the bubble says. In a box with something typed that isn't right yet, a Copy button with exactly what the
  // lesson types (Matthew, 2 Dec 2026). Its label comes from CSS, so the bubble's text is still just the words.
  let said = '';
  const isBox = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && !/^(checkbox|radio)$/.test(el.type);
  const matches = (el, want) => String(el?.value ?? '').trim() === String(want ?? '').trim();
  function say(t) {
    const typed = isBox(t.el) && t.want != null ? String(t.el.value ?? '').trim() : '';
    // (only once the student has typed here: some boxes open with a value already in them)
    const off = t.want != null && typedIn === t.el && typed !== '' && !matches(t.el, t.want);
    const wrong = off && (wrongTry || !String(t.want).trim().startsWith(typed));
    const words = wrong && !/^Not quite/.test(t.caption) ? `Not quite: it should be exactly this. Type: ${t.want}` : t.caption || '';
    const key = words + '|' + off + '|' + copied + '|' + !!t.watched + '|' + at;
    if (key !== said) {
      said = key;
      // Put this in (8 Dec 2026, Matthew: Copy meant click the box, delete, then paste): replaces what's in the box
      // with exactly what the lesson types; the student still presses Enter or Done themselves
      const copy = off && h('button', { class: 'tut-copy', 'data-ab': 'tutorial-copy', 'aria-label': 'Put this in the box', 'data-label': 'Put this in',
        onmousedown: (e) => e.preventDefault(), // keep the box focused
        onclick: () => {
          const box = t.el; box.value = String(t.want);
          box.dispatchEvent(new Event('input', { bubbles: true }));
          box.focus?.(); try { box.setSelectionRange(box.value.length, box.value.length); } catch {}
          copied = true; typedIn = box; wrongTry = false; place();
        } });
      // watched it change: Next (or Finish on the last step) right where the student is looking
      const last = at === tutorial.steps.length - 1;
      const onward = t.watched && h('button', { class: 'tut-copy tut-onward', 'data-ab': 'tutorial-bubble-next', 'data-label': last ? 'Finish' : 'Next \u203a',
        onclick: () => (last ? card.querySelector("[data-ab='tutorial-finish']")?.click() : go(at + 1)) });
      bubble.replaceChildren(document.createTextNode(words), ...(copy ? [copy] : []), ...(onward ? [onward] : []));
    }
    bubble.hidden = !words;
  }
  // the lock: only the ringed control (and the card, and the bubble) can be used while it's on
  const mine = (n) => card.contains(n) || reopen.contains(n) || bubble.contains(n);
  // Looking around is fine while locked (7 Dec 2026, Matthew: "should be ok to navigate"): the tabs, other screens,
  // All screens, functions, This screen/All screens, selecting an object, Run and Restart, Save and ⋯. Changing
  // anything is still only the highlighted control. Where the student was is kept (home); while they're elsewhere,
  // nothing else works and the card has ↩ Back to the step, so the guide never adds things to the wrong screen.
  const NAV = "[data-ab^='tab:'], [data-ab^='screen:'], [data-ab='all-screens'], [data-ab^='function:'], [data-ab^='sheet:'], [data-ab^='object:'], [data-ab='restart'], [data-ab='save'], [data-ab='save-as'], [data-ab='save-status'], [data-ab='more']";
  const navOf = (n) => (n instanceof Element ? n.closest(NAV) : null);
  let home = null;
  const same = (a, b) => !!a && !!b && Object.keys(a).every((k) => a[k] === b[k]);
  function away() { if (home && same(getNav(), home)) home = null; return !!home; }
  const allowed = (n, type) => {
    if (!locked || !cur || !(n instanceof Node) || mine(n)) return true;
    if (navOf(n) && type !== 'dblclick' && type !== 'contextmenu') return true; // looking around (not renaming)
    if (away()) return false; // elsewhere: come back first (the card's button)
    if (!cur.el.isConnected) place(); // the editor has just redrawn it: find it again
    return !locked || !cur || cur.el.contains(n) || !!cur.also?.contains(n);
  };
  const nudge = () => { ring.classList.remove('nudge'); void ring.offsetWidth; ring.classList.add('nudge'); };
  const block = (e, show) => { e.preventDefault(); e.stopImmediatePropagation(); if (show) nudge(); };
  const selWas = new WeakMap(); // a dropdown's choice before this press, to put back a wrong choice
  // A press on the ringed control moves the ring on straight away, so its release and click land on something that is
  // no longer ringed: they always go through (else a dragged object is never let go, and a button never clicks).
  // Releases are never blocked at all: one can't do anything by itself.
  let pressed = null;
  const finishing = (n) => pressed && Date.now() - pressed.at < 2000 && (pressed.el === n || pressed.el.contains(n) || n.contains?.(pressed.el));
  for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'dragstart']) {
    document.addEventListener(type, (e) => {
      if (type !== 'pointerdown' && finishing(e.target)) return;
      if (!allowed(e.target, type)) return block(e, type === 'pointerdown');
      if (type === 'pointerdown' && locked && navOf(e.target) && !cur.el.contains(e.target) && !home) home = getNav(); // where to come back to
      if (type === 'pointerdown') pressed = { el: e.target, at: Date.now() };
      if (type === 'pointerdown' && e.target instanceof HTMLSelectElement) selWas.set(e.target, e.target.value);
    }, { capture: true, passive: false });
  }
  // after the box's own check of what was typed, which is what switches Add and Done on (this listener runs before it)
  document.addEventListener('input', (e) => { if (cur && e.target === cur.el) { typedIn = e.target; setTimeout(place, 0); } }, true);
  document.addEventListener('focusin', (e) => { if (e.target instanceof HTMLSelectElement) selWas.set(e.target, e.target.value); }, true);
  // an earlier box in this step's clip that already says exactly what the lesson typed (the ring has moved on to Done)
  const doneBox = (n) => tutorial.steps[at].targets.slice(0, ptr + 1).some((x) => x.action === 'type' && named(n, parseSel(x.selector).css) && matches(n, x.text));
  document.addEventListener('keydown', (e) => {
    if (!locked || !cur || mine(e.target)) return;
    const n = e.target, inside = allowed(n);
    if ((e.ctrlKey || e.metaKey) && (/^[zys]$/i.test(e.key) || (inside && /^[cvxa]$/i.test(e.key)))) return; // undo, redo, save; copy and paste in the box
    if (e.key === 'Enter' || e.key === 'Tab') {
      // ready: the ringed box (and the box beside it, for a new variable) says exactly what it should
      const ready = (inside && (cur.want == null || (matches(cur.el, cur.want) && (!cur.also || cur.alsoWant == null || matches(cur.also, cur.alsoWant)))))
        || (isBox(n) && doneBox(n));
      if (ready) return;
      if (isBox(n)) { wrongTry = true; typedIn = n; place(); }
      return block(e, true);
    }
    if (e.key === 'Escape') { if (cur.el.matches?.("[data-ab='cancel']")) return; return block(e, true); }
    if (!inside) block(e, true);
  }, true);
  // a dropdown set to something other than what the lesson chooses: put it back
  document.addEventListener('change', (e) => {
    const n = e.target;
    if (!locked || !cur || !(n instanceof HTMLSelectElement) || n !== cur.el || cur.want == null) return;
    if (n.selectedOptions[0]?.text.trim() === cur.want) return;
    if (selWas.has(n)) n.value = selWas.get(n);
    block(e, true);
  }, true);

  // clicking or typing into what the ring points at moves it on (capture: before the editor redraws)
  // pointerdown as well as click: the app's own objects on the stage take the press (to select or drag them), so
  // their click may never come; a dropdown moves on when it changes, since opening it is only half the move
  // Enter in a box, then the browser's change event as it loses focus, are one move: without this the second one
  // could skip the next box that has the same selector (a new field's name, typed in a box just like this one)
  let typedAt = null;
  const advance = (e, action) => {
    const t = tutorial.steps[at].targets;
    if (!(e.target instanceof Element) || fixing) return;
    // Enter, then the browser's change event as the box loses focus: one move (allowing for a slow computer)
    if (action === 'change' && typedAt && typedAt.el === e.target && Date.now() - typedAt.at < 3000) return;
    for (let k = ptr; k < t.length; k++) {
      if (t[k].action !== action && !(action === 'change' && (t[k].action === 'type' || t[k].key || t[k].arrows || t[k].choose != null))) continue;
      if (action === 'change' && t[k].choose != null && e.target.value !== t[k].choose) continue; // a dropdown: only the lesson's choice
      if (locked && t[k].action === 'type' && !matches(e.target, t[k].text)) continue; // locked: only exactly what the lesson types
      if (action === 'click' && (t[k].key || t[k].arrows || t[k].choose != null)) continue; // a dropdown: wait for the choice
      let hit = false; try { hit = (k === ptr && cur?.direct && (cur.el === e.target || cur.el.contains(e.target))) || named(e.target, parseSel(t[k].selector).css); } catch { /* not a selector */ }
      if (hit) {
        if (madeEvent && /\.ev\.sel/.test(t[k].selector)) madeEvent = null;
        if (action === 'change') typedAt = { el: e.target, at: Date.now() };
        ptr = k + 1; movedAt = Date.now(); card.dataset.next = t[ptr]?.selector || ''; setTimeout(place, 0); return;
      }
    }
  };
  let down = null; // one press and its click are one move
  document.addEventListener('pointerdown', (e) => { down = { el: e.target, at: Date.now() }; if (cur?.el?.contains(e.target) && cur.el.tagName !== 'SELECT' && !isBox(cur.el)) guideMove(); advance(e, 'click'); }, true);
  document.addEventListener('change', (e) => { if (cur?.el === e.target) guideMove(); }, true);
  document.addEventListener('click', (e) => { if (down && down.el === e.target && Date.now() - down.at < 1000) return; advance(e, 'click'); }, true);
  document.addEventListener('change', (e) => advance(e, 'change'), true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter') advance(e, 'change'); }, true);
  addEventListener('resize', place);
  document.addEventListener('scroll', place, true);
  setInterval(() => { if (open && !finished) checkTries(); place(); }, 250); // the running app, dialogs, tabs, things moving

  draw();
  return {
    // progress brought from another device (a Continue link or a saved file, carry.js) was just written to the keys
    reload() {
      try { tried = new Set(JSON.parse(store((ls) => ls.getItem(TRIED)) || '[]')); } catch { tried = new Set(); }
      const n = Number(store((ls) => ls.getItem(KEY)));
      at = Number.isInteger(n) && n >= 0 && n < tutorial.steps.length ? n : at;
      stopGuide(false);
      ptr = 0; unmark(); finished = false; open = true; cheer = -1; lastEl = null; cur = null; locked = false; shown = { part: -1, own: false, locked: false, fix: '' }; wrongTry = false; copied = false; said = ''; typedIn = null; showing = false; focus = null; madeEvent = null; clearedFor = new Set(); card.dataset.next = tutorial.steps[at].targets[0]?.selector || '';
      done = ticks(tutorial, getSheet(), getProject());
      wasAt = at; wasComplete = complete(at); lastSig = sig(); // no "Step done" banner for progress that just arrived
      draw();
    },
    // the student changed the app (app.js commit): remember where the pointer is
    committed() { marks.push(markAt); markAt = ptr; redos = []; },
    // Undo (d = -1) or Redo (+1)
    undone(d) {
      const t = tutorial.steps[at].targets;
      if (d < 0 && marks.length) { redos.push(markAt); markAt = marks.pop(); }
      else if (d > 0 && redos.length) { marks.push(markAt); markAt = redos.pop(); }
      else return;
      ptr = Math.min(markAt, t.length); finished = false; lastEl = null; clearedFor = new Set(); card.dataset.next = t[ptr]?.selector || '';
    },
    changed() {
      done = ticks(tutorial, getSheet(), getProject());
      const now = sig();
      if (now !== lastSig) { lastSig = now; celebrate(); draw(); } else place();
    },
  };
}

// "Stuck?": the clip's captions as a short how-to, and the lesson's own video of the step (if the lesson came from the
// tutorials site, which publishes clips/step-N.mp4 beside the page). Closed until the student opens it.

// Lesson clips are Playwright selectors: CSS, sometimes ending ` >> nth=N` (the Nth match, from 0).
function parseSel(sel) {
  const m = String(sel).match(/^(.*?)\s*>>\s*nth=(\d+)\s*$/);
  return m ? { css: m[1], nth: Number(m[2]) } : { css: String(sel), nth: null };
}

// Elements a clip's selector names. Lesson clips are Playwright selectors, so besides plain CSS this understands
// Playwright's `A:has-text('words') B` (an A whose text contains the words, then B inside it, or A itself).
function pick(css) {
  const m = String(css).match(/^(.*?):has-text\((['"])(.*?)\2\)\s*(.*)$/);
  if (!m) return [...document.querySelectorAll(css)];
  const [, outer, , words, inner] = m;
  const out = [];
  for (const el of document.querySelectorAll(outer || '*')) {
    if (!el.textContent.includes(words)) continue;
    if (!inner) out.push(el); else out.push(...el.querySelectorAll(inner));
  }
  return [...new Set(out)];
}
// Is el (or something it sits inside) named by a clip's selector?
function named(el, css) {
  if (!/:has-text\(/.test(css)) return !!el.closest(css);
  return pick(css).some((x) => x === el || x.contains(el));
}

// What the ring's bubble says for a clip move: its caption, plus what to type or which option to choose.
function captionFor(t, el) {
  if (t.action === 'type') return t.text ? `${t.caption} Type: ${t.text}` : `${t.caption} Leave it empty.`;
  if (t.arrows && el.tagName === 'SELECT') {
    const o = el.options[Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + t.arrows))];
    if (o && o.index !== el.selectedIndex) return `${t.caption} Choose: ${o.text.trim()}`;
  }
  if (t.key && el.tagName === 'SELECT') {
    const o = [...el.options].find((x) => x.text.trim().toUpperCase().startsWith(t.key.toUpperCase()));
    if (o) return `${t.caption} Choose: ${o.text.trim()}`;
  }
  if (t.choose != null && el.tagName === 'SELECT') {
    const o = [...el.options].find((x) => x.value === t.choose);
    if (o) return `${t.caption} Choose: ${o.text.trim()}`;
  }
  return t.caption;
}

// What a clip move wants exactly: the text it types, or the option it chooses in a dropdown (null: just a click)
function wantFor(t, el) {
  if (t.action === 'type') return String(t.text ?? '');
  if (el.tagName !== 'SELECT') return null;
  if (t.choose != null) { const c = [...el.options].find((x) => x.value === t.choose); return c && el.value !== t.choose ? c.text.trim() : null; }
  const o = t.arrows ? el.options[Math.max(0, Math.min(el.options.length - 1, el.selectedIndex + t.arrows))]
    : t.key ? [...el.options].find((x) => x.text.trim().toUpperCase().startsWith(t.key.toUpperCase())) : null;
  return o && o.index !== el.selectedIndex ? o.text.trim() : null;
}

// Copy text for the student to paste (the clipboard API, else the old way)

function tryText(t) {
  const first = t.after ? `click ${t.after} in the app, then ` : '';
  if (!t.widget) return `Try it: ${first}check the app shows \u201C${t.contains}\u201D.`;
  return `Try it: ${first}check ${t.widget} changes${t.contains ? ` (in the lesson it showed \u201C${t.contains}\u201D)` : ''}.`;
}

// The lesson's Markdown, simply: paragraphs, numbered and bulleted lists, **bold**, *italic*, `code`, links.
// Built as DOM nodes from text, never as HTML, so nothing in a lesson can run as code. Pictures are left out.
export function markdown(src) {
  const frag = document.createDocumentFragment();
  const blocks = String(src || '').split(/\n\s*\n/);
  for (const b of blocks) {
    const lines = b.split('\n');
    const kind = /^\s*\d+\.\s/.test(lines[0]) ? 'ol' : /^\s*[-*]\s/.test(lines[0]) ? 'ul' : 'p';
    if (kind === 'p') { const txt = lines.join(' ').trim(); if (txt && !/^!\[[^\]]*\]\([^)]*\)$/.test(txt)) frag.append(h('p', {}, inline(txt))); continue; }
    const list = h(kind, {});
    for (const line of lines) {
      const m = line.match(kind === 'ol' ? /^\s*\d+\.\s+(.*)$/ : /^\s*[-*]\s+(.*)$/);
      if (m) { list.append(h('li', {})); list.lastChild.dataset.src = m[1]; }
      else if (list.lastChild) list.lastChild.dataset.src += ' ' + line.trim();
    }
    for (const li of list.children) { li.append(...inline(li.dataset.src)); delete li.dataset.src; }
    frag.append(list);
  }
  return frag;
}
function inline(text) {
  const out = [];
  const re = /!\[[^\]]*\]\([^)]*\)|\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    out.push(text.slice(last, m.index));
    if (m[1]) out.push(h('strong', {}, inline(m[1])));
    else if (m[2]) out.push(h('em', {}, inline(m[2])));
    else if (m[3]) out.push(h('code', {}, m[3]));
    else if (m[4]) out.push(/^https?:\/\//.test(m[5]) ? h('a', { href: m[5], target: '_blank', rel: 'noopener' }, m[4]) : m[4]);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}
