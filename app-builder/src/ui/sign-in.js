// What App Builder draws itself for an app whose rows are in Supabase: the sign-in box, the line under the app that says
// who's signed in, and the window to change a password. The maker's app never sees a password: it isn't in any object,
// variable or event.
import { h } from './dom.js';
import { SupabaseProblem } from '../supabase-client.js';

let n = 0;
const wordsFor = (e) => { if (!(e instanceof SupabaseProblem)) throw e; return e.message; };
const field = (label, attrs) => { const id = `ab-sign-${++n}`; const input = h('input', { class: 'ctl', id, ...attrs }); return { input, el: h('div', { class: 'signin-field' }, h('label', { for: id }, label), input) }; };

// In place of the app until someone signs in
// shares: can other people see some of what's saved? organiser: can an organiser? 'sent': only once it's sent
export function signInBox({ name, account, shares = false, organiser = false, onDone }) {
  const email = field('Email', { type: 'email', autocomplete: 'username', required: '', 'data-ab': 'signin-email' });
  const password = field('Password', { type: 'password', autocomplete: 'current-password', required: '', 'data-ab': 'signin-password' });
  const stay = h('input', { type: 'checkbox', 'data-ab': 'signin-stay' });
  const say = h('p', { class: 'signin-say', role: 'alert', 'data-ab': 'signin-say' });
  const go = h('button', { class: 'btn primary', type: 'submit', 'data-ab': 'signin-go' }, 'Sign in');
  let busy = false;
  return h('form', { class: 'ab-signin', 'data-ab': 'signin', 'aria-label': 'Sign in', onsubmit: async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true; say.textContent = ''; go.textContent = 'Signing in…'; go.setAttribute('aria-disabled', 'true');
    try {
      await account.signIn(email.input.value, password.input.value, stay.checked);
      password.input.value = '';
      onDone();
    } catch (err) {
      password.input.value = '';
      say.textContent = wordsFor(err); password.input.focus();
    } finally { busy = false; go.textContent = 'Sign in'; go.removeAttribute('aria-disabled'); }
  } },
    h('h2', {}, `Sign in to ${name || 'this app'}`),
    email.el, password.el,
    h('label', { class: 'signin-stay' }, stay, ' Keep me signed in on this device'),
    say, go,
    h('p', { class: 'signin-note' }, `The person who runs this app can see what you save here${organiser ? `, and so can its organisers${organiser === 'sent' ? ' once you’ve sent it' : ''}` : ''}${shares ? ', and everyone who signs in can see what’s in its shared lists' : ''}. If you’ve forgotten your password, ask ${shares || organiser ? 'the person who runs it' : 'them'}.`),
    h('p', { class: 'signin-note' }, 'This signs in to ', h('strong', {}, new URL(account.address).hostname), '. Don’t use a password you use anywhere else.'));
}

// Under the app
export function accountLine({ email, onPassword, onSignOut }) {
  return h('div', { class: 'ab-account', 'data-ab': 'account' }, h('span', {}, `Signed in as ${email}`),
    h('button', { type: 'button', 'data-ab': 'change-password', onclick: onPassword }, 'Change password'),
    h('button', { type: 'button', 'data-ab': 'sign-out', onclick: onSignOut }, 'Sign out'));
}

export function passwordForm({ account, onClose, onDone }) {
  const first = field('New password', { type: 'password', autocomplete: 'new-password', required: '', minlength: '8', 'data-ab': 'new-password' });
  const again = field('The same again', { type: 'password', autocomplete: 'new-password', required: '', 'data-ab': 'new-password-again' });
  const say = h('p', { class: 'signin-say', role: 'alert', 'data-ab': 'password-say' });
  const form = h('form', { class: 'ab-dlg', role: 'dialog', 'aria-label': 'Change your password', onsubmit: async (e) => {
    e.preventDefault();
    if (first.input.value !== again.input.value) { say.textContent = 'Those two aren’t the same.'; again.input.focus(); return; }
    say.textContent = '';
    try { await account.changePassword(first.input.value); onDone(); } catch (err) { say.textContent = wordsFor(err); first.input.focus(); }
  }, onkeydown: (e) => { if (e.key === 'Escape') onClose(); } },
    h('p', { class: 'ab-dlg-msg' }, h('strong', {}, 'Change your password')), first.el, again.el, say,
    h('div', { class: 'ab-dlg-btns' }, h('button', { type: 'button', class: 'btn', onclick: onClose }, 'Cancel'), h('button', { type: 'submit', class: 'btn primary', 'data-ab': 'password-save' }, 'Change it')));
  return { form, focus: () => first.input.focus() };
}
