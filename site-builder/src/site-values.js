// Runs a site's values on a page. The same standalone function works in Site Builder's Preview, a shared link and the exported site,
// where it's copied into js/site-values.js as it's written here.
//   values  [{ name, start, keep }]     key  this site's own name in storage
//   store   { visit, kept }  what holds them: sessionStorage lasts until the tab closes, localStorage stays
export function bindSiteValues(doc, values, key, store, onChange = () => {}) {
  const now = new Map();
  const from = v => v.keep ? store.kept : store.visit, slot = v => 'site.' + key + '.' + v.name;
  function load(v) {
    let saved;
    try { const text = from(v).getItem(slot(v)); if (text !== null) saved = JSON.parse(text); } catch { /* storage blocked: it lasts for this page */ }
    now.set(v.name, typeof saved === typeof v.start ? saved : v.start);
  }
  function save(v) { try { from(v).setItem(slot(v), JSON.stringify(now.get(v.name))); } catch { /* storage blocked */ } }
  values.forEach(load);
  // 'Site.found >= 6'
  function passes(check) {
    const [, name, op, text] = /^Site\.(\w+) (==|!=|>=|<=|>|<) (.*)$/.exec(check) || [];
    if (!now.has(name)) return true;
    const a = now.get(name), b = JSON.parse(text);
    return op === '==' ? a === b : op === '!=' ? a !== b : op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : a < b;
  }
  function draw() {
    const active = doc.activeElement, appeared = [];
    for (const el of doc.querySelectorAll('[data-show-when]')) {
      const show = passes(el.dataset.showWhen);
      if (show && el.hasAttribute('data-off')) appeared.push(el);
      el.toggleAttribute('data-off', !show);
    }
    for (const el of doc.querySelectorAll('[data-site-value]')) if (now.has(el.dataset.siteValue)) el.textContent = String(now.get(el.dataset.siteValue));
    // A button that hides itself gives the keyboard to what took its place, or to the part it was in
    if (active && active !== doc.body && active.closest('[data-off]')) {
      const next = appeared.find(el => el.tagName === 'BUTTON') || appeared.find(el => el.parentElement === active.parentElement) || active.closest('[data-off]').parentElement;
      if (next.tagName !== 'BUTTON') next.tabIndex = -1;
      next.focus({ preventScroll: true });
    }
  }
  function change(name, op, value) {
    const v = values.find(v => v.name === name);
    if (!v) return;
    const next = op === '+=' ? now.get(name) + value : op === '-=' ? now.get(name) - value : value;
    // 0.1 + 0.2 would show as 0.30000000000000004
    now.set(name, typeof next === 'number' ? Math.round(next * 1e9) / 1e9 : next);
    save(v); draw(); onChange(now);
  }
  function reset() { for (const v of values) { now.set(v.name, v.start); save(v); } draw(); onChange(now); }
  // Another tab changed a value that's remembered
  function heard(e) { const v = values.find(v => v.keep && slot(v) === e.key); if (v) { load(v); draw(); onChange(now); } }
  const win = doc.defaultView;
  win.addEventListener('storage', heard);
  doc.siteValues = { now, change, reset, draw, dispose() { win.removeEventListener('storage', heard); delete doc.siteValues; } };
  return doc.siteValues;
}

// An exported page starts with this, in its head, before anything is drawn. A part that should be hidden never flashes up, and
// without scripts nothing is hidden, as with page events.
export function startSiteValues(values, key) {
  const off = document.createElement('style'), wait = document.createElement('style');
  off.textContent = '[data-off] { display: none !important; }';
  wait.textContent = '[data-show-when] { visibility: hidden; }';
  document.head.append(off, wait);
  const store = {};
  try { store.visit = sessionStorage; store.kept = localStorage; } catch { /* storage blocked: values last for this page */ }
  bindSiteValues(document, values, key, store);
  document.addEventListener('DOMContentLoaded', () => { document.siteValues.draw(); wait.remove(); });
}
