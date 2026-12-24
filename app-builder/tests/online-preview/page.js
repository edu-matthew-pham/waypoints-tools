// Try online data before it's in App Builder: the real setup window, loader, engine and player, around one made-up app,
// Club fixtures. Built into one page by tools/online-preview.mjs; the browser tests use it too.
import { h } from '../../src/ui/dom.js';
import { Player, localStore } from '../../src/player.js';
import { OnlineData, stateText } from '../../src/online-loader.js';
import { useSource, isOnline, PROTOTYPE_NOTE } from '../../src/core/online-source.js';
import { openMadeUp } from '../../src/ui/made-up-dialog.js';
import { openOnlineSetup } from '../../src/ui/online-setup.js';

const KEEP = 'appbuilder.online-preview';
const fields = ['date', 'team', 'against', 'place', 'start'].map((name) => ({ name, type: 'text' }));
const example = () => ({
  name: 'Club fixtures',
  variables: [{ name: 'Fixtures', table: { fields }, value: [{ date: '2027-02-06', team: 'Example', against: 'Example team', place: 'Example oval', start: '9:00' }] }],
  screens: [{ id: 's1', name: 'Home', objects: [
    { name: 'Search', kind: 'input', instances: [{ id: 'search', x: 20, y: 20, w: 300, text: '', placeholder: 'Search the fixtures' }] },
    { name: 'FixtureList', kind: 'table', instances: [{ id: 'list', x: 20, y: 80, w: 700, h: 340, source: 'Fixtures' }] },
  ], events: [{ id: 'e1', else: false, conds: [{ type: 'onChanged', target: 'Search' }], actions: [{ type: 'filterView', target: 'FixtureList', field: '"any"', op: 'contains', value: 'Search.text' }], children: [] }] }],
});
let project = example();
try { project.variables = JSON.parse(localStorage.getItem(KEEP)) || project.variables; } catch { /* start fresh */ }
const table = () => project.variables[0];

const host = h('div', { class: 'stage-host' }), status = h('span', { role: 'status', id: 'state' }), why = h('p', { class: 'muted', id: 'why' });
const note = h('p', { class: 'online-warn', id: 'note' }, PROTOTYPE_NOTE);
const refresh = h('button', { class: 'btn', id: 'refresh', onclick: () => online.refresh('Fixtures') }, 'Refresh');
const player = new Player(host, { store: localStore(KEEP) });
const online = new OnlineData({ store: localStore(KEEP), onState: (name, s) => {
  status.textContent = stateText(name, s); why.textContent = s.problem?.message || '';
  refresh.textContent = s.phase === 'old' || s.phase === 'none' ? 'Try again' : 'Refresh'; refresh.disabled = s.phase === 'loading' || s.phase === 'example';
} });
const start = () => {
  note.hidden = !table().source?.prototype;
  refresh.hidden = !isOnline(table()); status.textContent = isOnline(table()) ? '' : 'These rows are made up. Set up a sheet to see its rows here.'; why.textContent = '';
  player.start(online.prepare(project)); online.begin(player.rt, project);
};
document.getElementById('app').replaceChildren(h('main', { class: 'preview' },
  h('h1', {}, 'Try a Google Sheet in App Builder'),
  h('p', {}, 'This isn’t in App Builder yet. It’s the real setup window and a small app, Club fixtures, that reads your sheet.'),
  h('p', {}, h('button', { class: 'btn primary', id: 'setup', onclick: () => openOnlineSetup({ table: table(), onDone: (r) => {
    useSource(table(), r); localStorage.setItem(KEEP, JSON.stringify(project.variables)); start();
  } }) }, 'Set up a Google Sheet…'), ' ',
  h('button', { class: 'btn', id: 'made', onclick: () => openMadeUp({ table: table(), project, onRows: (rows, replace) => {
    const v = table(); v.value = replace ? rows : [...v.value, ...rows]; localStorage.setItem(KEEP, JSON.stringify(project.variables)); start();
  } }) }, 'Made-up rows…'), ' ',
  h('button', { class: 'btn', id: 'again', onclick: () => { online.stop(); Object.keys(localStorage).filter((k) => k.startsWith(KEEP)).forEach((k) => localStorage.removeItem(k)); project = example(); start(); } }, 'Start again')),
  h('p', {}, status, ' ', refresh), why, note, host));
start();
