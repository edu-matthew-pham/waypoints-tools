// Shared UI pieces for finding pictures online and pasting a web picture address with required description and credit.
import { h } from './dom.js';
import { WEB_PICTURE_SITES, formatCredit, webImageAllowed } from '../core/web-pictures.js';

export function findOnlineFold() {
  return h('details', { class: 'web-find', 'data-sb': 'find-online' },
    h('summary', {}, 'Find a picture online'),
    h('p', { class: 'hint' }, 'Download a picture, then upload it here (links can break).'),
    h('ul', { class: 'web-sites' },
      ...WEB_PICTURE_SITES.map((s) => h('li', {},
        h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, `${s.name} ↗`),
        ` — ${s.about}`))));
}

export function probeWebImage(rawUrl, mode) {
  const check = webImageAllowed(rawUrl, mode);
  if (!check.ok) return Promise.resolve({ ok: false, problem: check.problem });
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let done = false;
    const finish = (res) => { if (!done) { done = true; resolve(res); } };
    const timer = setTimeout(() => finish({
      ok: false,
      problem: 'That picture took too long to load. Try downloading it and uploading it instead.',
    }), 8000);
    img.onload = () => { clearTimeout(timer); finish({ ok: true, url: check.url }); };
    img.onerror = () => {
      clearTimeout(timer);
      finish({
        ok: false,
        problem: check.looksLikePage
          ? 'That looks like a web page, not a picture file. Right-click the picture and choose Copy image address, or download it and upload it instead.'
          : 'Couldn’t load that picture. The site may block linking, or the address may be wrong. Try downloading it and uploading it instead.',
      });
    };
    img.src = check.url;
  });
}

export function pasteWebPanel({ mode, onUse, initialUrl = '', initialAlt = '', initialDecorative = false, initialBy = '', initialFrom = '', buttonLabel = 'Use this web picture' }) {
  let loadedUrl = '', token = 0, timer = null;
  const urlInput = h('input', { type: 'url', name: 'web-url', value: initialUrl, placeholder: 'https://…', autocomplete: 'off', spellcheck: 'false' });
  const status = h('p', { class: 'web-status', 'aria-live': 'polite' });
  const thumb = h('img', { class: 'web-thumb', alt: '', hidden: true, referrerpolicy: 'no-referrer' });
  const altInput = h('input', { type: 'text', name: 'web-alt', value: initialAlt, placeholder: 'What does it show?' });
  const decBox = h('input', { type: 'checkbox', name: 'web-decorative', checked: Boolean(initialDecorative) });
  const byInput = h('input', { type: 'text', name: 'web-by', value: initialBy, placeholder: 'e.g. Jane Doe' });
  const fromInput = h('input', { type: 'text', name: 'web-from', value: initialFrom, placeholder: 'e.g. Openverse' });
  const useBtn = h('button', { type: 'button', class: 'main-button', 'data-do': 'use-web-picture', disabled: true }, buttonLabel);

  const updateReady = () => {
    altInput.disabled = decBox.checked;
    const hasAlt = decBox.checked || Boolean(altInput.value.trim());
    const hasCredit = Boolean(byInput.value.trim()) && Boolean(fromInput.value.trim());
    useBtn.disabled = !(loadedUrl && hasAlt && hasCredit);
  };

  const checkNow = () => {
    clearTimeout(timer);
    const raw = urlInput.value.trim();
    loadedUrl = '';
    thumb.hidden = true;
    thumb.removeAttribute('src');
    updateReady();
    if (!raw) { status.textContent = ''; status.className = 'web-status'; return; }
    const my = ++token;
    status.textContent = 'Checking picture…';
    status.className = 'web-status';
    probeWebImage(raw, mode).then((res) => {
      if (my !== token) return;
      if (res.ok) {
        loadedUrl = res.url;
        thumb.src = res.url;
        thumb.hidden = false;
        status.textContent = 'Picture loaded. Add a description and credit below.';
        status.className = 'web-status ok';
      } else {
        status.textContent = res.problem;
        status.className = 'web-status problem';
      }
      updateReady();
    });
  };

  urlInput.addEventListener('input', () => {
    loadedUrl = '';
    thumb.hidden = true;
    updateReady();
    clearTimeout(timer);
    timer = setTimeout(checkNow, 450);
  });
  urlInput.addEventListener('change', checkNow);
  for (const el of [altInput, decBox, byInput, fromInput]) el.addEventListener('input', updateReady);
  decBox.addEventListener('change', updateReady);

  useBtn.addEventListener('click', () => {
    if (useBtn.disabled || !loadedUrl) return;
    const by = byInput.value.trim(), from = fromInput.value.trim();
    const alt = decBox.checked ? '' : altInput.value.trim();
    onUse({ url: loadedUrl, alt, decorative: decBox.checked, creditBy: by, creditFrom: from, credit: formatCredit(by, from) });
  });

  if (initialUrl) queueMicrotask(checkNow);
  updateReady();

  return h('details', { class: 'web-paste', 'data-sb': 'paste-web', open: Boolean(initialUrl) },
    h('summary', {}, 'Or paste a web address (links can break)'),
    h('div', { class: 'web-paste-body' },
      h('label', { class: 'web-field' }, h('span', {}, 'Picture address'), urlInput),
      status,
      thumb,
      h('label', { class: 'web-field' }, h('span', {}, 'Description (alt text)'), altInput),
      h('label', { class: 'web-tick' }, decBox, ' Just decoration (nothing to describe)'),
      h('label', { class: 'web-field' }, h('span', {}, 'Made by'), byInput),
      h('label', { class: 'web-field' }, h('span', {}, 'Where it’s from'), fromInput),
      h('div', { class: 'web-actions' }, useBtn)));
}
