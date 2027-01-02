// "Try it" apps for the event text guide (13 Dec 2026, like W3Schools' Try it Yourself): one small working app per
// block example (src/core/block-examples.js), opened from the guide in App Builder by a share link (#open=…). Each app
// has the line it shows as its title, a hint saying what to do, the objects the line names, and usually a Try it
// button and a Show line that says what changed. Built from the same examples the tests check; where an example's value
// wouldn't show anything (white on white, a link to nowhere), the app uses a value that does, and its title says so.
// tryApp(kind, item) -> project, or null where a link can't carry what it needs (an Embed's page, a video file).
// Checked by tests/block-try.test.js (every app is valid, and its line is in it) and tests/browser/block-try.test.mjs.
import { EXTENSIONS } from './extensions.js';
import { lineText } from './event-text.js';
import { EXAMPLE_SCREENS } from './block-examples.js';
import { newBehaviour } from './behaviours.js';
import { entryFor } from './catalog.js';
import { BUILTIN_IMAGES } from './assets.js';

const W = 390;
const I = (id, x, y, w, h, text = '', more = {}) => ({ id, x, y, w, h, text, visible: true, vars: {}, ...more });
const O = (name, kind, inst, instanceVars = []) => ({ name, kind, instanceVars, instances: [inst] });
const E = (id, conds, actions, children = [], extra = {}) => ({ id, else: false, conds, actions, children, ...extra });
const ELSE = (id, actions) => E(id, [], actions, [], { else: true });
const click = (target) => ({ type: 'onClicked', target });
const text = (target, value) => ({ type: 'setText', target, value });

// The objects the examples name, laid out for a phone between the hint and the Show line.
const WORLD = {
  TryIt: () => O('TryIt', 'button', I('o_try', 24, 600, 342, 52, 'Try it')),
  Show: () => O('Show', 'text', I('o_show', 24, 530, 342, 56, '')),
  SaveButton: () => O('SaveButton', 'button', I('o_save', 24, 150, 342, 52, 'Save')),
  SongTitle: () => O('SongTitle', 'input', I('o_songtitle', 24, 336, 342, 44, '', { savesTo: 'songs.title' })),
  SaveSong: () => O('SaveSong', 'button', I('o_savesong', 24, 396, 163, 48, 'Save')),
  RemoveSong: () => O('RemoveSong', 'button', I('o_removesong', 203, 396, 163, 48, 'Remove')),
  Message: () => O('Message', 'text', I('o_msg', 24, 150, 342, 40, 'Hello')),
  Name: () => O('Name', 'input', I('o_name', 24, 210, 342, 44, 'Sam')),
  CardPicture: () => O('CardPicture', 'image', I('o_pic', 145, 270, 100, 100, '', { image: 'star' })),
  Card: () => O('Card', 'shape', I('o_card', 145, 270, 100, 100, '', { color: '#2f6fdd' })),
  Timer: () => O('Timer', 'text', I('o_timer', 24, 170, 342, 60, '')),
  Flashcard: () => { const o = O('Flashcard', 'button', I('o_flash', 24, 160, 342, 60, 'France')); o.instances.push(I('o_flash2', 24, 232, 342, 60, 'Peru')); ['Paris', 'Lima'].forEach((back, i) => { o.instances[i]['Flips.back'] = back; }); return o; },
  Answer: () => { const o = O('Answer', 'button', I('o_answer', 24, 160, 342, 48, 'Paris')); o.instances.push(I('o_answer2', 24, 220, 342, 48, 'Rome'), I('o_answer3', 24, 280, 342, 48, 'Lima')); return o; },
  Desk: () => O('Desk', 'shape', I('o_desk', 150, 300, 90, 56, '', { color: '#2f6fdd' })),
  Bin: () => O('Bin', 'container', I('o_bin', 95, 390, 200, 124, '', { layout: 'free' })),
  BedJob: () => O('BedJob', 'toggle', I('o_bed', 24, 160, 342, 44, 'Make my bed', { on: false, look: 'switch' })),
  Volume: () => O('Volume', 'slider', I('o_vol', 24, 170, 342, 40, '', { min: 0, max: 100, value: 10 })),
  NoteGrid: () => O('NoteGrid', 'grid', I('o_notes', 24, 170, 342, 120, '', { source: 'notes' })),
  CardPanel: () => O('CardPanel', 'container', I('o_panel', 24, 160, 342, 100, '', { layout: 'free' })),
  PanelTitle: () => O('PanelTitle', 'text', I('o_panel_title', 12, 12, 250, 34, 'Player card', { parent: 'o_panel' })),
  ReportPanel: () => O('ReportPanel', 'container', I('o_report', 24, 160, 342, 100, '', { layout: 'free' })),
  ReportTitle: () => O('ReportTitle', 'text', I('o_report_title', 12, 12, 250, 34, 'Broken window', { parent: 'o_report' })),
  Clubs: () => O('Clubs', 'ticklist', I('o_clubs', 24, 150, 342, 128, '', { label: 'Clubs', options: 'Chess, Art, Band', chosen: [], source: '', field: '' })),
  Mood: () => O('Mood', 'dropdown', I('o_mood', 24, 170, 342, 42, '', { options: 'Calm, Happy, Excited', value: 'Calm', source: '' })),
  Pages: () => O('Pages', 'tabs', I('o_tabs', 24, 170, 342, 44, '', { tabs: 'Overview, Details, Settings', value: 'Overview', index: 0 })),
  Pad: () => O('Pad', 'drawing', I('o_pad', 24, 150, 342, 220, '', { color: '#222222', pen: 4, background: '' })),
  Piano: () => O('Piano', 'piano', I('o_piano', 24, 160, 342, 150, '', { instrument: 'Piano', noteNames: true, midiKeyboard: false })),
  Camera: () => O('Camera', 'photo', I('o_cam', 24, 150, 342, 220, '', { shutter: true })),
  Mic: () => O('Mic', 'recorder', I('o_mic', 24, 160, 342, 60, '')),
  Cheer: () => O('Cheer', 'sound', I('o_cheer', 24, 160, 342, 54, '', { sound: 'win', player: true })),
  Results: () => O('Results', 'list', I('o_res', 24, 150, 342, 220, '', { source: 'journal' })),
  SongTable: () => O('SongTable', 'table', I('o_songs', 24, 150, 342, 220, '', { source: 'songs', columns: '' })),
  TownMap: () => O('TownMap', 'map', I('o_map', 24, 150, 342, 300, '', { source: 'towns', titleField: 'town', latField: '', lonField: '', lat: 0, lon: 0, zoom: 0 })),
  Bookings: () => O('Bookings', 'calendar', I('o_cal', 24, 150, 342, 370, '', { source: 'bookings', dateField: '', endField: '', timeField: '', titleField: '', colourField: '', rowField: '', rows: '', view: 'month', date: '2027-02-10', weekStarts: 'Monday', viewButtons: true })),
  CodeScanner: () => O('CodeScanner', 'scanner', I('o_scan', 24, 150, 342, 330, '')),
  PlanPdf: () => O('PlanPdf', 'pdf', I('o_pdf', 24, 150, 342, 330, '', { file: '', source: '', fills: '', allowOpen: true })),
  RoomBit: () => O('RoomBit', 'microbit', I('o_bit', 24, 150, 342, 270, '', { pretend: true })),
  Forecast: () => O('Forecast', 'table', I('o_fc', 24, 150, 342, 300, '', { source: 'forecast', columns: '' })),
  AnswerBox: () => O('AnswerBox', 'codebox', I('o_answer', 24, 150, 342, 340, 'const total = 3 + 4;\nconsole.log(total);', { language: 'javascript', source: '', look: 'full' })),
  Photos: () => O('Photos', 'gallery', I('o_photos', 24, 150, 342, 220, '', { source: 'album', pictureField: 'photo', titleField: 'code', cols: 3, opens: true })),
  Chore: () => O('Chore', 'button', I('o_chore', 24, 160, 342, 52, 'Walk the dog', { vars: { done: 0 } }), [{ name: 'done', value: 0 }]),
};
// a form for one row of songs, under the table that shows them
const FORM = { objs: ['SongTable', 'SongTitle', 'SaveSong', 'RemoveSong'], vars: ['songs'], has: { SongTable: [['opensForm']], SaveSong: [['checksForm'], ['savesForm', { table: 'songs', then: 'new' }]], RemoveSong: [['removesRow', { table: 'songs' }]] }, place: { SongTable: [24, 140, 342, 180] } };
const VARS = {
  towns: { name: 'towns', table: { fields: [{ name: 'town', type: 'text' }, { name: 'lat', type: 'number' }, { name: 'lon', type: 'number' }] }, value: [{ town: 'Ballarat', lat: -37.56, lon: 143.86 }, { town: 'Bendigo', lat: -36.76, lon: 144.28 }, { town: 'Geelong', lat: -38.15, lon: 144.36 }] },
  bookings: { name: 'bookings', table: { fields: [{ name: 'date', type: 'text' }, { name: 'time', type: 'text' }, { name: 'what', type: 'text' }] }, value: [{ date: '2027-02-09', time: '09:30', what: 'Haircut' }, { date: '2027-02-11', time: '14:00', what: 'Colour' }, { date: '2027-02-16', time: '', what: 'Stocktake' }] },
  forecast: { name: 'forecast', table: { fields: [{ name: 'date', type: 'text' }, { name: 'high', type: 'number' }, { name: 'sky', type: 'text' }] }, value: [] },
  album: { name: 'album', table: { fields: [{ name: 'code', type: 'text' }, { name: 'photo', type: 'picture' }] }, value: [{ code: 'P1', photo: 'star' }, { code: 'P2', photo: 'heart' }] },
  dark: { name: 'dark', value: false }, minutes: { name: 'minutes', value: 0 }, goal: { name: 'goal', value: 30 },
  total: { name: 'total', value: 4 }, choice: { name: 'choice', value: 'win' }, count: { name: 'count', value: 0 },
  journal: { name: 'journal', value: ['Walked the dog', 'Read a book', 'Practised violin', 'Fed the cat'] },
  notes: { name: 'notes', value: [['C', 'D'], ['E', 'F']] },
  songs: { name: 'songs', table: { fields: [{ name: 'title', type: 'text' }, { name: 'length', type: 'number' }] },
    value: [{ title: 'Morning', length: 3 }, { title: 'Rain', length: 5 }, { title: 'Bounce', length: 2 }] },
};

// What each block's app needs. objs and vars by name; hint: what to do; watch: a formula the Show line keeps showing;
// blank: the box that starts empty; events: the app's events (default below); use: the item the app runs (default: the example); tryText: the button.
const happened = (what) => [{ type: 'addTo', var: 'count', value: '1' }, text('Show', `"${what} {count} time(s)"`)];
const check = () => [E('k1', [{ type: 'everyTick' }], [], [E('k2', [CHECK], [text('Show', '"It\'s true"')]), ELSE('k3', [text('Show', '"It\'s false"')])])];
const CHECK = Symbol('check'); // replaced by the block itself
const loop = (each) => [E('l1', [click('TryIt')], [text('Show', '""')], [E('l2', [CHECK], [text('Show', each)])])];

const LONG = 'function LongSongs(songs) {\n  return songs.filter((song) => song.length > 2);\n}\n';
const LONG_CALL = { type: 'callFunction', fn: 'LongSongs', args: { songs: 'songs' } };

const RECIPES = {
  // ---- triggers: the block, then count it ----
  onStart: { hint: 'Press ▶ to run: the screen starts once.', events: [E('t1', [CHECK], happened('The screen started'))] },
  onClicked: { objs: ['SaveButton'], hint: 'Run it and click Save.' },
  onChanged: { objs: ['Name'], hint: 'Run it and type in the box.', events: [E('t1', [CHECK], [text('Show', '"You typed: {Name.text}"')])] },
  onPressed: { objs: ['Pad'], hint: 'Run it and press on the drawing space.' },
  onReleased: { objs: ['Pad'], hint: 'Run it, press on the drawing space and let go.' },
  onDragged: { objs: ['Card'], hint: 'Run it and drag the box. It has no behaviour, so these events move it.',
    events: [E('t1', [CHECK], [{ type: 'setSize', target: 'Card', prop: 'x', value: 'Pointer.x - 50' }, { type: 'setSize', target: 'Card', prop: 'y', value: 'Pointer.y - 50' }, text('Show', '"The pointer is at {Pointer.x}, {Pointer.y}"')])] },
  onDropped: { objs: ['Card'], hint: 'Run it, drag the box and let go.', draggable: '' },
  onDroppedOn: { objs: ['Card', 'Bin'], hint: 'Run it and drag the box into the dashed one.', draggable: 'Bin', place: { Card: [145, 180, 100, 100] } },
  onCountedDown: { objs: ['Timer'], hint: 'Run it and wait 5 seconds.', has: { Timer: [['countsDown', { from: 5 }]] } },
  onReordered: { objs: ['Results'], vars: ['journal'], hint: 'Run it and drag a row by its grip.', has: { Results: [['reorders']] }, events: [E('t1', [CHECK], [text('Show', '"First is {journal[0]}"')])] },
  isChosen: { objs: ['Answer'], hint: 'Run it, choose an answer, then press Try it.', has: { Answer: [['oneChosen']] }, events: [E('t1', [click('TryIt')], [text('Show', '"Nothing yet"')], [E('t2', [CHECK], [text('Show', '"It picked {Answer.text}"')])])] },
  isFlipped: { objs: ['Flashcard'], hint: 'Run it, turn a card over, then press Try it.', has: { Flashcard: [['flips']] }, events: [E('t1', [click('TryIt')], [text('Show', '"None yet"')], [E('t2', [CHECK], [text('Show', '"Its back says {Flashcard.Flips.back}"')])])] },
  hasTicked: { objs: ['Clubs'], hint: 'Run it and tick some clubs, Chess too.' },
  setTicked: { objs: ['Clubs'], hint: 'Run it, tick some clubs, then press Try it.', watch: '"Ticked: {Clubs.chosen}"' },
  formPassed: { objs: ['Name', 'SaveButton'], blank: 'Name', hint: 'Run it and click Save with the box empty. Fill it in and click Save again.', has: { Name: [['mustBeFilledIn']], SaveButton: [['checksForm']] },
    events: [E('t1', [{ type: 'onClicked', target: 'SaveButton' }], [text('Show', '"Not saved yet"')], [E('t2', [CHECK], [text('Show', '"Saved {Name.text}"')])])] },
  onFormSaved: { ...FORM, hint: 'Run it, type a song and click Save. Click a song to change it.', events: [E('t1', [CHECK], [text('Show', '"Saved {songs[SaveSong.SavesForm.place].title}"')])] },
  onToggled: { objs: ['BedJob'], hint: 'Run it and switch it.' },
  onSlid: { objs: ['Volume'], hint: 'Run it and move the slider.', events: [E('t1', [CHECK], [text('Show', '"Volume: {Volume.value}"')])] },
  onChosen: { objs: ['Mood'], hint: 'Run it and pick an option.', events: [E('t1', [CHECK], [text('Show', '"Mood: {Mood.value}"')])] },
  onTabChanged: { objs: ['Pages'], hint: 'Run it and click a different tab.', events: [E('t1', [CHECK], [text('Show', '"Tab: {Pages.value}"')])] },
  onSubmitted: { objs: ['Name'], hint: 'Run it, type a name and press Enter.', events: [E('t1', [CHECK], [text('Show', '"Hello {Name.text}!"')])] },
  onDrawn: { objs: ['Pad'], hint: 'Run it and draw a line.' },
  onPhotoTaken: { objs: ['Camera'], hint: 'Run it and take a photo (your browser asks to use the camera).' },
  onRecorded: { objs: ['Mic'], hint: 'Run it, record a few words and stop (your browser asks to use the microphone).' },
  onEmbedSends: null,
  onPianoPlayed: { objs: ['Piano'], hint: 'Run it and play a key.', events: [E('t1', [CHECK], [text('Show', '"You played {Piano.noteName}, note {Piano.note}"')])] },
  onMidiNote: null,
  onMidiNoteOff: null,
  onMidiCC: null,
  onModelReady: null,
  onKey: { hint: 'Run it, click the app, then press Space.' },
  onKeyUp: { hint: 'Run it, click the app, then press and let go of the Up arrow.' },
  keyHeld: { hint: 'Run it, click the app, then hold Space down: it says true while you hold it.' },
  onEnded: { objs: ['Cheer'], hint: 'Run it and play the sound to the end.' },
  onEvery: { hint: 'Run it and wait.' },
  onAfter: { hint: 'Run it and wait 2 seconds.' },
  onDayClicked: { objs: ['Bookings'], vars: ['bookings'], hint: 'Run it and tap a day.', events: [E('t1', [CHECK], [text('Show', '"You tapped {Bookings.clickedDate}"')])] },
  onScanned: { objs: ['CodeScanner'], hint: 'Run it, type a code and press OK, or choose a picture of one.', events: [E('t1', [CHECK], [text('Show', '"It says {CodeScanner.code}"')])] },
  onPdfMarked: { objs: ['PlanPdf'], hint: 'Run it, open a PDF, pick Pin or Box, and mark the page.', events: [E('t1', [CHECK], [text('Show', '"Mark added on page {PlanPdf.page}"')])] },
  onPdfMarkClicked: { objs: ['PlanPdf'], hint: 'Run it, open a PDF with marks, and tap a mark.', events: [E('t1', [CHECK], [text('Show', '"Clicked row {PlanPdf.selectedRow}"')])] },
  onPdfBoxed: { objs: ['PlanPdf'], hint: 'Run it, open a PDF, pick Box, drag over text, and press Confirm.', events: [E('t1', [CHECK], [text('Show', '"Boxed: {PlanPdf.words}"')])] },
  onPdfOpened: { objs: ['PlanPdf'], hint: 'Run it and press Open PDF to choose a PDF from your device.', events: [E('t1', [CHECK], [text('Show', '"Opened {PlanPdf.file}"')])] },
  onShaken: { objs: ['RoomBit'], hint: 'Run it, press Pretend micro:bit, then Shake.', events: [E('t1', [CHECK], happened('Shakes:'))] },
  onSent: { objs: ['RoomBit'], hint: 'This one needs a micro:bit with a program of your own, such as one from MakeCode.', events: [E('t1', [CHECK], [text('Show', '"{RoomBit.sentName} is {RoomBit.sentValue}"')])] },
  onEdited: { objs: ['SongTable'], vars: ['songs'], set: { SongTable: { edits: 'length' } }, hint: 'Run it, change a length, then press Enter.', events: [E('t1', [CHECK], [text('Show', '"{SongTable.clickedItem.title} is now {SongTable.clickedItem.length}"')])] },
  onItemClicked: { objs: ['Results'], vars: ['journal'], hint: 'Run it and click an item.',
    events: [E('t1', [CHECK], [text('Show', '"You clicked {Results.clickedItem} (position {Results.clickedIndex})"')])] },
  everyTick: { hint: 'Run it: every tick is many times a second.', events: [E('t1', [CHECK], happened('Ticks so far:'))] },
  triggerOnce: { vars: ['minutes', 'goal'], tryText: '+10 minutes', hint: 'Run it and press +10 until minutes reaches goal: it cheers once, not every tick.',
    watch: '"Minutes: {minutes} of {goal}. Cheers: {count}"',
    events: [E('t1', [click('TryIt')], [{ type: 'addTo', var: 'minutes', value: '10' }]), E('t2', [{ type: 'compareVar', var: 'minutes', op: '≥', value: 'goal' }, CHECK], [{ type: 'addTo', var: 'count', value: '1' }])] },
  // ---- loops: run them from Try it ----
  forEachRow: { vars: ['songs'], hint: 'Run it and press Try it: once for each row.', events: loop('"{Show.text} {row.title} ·"') },
  // code parts: a small function in JavaScript, so nothing has to load first
  onCodeFinished: { vars: ['songs'], code: LONG, hint: 'Run it and press Try it. LongSongs gives back the songs over 2 minutes.', events: [E('a1', [click('TryIt')], [LONG_CALL]), E('t1', [CHECK], [text('Show', '"Found {count(LongSongs.result)} long songs"')])] },
  onCodeFailed: { vars: ['songs'], code: LONG.replace('filter', 'filtr'), hint: 'Run it and press Try it. Its code has a spelling mistake, so it fails.', events: [E('a1', [click('TryIt')], [LONG_CALL]), E('t1', [CHECK], [text('Show', 'LongSongs.problem')])] },
  onBoxFinished: { objs: ['AnswerBox'], hint: 'Run it and press Run in the Code box.', events: [E('t1', [CHECK], [text('Show', '"It printed {AnswerBox.printed}"')])] },
  onBoxFailed: { objs: ['AnswerBox'], hint: 'Run it, delete a bracket in the code, and press Run.', events: [E('t1', [CHECK], [text('Show', 'AnswerBox.problem')])] },
  runBox: { objs: ['AnswerBox'], hint: 'Run it and press Try it: the same as Run in the box.' },
  forEachResult: { vars: ['songs'], code: LONG, hint: 'Run it and press Try it: once for each row LongSongs gives back.', events: [E('a1', [click('TryIt')], [text('Show', '""'), LONG_CALL]), E('t1', [{ type: 'onCodeFinished', code: 'LongSongs' }], [], [E('t2', [CHECK], [text('Show', '"{Show.text} {row.title} ·"')])])] },
  forEach: { vars: ['journal'], hint: 'Run it and press Try it: once for each item.', events: loop('"{Show.text} {item} ·"') },
  repeat: { hint: 'Run it and press Try it: index counts 0, 1, 2.', events: loop('"{Show.text} {index}"') },
  // ---- checks: true or false, all the time ----
  listHas: { objs: ['Results'], vars: ['journal'], use: (i) => ({ ...i, value: '"Read a book"' }), tryText: 'Remove "Read a book"', hint: 'Run it, then remove the item.',
    extra: [E('x1', [click('TryIt')], [{ type: 'listRemoveValue', list: 'journal', value: '"Read a book"' }])] },
  compareVar: { vars: ['minutes', 'goal'], tryText: '+10 minutes', hint: 'Run it and press +10 until it changes.', watch: '"Minutes: {minutes}"',
    extra: [E('x1', [click('TryIt')], [{ type: 'addTo', var: 'minutes', value: '10' }])] },
  compareText: { objs: ['Name'], use: (i) => ({ ...i, target: 'Name' }), hint: 'Run it, then clear the box.' },
  compareInst: { objs: ['Chore'], hint: 'Run it and click the chore: it switches done between 0 and 1.', watch: '"done: {Chore.done}"',
    extra: [E('x1', [click('Chore')], [{ type: 'setInst', target: 'Chore', var: 'done', value: '1 - Chore.done' }])] },
  isOn: { objs: ['BedJob'], hint: 'Run it and switch it.' },
  isPlaying: { objs: ['Cheer'], hint: 'Run it and play the sound.' },
  compareValues: { vars: ['total'], tryText: 'Add 1 to total', hint: 'Run it and add 1 until it changes.', watch: '"Total: {total}"',
    extra: [E('x1', [click('TryIt')], [{ type: 'addTo', var: 'total', value: '1' }])] },
  // ---- actions: Try it runs the block ----
  setText: { objs: ['Name', 'Message'], hint: 'Run it, type a name and press Try it.' },
  setImage: { objs: ['CardPicture'] },
  setImageFrom: { objs: ['Pad', 'CardPicture'], hint: 'Run it, draw something, then press Try it.', place: { CardPicture: [145, 400, 100, 100] } },
  setPianoInstrument: { objs: ['Piano'], hint: 'Run it, play a key, press Try it, then play again. It sounds like an organ.' },
  highlightNote: { objs: ['Piano'], hint: 'Run it and press Try it. Watch the E key.' },
  clearHighlights: { objs: ['Piano'], hint: 'Run it, play a few keys to mark them, then press Try it.', events: [E('t1', [{ type: 'onPianoPlayed', target: 'Piano' }], [{ type: 'highlightNote', target: 'Piano', note: 'Piano.note' }]), E('t2', [click('TryIt')], [CHECK])] },
  clearDrawing: { objs: ['Pad'], hint: 'Run it, draw, then press Try it.' },
  undoDrawing: { objs: ['Pad'], hint: 'Run it, draw a few lines, then press Try it.' },
  setColour: { objs: ['Card'] },
  setBackground: { use: (i) => ({ ...i, value: '"gold"' }) },
  setPenColour: { objs: ['Pad'], hint: 'Run it, press Try it, then draw.' },
  setPenSize: { objs: ['Pad'], hint: 'Run it, press Try it, then draw.' },
  setDrawingBackground: { objs: ['Camera', 'Pad'], hint: 'Run it, take a photo, then press Try it.', place: { Camera: [24, 140, 160, 160], Pad: [206, 140, 160, 160] } },
  takePhoto: { objs: ['Camera'], hint: 'Run it and press Try it (your browser asks to use the camera).' },
  playSound: { objs: ['Cheer'] },
  stopSound: { objs: ['Cheer'], hint: 'Run it, play the music, then press Try it.', sound: 'calm' },
  playNote: { hint: 'Run it and press Try it to hear middle C (note 60).' },
  stopNote: { hint: 'Run it and press Try it to stop a held note.' },
  playDrum: { hint: 'Run it and press Try it to hear a kick drum.' },
  setSynthWave: { hint: 'Run it and press Try it to change the synth waveform.' },
  setSound: { objs: ['Cheer'], hint: 'Run it, press Try it, then play the sound.', sound: 'chime' },
  setSoundNamed: { objs: ['Cheer'], vars: ['choice'], hint: 'Run it, press Try it, then play the sound. choice holds "win".', sound: 'chime', use: (i) => ({ ...i, name: 'Sounds[choice]' }) },
  setVideo: null,
  sendToEmbed: null,
  openLink: { use: (i) => ({ ...i, link: '"https://tutorials.learningwaypoints.com/"' }), hint: 'Run it and press Try it: the page opens in a new tab.' },
  openEmail: { hint: 'Run it and press Try it. Your email app opens with it filled in. Nothing is sent.' },
  openCall: { hint: 'Run it on a phone and press Try it. The phone app opens with the number in it.' },
  openText: { hint: 'Run it on a phone and press Try it. The messages app opens with it filled in.' },
  classifyPicture: null,
  setSize: { objs: ['Card'] },
  setOn: { objs: ['BedJob'], hint: 'Run it, switch it on, then press Try it.' },
  setEnabled: { objs: ['SaveButton'], hint: 'Run it, press Try it, then try to click Save.', watch: '"Save is on: {SaveButton.enabled}"' },
  setDraggable: { objs: ['Card'], hint: 'Run it and drag the box. Press Try it, then try to drag it again.', draggable: '', watch: '"Can be dragged: {Card.Draggable.enabled}"' },
  setSecondsRemaining: { objs: ['Timer'], hint: 'Run it and press Try it: the time changes, and goes on counting.', has: { Timer: [['countsDown', { from: 60 }]] } },
  setCountsDown: { objs: ['Timer'], hint: 'Run it and press Try it: the time stops.', has: { Timer: [['countsDown', { from: 60 }]] } },
  setChosen: { objs: ['Answer'], hint: 'Run it, choose an answer, then press Try it.', has: { Answer: [['oneChosen']] } },
  setOneChosen: { objs: ['Answer'], hint: 'Run it and choose an answer. Press Try it, then try to change it.', has: { Answer: [['oneChosen']] } },
  setMovesWithKeys: { objs: ['Desk'], hint: 'Run it and move the desk with the arrow keys. Press Try it, then try again.', has: { Desk: [['movesWithKeys'], ['staysInside']] } },
  setStaysInside: { objs: ['Desk'], hint: 'Run it and move the desk to the edge. Press Try it, and it can go past.', has: { Desk: [['movesWithKeys'], ['staysInside']] } },
  setSnapsToGrid: { objs: ['Desk'], hint: 'Run it and drag the desk: it lands on a square. Press Try it, and it can land anywhere.', has: { Desk: [['draggable'], ['snapsToGrid', { width: 78, height: 70 }]] } },
  setFlipped: { objs: ['Flashcard'], hint: 'Run it, turn a card over, then press Try it.', has: { Flashcard: [['flips']] } },
  setBack: { objs: ['Flashcard'], hint: 'Run it and press Try it, then turn a card over.', has: { Flashcard: [['flips']] } },
  setFlips: { objs: ['Flashcard'], hint: 'Run it and turn a card over. Press Try it, then try again.', has: { Flashcard: [['flips']] } },
  setMustBeFilledIn: { objs: ['Name', 'SaveButton'], blank: 'Name', hint: 'Run it and click Save with the box empty. Press Try it, then click Save again.', has: { Name: [['mustBeFilledIn']], SaveButton: [['checksForm']] }, watch: '"Form passed: {SaveButton.ChecksForm.passed}"' },
  setHasBlanks: { objs: ['Name'], hint: 'Run it and fill in the blank. Press Try it, and it’s an ordinary box.', has: { Name: [['hasBlanks']] } },
  setPrintedPage: { objs: ['ReportPanel', 'ReportTitle'], hint: 'Press Try it, and it prints with only the app’s name round it. To see the page itself, try Print.', has: { ReportPanel: [['printedPage']] }, watch: '"Printed page on: {ReportPanel.PrintedPage.enabled}"' },
  setReorders: { objs: ['Results'], vars: ['journal'], hint: 'Run it and drag a row by its grip. Press Try it, and the grips go.', has: { Results: [['reorders']] } },
  setChecksForm: { objs: ['Name', 'SaveButton'], blank: 'Name', hint: 'Run it and click Save with the box empty. Press Try it, then click Save again.', has: { Name: [['mustBeFilledIn']], SaveButton: [['checksForm']] }, watch: '"Form passed: {SaveButton.ChecksForm.passed}"' },
  setFormPassed: { ...FORM, hint: 'Run it and click Save with the box empty, then with a song in it.', events: [E('t1', [{ type: 'onClicked', target: 'SaveSong' }], [], [E('t2', [{ type: 'compareText', target: 'SongTitle', op: '=', value: '""' }], [CHECK, text('Show', '"Type a song first"')])])] },
  setOpensForm: { ...FORM, hint: 'Run it and click a song: it opens in the box. Press Try it, and it doesn’t.' },
  setSavesForm: { ...FORM, hint: 'Run it, type a song and click Save. Press Try it, then try again.' },
  setRemovesRow: { ...FORM, hint: 'Run it and click a song, then Remove. Press Try it, then try again.' },
  setSlider: { objs: ['Volume'], use: (i) => ({ ...i, value: '90' }), watch: '"Volume: {Volume.value}"' },
  highlightGridCell: { objs: ['NoteGrid'], vars: ['notes'], hint: 'Run it and press Try it. Watch the D cell.' },
  setGridRows: { objs: ['NoteGrid'], vars: ['notes'], hint: 'Run it and press Try it to change the Grid’s labels.' },
  setChoice: { objs: ['Mood'], watch: '"Mood: {Mood.value}"' },
  setIcon: { objs: ['RoomBit'], hint: 'Run it, press Pretend micro:bit, then Try it.' },
  setCalendarDate: { objs: ['Bookings'], vars: ['bookings'], watch: '"It shows {Bookings.date}"' },
  setCalendarView: { objs: ['Bookings'], vars: ['bookings'], watch: '"It shows a {Bookings.view}"' },
  setTab: { objs: ['Pages'], watch: '"Tab: {Pages.value}"' },
  setVisible: { objs: ['CardPicture'] },
  createCopy: { objs: ['Chore'], hint: 'Run it and press Try it to spawn a new copy of Chore.' },
  createCopyWithContents: { objs: ['CardPanel', 'PanelTitle'], hint: 'Run it and press Try it to copy the panel and its label.' },
  destroy: { objs: ['Chore'], hint: 'Run it and press Try it to remove Chore from the screen.' },
  setInst: { objs: ['Chore'], watch: '"done: {Chore.done}"' },
  addToInst: { objs: ['Chore'], watch: '"done: {Chore.done}"' },
  setVar: { vars: ['dark'], watch: '"Dark: {dark}"' },
  addTo: { vars: ['minutes'], watch: '"Minutes: {minutes}"' },
  subtractFrom: { vars: ['minutes'], watch: '"Minutes: {minutes}"', start: { minutes: 10 } },
  listAdd: { objs: ['Results'], vars: ['journal'], use: (i) => ({ ...i, value: '"Swam 10 laps"' }) },
  listRemoveAt: { objs: ['Results'], vars: ['journal'], hint: 'Run it and press Try it. Keep pressing: what happens when there is no item 2?' },
  listRemoveValue: { objs: ['Results'], vars: ['journal'], use: (i) => ({ ...i, value: '"Read a book"' }) },
  listSet: { objs: ['Results'], vars: ['journal'], use: (i) => ({ ...i, value: '"Went for a run"' }) },
  listSet2D: { objs: ['Results'], vars: ['journal'], start: { journal: [[0, 0], [0, 0]] }, use: (i) => ({ ...i, row: '0', col: '1', value: '1' }) },
  resetVars: { vars: ['minutes'], tryText: 'Reset', hint: 'Run it and wait: minutes goes up each second. Reset puts it back to 0.', watch: '"Minutes: {minutes}"',
    events: [E('a1', [click('TryIt')], [CHECK]), E('a2', [{ type: 'onEvery', seconds: '1' }], [{ type: 'addTo', var: 'minutes', value: '1' }])] },
  listSort: { objs: ['Results'], vars: ['journal'] },
  listShuffle: { objs: ['Results'], vars: ['journal'] },
  listClear: { objs: ['Results'], vars: ['journal'] },
  listSetAll: { objs: ['Results'], vars: ['journal'], use: (i) => ({ ...i, value: '["First", "Second"]' }) },
  tableAdd: { objs: ['SongTable'], vars: ['songs'], use: (i) => ({ ...i, values: { title: '"New song"', length: '3' } }) },
  tableSet: { objs: ['SongTable'], vars: ['songs'], use: (i) => ({ ...i, value: '"Thunder"' }) },
  tableAddTo: { objs: ['SongTable'], vars: ['songs'], use: (i) => ({ ...i, index: '0', field: 'length', value: '1' }) },
  tableRemove: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and click a song to remove it.', use: (i) => ({ ...i, index: 'SongTable.clickedIndex' }),
    events: [E('a1', [{ type: 'onItemClicked', target: 'SongTable' }], [CHECK])] },
  tableRemoveWhere: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it: every song that matches goes.', use: (i) => ({ ...i, field: 'length', op: '>', value: '3' }) },
  tableClear: { objs: ['SongTable'], vars: ['songs'] },
  filterView: { objs: ['SongTable'], vars: ['songs'], use: (i) => ({ ...i, target: 'SongTable', field: '"title"', op: 'contains', value: '"sun"' }), hint: 'Run it and press Try it to filter SongTable without changing songs.' },
  tableShuffle: { objs: ['SongTable'], vars: ['songs'] },
  tableSort: { objs: ['SongTable'], vars: ['songs'] },
  callFunction: { objs: ['Name', 'Results'], vars: ['journal', 'count'], hint: 'Run it, type something and press Try it.', fn: true, place: { Results: [24, 270, 342, 220] } },
  nameValue: { vars: ['total'], hint: 'Run it and press Try it: NextUp doubles total, calls that twice, and gives back one more.', fn: true },
  setReturn: { vars: ['total'], hint: 'Run it and press Try it: Double gives back total * 2.', fn: true },
  goToScreen: { hint: 'Run it and press Try it.', screens: true },
  goBack: { hint: 'Run it, press Songs, then press Try it to come back.', screens: true },
  onConfirmed: { hint: 'Run it, press Try it, then click OK.', events: [E('a1', [click('TryIt')], [{ type: 'askConfirm', tag: '"clear"', message: '"Clear all?"' }]), E('t1', [CHECK], happened('Confirmed'))] },
  onBackupRestored: null,
  onTableLoaded: null, // these five need a Google Sheet or Supabase project of the reader's own
  onTableFailed: null,
  refreshTable: null,
  importAnswers: null, // needs a Google Form of the reader's own
  openForm: null,
  openSheet: null,
  showToast: { hint: 'Run it and press Try it to see a toast message.' },
  askConfirm: { hint: 'Run it and press Try it to open a confirm dialog.' },
  askInput: { hint: 'Run it and press Try it to open a prompt dialog.' },
  onAnswerPasted: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it. Copy a table from any AI chat or spreadsheet with title and length at the top, and paste it.', events: [E('t1', [click('TryIt')], [{ type: 'pasteAnswer', table: 'songs', options: {} }]), E('t2', [CHECK], [text('Show', '"There are {count(songs)} songs now"')])] },
  copyPrompt: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it, then paste into your own AI chat.' },
  pasteAnswer: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it. Paste an AI\u2019s answer, or cells from a spreadsheet, with title and length at the top.' },
  onImported: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it. Choose a CSV file with title and length on its first line.', events: [E('t1', [click('TryIt')], [{ type: 'importCsv', table: 'songs', options: {} }]), E('t2', [CHECK], [text('Show', '"There are {count(songs)} songs now"')])] },
  onLocationFound: { hint: 'Run it and press Try it. Your browser asks if it may share where you are.', events: [E('t1', [click('TryIt')], [{ type: 'findLocation' }]), E('t2', [CHECK], [text('Show', '"You’re at {Location.lat}, {Location.lon}"')])] },
  onSpeechFinished: { hint: 'Run it, turn the sound up and press Try it.', events: [E('t1', [click('TryIt')], [text('Show', '"Reading…"'), { type: 'sayAloud', words: '"Hello! This is your app."', options: {} }]), E('t2', [CHECK], [text('Show', '"Finished"')])] },
  importCsv: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it. Choose a CSV file with title and length on its first line.' },
  importText: { objs: ['Name'], hint: 'Run it, press Try it, and choose a text file.' },
  importData: { objs: ['Forecast'], vars: ['forecast'], hint: 'Run it and press Try it to get the forecast. It needs the internet.' },
  findLocation: { hint: 'Run it and press Try it. Your browser asks if it may share where you are.', events: [E('a1', [click('TryIt')], [CHECK]), E('a2', [{ type: 'onLocationFound' }], [text('Show', '"You’re at {Location.lat}, {Location.lon}"')])] },
  centreMap: { objs: ['TownMap'], vars: ['towns'], hint: 'Run it, move the map, then press Try it.' },
  openPdf: { objs: ['PlanPdf'], hint: 'Run it and press Try it to open a named PDF or link in the viewer.' },
  gotoPdfMark: { objs: ['PlanPdf'], hint: 'Run it and press Try it to jump to a row’s mark in the PDF.' },
  sayAloud: { hint: 'Run it, turn the sound up and press Try it.' },
  stopSpeech: { hint: 'Run it and press Try it. It stops as soon as it starts.', events: [E('a1', [click('TryIt')], [{ type: 'sayAloud', words: '"This is never heard."', options: {} }, CHECK, text('Show', '"Stopped"')])] },
  pauseSpeech: { hint: 'Run it and press Try it. It pauses as soon as it starts, so you hear nothing.', events: [E('a1', [click('TryIt')], [{ type: 'sayAloud', words: '"This is waiting."', options: {} }, CHECK, text('Show', '"Paused"')])] },
  resumeSpeech: { hint: 'Run it, turn the sound up and press Try it. It pauses, then carries on.', events: [E('a1', [click('TryIt')], [{ type: 'sayAloud', words: '"Hello! I paused, then carried on."', options: {} }, { type: 'pauseSpeech' }, CHECK])] },
  listenFor: { objs: ['Name'], hint: 'Run it, press Try it, and say something. Not every browser can.' },
  importPictures: { objs: ['Photos'], vars: ['album'], hint: 'Run it, press Try it, and choose some pictures.' },
  exportPictures: { objs: ['Photos'], vars: ['album'], hint: 'Run it and press Try it to download the pictures.' },
  exportCsv: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it to download songs as a .csv file.' },
  exportXlsx: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it to download songs as an Excel (.xlsx) file.' },
  exportBackup: { vars: ['songs'], hint: 'Run it and press Try it to download a JSON backup.' },
  importBackup: null,
  printShown: { objs: ['ReportPanel', 'ReportTitle', 'SongTable'], vars: ['songs'], place: { SongTable: [24, 280, 342, 200] }, use: (i) => (i.target === 'ReportPanel' ? i : { ...i, target: 'SongTable' }), hint: 'Run it and press Try it to open what it shows, ready to print.' },
  printTable: { objs: ['SongTable'], vars: ['songs'], hint: 'Run it and press Try it to open a printable table.' },
};

/** The Try it app for one block example, or null when a link can't carry it. */
export function tryApp(kind, example) {
  const r = RECIPES[example.type];
  if (r === null) return null;
  if (example.type === 'setImage' && !BUILTIN_IMAGES[example.image]) return null; // an uploaded picture: not in a link
  if (!r) throw new Error(`block-try: no recipe for ${example.type}`);
  const item = r.use ? r.use(example) : example;
  const line = lineText(kind, item, EXAMPLE_SCREENS);
  const trigger = kind === 'cond' && !!entryFor(kind, item.type)?.trigger;
  let events = r.events || (kind === 'act' ? [E('a1', [click('TryIt')], [CHECK])] : trigger ? [E('t1', [CHECK], happened('It happened'))] : check());
  if (r.extra) events = [...check(), ...r.extra];
  const fill = (list) => list.map((e) => ({ ...e, conds: e.conds.map((c) => (c === CHECK ? item : c)), actions: e.actions.map((a) => (a === CHECK ? item : a)), children: fill(e.children) }));
  events = fill(events);
  if (r.watch) events.push(E('w1', [{ type: 'everyTick' }], [text('Show', r.watch)]));

  const needsTry = JSON.stringify(events).includes('"TryIt"');
  const names = ['Show', ...(r.objs || []), ...(needsTry ? ['TryIt'] : [])];
  const objects = [
    O('Title', 'text', I('o_title', 24, 20, 342, 44, line)),
    O('Hint', 'text', I('o_hint', 24, 72, 342, 56, r.hint || 'Press ▶ to run it, then press Try it.')),
    ...names.map((n) => {
      const o = WORLD[n]();
      if (n === r.blank) o.instances[0].text = '';
      if (n === 'TryIt' && r.tryText) o.instances[0].text = r.tryText;
      if (n === 'Cheer' && r.sound) o.instances[0].sound = r.sound;
      if (n === 'CardPicture' && item.type === 'setVisible') o.instances[0].visible = item.visible !== 'show';
      if (n === 'BedJob' && item.type === 'setOn') o.instances[0].on = item.state !== 'on';
      if (n === 'Card' && r.draggable !== undefined) o.behaviours = [{ ...newBehaviour('draggable'), dropOn: r.draggable }];
      if (r.set?.[n]) Object.assign(o.instances[0], r.set[n]);
      if (r.has?.[n]) o.behaviours = r.has[n].map(([id, set]) => ({ ...newBehaviour(id), ...set }));
      if (r.place?.[n]) Object.assign(o.instances[0], Object.fromEntries(['x', 'y', 'w', 'h'].map((k, j) => [k, r.place[n][j]])));
      return o;
    }),
  ];
  const varNames = new Set([...(r.vars || []), ...(JSON.stringify(events).includes('"count"') ? ['count'] : [])]);
  const variables = [...varNames].map((n) => {
    const v = structuredClone(VARS[n]);
    if (r.start?.[n] !== undefined) v.value = r.start[n];
    return v;
  });

  const project = { version: 2, name: `Try it: ${line}`, device: 'phone', features: { level: 4 }, variables, screens: [] };
  if (EXTENSIONS.music.act.includes(item.type)) project.extensions = ['music'];
  for (const id of ['maps', 'codes', 'sensors', 'speech', 'webdata']) if ([...EXTENSIONS[id].act, ...EXTENSIONS[id].cond].includes(item.type) && item.type !== 'onImported') project.extensions = [id]; // Location.lat needs its extension on
  if (r.objs?.includes('AnswerBox')) project.extensions = ['code'];
  if (r.code) { project.extensions = ['code']; project.codes = [{ id: 'c1', name: 'LongSongs', lang: 'javascript', code: r.code }]; }
  if (r.screens) {
    // Go back: Try it is on the second screen, and a button leads there
    if (item.type === 'goBack') project.screens = [
      { id: 's1', name: 'Home', objects: [O('ToSongs', 'button', I('o_songs', 24, 80, 160, 46, 'Songs'))], events: [E('g1', [click('ToSongs')], [{ type: 'goToScreen', screen: 's2' }])] },
      { id: 's2', name: 'Songs', objects, events },
    ];
    // Go to Home: a first screen with the button, and Home (the example's screen) to arrive at
    else project.screens = [
      { id: 's0', name: 'Start', objects, events },
      { id: 's1', name: 'Home', objects: [O('Here', 'text', I('o_here', 24, 200, 342, 60, "You're on the Home screen"))], events: [] },
    ];
  } else {
    project.screens = [{ id: 's1', name: 'Home', objects, events }];
  }
  if (r.fn && item.type === 'callFunction') {
    project.functions = item.fn === 'SaveEntry'
      ? [{ id: 'f1', name: 'SaveEntry', params: ['text'], events: [E('f1e', [], [{ type: 'listAdd', list: 'journal', value: 'text' }])] }]
      : [{ id: 'f1', name: item.fn, params: Object.keys(item.args || {}), events: [E('f1e', [], happened(`${item.fn} ran`))] }];
  }
  if (item.type === 'setReturn' || item.type === 'nameValue') {
    const [name, does] = item.type === 'setReturn' ? ['Double', [item]] : ['NextUp', [item, { type: 'setReturn', value: `${item.name} + 1` }]];
    project.functions = [{ id: 'f1', name, params: [], events: [E('f1e', [], does)] }];
    project.screens[0].events = [E('a1', [click('TryIt')], [text('Show', `"${name}() gave back {${name}()}"`)])];
    project.screens[0].objects = project.screens[0].objects.filter((o) => o.name !== 'TryIt').concat(WORLD.TryIt());
  }
  return project;
}

// Else and Else if aren't blocks (an event's Else button adds them), so they aren't in the catalog; the guide shows
// them as entries of their own in Make decisions, with these Try it apps: press +10 and watch which event runs.
// type 'else': two ways (Goal reached / Keep going); 'elseIf': three (Goal reached / Nearly there / Keep going).
export const ONCE_CHECK = { type: 'compareVar', var: 'minutes', op: '≥', value: 'goal' }; // the check Trigger once's example goes with
export const ELSE_CHECK = { type: 'compareVar', var: 'minutes', op: '≥', value: '20' }; // the Else if example's own check
export function tryElse(type) {
  const goal = { type: 'compareVar', var: 'minutes', op: '≥', value: '30' };
  const chain = [E('c1', [goal], [text('Message', '"Goal reached!"')])];
  if (type === 'elseIf') chain.push(E('c2', [ELSE_CHECK], [text('Message', '"Nearly there"')], [], { else: true }));
  chain.push(ELSE('c3', [text('Message', '"Keep going"')]));
  const line = type === 'elseIf' ? 'Else if minutes >= 20' : 'Else';
  const hint = type === 'elseIf' ? 'Run it and press +10 again and again: only one of the three messages shows each time.' : 'Run it and press +10 again and again: Else runs until minutes reaches 30.';
  const objects = [O('Title', 'text', I('o_title', 24, 20, 342, 44, line)), O('Hint', 'text', I('o_hint', 24, 72, 342, 56, hint)),
    O('Message', 'text', I('o_msg', 24, 150, 342, 40, '')), WORLD.Show(), WORLD.TryIt()];
  objects.at(-1).instances[0].text = '+10 minutes';
  const events = [E('a1', [click('TryIt')], [{ type: 'addTo', var: 'minutes', value: '10' }, text('Show', '"Minutes: {minutes}"')], chain)];
  return { version: 2, name: `Try it: ${line}`, device: 'phone', features: { level: 4 }, variables: [{ name: 'minutes', value: 0 }], screens: [{ id: 's1', name: 'Home', objects, events }] };
}

// Sub-events and Always aren't blocks either (↳ adds a sub-event; an event with no conditions is "(always)"), so the
// guide gives each an entry in Make decisions with these Try it apps.
// 'sub': a sub-event only runs when the event it's inside runs (so it cheers once per press, not every tick);
// 'always': an event with no conditions runs every tick (so the line stays up to date);
// 'after': After in a sub-event counts from the click, and only what's under it waits.
export const SUB_CHECK = { type: 'compareVar', var: 'minutes', op: '≥', value: '30' };
export const AFTER_CHECK = { type: 'onAfter', seconds: '2' };
export function tryNest(type) {
  if (type === 'after') {
    const objects = [O('Title', 'text', I('o_title', 24, 20, 342, 44, '### After 2 seconds')),
      O('Hint', 'text', I('o_hint', 24, 72, 342, 72, 'Run it and press Turn over. The card shows its other side, then turns back 2 seconds after you pressed.')),
      O('Card', 'text', I('o_card', 24, 160, 342, 40, '?')), WORLD.TryIt()];
    objects.at(-1).instances[0].text = 'Turn over';
    const events = [E('a1', [click('TryIt')], [text('Card', '"Paris"')], [E('a2', [AFTER_CHECK], [text('Card', '"?"')])])];
    return { version: 2, name: 'Try it: ### After 2 seconds', device: 'phone', features: { level: 4 }, variables: [], screens: [{ id: 's1', name: 'Home', objects, events }] };
  }
  const line = type === 'sub' ? '### minutes >= 30' : '## Always';
  const hint = type === 'sub'
    ? 'Run it and press +10 again and again. After 30 the sub-event cheers once each press: it only runs when the button event runs.'
    : 'Run it and press +10: the Always event keeps the line up to date, every tick.';
  const objects = [O('Title', 'text', I('o_title', 24, 20, 342, 44, line)), O('Hint', 'text', I('o_hint', 24, 72, 342, 72, hint)),
    O('Message', 'text', I('o_msg', 24, 160, 342, 40, '')), WORLD.Show(), WORLD.TryIt()];
  objects.at(-1).instances[0].text = '+10 minutes';
  const events = type === 'sub'
    ? [E('a1', [click('TryIt')], [{ type: 'addTo', var: 'minutes', value: '10' }, text('Show', '"Minutes: {minutes}"')],
      [E('a2', [SUB_CHECK], [{ type: 'addTo', var: 'count', value: '1' }, text('Message', '"Cheered {count} time(s)"')])])]
    : [E('a1', [click('TryIt')], [{ type: 'addTo', var: 'minutes', value: '10' }]), E('a2', [], [text('Show', '"Minutes: {minutes}"')])];
  const variables = [{ name: 'minutes', value: 0 }, ...(type === 'sub' ? [{ name: 'count', value: 0 }] : [])];
  return { version: 2, name: `Try it: ${line}`, device: 'phone', features: { level: 4 }, variables, screens: [{ id: 's1', name: 'Home', objects, events }] };
}
