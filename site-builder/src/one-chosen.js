// One chosen: the same standalone function runs in Preview, a shared link and the exported site.
// names: the classes that have it. Each one is a set of buttons, and the chosen button has class chosen.
export function bindOneChosen(doc, names, { Observer = MutationObserver } = {}) {
  const stops = [], taken = new Set();
  for (const name of names) {
    const buttons = Array.from(doc.querySelectorAll('button[type="button"].' + name)).filter(b => !taken.has(b));
    let now = null;
    // Only what's different is changed, so this never sets itself off
    function choose(button) {
      now = button;
      for (const b of buttons) {
        const on = b === now;
        if (b.classList.contains('chosen') !== on) b.classList.toggle('chosen', on);
        if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
      }
    }
    // A page event can choose one too, by adding class chosen to it. The newest one wins
    function look() {
      const marked = buttons.filter(b => b.classList.contains('chosen'));
      choose(marked.find(b => b !== now) || marked[0] || null);
    }
    const observer = new Observer(look);
    look();
    for (const b of buttons) {
      const press = () => choose(b);
      taken.add(b);
      b.addEventListener('click', press);
      observer.observe(b, { attributes: true, attributeFilter: ['class', 'aria-pressed'] });
      stops.push(() => b.removeEventListener('click', press));
      b.hidden = false;
      b.disabled = false;
    }
    stops.push(() => observer.disconnect());
  }
  return { dispose: () => stops.forEach(stop => stop()) };
}
