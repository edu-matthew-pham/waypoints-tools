// The event language's words, for both tools. The rules, and what each form means, are in LANGUAGE.md beside this file:
// new wording goes there first, then here, then into a tool. A tool's catalog takes the words it shares from here with
// wordsFor(), so the two event sheets can't drift apart; tests/shapes.js checks everything else a catalog says.
//
//   text   the line in event text
//   label  the words on screen
//   was    how the line used to be written: still read, with a note
//   slots  what the line needs, for the check in slots.js: name (a thing's or param's own name), target (a name, or a
//          class), value (text, a number, true or false, or something to work out), classes, choices or yes/no.
//          A ? at the end: it can be left out
export const DICTIONARY = {
  clicked: { event: true, slots: { target: 'target' }, text: '{target} clicked', label: '{target} clicked' },
  sends: { event: true, slots: { target: 'name', param: 'name' }, text: '{target} sends param {param}', label: '{target} sends param {param}', was: ['{target} sends {param}'] },
  send: { slots: { target: 'name', param: 'name', value: 'value' }, text: 'Send to {target}: param {param} = {value}', label: 'Send to {target} param {param} value {value}', was: ['Send {param} = {value} to {target}'] },
  // Only Site Builder has these today. App Builder uses the same words if it ever gets classes
  addClass: { slots: { classes: 'classes', target: 'target' }, text: 'Add class {classes} to {target}', label: 'Add class {classes} to {target}' },
  removeClass: { slots: { classes: 'classes', target: 'target' }, text: 'Remove class {classes} from {target}', label: 'Remove class {classes} from {target}' },
  toggleClass: { slots: { classes: 'classes', target: 'target' }, text: 'Toggle class {classes} on {target}', label: 'Toggle class {classes} on {target}' },
  clearClasses: { slots: { target: 'target' }, text: 'Clear classes from {target}', label: 'Clear classes from {target}' },
  match: { slots: { target: 'target', value: 'value', choices: 'choices' }, text: 'Match {target} to {value}: {choices}', label: 'Match {target} to the value' },
  setStyle: { slots: { target: 'target', value: 'value' }, text: '{target} = {value}', label: 'Set {target}' },
  toggle: { slots: { target: 'name', open: 'yes/no?' }, text: 'Toggle {target}', label: 'Show or hide {target}' },
};

// The first word of every command (LANGUAGE.md, the five types of command), and the plain words that can follow one
export const VERBS = ['Add', 'Classify', 'Clear', 'Confirm', 'Create', 'Destroy', 'Export', 'Filter', 'Go', 'Hide', 'Highlight', 'Hit', 'Import', 'Match', 'Open',
  'Play', 'Print', 'Prompt', 'Refresh', 'Remove', 'Reset', 'Return', 'Send', 'Show', 'Shuffle', 'Sort', 'Stop', 'Take', 'Toast', 'Toggle', 'Undo'];
export const NOUNS = ['note', 'drum', 'photo', 'form', 'CSV', 'Excel', 'backup', 'variables'];

// One entry's words for a tool's catalog. `names` says what the tool calls a slot: { param: 'message' }
export function wordsFor(id, names = {}) {
  const { text, label, was } = DICTIONARY[id];
  const mine = (s) => s.replace(/\{(\w+)\}/g, (m, slot) => `{${names[slot] ?? slot}}`);
  return { means: id, text: mine(text), label: mine(label), ...(was ? { was: was.map(mine) } : {}) };
}

// An entry's label with its slots filled in: say('addClass', { classes: 'big', target: 'class tip' })
export const say = (id, slots) => DICTIONARY[id].label.replace(/\{(\w+)\}/g, (m, slot) => slots[slot] ?? '…');
