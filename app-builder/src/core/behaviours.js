// Behaviours: ready-made abilities you attach to an object (27 Dec 2026). Data only, no DOM, like components.js.
// One description each, read by the Properties panel, event text (both ways), the AI's reference and the runtime.
//
//   id, name   the key saved in a project, and the word in event text ("- behaviour Draggable; dropOn: Bin")
//   title      the same in ordinary words, for the screen: Counts down
//   hint       one friendly line for the picker
//   suits      the kinds of object it can go on
//   settings   [{ name, label, type, default, … }], in the order they're written
//                type 'target': an object or group on the screen (takes: only an 'object', only a 'group', or only a 'container', which Tabs is too), or '' for
//                               what empty says: [the word in text, the words on screen]. missing: what it was wanted for
//                type 'table':  one of the app's tables, or '' while none is chosen
//                type 'screen': a screen, by name (as a Menu keeps it), or '' for what empty says. also: more words it can be: [[word, words on screen]]
//                type 'choice': one of options [[value, words]]
//                type 'yesno':  true or false
//                type 'number': a whole number from min to max
//                type 'formula': a question about the app, such as CostInput.value > 100. Empty is left out of event text (needed-when.js)
//                type 'words':  text. Empty is left out of event text, and empty says what App Builder uses then
//                type 'picture': one of the app's pictures, by name, or ''. In event text, Pictures.logo
//                type 'leaves': the things inside it to leave out, by name: "CostChart, Note". Empty is left out of event text
//                live: true on 'words' means { } in them is worked out when they're used (printed-page.js). rows: how tall its box is
//              when(b): is this setting any use, with the others as they are?
//   gives      its values, for formulas and events, under its own name so no two behaviours can clash (Card.Draggable.enabled).
//              Every behaviour has enabled: false turns it off for one copy, and leaves it attached
//   ofCopy     values each copy has its own of, typed in Design: [{ name, label, suits }]. Kept on the copy as inst['Flips.back'], in words.
//              In event text they're on the copy's own line: copy "Cat"; Flips.back: "Chat"
//   starts(b)  what those values are when the app opens (enabled is true if it isn't said)
//   uses(b)    may this copy of it need the keyboard? (the player then says so)
//   blocks     the conditions and actions it adds (catalog.js); reads: the names formulas can read with it
//   help       what the person using the app does, with and without a mouse
//   helpFor    more of that, for one kind of object
//   needs      'tables': only offered where the app can have tables (Level 4)
//   example    settings for the AI's example line, when the ones it starts with say too little
//   forAi      what an AI writing an app needs to know, beside the hint and the settings
//
// Kept on the object, so every copy has it: object.behaviours = [{ id: 'draggable', dropOn: 'Bin', missed: 'back', lineUp: true }]
// To add one: an entry here, its blocks in catalog.js, what it does in runtime.js, and an example in tests/behaviours.test.js.
// If events can already do it, it's a shortcut: say which events in behaviour-events.js, so Show the events can open it up.

// Things you can pick up. The rest have a use for the pointer of their own: typing, sliding, drawing, scrolling.
export const DRAG_KINDS = ['shape', 'image', 'text', 'button', 'container'];

export const BEHAVIOURS = {
  draggable: {
    id: 'draggable', name: 'Draggable', title: 'Draggable', hint: 'People can pick it up and drop it somewhere.',
    suits: DRAG_KINDS,
    settings: [
      { name: 'dropOn', label: 'Drop on', type: 'target', default: '', empty: ['anywhere', 'Anywhere'], missing: 'to drop it on' },
      { name: 'missed', label: 'If it misses', type: 'choice', default: 'back',
        options: [['back', 'Goes back to where it was'], ['stay', 'Stays where it’s dropped']], when: (b) => !!b.dropOn },
      { name: 'lineUp', label: 'Line up neatly where it lands', type: 'yesno', default: true, when: (b) => !!b.dropOn },
    ],
    gives: ['enabled'],
    blocks: { cond: ['onDragged', 'onDropped', 'onDroppedOn'], act: ['setDraggable'] },
    reads: ['Pointer.x', 'Pointer.y'],
    help: 'People can drag it, or tap it and then tap where it goes. With a keyboard: Tab to it, Enter to pick it up, Tab to a place, Enter to drop, Escape to put it back.',
    forAi: 'It moves the object itself, by mouse, touch and keyboard, so events only say what a drop means. A container takes what is dropped on it inside, and lines it up.',
  },
  countsDown: {
    id: 'countsDown', name: 'CountsDown', title: 'Counts down', hint: 'Counts seconds down to 0, then tells your events.',
    suits: ['text', 'shape', 'button'],
    settings: [
      { name: 'from', label: 'Seconds to count down from', type: 'number', default: 30, min: 1, max: 3600 },
      { name: 'autoStart', label: 'Start when the screen opens', type: 'yesno', default: true },
      { name: 'show', label: 'Show the number in its text', type: 'yesno', default: true },
    ],
    gives: ['enabled', 'secondsRemaining'],
    starts: (b) => ({ enabled: b.autoStart, secondsRemaining: b.from }),
    blocks: { cond: ['onCountedDown'], act: ['setSecondsRemaining', 'setCountsDown'] },
    reads: [],
    help: 'When it reaches 0, the event “finishes counting down” runs.',
    forAi: 'It does the counting and shows the number, so don’t also write Every 1 seconds. Use `## Card.CountsDown finished` for when the time is up, and `Card.CountsDown.secondsRemaining = 30` to start again. Switching it off stops the time, and on lets it go on. For words round the number, use show: no and set another Text on every tick.',
  },
  oneChosen: {
    id: 'oneChosen', name: 'OneChosen', title: 'One chosen', hint: 'People choose one at a time, like the answers in a quiz.',
    suits: ['button', 'shape', 'text', 'image'],
    settings: [
      { name: 'among', label: 'Choose one from', type: 'target', default: '', takes: 'group', empty: ['copies', 'Its own copies'], missing: 'to choose from' },
      { name: 'firstChosen', label: 'Start with the first one chosen', type: 'yesno', default: false },
    ],
    gives: ['enabled', 'chosen'],
    starts: () => ({ chosen: false }),
    blocks: { cond: ['isChosen'], act: ['setChosen', 'setOneChosen'] },
    reads: [],
    help: 'The chosen one gets an outline and a tick. Buttons are drawn as choices, so they look different from a button that does something. With a keyboard: Tab to one, then Enter.',
    forAi: 'It marks the chosen one itself, and draws a Button as a choice. For quiz answers use one object with a copy for each answer. To check it: `### Card.OneChosen.chosen == true`, which picks the chosen one, then `#### Card.text == Answer`. Before the next question: `Card.OneChosen.chosen = false`. Separate objects need a group, with among naming it on every one.',
  },
  movesWithKeys: {
    id: 'movesWithKeys', name: 'MovesWithKeys', title: 'Moves with keys', hint: 'The arrow keys move it, such as a table on a room plan.',
    suits: DRAG_KINDS,
    settings: [
      { name: 'keys', label: 'Keys', type: 'choice', default: 'both', options: [['both', 'Arrows, or W A S D'], ['arrows', 'Arrows'], ['wasd', 'W A S D']] },
      { name: 'directions', label: 'It can go', type: 'choice', default: 'all', options: [['all', 'Every way'], ['across', 'Left and right'], ['upDown', 'Up and down']] },
      { name: 'speed', label: 'Speed, in pixels a second', type: 'number', default: 200, min: 10, max: 2000 },
      { name: 'showArrows', label: 'Show arrows on the screen to press', type: 'yesno', default: true },
    ],
    gives: ['enabled'],
    uses: () => true,
    blocks: { cond: [], act: ['setMovesWithKeys'] },
    reads: [],
    help: 'Hold a key down to move it. It can leave the screen unless you add Stays inside. The arrows on the screen do the same job, and cover the bottom left corner.',
    forAi: 'It moves the object itself, and shows arrows on the screen to press, so don’t also write Key held events. Not for an object in a row or column container. Leave the bottom left 190 by 190 pixels free for the arrows, or use showArrows: no. When there are several to move, use OneChosen too: switch it off for every copy in a function, then on for the chosen one. Add StaysInside as well to keep it on the screen.',
  },
  staysInside: {
    id: 'staysInside', name: 'StaysInside', title: 'Stays inside', hint: 'It can’t go past the edges of the screen, or of a box you choose.',
    suits: DRAG_KINDS,
    settings: [
      { name: 'within', label: 'Stay inside', type: 'target', default: '', takes: 'object', empty: ['screen', 'The screen'], missing: 'to stay inside' },
    ],
    gives: ['enabled'],
    blocks: { cond: [], act: ['setStaysInside'] },
    reads: [],
    help: 'It works however the object moves: keys, dragging or your events.',
    forAi: 'It works with the other behaviours and with events that set x or y.',
  },
  snapsToGrid: {
    id: 'snapsToGrid', name: 'SnapsToGrid', title: 'Snaps to grid', hint: 'It lands on the squares of a grid, such as a day on a planner.',
    suits: DRAG_KINDS,
    settings: [
      { name: 'within', label: 'The grid is on', type: 'target', default: '', takes: 'object', empty: ['screen', 'The screen'], missing: 'to put the grid on' },
      { name: 'width', label: 'How wide each square is', type: 'number', default: 40, min: 8, max: 1000 },
      { name: 'height', label: 'How high each square is', type: 'number', default: 40, min: 8, max: 1000 },
    ],
    gives: ['enabled', 'column', 'row'],
    starts: () => ({ column: 0, row: 0 }),
    blocks: { cond: [], act: ['setSnapsToGrid'] },
    reads: [],
    help: 'Add Draggable, Moves with keys or both. A drop lands on the nearest square, and one press of a key moves one square. Select it to see the squares here.',
    forAi: 'It only decides where the object lands, so add Draggable, MovesWithKeys or both to move it. The squares start at the top left of within, and an object smaller than a square sits in its middle. `Card.SnapsToGrid.column` and `Card.SnapsToGrid.row` say which square it is on: the first is 0, and both are -1 when it is off the grid. So a list can name them: `Days[Card.SnapsToGrid.row]`. Check `Card.SnapsToGrid.column >= 0` first.',
  },
  flips: {
    id: 'flips', name: 'Flips', title: 'Flips', hint: 'It has a front and a back, like a flashcard.',
    suits: ['button', 'text', 'container'],
    settings: [
      { name: 'onTap', label: 'Turn over when tapped', type: 'yesno', default: true },
    ],
    gives: ['enabled', 'flipped', 'back'],
    ofCopy: [{ name: 'back', label: 'Words on the back', suits: ['button', 'text'] }],
    starts: () => ({ flipped: false, back: '' }),
    blocks: { cond: ['isFlipped'], act: ['setFlipped', 'setBack', 'setFlips'] },
    reads: [],
    help: 'Your events can turn it over too, such as when an answer is right. With a keyboard: Tab to it, then Enter.',
    helpFor: { container: 'Put anything inside it. Select each thing to choose the side it shows on. Tapping a control inside, such as a button, uses it and doesn’t turn the card.', button: 'Its text is the front.', text: 'Its text is the front.' },
    forAi: 'Write each copy’s back on its own line: `copy "Cat"; Flips.back: "Chat"; x: 24; y: 200`. It turns itself over when tapped, so don’t also write a clicked event for that. `Card.text` is always the front, and `Card.Flips.back` the back, whichever is showing. For one card that shows many, set both and turn it to the front: `Card.Flips.flipped = false`, `Card.text = Words[n].front`, `Card.Flips.back = Words[n].back`. It has turned before its clicked event runs. A container can have it too, for a card with pictures, choices or a text input: what is inside shows on the front unless its line says `in: Card; side: back` or `in: Card; side: both`. When each card has its own events, make each a container of its own, not a copy, as an event about a name acts on every copy. For a card that turns only when the answer is right, use onTap: no, and `Card.Flips.flipped = true` in your event. Leave the bottom right corner of a container that turns when tapped free: its turn button is there.',
  },
  reorders: {
    id: 'reorders', name: 'Reorders', title: 'Can be reordered', hint: 'People can drag its rows into a different order.',
    suits: ['list', 'table', 'repeater'],
    settings: [],
    gives: ['enabled'],
    blocks: { cond: ['onReordered'], act: ['setReorders'] },
    reads: [],
    help: 'Each row gets a grip to drag. With a keyboard: Tab to a grip, then use the arrow keys. It changes the order in the list or table itself. When some rows are filtered out, the row goes beside the ones you can see.',
    forAi: 'It moves the row in the list or table it shows, so don’t write events that swap rows. To keep a number for each place, use `## Tasks reordered`, then `### For each row in tasks` and `tasks[index].place = index + 1`. Not for a table whose rows come from outside the app: sort by a column instead.',
  },
  // Forms (what they check, and what they say: form-check.js)
  mustBeFilledIn: {
    id: 'mustBeFilledIn', name: 'MustBeFilledIn', title: 'Must be filled in', hint: 'A form can’t go on while this is empty.',
    suits: ['input', 'dropdown', 'ticklist', 'toggle'],
    settings: [
      { name: 'when', label: 'It’s needed', type: 'formula', default: '' },
      { name: 'message', label: 'What to say if it’s empty', type: 'words', default: '', empty: 'Fill this in.' },
    ],
    gives: ['enabled'],
    blocks: { cond: [], act: ['setMustBeFilledIn'] },
    reads: [],
    help: 'Give a button Checks form, and it looks for this when it’s pressed.',
    helpFor: { dropdown: 'It starts on “Choose one”, so a choice is one somebody made.', ticklist: 'At least one has to be ticked.', toggle: 'It has to be switched on, or ticked.' },
    forAi: 'It does nothing until a Button with ChecksForm is pressed. A Dropdown with it starts empty, on “Choose one”. A Tick list needs at least one ticked, and a Toggle has to be on, such as “I agree”. Leave message out unless other words are better than “Fill this in.”, “Choose one.”, “Tick at least one.” or “Tick this to go on.”. For a box that’s needed only when something else is so, write `when:` and any formula that’s true or false, such as `- behaviour MustBeFilledIn; when: KindPicker.value == "Other"` or `when: CostInput.value > 100 or UrgentToggle.on == true`, and never events that switch it on and off. For a reason when something saved is changed, use `when: AmountInput.changed == true`: a box with savesTo has `changed`, true when it’s different from the row that was opened, and false on a form for a new row. A reason saved for an earlier change doesn’t count: when the other box changes, this one empties and asks again, so don’t write events that clear it. To keep every change, add a row to a table of changes under `## SaveButton clicked` and `### SaveButton.ChecksForm.passed == true and AmountInput.changed == true`: that runs before the form saves, so the old value is still in the table, at `SaveButton.SavesForm.place`. Leave when out if it’s always needed.',
  },
  // what counts as a blank, and the text with some filled in: blanks.js. The boxes: ui/blanks-box.js
  hasBlanks: {
    id: 'hasBlanks', name: 'HasBlanks', title: 'Has blanks', hint: 'Words in [square brackets] become boxes to fill in, as in “Send it by [date]”.',
    suits: ['input'],
    settings: [
      { name: 'canChange', label: 'People can change the other words too', type: 'yesno', default: true },
    ],
    gives: ['enabled', 'blanksLeft'],
    blocks: { cond: [], act: ['setHasBlanks'] },
    reads: [],
    help: 'Type the words with their blanks as its text, or have an event put them in, such as from a table of comments. The same blank twice is filled in once. A button with Checks form won’t go on while a blank is empty.',
    forAi: 'For letters, replies, feedback and sentence starters with gaps. Use it with takes: "long" and a height of 150 or more. Put the words in with an event, such as `Comment.text = find(comments, "topic", Picker.value).words`, or as its starting text. `Comment.text` is always the whole text: what was typed is in it, and a blank still to fill in keeps its brackets. So don’t write events or a separate Text input for each blank. ChecksForm looks for blanks that are left, without MustBeFilledIn. `Comment.HasBlanks.blanksLeft` is how many.',
  },
  checksForm: {
    id: 'checksForm', name: 'ChecksForm', title: 'Checks form', hint: 'Pressing it checks the boxes, and says what to fix beside each one.',
    suits: ['button'],
    settings: [
      { name: 'within', label: 'Check the boxes in', type: 'target', default: '', takes: 'container', empty: ['screen', 'The whole screen'], missing: 'to check' },
    ],
    gives: ['enabled', 'passed'],
    starts: () => ({ passed: false }),
    blocks: { cond: ['formPassed'], act: ['setChecksForm'] },
    reads: [],
    help: 'It checks what must be filled in, any blanks that are left, and that numbers, dates and times are within their limits. Its clicked event still runs, so ask whether the form passed before your own events save anything. Things that are hidden aren’t checked.',
    forAi: 'Use it with MustBeFilledIn on each box that’s needed. It checks those, and the from and to of each Text input, then shows a message under each box to fix and goes to the first. So don’t write events that look for empty boxes or numbers out of range, or a Text for the messages. `clicked` runs either way: put the saving under `### SendButton.ChecksForm.passed == true`. Labels of boxes that can be left empty get “(optional)” by themselves. Only what’s showing is checked, so a form in steps can have a button for each step. For a rule of your own, such as two boxes that must match, add a check under passed, use a Toast, and write `SendButton.ChecksForm.passed = false`.',
  },
  // One row of a table on a form (what they do: runtime.js, one row at a time; which boxes: form-row.js)
  opensForm: {
    id: 'opensForm', name: 'OpensForm', title: 'Opens a form', hint: 'Tapping a row opens it in a form, ready to change. On a button, the form opens empty.', needs: 'tables',
    suits: ['repeater', 'list', 'table', 'gallery', 'button'],
    settings: [
      { name: 'screen', label: 'The form is on', type: 'screen', default: '', empty: ['here', 'This screen'], missing: 'for the form' },
    ],
    gives: ['enabled'],
    example: { screen: 'Hire' },
    blocks: { cond: [], act: ['setOpensForm'] },
    reads: [],
    help: 'It can be another screen, or a pop-up panel on this one. The form’s boxes are the ones with Saves to. They’re filled in before the screen’s own events run.',
    helpFor: { button: 'On a card, the button opens that card’s row. Anywhere else, it opens an empty form for a new one.' },
    forAi: 'Put it on the Cards, List or Table people tap, and on a New button. It remembers which row is open, goes to the screen and fills in each box that has savesTo, so don’t write clicked events, a variable for the open row, or a Screen starts event that copies the row into the boxes. Going to that screen any other way gives an empty form. For a form that opens over this screen, put it in a pop-up panel and write the panel’s name: `screen: HirePanel`.',
  },
  savesForm: {
    id: 'savesForm', name: 'SavesForm', title: 'Saves a form', hint: 'Pressing it saves the boxes to a table: a new row, or the one that’s open.', needs: 'tables',
    suits: ['button'],
    settings: [
      { name: 'table', label: 'Save to', type: 'table', default: '', empty: ['none', 'Choose a table'], missing: 'to save to' },
      { name: 'then', label: 'Then', type: 'screen', default: '', empty: ['here', 'Stay here, and keep it open'], also: [['new', 'Stay here, ready for a new one']], missing: 'to go to' },
      { name: 'adds', label: 'It can add new ones', type: 'yesno', default: true },
    ],
    gives: ['enabled', 'isNew', 'place'],
    starts: () => ({ isNew: true, place: -1 }),
    example: { table: 'hires', then: 'Hires' },
    blocks: { cond: ['onFormSaved'], act: ['setSavesForm'] },
    reads: [],
    help: 'Staying on this screen keeps the form open, but closes a pop-up panel. Give each box Saves to, so it knows its column. With Checks form too, nothing is saved until the form passes. Your own clicked event runs before it saves, and its saved event runs after.',
    forAi: 'Give each Text input, Dropdown, Tick list, Toggle or Slider `savesTo: "hires.tool"` on its own line, and give this button ChecksForm too. It adds the row or changes the one that’s open, then goes to the screen in then, so don’t write Add row, lines that copy boxes into columns, or Go to. For your own check, use `## SaveButton clicked`, which runs first: under your condition, write a Toast and `SaveButton.ChecksForm.passed = false`, and nothing is saved. For what comes after, use `## SaveButton.SavesForm saved`. `SaveButton.SavesForm.isNew` says if it’s a new row, and `hires[SaveButton.SavesForm.place]` is the row that’s open (place is -1 while it’s new). In clicked, that row still has its old values. In saved, it has the new ones, and a new row has its place too. `then: new` empties the form for the next one. `adds: no` is for a form that only changes rows.',
  },
  removesRow: {
    id: 'removesRow', name: 'RemovesRow', title: 'Removes what’s open', hint: 'Pressing it removes the row that’s open in the form. It hides while the form is for a new one.', needs: 'tables',
    suits: ['button'],
    settings: [
      { name: 'table', label: 'Remove from', type: 'table', default: '', empty: ['none', 'Choose a table'], missing: 'to remove from' },
      { name: 'then', label: 'Then', type: 'screen', default: '', empty: ['here', 'Stay here'], missing: 'to go to' },
    ],
    gives: ['enabled'],
    example: { table: 'hires', then: 'Hires' },
    blocks: { cond: [], act: ['setRemovesRow'] },
    reads: [],
    help: 'It removes the row straight away, without asking. Your own clicked event runs first, while the row is still there.',
    forAi: 'For the Remove button on a form with SavesForm. It hides itself while the form is for a new row, so don’t write that. To remove rows that belong to it from another table, use its clicked event, which runs first.',
  },
  printedPage: {
    id: 'printedPage', name: 'PrintedPage', title: 'Printed page', hint: 'Sets what’s on the page when this is printed, such as a claim or a report.',
    suits: ['container'],
    settings: [
      { name: 'title', label: 'Title', type: 'words', default: '', empty: 'The app’s name', live: true },
      { name: 'date', label: 'Date, or words under the title', type: 'words', default: '', empty: '{asDate(today())}', live: true },
      { name: 'from', label: 'From', type: 'words', default: '', empty: 'Who it’s from', live: true, rows: 2 },
      { name: 'to', label: 'To', type: 'words', default: '', empty: 'Who it’s for', live: true, rows: 2 },
      { name: 'logo', label: 'Logo', type: 'picture', default: '', empty: ['none', 'None'] },
      { name: 'note', label: 'Note at the end', type: 'words', default: '', empty: 'Such as how to pay', live: true, rows: 2 },
      { name: 'leaveOut', label: 'What’s on the page', type: 'leaves', default: '' },
    ],
    gives: ['enabled'],
    example: { title: 'Claim {ClaimNumber}', date: '{asDate(today())}', logo: 'logo', leaveOut: 'HelpText' },
    blocks: { cond: [], act: ['setPrintedPage'] },
    reads: [],
    help: 'The page follows how things are arranged here. To print it, give a button the event Print and this Container’s name. Words here can have values in { }, as a Text can.',
    forAi: 'For a claim, report, job sheet or certificate: put what to print in one container and give it PrintedPage, then the button’s event is only `Print ReportPanel`. Don’t repeat these settings in the event: one written there is used instead, for that print. `leaveOut` names things in the container that stay on the screen but aren’t printed. Buttons and menus never are. It needs the export extension.',
  },
};
export const BEHAVIOUR_LIST = Object.values(BEHAVIOURS);

export const behaviourOf = (obj, id) => (obj?.behaviours || []).find((b) => b.id === id) || null;
// what a behaviour says to someone using it on this kind of object
export const helpFor = (b, kind) => [BEHAVIOURS[b.id].helpFor?.[kind], BEHAVIOURS[b.id].help].filter(Boolean).join(' ');
// a Container with Flips has a front and a back, and each thing in it a side: 'back' or 'both', or nothing for the front
export const SIDES = [['front', 'The front'], ['back', 'The back'], ['both', 'Both sides']];
export const hasSides = (obj) => obj?.kind === 'container' && !!behaviourOf(obj, 'flips');
export const onSide = (thing, flipped) => { const side = thing.side || 'front'; return side === 'both' || (side === 'back') === !!flipped; };
// what each copy types in for its own: [{ name, label, key: 'Flips.back' }]
export const copyValues = (obj) => (obj?.behaviours || []).flatMap((b) => (BEHAVIOURS[b.id]?.ofCopy || []).filter((v) => v.suits.includes(obj.kind)).map((v) => ({ ...v, key: `${BEHAVIOURS[b.id].name}.${v.name}` })));
const COPY_KEYS = BEHAVIOUR_LIST.flatMap((b) => (b.ofCopy || []).map((v) => `${b.name}.${v.name}`));
export const copyKey = (word) => COPY_KEYS.find((k) => k.toLowerCase() === word.toLowerCase());
export const behavioursFor = (kind) => BEHAVIOUR_LIST.filter((b) => b.suits.includes(kind));
// the names an object's behaviours put after its own (Card.Draggable), and what each has after that: { Draggable: ['enabled'] }
export const behaviourNames = (obj) => (obj?.behaviours || []).map((b) => BEHAVIOURS[b.id]?.name).filter(Boolean);
export const BEHAVIOUR_VALUES = Object.fromEntries(BEHAVIOUR_LIST.map((b) => [b.name, b.gives]));

// a behaviour's values when the app opens: { enabled: true, secondsRemaining: 30 }
export const startValues = (b) => ({ enabled: true, ...BEHAVIOURS[b.id]?.starts?.(b) });

const isWhole = (s, v) => Number.isInteger(v) && v >= s.min && v <= s.max;

export const newBehaviour = (id) => ({ id, ...Object.fromEntries(BEHAVIOURS[id].settings.map((s) => [s.name, s.default])) });

// A project from a file or a link: each behaviour once, with every setting it has and nothing else
export function cleanBehaviours(obj) {
  cleanList(obj);
  const own = copyValues(obj).map((v) => v.key);
  for (const i of obj.instances || []) for (const k of COPY_KEYS) if (k in i && (!own.includes(k) || typeof i[k] !== 'string')) delete i[k];
}
function cleanList(obj) {
  if (obj.behaviours === undefined) return;
  const out = [];
  for (const b of Array.isArray(obj.behaviours) ? obj.behaviours : []) {
    const def = Object.hasOwn(BEHAVIOURS, b?.id) ? BEHAVIOURS[b.id] : null;
    if (!def || !def.suits.includes(obj.kind) || out.some((x) => x.id === b.id)) continue;
    const good = (s, v) => (s.type === 'yesno' ? typeof v === 'boolean' : s.type === 'choice' ? s.options.some(([o]) => o === v) : s.type === 'number' ? isWhole(s, v) : typeof v === 'string');
    out.push({ id: b.id, ...Object.fromEntries(def.settings.map((s) => [s.name, good(s, b[s.name]) ? b[s.name] : s.default])) });
  }
  if (out.length) obj.behaviours = out; else delete obj.behaviours;
}

// ---- event text: "behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes" ----

// "CostChart, Note" -> ['CostChart', 'Note']
export const leftOut = (words) => [...new Set(String(words ?? '').split(',').map((n) => n.trim()).filter(Boolean))];
const wordOf = (v) => (/^[\w-]+( [\w-]+)*$/.test(v) ? v : JSON.stringify(v)); // a screen's name can have anything in it
export function behaviourText(b) {
  const def = BEHAVIOURS[b.id];
  const words = def.settings.filter((s) => (!s.when || s.when(b)) && !(['words', 'formula', 'picture', 'leaves'].includes(s.type) && !b[s.name])).map((s) => {
    const v = b[s.name];
    return `${s.name}: ${s.type === 'formula' ? v : s.type === 'picture' ? (/^[A-Za-z_]\w*$/.test(v) ? `Pictures.${v}` : `Pictures[${JSON.stringify(v)}]`) : ['target', 'table', 'screen'].includes(s.type) ? (v ? wordOf(v) : s.empty[0]) : s.type === 'yesno' ? (v ? 'yes' : 'no') : JSON.stringify(v)}`;
  });
  return [`behaviour ${def.name}`, ...words].join('; ');
}

export const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`);

// The pieces after the word "behaviour" → { behaviour, targets: [{ name, setting }] } or { error }. Whether a target exists is for the
// caller, once every object has been read.
export function readBehaviour(pieces, obj, kindName) {
  const [name, ...settings] = pieces.map((p) => p.trim());
  const def = BEHAVIOUR_LIST.find((b) => b.name.toLowerCase() === name.toLowerCase());
  if (!def) return { error: `There's no behaviour called "${name}". App Builder has ${listed(BEHAVIOUR_LIST.map((b) => b.name))}.` };
  if (!def.suits.includes(obj.kind)) return { error: `${kindName(obj.kind)} can't have ${def.name}. It goes on ${listed(def.suits.map((k) => kindName(k)))}.` };
  if (behaviourOf(obj, def.id)) return { error: `${obj.name} already has ${def.name}.` };
  const out = newBehaviour(def.id), targets = [];
  for (const piece of settings.filter(Boolean)) {
    const m = piece.match(/^([A-Za-z]+)\s*:\s*(.*)$/), s = m && def.settings.find((x) => x.name.toLowerCase() === m[1].toLowerCase());
    if (!s) return { error: `${def.name} has no setting "${m ? m[1] : piece}". It has ${listed(def.settings.map((x) => x.name))}, each written name: value.` };
    let v = m[2].trim().replace(/^["“](.*)["”]$/, '$1');
    if (['target', 'table', 'screen'].includes(s.type)) {
      if (!v) return { error: `Write a name after ${s.name}, or ${s.name}: ${s.empty[0]}` };
      out[s.name] = v.toLowerCase() === s.empty[0] ? '' : v;
      if (out[s.name]) targets.push({ name: v, setting: s, b: out });
    } else if (s.type === 'formula') {
      v = m[2].trim();
      try { const whole = JSON.parse(v); if (typeof whole === 'string') v = whole.trim(); } catch { /* as it's written */ } // all of it in quotes
      if (!v) return { error: `Write what has to be so after ${s.name}, such as ${s.name}: CostInput.value > 100, or leave ${s.name} out.` };
      out[s.name] = v;
    } else if (s.type === 'picture') {
      const at = m[2].trim().match(/^Pictures(?:\.([A-Za-z_]\w*)|\[\s*"(.*)"\s*\])$/);
      if (!at && v.toLowerCase() !== s.empty[0]) return { error: `Write ${s.name} as a picture, such as ${s.name}: Pictures.logo, or ${s.name}: ${s.empty[0]}` };
      out[s.name] = at ? at[1] ?? at[2] : '';
      if (at) targets.push({ name: out[s.name], setting: s, b: out });
    } else if (s.type === 'leaves') {
      const names = leftOut(v);
      out[s.name] = names.join(', ');
      for (const n of names) targets.push({ name: n, setting: { ...s, type: 'target', takes: 'object', missing: 'to leave out' }, b: out });
    } else if (s.type === 'words') {
      if (m[2].trim().startsWith('"')) { try { v = JSON.parse(m[2].trim()); } catch { /* as it's written */ } }
      out[s.name] = v.trim();
    } else if (s.type === 'yesno') {
      if (!/^(yes|no|true|false)$/i.test(v)) return { error: `${s.name} is yes or no.` };
      out[s.name] = /^(yes|true)$/i.test(v);
    } else if (s.type === 'number') {
      if (!/^\d+$/.test(v) || !isWhole(s, Number(v))) return { error: `${s.name} is a whole number from ${s.min} to ${s.max}.` };
      out[s.name] = Number(v);
    } else {
      const o = s.options.find(([x]) => x.toLowerCase() === v.toLowerCase());
      if (!o) return { error: `${s.name} is ${listed(s.options.map(([x]) => `"${x}"`))}.` };
      out[s.name] = o[0];
    }
  }
  return { behaviour: out, targets };
}
