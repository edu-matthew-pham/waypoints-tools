// The event text guide's section apps (14 Dec 2026, Matthew: "this feels abstract"): one small real app per section
// of the guide (guide-src/guide.yml; the page is guide/index.html), so each section shows its example as event text
// (printed from the app, never typed), a picture of the app after its button is pressed, and a Try it link.
// GUIDE_APPS[id] = { app, steps }: steps are what tools/guide-pictures.mjs does in the running app before its picture
// ({ click: 'Name' }, { draw: 'Name' }, { type: ['Name', 'text'] }). Checked by tests/block-try.test.js.
import { eventLines, functionLines } from './event-text.js';

const I = (id, x, y, w, h, text = '', more = {}) => ({ id, x, y, w, h, text, visible: true, vars: {}, ...more });
const O = (name, kind, inst) => ({ name, kind, instanceVars: [], instances: [inst] });
const E = (id, conds, actions, children = [], extra = {}) => ({ id, else: false, conds, actions, children, ...extra });
const click = (target) => ({ type: 'onClicked', target });
const say = (target, value) => ({ type: 'setText', target, value });
const button = (name, y, text, x = 24, w = 342) => O(name, 'button', I('b_' + name, x, y, w, 48, text));
const label = (name, y, text = '', h = 36) => O(name, 'text', I('t_' + name, 24, y, 342, h, text));
const app = (name, variables, objects, events, more = {}) => ({ version: 2, name, device: 'phone', features: { level: 4 }, variables, screens: [{ id: 's1', name: 'Home', objects, events }], ...more });
const JOURNAL = { name: 'journal', value: ['Walked the dog', 'Read a book'] };

export const GUIDE_APPS = {
  happen: {
    steps: [{ click: 'SaveButton' }],
    app: app('Make something happen', [], [label('Message', 24, 'Not saved yet'), button('SaveButton', 80, 'Save')],
      [E('e1', [click('SaveButton')], [say('Message', '"Saved!"')])]),
  },
  screen: {
    steps: [{ click: 'DarkButton' }],
    app: app('Change what is on screen', [], [label('Title', 24, 'Good night'), O('Star', 'image', I('i_star', 155, 80, 80, 80, '', { image: 'star', visible: false })), button('DarkButton', 180, 'Dark mode')],
      [E('e1', [click('DarkButton')], [{ type: 'setBackground', value: '"#1d2430"' }, { type: 'setColour', target: 'Title', value: '"white"' }, { type: 'setVisible', visible: 'show', target: 'Star' }])]),
  },
  remember: {
    steps: [{ click: 'AddButton' }, { click: 'AddButton' }, { click: 'AddButton' }],
    app: app('Remember things', [{ name: 'minutes', value: 0 }], [label('TotalText', 24, '0 minutes'), button('AddButton', 80, '+10 minutes')],
      [E('e1', [click('AddButton')], [{ type: 'addTo', var: 'minutes', value: '10' }, say('TotalText', '"{minutes} minutes"')])]),
  },
  decide: {
    steps: [{ click: 'AddButton' }, { click: 'AddButton' }, { click: 'AddButton' }],
    app: app('Make decisions', [{ name: 'minutes', value: 0 }], [label('TotalText', 24, '0 minutes'), label('Message', 64, ''), button('AddButton', 120, '+10 minutes')],
      [E('e1', [click('AddButton')], [{ type: 'addTo', var: 'minutes', value: '10' }, say('TotalText', '"{minutes} minutes"')], [
        E('e2', [{ type: 'compareVar', var: 'minutes', op: '≥', value: '30' }], [say('Message', '"Goal reached!"')]),
        E('e3', [], [say('Message', '"Keep going"')], [], { else: true }),
      ])]),
  },
  lists: {
    steps: [{ click: 'AddButton' }],
    app: app('Lists', [JOURNAL], [O('Entry', 'input', I('n_entry', 24, 24, 342, 44, 'Fed the cat')), button('AddButton', 80, 'Add'), label('CountText', 140, '2 entries'), O('Entries', 'list', I('l_entries', 24, 180, 342, 150, '', { source: 'journal' }))],
      [E('e1', [click('AddButton')], [{ type: 'listAdd', list: 'journal', value: 'Entry.text' }, say('CountText', '"{count(journal)} entries"')])]),
  },
  tables: {
    steps: [{ click: 'AddButton' }],
    app: app('Tables', [{ name: 'songs', table: { fields: [{ name: 'title', type: 'text' }, { name: 'length', type: 'number' }] }, value: [{ title: 'Morning', length: 3 }, { title: 'Rain', length: 5 }] }],
      [O('SongName', 'input', I('n_song', 24, 24, 342, 44, 'Bounce')), button('AddButton', 80, 'Add song'), O('SongTable', 'table', I('g_songs', 24, 140, 342, 190, '', { source: 'songs', columns: '' })), label('Tip', 340, 'Click a song to remove it.', 30)],
      [E('e1', [click('AddButton')], [{ type: 'tableAdd', table: 'songs', values: { title: 'SongName.text', length: '3' } }]),
        E('e2', [{ type: 'onItemClicked', target: 'SongTable' }], [{ type: 'tableRemove', table: 'songs', index: 'SongTable.clickedIndex' }])]),
  },
  repeat: {
    steps: [{ click: 'ShowButton' }],
    app: app('Repeat and timing', [{ name: 'journal', value: ['Walked the dog', 'Read a book', 'Fed the cat'] }], [button('ShowButton', 24, 'Show my journal'), label('Out', 84, '', 80)],
      [E('e1', [click('ShowButton')], [say('Out', '""')], [E('e2', [{ type: 'forEach', list: 'journal' }], [say('Out', '"{Out.text}✓ {item}  "')])])]),
  },
  media: {
    steps: [{ click: 'RedButton' }, { draw: 'Pad' }],
    app: app('Pictures, sounds, drawing and camera', [], [O('Pad', 'drawing', I('d_pad', 24, 24, 342, 200, '', { color: '#222222', pen: 4, background: '' })),
      button('RedButton', 236, 'Red pen', 24, 165), button('ClearButton', 236, 'Clear', 201, 165)],
      [E('e1', [click('RedButton')], [{ type: 'setPenColour', target: 'Pad', value: '"#d33a2c"' }, { type: 'setPenSize', target: 'Pad', value: '8' }]),
        E('e2', [click('ClearButton')], [{ type: 'clearDrawing', target: 'Pad' }])]),
  },
  functions: {
    steps: [{ click: 'SaveButton' }],
    app: app('Functions', [JOURNAL], [O('Entry', 'input', I('n_entry', 24, 24, 342, 44, 'Fed the cat')), button('SaveButton', 80, 'Save'), label('CountText', 140, '2 entries'), O('Entries', 'list', I('l_entries', 24, 180, 342, 150, '', { source: 'journal' }))],
      [E('e1', [click('SaveButton')], [{ type: 'callFunction', fn: 'SaveEntry', args: { text: 'Entry.text' } }])],
      { functions: [{ id: 'f1', name: 'SaveEntry', params: ['text'], events: [E('f1e', [], [{ type: 'listAdd', list: 'journal', value: 'text' }, say('CountText', '"{count(journal)} entries"')])] }] }),
  },
  screens: {
    steps: [{ click: 'NextButton' }],
    app: {
      version: 2, name: 'Screens', device: 'phone', features: { level: 4 }, variables: [],
      screens: [
        { id: 's1', name: 'Home', objects: [label('Hello', 24, 'Ready for the quiz?'), button('NextButton', 80, 'Start')], events: [E('e1', [click('NextButton')], [{ type: 'goToScreen', screen: 's2' }])] },
        { id: 's2', name: 'Quiz', objects: [label('Question', 24, 'Question 1 of 5'), button('Answer', 80, 'Show the answer')], events: [] },
      ],
    },
  },
};

/** A section app's event text: its first screen's events, then any function, as the Text view prints them. */
export function guideAppText(project) {
  const screens = project.screens || [];
  const lines = eventLines(screens[0].events, screens);
  for (const f of project.functions || []) lines.push('', ...functionLines(f, screens));
  return lines.join('\n');
}
