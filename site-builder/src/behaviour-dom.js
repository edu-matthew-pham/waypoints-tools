// The same standalone function runs in the trusted host and the exported site.
// The caller supplies checked rows. Check actual DOM matches again before binding.
export function bindPageBehaviour(doc, rows, dispatch, onChange = () => {}) {
  const bound = new Map(), listeners = [];
  const uniqueId = id => {
    const found = Array.from(doc.querySelectorAll('[id]')).filter(el => el.id === id);
    return found.length === 1 ? found[0] : null;
  };
  function listen(el, type, handler) {
    el.addEventListener(type, handler);
    listeners.push(() => el.removeEventListener(type, handler));
  }
  function changeSection(button, action, open) {
    const section = action.nodes[0];
    if (!open && section.contains(doc.activeElement)) button.focus();
    section.hidden = !open;
    // Restore the author's inline display when reopening, even if their CSS
    // otherwise overrides the browser's hidden rule.
    if (open) {
      if (action.display) section.style.setProperty('display', action.display, action.priority);
      else section.style.removeProperty('display');
    } else section.style.setProperty('display', 'none', 'important');
    button.setAttribute('aria-expanded', String(open));
  }
  function updatePressed(binding) {
    if (binding.actions.length === 1 && binding.actions[0].operation === 'toggle') {
      const action = binding.actions[0];
      const count = action.nodes.filter(el => el.classList.contains(action.stateClass)).length;
      binding.button.setAttribute('aria-pressed', count === 0 ? 'false' : count === action.nodes.length ? 'true' : 'mixed');
    }
  }
  function apply(id, index) {
    const binding = bound.get(id), action = binding?.actions[index];
    if (!action) return;
    if (action.type === 'disclosure') {
      const open = action.nodes[0].hidden;
      changeSection(binding.button, action, open);
      binding.results.push((action.label || action.htmlId) + (open ? ' shown' : ' hidden'));
    } else {
      const add = action.operation === 'add' || (action.operation === 'toggle' && !action.nodes.every(el => el.classList.contains(action.stateClass)));
      for (const el of action.nodes) el.classList.toggle(action.stateClass, add);
      const count = action.nodes.filter(el => el.classList.contains(action.stateClass)).length;
      binding.results.push(count + ' of ' + action.nodes.length + ' with .' + action.stateClass);
    }
  }
  for (const row of rows) {
    const button = uniqueId(row.buttonId);
    if (!button || button.tagName !== 'BUTTON' || button.type !== 'button' || !button.hidden) continue;
    const actions = row.actions.map(a => ({
      ...a, nodes: a.htmlId ? [uniqueId(a.htmlId)] : Array.from(doc.getElementsByClassName(a.className)),
    }));
    if (actions.some(a => a.nodes.length !== a.count || a.nodes.some(el => !el))) continue;
    if (actions.some(a => a.type === 'disclosure' && (a.nodes[0].tagName !== 'SECTION' || a.nodes[0].contains(button)))) continue;
    if (actions.some(a => a.operation === 'toggle' && a.nodes.some(el => el.classList.contains(a.stateClass) !== a.starting[0]))) continue;
    const binding = { button, actions, results: [], times: 0 };
    bound.set(row.id, binding);
    for (const action of actions) if (action.type === 'disclosure') {
      const section = action.nodes[0];
      action.display = section.style.getPropertyValue('display');
      action.priority = section.style.getPropertyPriority('display');
      button.setAttribute('aria-controls', section.id);
      changeSection(button, action, action.startOpen);
    }
    updatePressed(binding);
    function pressed() {
      binding.results = [];
      if (dispatch) dispatch(row.id);
      else actions.forEach((_, index) => apply(row.id, index));
      updatePressed(binding);
      if (binding.results.length) {
        binding.times++;
        onChange({ id: row.id, times: binding.times, results: binding.results.slice() });
      }
    }
    listen(button, 'click', pressed);
    button.hidden = false;
  }
  function escape(event) {
    if (event.key !== 'Escape' || event.isComposing) return false;
    // Inner disclosures take precedence when nested.
    const open = [];
    for (const [id, binding] of bound) for (const action of binding.actions) {
      if (action.type === 'disclosure' && !action.nodes[0].hidden &&
          (binding.button === event.target || action.nodes[0].contains(event.target))) open.push({id,binding,action});
    }
    open.sort((a,b) => a.action.nodes[0].contains(b.action.nodes[0]) ? 1 : -1);
    if (!open.length) return false;
    const {id,binding,action} = open[0];
    changeSection(binding.button, action, false);
    binding.button.focus();
    event.preventDefault();
    event.stopPropagation();
    onChange({ id, times: binding.times, results: [(action.label || action.htmlId) + ' hidden'] });
    return true;
  }
  listen(doc, 'keydown', escape);
  return { apply, escape, bound, dispose: () => listeners.forEach(remove => remove()) };
}
