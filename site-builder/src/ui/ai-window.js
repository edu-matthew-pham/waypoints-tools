import { messageFacts, sizeFacts } from "../core/apps.js";
// Create with text / AI: a prompt to copy into any AI chat, and a place to paste the reply. There's no AI in here. It's laid out
// like App Builder's (app-builder/src/ui/ai-create-dialog.js), so knowing one is knowing the other. What's different: it asks who
// the site is for, and draws each page small before the site is made, as text can read well and still be the wrong design.
// Ticking "Include an app" lazy-loads app-ai.js?v=<VERSION> so unticked usage and single-file index.html stay fast and unchanged.
import { h } from './dom.js';
import { pagePicture, sizePictures } from './templates.js';
import { COLOURS, STYLES } from '../core/looks.js';
import { buildPrompt, errorsForAi } from '../core/ai-prompt.js';
import { readSiteText } from '../core/site-text-read.js';
import { siteText } from '../core/site-text.js';
import { appFrameHtml, withoutTyped } from '../core/apps.js';
import { buildCombinedPrompt, combinedErrorsForAi, hasAppBlock, hasAppLine, hasSiteBlock, readCombinedReply } from '../core/site-app-ai.js';
import { buildSitePlanPrompt, checkSitePlan, finishSiteGoal, gapsForAi, missingForAi, planIn, readSitePlan, samePlanName, sitePlanGaps, starterSiteText } from '../core/site-plan.js';
import { planCheckView, planView } from './plan-view.js';
import { bytesToDataUrl } from '../../../shared/media.js';
import { keep } from '../media.js';
import { openMade, setView, state, theirs, keepCurrentInRecent } from '../state.js';
import { save } from './files.js';
import { loadAppAi, loadAppPlayer } from './app-ai-loader.js';

const APP_DEVICES = [
  ['web', 'Web (800×600)'],
  ['wide', 'Widescreen (1280×720)'],
  ['phone', 'Phone (390×700)'],
];
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const listed = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const eventsOn = (pages) => { const n = pages.reduce((sum, p) => sum + (p.events?.length || 0), 0); return n ? ` and ${count(n, 'event')}` : ''; };

let win, show;
export function openAi() { win ||= build(); show(); }

function build() {
  let site = null;
  let combined = null;
  let plan = null;
  let pGaps = [];
  let pMissing = [];
  let mode = 'new'; // 'new' | 'finish' (when the open site was made from a plan)
  let keptSite = null;
  let keptApp = null;
  let appAiRef = null;
  let readToken = 0;
  let putRight = { list: [], before: '', asWritten: false }; // small slips in the app's text that were put right, and what the box said before
  let tickedForThem = false; // Include an app, by a pasted reply that has one
  let taughtApps = false; // the prompt with App Builder's instructions was copied, so the AI chat knows how to write an app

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
  const what = h('textarea', { rows: 2, placeholder: 'e.g. A site for our street’s tool library. You can borrow tools for free.' });
  const who = h('textarea', { rows: 2, placeholder: 'e.g. Neighbours. They should see what we lend, when we’re open and how to join.' });
  const choose = (list) => h('select', {}, Object.entries(list).map(([id, l]) => h('option', { value: id }, l.label)));
  const style = choose(STYLES), colours = choose(COLOURS);
  const extra = h('textarea', { rows: 2, placeholder: 'e.g. Keep the tone friendly and add a short FAQ about broken tools.' });
  const finishNote = h('p', { class: 'hint ai-finish-note', 'data-do': 'ai-finish-note', hidden: true });
  const modeFinish = h('button', { type: 'button', 'data-do': 'ai-mode-finish', onclick: () => setMode('finish') }, 'Finish this site');
  const modeNew = h('button', { type: 'button', 'data-do': 'ai-mode-new', onclick: () => setMode('new') }, 'Start a new site');
  const modeRow = h('div', { class: 'ai-mode-row', hidden: true }, modeFinish, modeNew);
  const extraField = field('ai-extra', 'Anything else to tell it? (optional)', extra);
  extraField.hidden = true;
  const newFields = h('div', { class: 'ai-new-fields' },
    field('ai-what', 'What’s the site for?', what),
    field('ai-who', 'Who’s it for, and what should they find or do?', who),
    h('div', { class: 'ai-two' }, field('ai-style', 'Style', style), field('ai-colours', 'Colours', colours)));
  const startNote = h('p', { class: 'ai-start-note', 'data-do': 'ai-start-note' },
    h('strong', {}, 'Plan it first: '), 'your AI agrees the pages with you, and you see them before anything is built. ',
    h('strong', {}, 'Just build it: '), 'it writes the whole site straight away, which suits a small idea. Each one copies a prompt for your AI chat.');

  const includeCss = h('input', { type: 'checkbox', name: 'ai-include-css', 'data-do': 'ai-include-css' });
  const includeApp = h('input', { type: 'checkbox', name: 'ai-include-app', 'data-do': 'ai-include-app' });
  const appWhat = h('textarea', { rows: 2, placeholder: 'e.g. Search tools by name or category, and let people log a loan.' });
  const appDevice = h('select', {}, APP_DEVICES.map(([id, label]) => h('option', { value: id }, label)));
  const appOptsBody = h('div', { class: 'ai-app-opts-body', hidden: true },
    field('ai-app-device', 'Screen size', appDevice),
    h('p', { class: 'hint' }, 'The app’s theme matches your site’s colours automatically.'));
  const appOptsBtn = h('button', {
    type: 'button',
    class: 'quiet ai-opts-btn',
    'data-do': 'ai-app-options',
    'aria-expanded': 'false',
    onclick: () => {
      const open = appOptsBody.hidden;
      appOptsBody.hidden = !open;
      appOptsBtn.setAttribute('aria-expanded', String(open));
      appOptsBtn.textContent = (open ? '▾ ' : '▸ ') + 'App options';
    },
  }, '▸ App options');
  const appOpts = h('div', { class: 'ai-app-opts' }, appOptsBtn, appOptsBody);
  const appStatus = h('p', { class: 'ai-app-err', hidden: true });
  const appBox = h('div', { class: 'ai-app-box', hidden: true },
    field('ai-app-what', 'What should the app do?', appWhat),
    appOpts,
    appStatus);

  const finishGoalText = () => (mode === 'finish' && state.project?.plan
    ? finishSiteGoal({ starterText: siteText(state.project), planText: state.project.plan, extra: extra.value, includeApp: includeApp.checked })
    : '');
  const sitePrompt = () => buildPrompt({ what: what.value, who: who.value, style: style.value, colours: colours.value, includeCss: includeCss.checked, finishFrom: finishGoalText() });
  const planPrompt = () => buildSitePlanPrompt({ what: what.value, who: who.value, style: style.value, colours: colours.value, includeApp: includeApp.checked, appWhat: appWhat.value });
  async function getPrompt() {
    if (!includeApp.checked) return sitePrompt();
    const ai = await ensureAppAi();
    return buildCombinedPrompt({ what: what.value, who: who.value, style: style.value, colours: colours.value, appWhat: appWhat.value, device: appDevice.value, includeCss: includeCss.checked, finishFrom: finishGoalText() }, ai);
  }
  async function ensureAppAi() {
    if (appAiRef) return appAiRef;
    appStatus.hidden = true;
    try {
      appAiRef = await loadAppAi();
      return appAiRef;
    } catch (e) {
      appStatus.textContent = e?.message || 'Couldn’t load the app reader.';
      appStatus.hidden = false;
      throw e;
    }
  }
  function syncAppToggle() {
    appBox.hidden = !includeApp.checked;
    appStatus.hidden = true;
    if (includeApp.checked) ensureAppAi().then(() => { if (preview.open) updatePreview(); }).catch(() => {});
    else if (preview.open) whole.value = sitePrompt();
  }
  includeApp.addEventListener('change', () => { tickedForThem = false; syncAppToggle(); });

  const whole = h('textarea', { rows: 9, readonly: true, 'aria-label': 'The whole prompt' });
  async function updatePreview() {
    if (!preview.open) return;
    if (!includeApp.checked) { whole.value = sitePrompt(); return; }
    whole.value = 'Loading app prompt…';
    try { whole.value = await getPrompt(); } catch (e) { whole.value = e?.message || 'Couldn’t load the app prompt.'; }
  }
  const preview = h('details', { ontoggle: updatePreview }, h('summary', {}, 'Preview prompt'), whole);
  const nameCopyB = (words) => { clearTimeout(copyB.timer); copyB.textContent = copyB.dataset.words = words; };
  const copyB = h('button', { type: 'button', 'data-do': 'ai-copy', title: 'Copy a prompt that has the AI write the whole site straight away', onclick: async () => {
    if (!includeApp.checked) return copy(sitePrompt(), copyB, 'Copied');
    try { await copy(await getPrompt(), copyB, 'Copied'); taughtApps = true; } catch { /* error shown in appStatus */ }
  } }, 'Just build it');
  const planB = h('button', { type: 'button', class: 'main-button', 'data-do': 'ai-plan', title: 'Copy a short prompt that has the AI plan the pages with you first', onclick: () => copy(planPrompt(), planB, 'Copied') }, 'Plan it first');
  function setMode(next) {
    const hasPlan = Boolean(state.project?.plan);
    mode = next === 'finish' && hasPlan ? 'finish' : 'new';
    modeRow.hidden = !hasPlan;
    modeFinish.classList.toggle('main-button', mode === 'finish');
    modeFinish.setAttribute('aria-pressed', String(mode === 'finish'));
    modeNew.classList.toggle('main-button', mode === 'new');
    modeNew.setAttribute('aria-pressed', String(mode === 'new'));
    finishNote.hidden = mode !== 'finish';
    extraField.hidden = mode !== 'finish';
    newFields.hidden = mode === 'finish';
    startNote.hidden = mode === 'finish';
    planB.hidden = mode === 'finish';
    copyB.classList.toggle('main-button', mode === 'finish');
    nameCopyB(mode === 'finish' ? 'Copy prompt' : 'Just build it');
    copyB.title = mode === 'finish' ? 'Copy a prompt that has the AI finish this site from your starter pages and plan' : 'Copy a prompt that has the AI write the whole site straight away';
    if (mode === 'finish') {
      const planned = readSitePlan(state.project.plan);
      finishNote.textContent = `These starter pages came from your plan for “${planned.name}”. Your AI gets both the starter pages and the plan, fills in the real words, layout and any app, and sends the finished site back. Use the chat you planned in, if you still have it.`;
      if (planned.app && !includeApp.checked) {
        includeApp.checked = true;
        if (!appWhat.value.trim()) appWhat.value = [planned.app.name, planned.app.what].filter(Boolean).join(': ');
        syncAppToggle();
      }
    }
    if (preview.open) updatePreview();
  }
  const first = h('div', { role: 'tabpanel', 'aria-label': 'Copy prompt', oninput: () => { if (preview.open) updatePreview(); } },
    modeRow,
    finishNote,
    extraField,
    newFields,
    h('label', { class: 'ai-check' }, includeCss, ' ', h('span', {}, h('strong', {}, 'Include custom CSS'), ' (rules and styles for your parts)')),
    h('label', { class: 'ai-check' }, includeApp, ' ', h('span', {}, h('strong', {}, 'Include an app'), ' (one interactive App Builder app inside the site)')),
    appBox,
    startNote,
    preview,
    h('div', { class: 'ai-foot' }, h('span', { class: 'gap' }), h('button', { type: 'button', 'data-do': 'ai-next', onclick: () => tab(1) }, 'Next: Paste reply →'), copyB, planB));

  // 2. Paste & build
  const reply = h('textarea', { rows: 10, spellcheck: 'false', name: 'ai-reply', 'aria-label': 'The reply from your AI chat', placeholder: '# Site My site\n\n# Page Home\n- Hero\n  - Heading 1: Hello', oninput: () => { forget(); clear(); } });
  const found = h('div', { class: 'ai-found', role: 'status' });
  const readB = h('button', { type: 'button', 'data-do': 'ai-read', onclick: read }, 'Read it');
  const errorsB = h('button', { type: 'button', 'data-do': 'ai-errors', hidden: true, title: 'To paste back into your AI chat', onclick: () => {
    if (plan && pGaps.length) return copy(gapsForAi(pGaps), errorsB, 'Copied');
    const base = combined && appAiRef
      ? combinedErrorsForAi(combined, appAiRef, { teach: !taughtApps, goal: appWhat.value, device: appDevice.value })
      : errorsForAi(readSiteText(reply.value).errors);
    const hasBase = combined ? combined.hasErrors : readSiteText(reply.value).errors.length > 0;
    const text = hasBase ? [base.trimEnd(), ...(pMissing.length ? [missingForAi(pMissing)] : [])].join('\n\n') : (pMissing.length ? missingForAi(pMissing) : '');
    if (text) copy(text, errorsB, 'Copied');
  } }, 'Copy errors for AI');
  const nameErrorsB = (words) => { clearTimeout(errorsB.timer); errorsB.textContent = errorsB.dataset.words = words; };
  const makeB = h('button', { type: 'button', class: 'main-button', 'data-do': 'ai-make', disabled: true, onclick: make }, 'Make the site');
  const recent = h('p', { class: 'hint' });
  const second = h('div', { role: 'tabpanel', 'aria-label': 'Paste and build' }, recent, reply, found, h('div', { class: 'ai-foot' }, readB, errorsB, h('span', { class: 'gap' }), makeB));

  function resetButtons() {
    makeB.textContent = 'Make the site';
    makeB.classList.add('main-button');
    makeB.disabled = true;
    nameErrorsB('Copy errors for AI');
    errorsB.classList.remove('main-button');
    errorsB.hidden = true;
  }
  function forget() { putRight = { list: [], before: '', asWritten: false }; }
  function clear() {
    site = null;
    combined = null;
    plan = null;
    pGaps = [];
    pMissing = [];
    found.replaceChildren();
    resetButtons();
    note.hidden = false;
  }
  function resetAll() {
    keptSite = null;
    keptApp = null;
    forget();
    reply.value = '';
    clear();
  }
  const line = (kind, { line: n, pasteLine, text, message }) => h('li', { class: kind },
    n ? [h('button', { type: 'button', class: 'quiet', title: 'Go to this line', onclick: () => goTo(pasteLine || n) }, `Line ${n}`), text ? [' ', h('code', {}, text)] : '', h('br')] : '',
    message);
  function goTo(n) {
    const all = reply.value.split('\n');
    const clamped = Math.max(1, Math.min(n, all.length));
    const from = all.slice(0, clamped - 1).join('\n').length + (clamped > 1 ? 1 : 0);
    reply.focus();
    reply.setSelectionRange(from, from + all[clamped - 1].length);
    reply.scrollTop = Math.max(0, (clamped - 4) * parseFloat(getComputedStyle(reply).lineHeight));
  }

  function reviewCss(items = [], kept = false) {
    if (!items.length) return '';
    const rules = items.filter(i => !i.inline).reduce((n,i) => n + i.rules, 0);
    const inline = items.filter(i => i.inline).length;
    const sites = items.filter(i => !i.inline && i.scope === 'Whole site').reduce((n,i) => n + i.rules, 0);
    return h('details', { class: 'ai-css-review' },
      h('summary', {}, 'Review CSS · ' + [count(sites, 'site rule'), count(rules - sites, 'page rule'), count(inline, 'inline style')].join(' · ')),
      ...items.map(({scope, source, line: n}) => h('div', { class: 'ai-css-source' },
        h('p', {}, h('strong', {}, scope), ' · ', kept ? 'Line ' + n + ' (previous reply)' : h('button', { type: 'button', class: 'quiet', onclick: () => goTo(n) }, 'Line ' + n)),
        h('pre', {}, source || '(empty)'))));
  }

  function renderTryApp(appProject, slug) {
    const cleanApp = withoutTyped(appProject).project;
    const dev = cleanApp.device === 'wide' ? 'wide' : cleanApp.device === 'phone' ? 'phone' : 'web';
    const holder = h('div', { class: `ai-try-box ai-try-${dev}` }, h('p', { class: 'hint' }, 'Loading live app preview…'));
    const wrap = h('div', { class: 'ai-try-app' },
      h('p', { class: 'ai-try-label' }, 'Try the app here before making the site'),
      holder);
    const token = readToken;
    loadAppPlayer().then((playerJs) => {
      if (token !== readToken || !holder.isConnected) return;
      if (!playerJs) {
        holder.replaceChildren(h('p', { class: 'hint' }, 'Live preview needs the web version of Site Builder. Make the site, then export to try the app.'));
        return;
      }
      const jsonText = JSON.stringify(cleanApp);
      const frame = h('iframe', {
        class: 'ai-app-frame',
        title: `Try ${cleanApp.name || 'app'}`,
        sandbox: 'allow-scripts',
        srcdoc: appFrameHtml({ slug, name: cleanApp.name || 'App' }, jsonText, { inlinePlayerJs: playerJs }),
      });
      holder.replaceChildren(frame);
    });
    // A fitted app is tried at the shape it will have on the page
    const { fit } = sizeFacts(cleanApp);
    if (fit) holder.style.aspectRatio = `${fit[0]} / ${fit[1]}`; // (the box's own height limit still holds)
    return wrap;
  }

  // The app's text in the box, changed to what's going to be made
  function changeApp(from, to) {
    if (!from || !reply.value.includes(from)) return false;
    putRight.before ||= reply.value;
    reply.value = reply.value.replace(from, () => to);
    return true;
  }
  const mendedView = (ai) => h('div', { 'data-do': 'ai-mended' },
    h('p', { class: 'hint' }, ai.saysMended(putRight.list), ' ', putRight.before ? h('button', { type: 'button', class: 'quiet', 'data-do': 'ai-put-back', onclick: () => { reply.value = putRight.before; putRight = { list: [], before: '', asWritten: true }; read(); } }, `Put ${putRight.list.length === 1 ? 'it' : 'them'} back`) : ''),
    h('ul', {}, putRight.list.map((m) => line('mended', { ...m, text: '', message: [h('del', {}, h('code', {}, m.was.trim())), h('br'), m.now.trim() ? ['→ ', h('code', {}, m.now.trim()), h('br')] : '', `${m.message}.`] }))));
  // A likely change to a line that can't be read: only made if it's pressed
  const maybe = (e, app) => (e.maybe && reply.value.includes(app.text) ? [e.message, h('br'), `${e.maybe.message}${/[.?]$/.test(e.maybe.message) ? '' : '.'} `, h('button', { type: 'button', 'data-do': 'ai-maybe', onclick: () => { if (changeApp(app.text, e.maybe.text)) read(); } }, 'Change it to ', h('code', {}, e.maybe.now.trim()))] : e.message);

  async function read() {
    const token = ++readToken;
    clear();
    if (!reply.value.trim()) return found.replaceChildren(h('p', { class: 'hint' }, 'Paste the reply from your AI chat first.'));

    // A plan (# Plan) instead of a site: draw the rough sketch, list any gaps, and build real starter pages on Make
    const planned = planIn(reply.value);
    if (planned) {
      plan = readSitePlan(planned);
      pGaps = sitePlanGaps(plan);
      if (plan.pages.length) {
        const starter = readSiteText(starterSiteText(plan, { style: style.value, colours: colours.value }));
        if (starter.project && !starter.errors.length) {
          starter.project.plan = planned;
          site = starter.project;
        }
      }
      note.hidden = true;
      found.replaceChildren(planView(plan, pGaps));
      makeB.textContent = 'Make these pages';
      makeB.disabled = !site;
      makeB.classList.add('main-button');
      errorsB.hidden = !pGaps.length;
      nameErrorsB('Copy these for AI');
      errorsB.classList.remove('main-button');
      found.scrollIntoView({ block: 'nearest' });
      return;
    }

    // Notice an app, or a line that puts one on a page, and tick the box automatically. A site without either unticks it again
    const withApp = hasAppBlock(reply.value) || hasAppLine(reply.value);
    if (!includeApp.checked && withApp) {
      includeApp.checked = tickedForThem = true;
      appBox.hidden = false;
    } else if (tickedForThem && !withApp && !keptApp && hasSiteBlock(reply.value)) {
      includeApp.checked = tickedForThem = false;
      appBox.hidden = true;
    }

    // Unticked and no app: 100% identical to site-only mode
    if (!includeApp.checked) {
      const { project, errors, notes, cssReview } = readSiteText(reply.value), many = errors.length > 1;
      if (errors.length) found.replaceChildren(h('p', { class: 'ai-bad' }, `${errors.length} ${many ? 'lines' : 'line'} can’t be read yet. Fix ${many ? 'them' : 'it'} in the box, or copy the errors back to your AI chat, and press Read it again.`), h('ul', {}, errors.map((e) => line('bad', e))));
      else {
        const pages = project.pages.length; note.hidden = true;
        let checkEl = '';
        if (state.project?.plan && (mode === 'finish' || samePlanName(project.name, state.project.name))) {
          project.plan = state.project.plan;
          const check = checkSitePlan(readSitePlan(state.project.plan), project);
          pMissing = check.missing;
          checkEl = planCheckView(check);
        }
        found.replaceChildren(h('p', { class: 'ai-ok' }, `Ready: “${project.name}”, with ${pages === 1 ? '1 page' : pages + ' pages'}${eventsOn(project.pages)}. Check it looks right before you make it.`),
          h('div', { class: 'ai-pages' }, project.pages.map((p) => h('figure', {}, pagePicture(project, p), h('figcaption', {}, p.name)))), reviewCss(cssReview), notes.length ? h('ul', {}, notes.map((n) => line('note', n))) : '', checkEl);
        sizePictures(found);
      }
      site = project; makeB.disabled = !project; errorsB.hidden = !errors.length && !pMissing.length;
      if (!errors.length && pMissing.length) {
        nameErrorsB('Copy what’s missing for AI');
        errorsB.classList.add('main-button');
        makeB.textContent = 'Make it anyway';
        makeB.classList.remove('main-button');
      }
      found.scrollIntoView({ block: 'nearest' });
      return;
    }

    // Combined site + app mode
    let ai = appAiRef;
    if (!ai) {
      found.replaceChildren(h('p', { class: 'hint' }, 'Loading app reader…'));
      try { ai = await ensureAppAi(); } catch (e) {
        if (token !== readToken) return;
        found.replaceChildren(h('p', { class: 'ai-bad' }, e?.message || 'Couldn’t load the app reader.'));
        return;
      }
      if (token !== readToken) return;
    }

    const res = readCombinedReply(reply.value, { keptSite, keptApp }, putRight.asWritten ? { ...ai, readApp: (text) => ai.readApp(text, { asWritten: true }) } : ai);
    if (!res.app.kept && res.app.mended) {
      const { mended, from, text } = res.app;
      if (mended.length) {
        putRight.list = [...putRight.list.filter((m) => !mended.some((x) => x.pasteLine === m.pasteLine)), ...mended].sort((a, b) => a.pasteLine - b.pasteLine);
        changeApp(from, text);
      }
      res.app.mended = putRight.list; // for Copy errors for AI
    }
    combined = res;

    // Remember whichever half read cleanly so a single-half repair keeps the other
    if (res.site.project && !res.site.errors.length && !res.site.kept) {
      keptSite = { project: res.site.project, notes: res.site.notes, cssReview: res.site.cssReview, appRefs: res.site.appRefs, eventText: res.site.eventText };
    }
    if (res.app.project && !res.app.errors.length && !res.app.kept) {
      keptApp = res.app;
    }

    // Build "The site" section
    const siteItems = [];
    if (res.site.kept) {
      siteItems.push(h('p', { class: 'hint ai-kept' },
        `Kept your site “${res.site.project.name}” from before. `,
        h('button', { type: 'button', class: 'quiet', 'data-do': 'ai-clear-site', onclick: () => { keptSite = null; read(); } }, 'Clear')));
    }
    if (res.site.errors.length) {
      const many = res.site.errors.length > 1;
      siteItems.push(
        h('p', { class: 'ai-bad' }, `${res.site.errors.length} ${many ? 'lines' : 'line'} can’t be read yet. Fix ${many ? 'them' : 'it'} in the box, or copy the errors back to your AI chat, and press Read it again.`),
        h('ul', {}, res.site.errors.map((e) => line('bad', e))),
      );
    } else if (res.site.project) {
      const previewProject = res.linkedProject || res.site.project;
      const pages = previewProject.pages.length;
      siteItems.push(
        h('p', { class: 'ai-ok' }, `Ready: “${previewProject.name}”, with ${pages === 1 ? '1 page' : pages + ' pages'}${eventsOn(previewProject.pages)}.`),
        h('div', { class: 'ai-pages' }, previewProject.pages.map((p) => h('figure', {}, pagePicture(previewProject, p), h('figcaption', {}, p.name)))),
      );
      siteItems.push(reviewCss(res.site.cssReview, res.site.kept));
      const allSiteNotes = [...res.site.notes, ...res.linkNotes];
      if (allSiteNotes.length) siteItems.push(h('ul', {}, allSiteNotes.map((n) => line('note', n))));
    }

    // Build "The app" section
    const appItems = [];
    if (res.app.kept) {
      appItems.push(h('p', { class: 'hint ai-kept' },
        `Kept your app “${res.app.project.name}” from before. `,
        h('button', { type: 'button', class: 'quiet', 'data-do': 'ai-clear-app', onclick: () => { keptApp = null; read(); } }, 'Clear')));
    }
    if (res.app.missing) {
      const named = res.site.appRefs?.find((r) => r.slug)?.raw, ready = Boolean(res.site.project);
      appItems.push(
        h('p', { class: 'ai-bad' }, `${ready ? 'Your site is ready, but its' : 'The'} app${named ? ` “${named}”` : ''} isn’t here yet.`),
        h('p', { class: 'hint' }, 'Look back at your AI chat. The app is often in a second box, below the site. ', ready ? 'If it’s there, copy it and paste it here in place of the site. We’ll remember the site.' : 'If it’s there, copy it and paste it here under the site.'),
        h('p', { class: 'hint' }, 'If it isn’t there, press ', h('strong', {}, ready ? 'Ask AI for the app' : 'Copy errors for AI'), ', paste that into the same chat, then paste its answer here.'),
      );
    } else if (res.app.errors.length) {
      const many = res.app.errors.length > 1;
      appItems.push(
        h('p', { class: 'ai-bad' }, `${res.app.errors.length} ${many ? 'lines' : 'line'} can’t be read yet. Fix ${many ? 'them' : 'it'} in the box, or copy the errors back to your AI chat, and press Read it again.`),
        res.app.errors.some((e) => /^There's no (function|screen) called/.test(e.message))
          ? h('p', { class: 'hint' }, 'Part of the app is missing. If the reply stopped early, or was copied before it finished, copy it again first.')
          : '',
        h('ul', {}, res.app.errors.map((e) => line('bad', { ...e, message: maybe(e, res.app) }))),
      );
    } else if (res.app.project) {
      const c = res.app.counts;
      const whatApp = `“${res.app.project.name}”, with ${count(c.screens, 'screen')}, ${count(c.objects, 'object')}, ${count(c.events, 'event')}.`;
      if (res.app.problems.length) {
        const many = res.app.problems.length > 1;
        appItems.push(
          h('p', { class: 'ai-bad' }, `It reads, but ${many ? `${res.app.problems.length} things aren’t` : 'something isn’t'} right yet. Fix ${many ? 'them' : 'it'} in the box, or copy the errors back to your AI chat, and press Read it again.`),
          h('ul', {}, res.app.problems.map((p) => line('bad', { ...p, message: p.did ? `When ${p.did}: ${p.message}` : p.message }))),
        );
      } else {
        appItems.push(
          h('p', { class: 'ai-ok' }, `Ready: ${whatApp}`),
          res.app.saysTried ? h('p', { class: 'hint' }, res.app.saysTried) : '',
        );
      }
      if (res.app.uses.length) {
        appItems.push(h('p', { class: 'hint' }, `It uses ${listed(res.app.uses)}, so ${res.app.uses.length === 1 ? 'that extension is' : 'those extensions are'} turned on.`));
      }
      if (res.app.missingUploads.length) {
        appItems.push(h('p', { class: 'hint' }, `The app names uploads that aren’t in the reply: ${res.app.missingUploads.map((u) => `${u.kind} ${u.name}`).join(', ')}.`));
      }
      appItems.push(renderTryApp(res.app.project, res.appSlug || 'my-app'));
    }

    if (!res.app.kept && !res.app.missing && putRight.list.length) appItems.push(mendedView(ai));

    let checkEl = '';
    const checkTarget = res.linkedProject || res.site.project;
    if (checkTarget && !res.site.errors.length && state.project?.plan && (mode === 'finish' || samePlanName(checkTarget.name, state.project.name))) {
      if (res.linkedProject) res.linkedProject.plan = state.project.plan;
      if (res.site.project) res.site.project.plan = state.project.plan;
      if (res.siteWithoutApp) res.siteWithoutApp.plan = state.project.plan;
      const check = checkSitePlan(readSitePlan(state.project.plan), checkTarget);
      pMissing = check.missing;
      checkEl = planCheckView(check);
    }

    note.hidden = res.makeMode === 'both';
    found.replaceChildren(
      h('section', { class: 'ai-part', 'data-part': 'site' }, h('h3', {}, 'The site'), ...siteItems),
      h('section', { class: 'ai-part', 'data-part': 'app' }, h('h3', {}, 'The app'), ...appItems),
      checkEl,
    );
    sizePictures(found);

    errorsB.hidden = !res.hasErrors && !pMissing.length;
    if (res.app.missing && res.site.project) nameErrorsB('Ask AI for the app');
    else if (!res.hasErrors && pMissing.length) nameErrorsB('Copy what’s missing for AI');
    if (res.makeMode === 'both' && !pMissing.length) {
      makeB.textContent = 'Make the site';
      makeB.disabled = false;
      makeB.classList.add('main-button');
      errorsB.classList.remove('main-button');
    } else if (res.makeMode === 'anyway' || (res.makeMode === 'both' && pMissing.length)) {
      makeB.textContent = 'Make it anyway';
      makeB.disabled = false;
      makeB.classList.remove('main-button');
      errorsB.classList.add('main-button');
    } else if (res.makeMode === 'site-only') {
      makeB.textContent = 'Make the site without the app';
      makeB.disabled = false;
      makeB.classList.remove('main-button');
      errorsB.classList.add('main-button');
    } else {
      makeB.textContent = 'Make the site';
      makeB.disabled = true;
      makeB.classList.add('main-button');
      errorsB.classList.remove('main-button');
    }
    found.scrollIntoView({ block: 'nearest' });
  }

  async function confirmBehaviourReplacement() {
    if(!state.project.pages.some(p=>p.events?.length))return true;
    return new Promise(resolve=>{
      const warning=h('dialog',{class:'window share','aria-label':'Keep your events'});
      const message=h('p',{role:'status'});
      const close=value=>{warning.close();warning.remove();resolve(value);};
      warning.append(h('div',{class:'window-in'},h('h2',{},'Make a new site without these events?'),
        h('p',{},'Create with text / AI starts a new site. Your current events will not be copied. Keep the existing site in Recent or save an editable project first.'),
        message,h('div',{class:'ai-foot'},h('button',{type:'button',onclick:()=>close(false)},'Cancel'),
        h('button',{type:'button',onclick:()=>save({as:true})},'Save project'),
        h('button',{type:'button',class:'main-button',onclick:()=>{if(keepCurrentInRecent())close(true);else message.textContent='Could not keep this site in Recent. The current project is still open.';}},'Keep in Recent and make the site'))));
      warning.addEventListener('cancel',e=>{e.preventDefault();close(false);});document.body.append(warning);warning.showModal();
    });
  }
  async function make() {
    if(!await confirmBehaviourReplacement())return;
    if (combined) {
      if (combined.makeMode === 'none') return;
      let made;
      if (combined.makeMode === 'site-only') {
        made = combined.siteWithoutApp;
      } else {
        made = structuredClone(combined.linkedProject);
        const cleanApp = withoutTyped(combined.app.project).project;
        const jsonText = JSON.stringify(cleanApp);
        const bytes = new TextEncoder().encode(jsonText);
        const dataUrl = bytesToDataUrl(bytes, 'application/json');
        const stored = await keep(dataUrl);
        made.apps = [{
          slug: combined.appSlug,
          name: cleanApp.name || 'My app',
          device: cleanApp.device || 'web',
          data: stored.data,
          size: bytes.byteLength,
          ...messageFacts(cleanApp),
          ...sizeFacts(cleanApp),
        }];
      }
      box.close();
      if (state.view !== 'edit') setView('edit');
      openMade(made);
      resetAll();
      return;
    }
    const made = site;
    if (!made) return;
    box.close();
    if (state.view !== 'edit') setView('edit');
    openMade(made);
    reply.value = '';
    clear();
  }

  const tabs = ['1. Copy prompt', '2. Paste & build'].map((words, i) => h('button', { type: 'button', role: 'tab', 'data-do': `ai-tab-${i + 1}`, onclick: () => tab(i), onkeydown: (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); tab(1 - i); tabs[1 - i].focus(); } } }, words));
  function tab(at) {
    [first, second].forEach((panel, i) => { panel.hidden = i !== at; tabs[i].setAttribute('aria-selected', String(i === at)); tabs[i].tabIndex = i === at ? 0 : -1; });
    note.hidden = at === 1 && Boolean(site || plan || combined?.makeMode === 'both');
    if (at === 1) sizePictures(found);
    (at ? reply : mode === 'finish' ? extra : what).focus();
  }
  box.append(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'ai-title' }, 'Create with text / AI'), h('button', { type: 'button', 'data-do': 'ai-close', onclick: () => box.close() }, 'Close')), note, h('div', { class: 'ai-tabs', role: 'tablist' }, tabs), first, second));
  document.body.append(box);
  show = () => {
    setMode(state.project?.plan ? 'finish' : 'new');
    recent.textContent = 'Paste the whole reply from your AI chat. If it’s a plan, Site Builder draws it for you. Press Read it to start.' + (theirs(state.project) ? ' The site you have now goes into Recent.' : '');
    box.showModal();
    tab(!second.hidden && reply.value.trim() ? 1 : 0);
  };
  second.hidden = true;
  return box;
}
