// The script an exported site would get as js/full-screen.js, and the one Preview uses.
// Each button inside .can-fill makes that part fill the window, by adding a class. Nothing is moved, so an app carries on.
export function bindFullScreen(doc, { opened = () => {}, closed = () => {} } = {}) {
  const win = doc.defaultView, off = [];
  let now = null;
  const listen = (el, type, fn, how) => { el.addEventListener(type, fn, how); off.push(() => el.removeEventListener(type, fn, how)); };

  // Words: as big as the window allows, in one column or two, whichever makes them bigger
  const linesIn = (part) => Array.from(part.querySelectorAll('.row'), (row) => new Set(Array.from(row.children, (el) => el.offsetTop)).size);
  function fitWords(part, lines) {
    let best = { size: 1, columns: 1 };
    const fits = (size, columns) => {
      part.style.setProperty('--words', size);
      part.style.setProperty('--columns', columns);
      return part.scrollHeight <= part.clientHeight + 1 && part.scrollWidth <= part.clientWidth + 1
        && linesIn(part).every((n, i) => n <= lines[i]); // things side by side stay side by side
    };
    for (const columns of part.clientWidth >= 640 ? [1, 2] : [1]) {
      if (!fits(1, columns)) continue;
      let low = 1, high = 3;
      for (let i = 0; i < 7; i++) { const mid = (low + high) / 2; if (fits(mid, columns)) low = mid; else high = mid; }
      if (low > best.size * 1.05) best = { size: low, columns };
    }
    fits(best.size, best.columns); // still too long at its own size: one column, and it scrolls
  }

  function open(part, button) {
    const app = part.querySelector('.app-frame');
    now = { part, button, app, top: win.scrollY, behind: [], lines: linesIn(part) };
    const wide = app && app.offsetWidth > app.offsetHeight * 1.4;
    // The rest of the page can't be tabbed to or read out while it's covered
    for (let el = part; el !== doc.body; el = el.parentElement) {
      for (const other of el.parentElement.children) if (other !== el && !other.inert) { other.inert = true; now.behind.push(other); }
    }
    doc.documentElement.classList.add('has-full-screen');
    part.classList.add('fills-screen');
    part.setAttribute('role', 'dialog');
    part.setAttribute('aria-modal', 'true');
    part.setAttribute('aria-label', button.dataset.name);
    button.textContent = 'Exit full screen';
    button.setAttribute('aria-label', 'Exit full screen: ' + button.dataset.name);
    if (wide) {
      now.hint = doc.createElement('p');
      now.hint.className = 'turn-hint';
      now.hint.textContent = 'Turn your phone sideways to make it bigger.';
      button.after(now.hint);
    }
    opened(now);
    if (app) app.contentWindow?.postMessage('app-player:full', '*'); else fitWords(part, now.lines);
  }
  function close() {
    if (!now) return false;
    const { part, button, app, top, behind, hint } = now;
    now = null;
    hint?.remove();
    for (const el of behind) el.inert = false;
    doc.documentElement.classList.remove('has-full-screen');
    part.classList.remove('fills-screen');
    for (const name of ['role', 'aria-modal', 'aria-label']) part.removeAttribute(name);
    for (const name of ['--words', '--columns']) part.style.removeProperty(name);
    button.textContent = 'Full screen';
    button.setAttribute('aria-label', 'Full screen: ' + button.dataset.name);
    if (app) app.contentWindow?.postMessage('app-player:page', '*');
    closed({ part, button, top });
    win.scrollTo({ top, behavior: 'instant' });
    button.focus({ preventScroll: true });
    return true;
  }

  for (const button of doc.querySelectorAll('.can-fill > .full-screen-button')) {
    const part = button.parentElement;
    button.dataset.name = part.querySelector('.app-frame')?.title || part.querySelector('h1, h2, h3')?.textContent || 'This part';
    button.setAttribute('aria-label', 'Full screen: ' + button.dataset.name);
    button.hidden = false; // hidden in the HTML, so there's no dead button if this script doesn't load
    listen(button, 'click', () => { if (now) close(); else open(part, button); });
  }
  listen(doc, 'keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && close()) { e.preventDefault(); e.stopPropagation(); } });
  // Escape pressed inside an app: its page passes it on, and it only counts while that app fills the window
  listen(win, 'message', (e) => { if (e.data === 'app-player:escape' && now?.app && e.source === now.app.contentWindow) close(); });
  listen(win, 'resize', () => { if (now && !now.app) fitWords(now.part, now.lines); });
  return { close, isOpen: () => !!now, now: () => now, refit: () => { if (now && !now.app) fitWords(now.part, now.lines); }, dispose: () => { close(); off.forEach((fn) => fn()); } };
}
