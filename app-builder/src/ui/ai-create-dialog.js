// Create with text / AI dialog (ROADMAP §17): unlocked Level 4 only.
// Two tabs: (1) Copy an auto-generated Event Text prompt (New app or Edit this app, enforcing Core -> Extensions -> Embed),
// and (2) Paste & build (reusing paste-text.js's validator + Copy errors for AI + Embed HTML extraction).
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { DEVICES, THEMES } from '../core/project.js';
import { AI_EXTENSIONS, enabledExtensions } from '../core/extensions.js';
import { buildCreatePrompt } from '../core/ai-prompt.js';
import { IDEA_QUESTIONS, planNotes } from '../core/idea-check.js';
import { buildPlanPrompt, logicGoal, readPlan } from '../core/app-plan.js';
import { planJobs } from '../edu/plan-howto.js';
import { VERSION } from '../version.js';
import { buildPastePanel } from './paste-text.js';
import { copyText } from './event-text-view.js';

const GUIDE_HREF = /\/app-builder\/(index\.html)?$/.test(location.pathname) ? 'make-with-ai.html' : 'https://tools.learningwaypoints.com/app-builder/make-with-ai.html'; // lessons run a copy without the page
let editing = null; // the app the last prompt copied asks to change (its name and records), for a reply pasted after closing the window
const whose = (p) => (p ? `${p.appId || ''} ${p.name}` : null);

export function openAiCreateDialog({ project, mode = 'new', tab = 'prompt', onMake, notify }) {
  let activeTab = 'prompt';
  // 'logic': the open app was made from a plan, and the AI is asked for what the plan says and the app doesn't do yet
  const { jobs, next, rest } = project?.plan ? planJobs(readPlan(project.plan), project) : { jobs: [], next: '', rest: [] };
  const planLeft = !!next || rest.length > 0;
  // one job at a time, so the person can try each part before the next. '' is everything that's left
  const toDo = jobs.filter((j) => !j.done).map((j) => j.name);
  let piece = jobs.length > 1 ? next : '';
  let currentMode = project?.plan && (mode === 'logic' || (mode === 'new' && planLeft)) ? 'logic' : mode === 'edit' && project ? 'edit' : 'new';
  let closeFn = null;

  const hasCurrent = !!(project && (project.screens?.some((s) => s.objects?.length || s.events?.length) || project.variables?.length));
  const selectedExts = new Set(AI_EXTENSIONS.map((e) => e.id)); // all of them: the AI uses one only when the idea needs it

  // --- learning note banner ---
  const banner = h('div', { class: 'ai-note', role: 'note' },
    h('strong', {}, 'For adults trying out an idea for an app. '),
    'If you’re learning to build apps, ask the AI to ',
    h('em', {}, 'guide you step by step'),
    ' rather than building the app for you — or try Create › Tutorials. Use an AI tool your school allows, if your teacher says you can.');

  // --- tabs ---
  const tabPromptBtn = h('button', { class: 'dlg-tab on', type: 'button', role: 'tab', 'aria-selected': 'true', 'data-ab': 'ai-tab-prompt' }, '1. Copy prompt');
  const tabPasteBtn = h('button', { class: 'dlg-tab', type: 'button', role: 'tab', 'aria-selected': 'false', 'data-ab': 'ai-tab-paste' }, '2. Paste & build');
  const tabBar = h('div', { class: 'dlg-tabs', role: 'tablist' }, tabPromptBtn, tabPasteBtn);

  // --- prompt tab controls ---
  const modeNew = h('button', { class: 'btn' + (currentMode === 'new' ? ' primary' : ''), type: 'button', 'data-ab': 'ai-mode-new' }, 'Start a new app');
  const modeEdit = h('button', { class: 'btn' + (currentMode === 'edit' ? ' primary' : ''), type: 'button', 'data-ab': 'ai-mode-edit', disabled: !hasCurrent,
    title: hasCurrent ? 'Include the current app’s Event Text and ask the AI to change it' : 'Build or open an app first to edit it with AI' }, 'Edit this app');

  const modeLogic = h('button', { class: 'btn' + (currentMode === 'logic' ? ' primary' : ''), type: 'button', 'data-ab': 'ai-mode-logic', hidden: !project?.plan,
    title: 'Ask the AI to make everything in your plan work' }, 'Add the logic');
  const logicNote = h('p', { class: 'small', 'data-ab': 'ai-logic-note', hidden: currentMode !== 'logic' },
    'These screens came from your plan. Your AI gets both, fills in what the buttons do, and sends the app back. Use the chat you planned in, if you still have it.');
  const pieceBtns = [...toDo, ''].map((name) => h('button', { class: 'btn small', type: 'button', 'data-ab': `ai-piece:${name || 'all'}`, onclick: () => { piece = name; showPiece(); updatePreview(); } }, name || 'Everything left'));
  const showPiece = () => pieceBtns.forEach((b, i) => { const on = piece === [...toDo, ''][i]; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
  const pieceBox = h('fieldset', { class: 'ai-idea', 'data-ab': 'ai-piece', hidden: currentMode !== 'logic' || jobs.length < 2 || !toDo.length },
    h('legend', {}, 'What should it add now?'), h('div', { class: 'idea-answers' }, ...pieceBtns),
    h('p', { class: 'muted small' }, 'One part at a time is easier to follow: try each part before you add the next. Everything at once means less copying and pasting.'));
  const PLACEHOLDER = {
    new: 'e.g. Bookings for my dog-walking round: who’s next, where they live, and who still owes me.',
    edit: 'e.g. Add a Reset button, a dark theme, and a summary screen showing totals.',
    logic: 'e.g. Put the newest ones at the top.',
  };
  const ASK = { new: 'What should the app do?', edit: 'What should the app do?', logic: 'Anything else to tell it? (optional)' };

  const goalBox = h('textarea', {
    class: 'ai-goal', rows: 4, 'data-ab': 'ai-goal', 'aria-label': 'Describe your app or changes',
    placeholder: PLACEHOLDER[currentMode],
  });
  const goalAsk = h('span', {}, ASK[currentMode]);

  const devSel = h('select', { class: 'ctl', 'data-ab': 'ai-device', 'aria-label': 'Screen size' },
    Object.entries(DEVICES).map(([k, v]) => h('option', { value: k, selected: (project?.device || 'web') === k }, `${v.label} (${v.w}×${v.h})`)));
  const themeSel = h('select', { class: 'ctl', 'data-ab': 'ai-theme', 'aria-label': 'Theme' },
    Object.entries(THEMES).map(([k, v]) => h('option', { value: k, selected: (project?.theme || 'light') === k }, v.label)));

  const extChecks = AI_EXTENSIONS.map((ext) => {
    const cb = h('input', { type: 'checkbox', checked: selectedExts.has(ext.id), 'data-ab': `ai-ext:${ext.id}` });
    cb.addEventListener('change', () => { if (cb.checked) selectedExts.add(ext.id); else selectedExts.delete(ext.id); updatePreview(); });
    return h('label', { class: 'ai-check', title: ext.summary }, cb, ' ', ext.name);
  });

  const embedCb = h('input', { type: 'checkbox', checked: currentMode !== 'new' && (project?.pages?.length > 0), 'data-ab': 'ai-embed' });
  const embedRow = h('label', { class: 'ai-check ai-embed-opt' }, embedCb, ' ',
    h('span', {}, h('strong', {}, 'Allow custom HTML Embed if needed'),
      ' (Core & Extensions come first; Embed disables ', h('code', {}, '#play='), ' links — use standalone ', h('code', {}, '.html'), ' export instead).'));

  const agentTestingCb = h('input', { type: 'checkbox', checked: true, 'data-ab': 'ai-agent-testing' });
  const agentTestingRow = h('label', { class: 'ai-check' }, agentTestingCb, ' ',
    h('span', {}, h('strong', {}, 'Ask the AI to test the app'),
      ' if it can run code. One that can’t still writes the app.'));

  // Will it suit your idea? Optional, and only for a new app. Pressing an answer again takes it back
  const answers = {};
  const ideaRows = IDEA_QUESTIONS.map((q) => {
    const note = h('p', { class: 'idea-note', 'aria-live': 'polite', 'data-ab': `idea-note:${q.id}`, hidden: true });
    const btns = q.answers.map((a) => h('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', 'data-ab': `idea:${q.id}:${a.id}`, onclick: () => choose(a) }, a.say));
    function choose(a) {
      if (answers[q.id] === a.id) delete answers[q.id]; else answers[q.id] = a.id;
      show();
      if (a.device && answers[q.id]) devSel.value = a.device;
      updatePreview();
    }
    function show() {
      btns.forEach((b, i) => { const on = answers[q.id] === q.answers[i].id; b.classList.toggle('primary', on); b.setAttribute('aria-pressed', String(on)); });
      const said = q.answers.find((a) => a.id === answers[q.id])?.note;
      note.textContent = said || ''; note.hidden = !said;
    }
    // a size chosen in More options wins over the answer about what it's used on
    if (q.id === 'device') devSel.addEventListener('change', () => { const a = q.answers.find((x) => x.device === devSel.value); if (a) answers.device = a.id; else delete answers.device; show(); });
    return h('div', { class: 'idea-q', role: 'group', 'aria-label': q.ask }, h('span', { class: 'idea-ask' }, q.ask), h('div', { class: 'idea-answers' }, ...btns), note);
  });
  const ideaBox = h('fieldset', { class: 'ai-idea', 'data-ab': 'ai-idea', hidden: currentMode !== 'new' },
    h('legend', {}, 'A few quick questions (skip any you like)'), ...ideaRows);

  const previewText = h('textarea', { class: 'ai-preview', rows: 10, readonly: '', 'aria-label': 'Generated prompt preview', 'data-ab': 'ai-preview' });
  const previewDetails = h('details', { class: 'ai-preview-wrap' }, h('summary', {}, 'Preview prompt'), previewText);

  const currentPrompt = () => buildCreatePrompt({
    goal: currentMode === 'logic' ? logicGoal(project.plan, goalBox.value, { piece, later: toDo.filter((n) => n !== piece) }) : goalBox.value,
    device: devSel.value,
    theme: themeSel.value,
    extensions: [...selectedExts],
    allowEmbed: embedCb.checked,
    agentTesting: agentTestingCb.checked,
    answers,
    version: VERSION,
    currentProject: currentMode === 'new' ? null : project,
  });

  const updatePreview = () => {
    if (previewDetails.open) previewText.value = currentPrompt();
  };
  previewDetails.addEventListener('toggle', updatePreview);
  goalBox.addEventListener('input', updatePreview);
  devSel.addEventListener('change', updatePreview);
  themeSel.addEventListener('change', updatePreview);
  embedCb.addEventListener('change', updatePreview);
  agentTestingCb.addEventListener('change', updatePreview);

  const setMode = (m) => {
    currentMode = m;
    modeNew.classList.toggle('primary', m === 'new');
    modeEdit.classList.toggle('primary', m === 'edit');
    modeLogic.classList.toggle('primary', m === 'logic');
    ideaBox.hidden = m !== 'new'; logicNote.hidden = m !== 'logic'; pieceBox.hidden = m !== 'logic' || jobs.length < 2 || !toDo.length;
    goalAsk.textContent = ASK[m]; footWords();
    goalBox.placeholder = PLACEHOLDER[m];
    if (m !== 'new' && project) {
      for (const id of enabledExtensions(project)) selectedExts.add(id);
      for (const ext of AI_EXTENSIONS) {
        const cb = promptPanel.querySelector(`[data-ab="ai-ext:${ext.id}"]`);
        if (cb) cb.checked = selectedExts.has(ext.id);
      }
      if (project.pages?.length) embedCb.checked = true;
    }
    updatePreview();
  };
  modeNew.addEventListener('click', () => setMode('new'));
  modeLogic.addEventListener('click', () => setMode('logic'));
  modeEdit.addEventListener('click', () => { if (hasCurrent) setMode('edit'); });

  const promptPanel = h('div', { class: 'ai-panel' },
    h('p', { class: 'small' }, 'First time? ', h('a', { href: GUIDE_HREF, target: '_blank', rel: 'noopener', 'data-ab': 'ai-guide' }, 'See how it goes, start to finish'), '.'),
    h('div', { class: 'ai-mode-row' }, modeLogic, modeNew, modeEdit),
    logicNote, pieceBox,
    h('label', { class: 'ai-lbl' }, goalAsk, goalBox),
    ideaBox,
    h('details', { class: 'ai-preview-wrap ai-more', 'data-ab': 'ai-more' }, h('summary', {}, 'More options'),
    h('div', { class: 'ai-row' },
      h('label', { class: 'ai-lbl' }, 'Screen size', devSel),
      h('label', { class: 'ai-lbl' }, 'Theme', themeSel)),
    h('fieldset', { class: 'ai-exts' }, h('legend', {}, 'Extensions the AI can use'),
      h('p', { class: 'muted small' }, 'It uses one only if your idea needs it. Untick any you don’t want.'), h('div', { class: 'ai-ext-grid' }, ...extChecks)),
    embedRow,
    agentTestingRow,
    previewDetails,
    h('details', { class: 'ai-preview-wrap' },
      h('summary', {}, 'Using an AI with a Node.js sandbox?'),
      h('p', { class: 'muted small' }, 'Download the portable ',
        h('a', { href: 'checker.mjs', download: 'checker.mjs' }, 'checker.mjs'),
        ' so the AI can validate and simulate its Event Text with ',
        h('code', {}, 'node checker.mjs app.md --click AddBtn'),
        ' before you paste it back.')),
    h('details', { class: 'ai-preview-wrap' },
      h('summary', {}, 'Using an agent with browser JavaScript access?'),
      h('p', { class: 'muted small' }, 'Open App Builder with ', h('code', {}, 'agent=1'),
        ' in the URL (unlocked Level 4). The agent can inspect, validate, simulate and propose Event Text changes using ',
        h('code', {}, 'window.AppBuilder.agent'), '. You review edits before they are applied. ',
        h('a', { href: 'https://github.com/edu-matthew-pham/waypoints-tools/blob/main/app-builder/README.md#browser-agent-api', target: '_blank', rel: 'noopener' }, 'API reference')))));

  // --- paste tab ---
  const paste = buildPastePanel({ onMake, onDone: () => closeFn?.(), keepExtensions: enabledExtensions(project), open: project,
    piece: () => (currentMode === 'logic' ? piece : ''),
    look: () => ({ device: devSel.value, theme: themeSel.value }),
    sameApp: () => currentMode !== 'new' || (editing != null && editing === whose(project)) });
  const pastePanel = h('div', { class: 'ai-panel', hidden: true },
    h('p', { class: 'muted small' }, 'Paste the whole reply from your AI chat. If it’s a plan, App Builder draws it for you. If it’s an app, App Builder checks it. Press Read it to start. Your current app goes into Recent.'),
    paste.box, paste.out);

  // --- footer buttons (swapped per tab) ---
  const copyPromptBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'ai-copy-prompt' });
  const planBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'ai-copy-plan', title: 'Copy a short prompt that has the AI plan the screens with you first' }, 'Plan it first');
  const COPY = { new: 'Just build it', edit: 'Copy prompt', logic: 'Copy prompt' };
  // a new app has two ways to start; anything else has one
  function footWords() {
    const isNew = currentMode === 'new';
    planBtn.hidden = !isNew; planBtn.textContent = 'Plan it first';
    copyPromptBtn.textContent = COPY[currentMode]; copyPromptBtn.classList.toggle('primary', !isNew);
    copyPromptBtn.title = isNew ? 'Copy a prompt that has the AI write the whole app straight away' : '';
    startNote.hidden = !isNew;
  }
  const startNote = h('p', { class: 'muted small', 'data-ab': 'ai-start-note' }, h('strong', {}, 'Plan it first: '), 'your AI agrees the screens with you, and you see them before anything is built. ', h('strong', {}, 'Just build it: '), 'it writes the whole app straight away, which suits a small idea. Each one copies a prompt for your AI chat.');
  ideaBox.before(startNote);
  planBtn.addEventListener('click', async () => {
    const ok = await copyText(buildPlanPrompt({ goal: goalBox.value, device: devSel.value, notes: planNotes(answers), version: VERSION }));
    if (ok) editing = null;
    planBtn.textContent = ok ? 'Copied prompt!' : 'Couldn’t copy';
    if (ok) notify?.('Copied. Paste it into your AI chat and agree the plan there, then paste the plan in tab 2.');
    setTimeout(() => { planBtn.textContent = 'Plan it first'; }, 2500);
  });
  const goPasteBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'ai-go-paste' }, 'Paste reply →');
  const closeBtn = h('button', { class: 'btn', type: 'button', onclick: () => closeFn?.() }, 'Close');

  copyPromptBtn.addEventListener('click', async () => {
    const ok = await copyText(currentPrompt());
    if (ok) editing = currentMode === 'new' ? null : whose(project);
    copyPromptBtn.textContent = ok ? 'Copied prompt!' : 'Couldn’t copy';
    if (ok) notify?.('Copied AI prompt. Paste it into your AI chat, then paste the reply in tab 2.');
    setTimeout(() => { copyPromptBtn.textContent = COPY[currentMode]; }, 2500);
  });

  const footPrompt = h('div', { class: 'dlg-foot-grp' }, closeBtn, h('span', { class: 'spacer' }), goPasteBtn, copyPromptBtn, planBtn);
  const footPaste = h('div', { class: 'dlg-foot-grp', hidden: true }, ...paste.buttons);

  const setTab = (t) => {
    activeTab = t;
    tabPromptBtn.classList.toggle('on', t === 'prompt');
    tabPromptBtn.setAttribute('aria-selected', String(t === 'prompt'));
    tabPasteBtn.classList.toggle('on', t === 'paste');
    tabPasteBtn.setAttribute('aria-selected', String(t === 'paste'));
    promptPanel.hidden = t !== 'prompt';
    pastePanel.hidden = t !== 'paste';
    footPrompt.hidden = t !== 'prompt';
    footPaste.hidden = t !== 'paste';
    if (t === 'paste') paste.focus();
    else goalBox.focus();
  };
  tabPromptBtn.addEventListener('click', () => setTab('prompt'));
  tabPasteBtn.addEventListener('click', () => setTab('paste'));
  goPasteBtn.addEventListener('click', () => setTab('paste'));

  showPiece();
  const { close } = modal('Create with text / AI', [banner, tabBar, promptPanel, pastePanel], [footPrompt, footPaste]);
  closeFn = close;
  footWords();
  goalBox.focus();
  if (tab === 'paste') setTab('paste');
}
