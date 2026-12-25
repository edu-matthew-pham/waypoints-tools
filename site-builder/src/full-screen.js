// The same standalone function runs in Preview, a shared link and the exported site (js/full-screen.js).
// Pressing a button inside .can-fill makes that part fill the window. Only classes change: nothing is moved, so an app carries on.
export function bindFullScreen(doc, { windowOf = (el) => el.contentWindow, frameOf = (el) => el, changed = () => {} } = {}) {
  const win = doc.defaultView, root = doc.documentElement, listeners = [];
  let now = null; // what's full screen, if anything is
  function listen(el, type, handler, capture = false) {
    el.addEventListener(type, handler, capture);
    listeners.push(() => el.removeEventListener(type, handler, capture));
  }

  // ---- Words: as big as the window allows, in one column or two, whichever makes them bigger
  const linesIn = (part) => Array.from(part.querySelectorAll('.row'), (row) => new Set(Array.from(row.children, (el) => el.offsetTop)).size);
  function fitWords() {
    const { part, lines } = now;
    const fits = (size, columns) => {
      part.style.setProperty('--words', size);
      part.style.setProperty('--columns', columns);
      return part.scrollHeight <= part.clientHeight + 1 && part.scrollWidth <= part.clientWidth + 1 &&
        linesIn(part).every((n, i) => n <= lines[i]); // things side by side stay side by side
    };
    let best = null;
    for (const columns of part.clientWidth >= 640 ? ['auto', 2] : ['auto']) {
      if (!fits(1, columns)) continue;
      let low = 1, high = 3;
      for (let i = 0; i < 7; i++) {
        const middle = (low + high) / 2;
        if (fits(middle, columns)) low = middle; else high = middle;
      }
      if (!best || low > best.size * 1.05) best = { size: low, columns };
    }
    best ||= { size: 1, columns: 'auto' }; // too long even at its own size: one column, and it scrolls
    fits(best.size, best.columns);
  }

  // ---- Apps: each one inside gets a private channel, to hear that it's full screen and to pass on Escape
  function tell(app) {
    const there = windowOf(app.el), frame = frameOf(app.el);
    if (frame && frame !== app.frame) {
      app.frame = frame;
      listen(frame, 'load', () => { if (now?.apps.includes(app) && app.frame === frame) tell(app); });
    }
    if (!there) return;
    const channel = new MessageChannel(), port = channel.port1;
    app.port = port;
    port.onmessage = ({ data }) => {
      if (!now?.apps.includes(app) || app.port !== port) return;
      if (data?.type === 'escape') close();
      if (data?.type === 'shape' && data.wide === true && now.part === app.el.parentElement) suggestTurning();
    };
    there.postMessage({ type: 'app-player:screen', version: 1, fills: now.part === app.el.parentElement }, '*', [channel.port2]);
  }
  function suggestTurning() {
    if (now.hint) return;
    now.hint = doc.createElement('p');
    now.hint.className = 'turn-hint'; // the CSS shows it only on a phone held upright
    now.hint.textContent = 'Turn your phone sideways to make it bigger.';
    now.button.after(now.hint);
  }

  function open(part, button) {
    const isApp = part.classList.contains('app-part');
    now = { part, button, isApp, top: win.scrollY, left: win.scrollX, behind: [], above: [], apps: [], lines: linesIn(part), hint: null };
    // The rest of the page can't be seen, tabbed to or read out while it's covered
    for (let el = part; el !== doc.body; el = el.parentElement) {
      for (const other of el.parentElement.children) {
        if (other !== el && !other.hasAttribute('inert')) { other.setAttribute('inert', ''); now.behind.push(other); }
      }
      el.parentElement.classList.add('holds-full-screen');
      now.above.push(el.parentElement);
    }
    root.classList.add('has-full-screen');
    part.classList.add('fills-screen');
    part.setAttribute('role', 'dialog');
    part.setAttribute('aria-modal', 'true');
    part.setAttribute('aria-label', button.dataset.name);
    button.textContent = 'Exit full screen';
    button.setAttribute('aria-label', 'Exit full screen: ' + button.dataset.name);
    button.focus({ preventScroll: true });
    changed(true);
    if (!isApp) fitWords();
    now.apps = Array.from(part.querySelectorAll('.app-frame'), (el) => ({ el, frame: null, port: null }));
    now.apps.forEach(tell);
  }

  function close({ focus = true } = {}) {
    if (!now) return false;
    const { part, button, top, left, behind, above, apps, hint } = now;
    now = null;
    hint?.remove();
    for (const el of behind) el.removeAttribute('inert');
    for (const el of above) { el.classList.remove('holds-full-screen'); if (!el.classList.length) el.removeAttribute('class'); }
    root.classList.remove('has-full-screen');
    if (!root.classList.length) root.removeAttribute('class');
    part.classList.remove('fills-screen');
    for (const name of ['role', 'aria-modal', 'aria-label']) part.removeAttribute(name);
    for (const name of ['--words', '--columns']) part.style.removeProperty(name);
    if (!part.getAttribute('style')) part.removeAttribute('style');
    button.textContent = 'Full screen';
    button.setAttribute('aria-label', 'Full screen: ' + button.dataset.name);
    for (const { port } of apps) port?.postMessage({ type: 'page' });
    changed(false);
    win.scrollTo({ top, left, behavior: 'instant' }); // back to the same place on the page
    if (focus) button.focus({ preventScroll: true });
    return true;
  }

  for (const button of doc.querySelectorAll('.can-fill > .full-screen-button')) {
    const part = button.parentElement;
    const words = part.classList.contains('app-part') ? part.querySelector('.app-frame')?.title : part.querySelector('h1, h2, h3')?.textContent;
    button.dataset.name = words?.trim() || 'this part';
    button.setAttribute('aria-label', 'Full screen: ' + button.dataset.name);
    button.hidden = false; // hidden in the HTML, so there's no dead button if this script doesn't load
    listen(button, 'click', () => { if (!now) open(part, button); else if (now.button === button) close(); });
  }
  // Escape closes this before anything inside it hears the key
  listen(doc, 'keydown', (e) => {
    if (e.key === 'Escape' && !e.isComposing && close()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  function refit() {
    if (!now) return;
    if (!now.isApp) fitWords();
    for (const app of now.apps) if (frameOf(app.el) !== app.frame) tell(app); // an app that has only just arrived
  }
  listen(win, 'resize', refit);
  return { close, refit, isOpen: () => !!now, dispose: () => { close({ focus: false }); listeners.forEach((remove) => remove()); } };
}
