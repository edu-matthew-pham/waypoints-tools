// The mock-up's own page: eight moments, each shown in the real Site Builder, the real App Builder or a finished page.
const parts = JSON.parse(document.getElementById('parts').textContent);
window.mockPlayer = parts.player; // Site Builder's Preview takes the app player from here
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...kids); return e; };

const WINDOWS = { computer: ['Computer, 1366 × 768', 1366, 768], tablet: ['Tablet, 1180 × 820', 1180, 820], phone: ['Phone', 390, 844], sideways: ['Phone, sideways', 844, 390] };
const MOMENTS = [
  { name: 'Before and after', words: 'The same page and the same piano. The only change is one tick in App Builder: “Fit to what’s in it”.', page: 'fitted', choices: [['before', 'Now'], ['fitted', 'Fitted']] },
  { name: 'Turn on the fit', words: 'App Builder. Tick “Fit to what’s in it”, at the bottom of Properties, on and off. Drag the hint text down: the line follows. Chord quiz has three screens, and a star that drops: Run it and press G a few times.', tool: 'app', choices: [['piano', 'Piano'], ['quiz', 'Chord quiz']] },
  { name: 'Choose a size', words: 'Site Builder. Choose a size on the right, then press Preview. Try Whole page, and read what it says about the parts above.', tool: 'builder', site: 'fitted', pick: 'app', choices: [['fitted', 'Fitted piano'], ['unfit', 'Piano not fitted yet']] },
  { name: 'Full screen', words: 'As a visitor. Press Full screen on the piano, play it, then Escape. Scroll down and do the same with the verse. You come back to the same place.', page: 'full', choices: [] },
  { name: 'Turn on full screen', words: 'Site Builder. The verse is a Text section now. Tick “Let visitors open it full screen” on the right, then press Preview and try it. Escape closes the full screen first, then Preview.', tool: 'builder', site: 'section', pick: 'section', choices: [] },
  { name: 'Page and piano', words: 'As a visitor. Scroll to the verse: the piano stays in view. Press C, F or G over the words, and the piano shows and plays it. Then press C, F or G on the piano: its tip and its words light up on the page.', page: 'talk', choices: [] },
  { name: 'The app’s side', words: 'App Builder. At the bottom of Properties each message has a param and the values it can have. See Events for how it’s used, then Run: “The web page”, under the app, stands in for the page.', tool: 'app', app: 'talking', choices: [] },
  { name: 'The page’s side', words: 'Site Builder’s Behaviour. Press a letter or a piano button on the page and watch the events run. Press an event to change it, or + Add event to make one.', tool: 'builder', site: 'connect', view: 'behaviour', choices: [] },
];
let moment = MOMENTS[5], choice = '', size = 'computer';
const tip = el('p', { class: 'tip' }), choices = el('div', { class: 'group' }), windows = el('div', { class: 'group' }), bar = el('div', { class: 'bar' }, choices, windows);
const page = el('iframe', { title: 'The finished page' }), win = el('div', { class: 'window' }, page), host = el('div', { class: 'host' }, win), tools = {}, ready = {};
const tabs = MOMENTS.map((m, i) => el('button', { type: 'button', onclick: () => go(m) }, `${i < 5 ? i + 1 : 'ABC'[i - 5]} · ${m.name}`));
document.getElementById('mock').append(el('div', { class: 'strip', role: 'group', 'aria-label': 'Mock-up: jump to a moment' }, el('strong', {}, 'Messages'), ...tabs.slice(5), el('strong', { class: 'next' }, 'Size'), ...tabs.slice(0, 5), tip), bar, host);

function go(m, pick = m.choices[0]?.[0]) {
  moment = m; choice = pick; draw();
}
const pressed = (b, on) => b.setAttribute('aria-pressed', String(on));
function draw() {
  tabs.forEach((b, i) => pressed(b, MOMENTS[i] === moment));
  tip.textContent = moment.words;
  const again = (list, now, set) => list.map(([id, words]) => { const b = el('button', { type: 'button', 'data-choice': id, onclick: () => { set(id); draw(); bar.querySelector(`[data-choice="${id}"]`)?.focus(); } }, words); pressed(b, id === now); return b; });
  choices.replaceChildren(...(moment.choices.length ? [el('span', {}, 'Show'), ...again(moment.choices, choice, (id) => { choice = id; })] : []));
  windows.replaceChildren(...(moment.page ? [el('span', {}, 'Window'), ...again(Object.entries(WINDOWS).map(([id, [w]]) => [id, w]), size, (id) => { size = id; })] : []));
  bar.hidden = !moment.page && !moment.choices.length;
  win.hidden = !moment.page;
  for (const [name, f] of Object.entries(tools)) f.hidden = name !== moment.tool;
  if (moment.page) { showPage(moment.choices.length ? choice : moment.page); fit(); } else openTool();
}
// ---- a finished page, at a real window's size ----
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
let shown = '';
function showPage(name) {
  if (shown === name) return;
  shown = name;
  const { files, app } = parts.pages[name], put = (text, from, to) => { if (!text.includes(from)) throw new Error('No ' + from); return text.replace(from, () => to); };
  const script = (js) => `<script>${js.replace(/<\/script/gi, '<\\/script')}<\/script>`;
  let html = put(files['index.html'], '<link rel="stylesheet" href="css/style.css">', `<style>${files['css/style.css']}</style>`), late = '';
  html = html.replace(/<script src="([^"]+)" defer><\/script>/g, (_, src) => { late += script(files[src]); return ''; });
  html = put(html, '</body>', late + '</body>'); // before the app goes in: it has a </body> of its own
  html = put(html, 'src="apps/piano-chord-finder/index.html"', `srcdoc="${attr(app.replace('<script src="PLAYER"></script>', () => script(parts.player)))}"`);
  page.srcdoc = html;
}
function fit() {
  if (!moment.page) return;
  const [, w, h] = WINDOWS[size], scale = Math.min(1, (host.clientWidth - 28) / w, (host.clientHeight - 28) / h);
  win.style.cssText = `width:${w}px;height:${h}px;transform:scale(${scale}) translateX(-50%)`;
}
addEventListener('resize', fit);
// Escape pressed on the mock-up's own bar still reaches the page, as there'd be no bar on a real one
addEventListener('keydown', (e) => { if (e.key === 'Escape' && moment.page) page.contentDocument.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
// ---- the real tools ----
window.mockReady = (name) => { ready[name] = true; if (moment.tool === name) openTool(); };
function openTool() {
  const name = moment.tool;
  if (!tools[name]) { host.append(tools[name] = el('iframe', { title: name === 'app' ? 'App Builder' : 'Site Builder', srcdoc: parts[name] })); return; }
  if (!ready[name]) return;
  const w = tools[name].contentWindow;
  if (name === 'app') w.mockOpen(parts.apps[moment.app || choice], 'design', choice === 'quiz' ? 'Quiz' : '');
  else w.mockOpen(parts.sites[moment.choices.length ? choice : moment.site], moment.pick, moment.view);
}
go(MOMENTS[Number(location.hash.slice(1)) - 1] || MOMENTS[5]);
