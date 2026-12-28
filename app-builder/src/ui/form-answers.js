// Import form answers: what the person sees while a Google Form's new answers come into the app (core/form-answers.js says
// which ones are new). player.google does the talking to Google (drive/google-picker.js). App Builder, play links and My apps
// give the player one. An app exported to a page of its own has none, as Google only lets us sign people in at our address.
import { h } from './dom.js';

const MY_APPS = 'https://tools.learningwaypoints.com/app-builder/my-apps.html';

// A window over the app → which button was pressed: its place, or -1 for Cancel, Escape or an app that stopped.
// press: done straight from the press, for Google's sign-in window
function ask(player, title, words, buttons, { press, cancel = 'Cancel' } = {}) {
  return new Promise((done) => {
    const before = document.activeElement;
    const pick = (i, got) => { close(); if (before?.isConnected) before.focus?.({ preventScroll: true }); done(got ?? i); };
    const btn = (label, i) => h('button', { type: 'button', class: 'btn' + (i ? '' : ' primary'), 'data-ab': i < 0 ? 'answers-cancel' : 'answers-' + i, onclick: () => pick(i, i === 0 ? press?.() : undefined) }, label);
    const box = h('div', { class: 'ab-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') pick(-1); } },
      h('p', { class: 'ab-dlg-msg' }, h('strong', {}, title)), ...[words].flat().map((w) => h('p', { class: 'ab-dlg-msg' }, w)),
      h('div', { class: 'ab-dlg-btns' }, ...(cancel ? [h('button', { type: 'button', class: 'btn', 'data-ab': 'answers-cancel', onclick: () => pick(-1) }, cancel)] : []), ...buttons.map(btn).reverse()));
    const close = player.dialog(box);
    box.querySelector('.primary').focus();
  });
}

const signInWords = (e) => (/access_denied/.test(e?.code) ? 'Google didn’t get your OK, so nothing has changed.' : /closed/.test(e?.code) ? 'You closed Google’s window before it finished, so nothing has changed.' : e?.message || 'Signing in didn’t work. Please try again.');

export async function getFormAnswers(player, { table, extra }) {
  const app = player.rt;
  if (app.gettingAnswers) return; // pressed twice
  app.gettingAnswers = true;
  try { await get(player, { table, extra }); } finally { app.gettingAnswers = false; }
}

async function get(player, { table, extra }) {
  const google = player.google;
  if (!google?.signsInHere()) {
    await ask(player, 'Open this app in My apps to do that', ['Bringing in form answers needs you to sign in to Google, and that doesn’t work from this page.', h('a', { href: MY_APPS, target: '_blank', rel: 'noopener' }, 'Go to My apps')], ['OK'], { cancel: null });
    return;
  }
  // The app may start again on the way (My apps does when records arrive from another device), so ask for it each time
  const project = player.last[0], running = () => !!player.rt?.tables.has(table) && player.last[0] === project;
  const store = player.storeFor(project), key = `${table} form`; // a variable's name has no space, so this can't be one
  let kept = store?.load(key) || null, fresh = false;

  // → whether they're signed in. first: they've not picked a sheet yet
  const enter = async (first, title) => {
    if (google.signedIn() && !first) return true;
    google.getReady({ picker: first });
    const got = await ask(player, title, first
      ? [google.signedIn() ? 'Next, pick the sheet your form fills in.' : 'Next, sign in to Google and pick the sheet your form fills in.', 'We only ever open the sheet you pick, and we never change it.']
      : 'Then we’ll look for new answers.', [google.signedIn() ? 'Pick the sheet' : 'Sign in to Google'],
    { press: () => (google.signedIn() ? true : google.signIn(kept?.email).then(() => true, (e) => { player.toast(signInWords(e)); return false; })) });
    return got === true;
  };
  const pick = async () => {
    const got = await google.pickSheet('Pick the sheet your form fills in');
    if (got) { kept = { ...got, email: google.account(), seen: !fresh && kept?.id === got.id ? kept.seen : {} }; fresh = false; }
    return got;
  };

  try {
    if (!(await enter(!kept, kept ? 'Sign in to Google' : 'Bring in your form’s answers'))) return;
    if (!kept && !(await pick())) return;
    for (;;) {
      if (!running()) return;
      player.toast('Looking for new answers…');
      let text;
      try { text = await google.readSheet(kept.id); } catch (e) {
        if (e.code === 'signin') { player.quietToast(); if (await enter(false, 'Your sign-in ran out')) continue; return; }
        if (e.code !== 'pick') throw e;
        player.quietToast();
        if (await ask(player, `We couldn’t open “${kept.name}”`, e.message, ['Pick the sheet again']) !== 0 || !(await pick())) return;
        continue;
      }
      if (!running()) return;
      const got = player.rt.putAnswers(table, { text, extra, seen: kept.seen || {} });
      if (got.problem) {
        player.quietToast(); fresh = true;
        if (await ask(player, 'Those answers didn’t come in', got.problem, ['Pick a different sheet']) !== 0 || !(await pick())) return;
        continue;
      }
      const left = got.left.join('”, “'), tell = left && left !== kept.left, n = got.add.length;
      kept = { ...kept, seen: got.seen, left };
      store?.save(key, kept);
      const says = n === 1 ? '1 new answer' : `${n} new answers`;
      if (tell) { player.quietToast(); await ask(player, says, `This app has nowhere to put “${left}”, so what people wrote there was left out. It’s still in your sheet.`, ['OK'], { cancel: null }); return; }
      if (n) { player.toast(says); return; }
      player.quietToast();
      if (await ask(player, 'You’re up to date', `There’s nothing new in “${kept.name}”.`, ['OK', 'Use a different sheet'], { cancel: null }) !== 1) return;
      fresh = true;
      if (!(await pick())) return;
    }
  } catch (e) { player.toast(e.message); }
}
