// The same standalone function runs in the trusted host and the exported site.
// The caller supplies checked rows. Check actual DOM matches again before binding.
export function bindPageBehaviour(doc, rows, dispatch, onChange = () => {}, { host = doc.defaultView, windowOf = el => el.contentWindow } = {}) {
  const bound = new Map(), listeners = [], styled = new Set();
  const uniqueId = id => {
    const found = Array.from(doc.querySelectorAll('[id]')).filter(el => el.id === id);
    return found.length === 1 ? found[0] : null;
  };
  function listen(el, type, handler) {
    el.addEventListener(type, handler);
    listeners.push(() => el.removeEventListener(type, handler));
  }
  // ---- Apps in the page. Each one gets a private channel when it says it's ready, and only named, plain values go down it.
  const apps = new Map();
  function appWith(id) {
    if (!apps.has(id)) apps.set(id, { el: uniqueId(id), port: null, ready: false });
    return apps.get(id);
  }
  function connect(app) {
    const there = app.el && windowOf(app.el);
    if (!there) return;
    if (app.port) app.port.close();
    const channel = new MessageChannel();
    app.port = channel.port1;
    app.ready = false;
    app.port.onmessage = e => heard(app, e.data);
    there.postMessage({ type: 'app-player:connect', version: 1 }, '*', [channel.port2]);
  }
  function heard(app, data) {
    if (data && data.type === 'ready') { app.ready = data.version === 1; return; }
    const value = data && data.value;
    if (!data || !['string', 'number', 'boolean'].includes(typeof value) || String(value).length > 1000) return;
    for (const row of rows) if (row.app && appWith(row.app) === app && row.message === data.name && bound.has(row.id)) run(row.id, String(value));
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
    if (binding.buttons.length === 1 && binding.actions.length === 1 && binding.actions[0].operation === 'toggle') {
      const action = binding.actions[0];
      const count = action.nodes.filter(el => el.classList.contains(action.stateClass)).length;
      binding.button.setAttribute('aria-pressed', count === 0 ? 'false' : count === action.nodes.length ? 'true' : 'mixed');
    }
  }
  function apply(id, index) {
    const binding = bound.get(id), action = binding?.actions[index];
    if (!action) return;
    if (action.type === 'send') {
      const app = appWith(action.app), value = action.value === undefined ? binding.value : action.value;
      if (app.ready) app.port.postMessage({ name: action.message, value });
      binding.results.push(app.ready ? 'Sent to ' + action.appName + ': param ' + action.message + ', value ' + value : action.appName + ' isn’t ready yet. Try again in a moment');
    } else if (action.type === 'classStyle') {
      const css = action.choices ? action.choices[binding.value] : action.value === undefined ? binding.value : action.value;
      // Only one plain colour, size or number, never anything that loads a file
      const plain = css !== undefined && css.length <= 100 && !/[;{}\\]|(var|env|attr|url|src|image|image-set)\s*\(/i.test(css) && doc.defaultView.CSS.supports(action.check, css);
      if (!plain) { binding.results.push((css === undefined ? 'No ' + action.property + ' for ' + binding.value : css + ' isn’t right for ' + action.property) + ', so nothing changed'); return; }
      doc.documentElement.style.setProperty(action.variable, css);
      styled.add(action.variable);
      binding.results.push('Set class ' + action.className + ' ' + action.property + ' to ' + css);
    } else if (action.type === 'match') {
      const chosen = action.choices.find(c => c.value === binding.value);
      // Any other value matches nothing, so nothing stays marked
      for (const c of action.choices) if (c !== chosen) for (const el of c.nodes) el.classList.remove(action.stateClass);
      if (!chosen) { binding.results.push('Nothing matches ' + binding.value + ': class ' + action.stateClass + ' is off'); return; }
      for (const el of chosen.nodes) el.classList.add(action.stateClass);
      binding.results.push('Added class ' + action.stateClass + ' for ' + chosen.value + ': ' + chosen.nodes.length + (chosen.nodes.length === 1 ? ' part' : ' parts'));
    } else if (action.type === 'disclosure') {
      const open = action.nodes[0].hidden;
      changeSection(binding.button, action, open);
      binding.results.push((action.label || action.htmlId) + (open ? ' shown' : ' hidden'));
    } else {
      const add = action.operation === 'add' || (action.operation === 'toggle' && !action.nodes.every(el => el.classList.contains(action.stateClass)));
      for (const el of action.nodes) el.classList.toggle(action.stateClass, add);
      const count = action.nodes.filter(el => el.classList.contains(action.stateClass)).length;
      binding.results.push(count + ' of ' + action.nodes.length + ' with class ' + action.stateClass);
    }
  }
  const nodesOf = t => t.htmlId ? [uniqueId(t.htmlId)] : Array.from(doc.getElementsByClassName(t.className));
  const whole = t => t.nodes.length === t.count && t.nodes.every(el => el);
  for (const row of rows) {
    const buttons = row.app ? [] : row.buttonClass ? Array.from(doc.getElementsByClassName(row.buttonClass)) : [uniqueId(row.buttonId)];
    if (row.buttonClass && buttons.length !== row.count) continue;
    if (buttons.some(b => !b || b.tagName !== 'BUTTON' || b.type !== 'button' || !(b.hidden || b.disabled))) continue;
    const button = buttons[0];
    const actions = row.actions.map(a => a.type === 'send' || a.type === 'classStyle' ? a : a.type === 'match'
      ? { ...a, choices: a.choices.map(c => ({ ...c, nodes: nodesOf(c) })) } : { ...a, nodes: nodesOf(a) });
    if (actions.some(a => a.type === 'match' ? !a.choices.every(whole) : a.type !== 'send' && a.type !== 'classStyle' && !whole(a))) continue;
    if (actions.some(a => a.type === 'disclosure' && (buttons.length !== 1 || a.nodes[0].tagName !== 'SECTION' || a.nodes[0].contains(button)))) continue;
    if (actions.some(a => a.operation === 'toggle' && a.nodes.some(el => el.classList.contains(a.stateClass) !== a.starting[0]))) continue;
    const binding = { button, buttons, actions, value: '', results: [], times: 0 };
    bound.set(row.id, binding);
    for (const action of actions) if (action.type === 'disclosure') {
      const section = action.nodes[0];
      action.display = section.style.getPropertyValue('display');
      action.priority = section.style.getPropertyPriority('display');
      button.setAttribute('aria-controls', section.id);
      changeSection(button, action, action.startOpen);
    }
    updatePressed(binding);
    for (const b of buttons) {
      listen(b, 'click', () => run(row.id, b.textContent.trim()));
      b.hidden = false;
      b.disabled = false;
    }
    if (row.app) appWith(row.app);
    for (const a of actions) if (a.type === 'send') appWith(a.app);
  }
  // value: the button's words, or what the app sent
  function run(id, value) {
    const binding = bound.get(id);
    binding.value = value;
    binding.results = [];
    if (dispatch) dispatch(id);
    else binding.actions.forEach((_, index) => apply(id, index));
    updatePressed(binding);
    if (binding.results.length) {
      binding.times++;
      onChange({ id, times: binding.times, results: binding.results.slice() });
    }
  }
  if (apps.size) {
    listen(host, 'message', e => {
      if (e.data === 'app-player:ready') for (const app of apps.values()) if (app.el && windowOf(app.el) === e.source) connect(app);
    });
    for (const app of apps.values()) connect(app); // one that was ready before this ran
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
  return { apply, escape, bound, dispose: () => { listeners.forEach(remove => remove()); for (const v of styled) doc.documentElement.style.removeProperty(v); for (const app of apps.values()) if (app.port) app.port.close(); } };
}
