// Behaviours: ready-made abilities you attach to an object (27 Dec 2026). Data only, no DOM, like components.js.
// One description each, read by the Properties panel, event text (both ways), the AI's reference and the runtime.
//
//   id, name   the key saved in a project, and the word on screen and in event text ("- behaviour Draggable; dropOn: Bin")
//   hint       one friendly line for the picker
//   suits      the kinds of object it can go on
//   settings   [{ name, label, type, default, … }], in the order they're written
//                type 'target': an object or group on the screen, or '' for anywhere
//                type 'choice': one of options [[value, words]]
//                type 'yesno':  true or false
//              when(b): is this setting any use, with the others as they are?
//   gives      its values, for formulas and events, under its own name so no two behaviours can clash (Card.Draggable.enabled).
//              Every behaviour has enabled: false turns it off for one copy, and leaves it attached
//   blocks     the conditions and actions it adds (catalog.js); reads: the names formulas can read with it
//   help       what the person using the app does, with and without a mouse
//
// Kept on the object, so every copy has it: object.behaviours = [{ id: 'draggable', dropOn: 'Bin', missed: 'back', lineUp: true }]
// To add one: an entry here, its blocks in catalog.js, what it does in runtime.js, and an example in tests/behaviours.test.js.

// Things you can pick up. The rest have a use for the pointer of their own: typing, sliding, drawing, scrolling.
export const DRAG_KINDS = ['shape', 'image', 'text', 'button', 'container'];

export const BEHAVIOURS = {
  draggable: {
    id: 'draggable', name: 'Draggable', hint: 'People can pick it up and drop it somewhere.',
    suits: DRAG_KINDS,
    settings: [
      { name: 'dropOn', label: 'Drop on', type: 'target', default: '' },
      { name: 'missed', label: 'If it misses', type: 'choice', default: 'back',
        options: [['back', 'Goes back to where it was'], ['stay', 'Stays where it’s dropped']], when: (b) => !!b.dropOn },
      { name: 'lineUp', label: 'Line up neatly where it lands', type: 'yesno', default: true, when: (b) => !!b.dropOn },
    ],
    gives: ['enabled'],
    blocks: { cond: ['onDragged', 'onDropped', 'onDroppedOn'], act: ['setDraggable'] },
    reads: ['Pointer.x', 'Pointer.y'],
    help: 'People can drag it, or tap it and then tap where it goes. With a keyboard: Tab to it, Enter to pick it up, Tab to a place, Enter to drop, Escape to put it back.',
  },
};
export const BEHAVIOUR_LIST = Object.values(BEHAVIOURS);

export const behaviourOf = (obj, id) => (obj?.behaviours || []).find((b) => b.id === id) || null;
export const behavioursFor = (kind) => BEHAVIOUR_LIST.filter((b) => b.suits.includes(kind));
// the names an object's behaviours put after its own (Card.Draggable), and what each has after that: { Draggable: ['enabled'] }
export const behaviourNames = (obj) => (obj?.behaviours || []).map((b) => BEHAVIOURS[b.id]?.name).filter(Boolean);
export const BEHAVIOUR_VALUES = Object.fromEntries(BEHAVIOUR_LIST.map((b) => [b.name, b.gives]));

export const newBehaviour = (id) => ({ id, ...Object.fromEntries(BEHAVIOURS[id].settings.map((s) => [s.name, s.default])) });

// A project from a file or a link: each behaviour once, with every setting it has and nothing else
export function cleanBehaviours(obj) {
  if (obj.behaviours === undefined) return;
  const out = [];
  for (const b of Array.isArray(obj.behaviours) ? obj.behaviours : []) {
    const def = Object.hasOwn(BEHAVIOURS, b?.id) ? BEHAVIOURS[b.id] : null;
    if (!def || !def.suits.includes(obj.kind) || out.some((x) => x.id === b.id)) continue;
    const good = (s, v) => (s.type === 'yesno' ? typeof v === 'boolean' : s.type === 'choice' ? s.options.some(([o]) => o === v) : typeof v === 'string');
    out.push({ id: b.id, ...Object.fromEntries(def.settings.map((s) => [s.name, good(s, b[s.name]) ? b[s.name] : s.default])) });
  }
  if (out.length) obj.behaviours = out; else delete obj.behaviours;
}

// ---- event text: "behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes" ----

const ANYWHERE = 'anywhere';

export function behaviourText(b) {
  const def = BEHAVIOURS[b.id];
  const words = def.settings.filter((s) => !s.when || s.when(b)).map((s) => {
    const v = b[s.name];
    return `${s.name}: ${s.type === 'target' ? v || ANYWHERE : s.type === 'yesno' ? (v ? 'yes' : 'no') : JSON.stringify(v)}`;
  });
  return [`behaviour ${def.name}`, ...words].join('; ');
}

const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`);

// The pieces after the word "behaviour" → { behaviour, targets: [name] } or { error }. Whether a target exists is for the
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
    const v = m[2].trim().replace(/^["“](.*)["”]$/, '$1');
    if (s.type === 'target') {
      if (!v) return { error: `Say where it can be dropped: ${s.name}: Bin, or ${s.name}: ${ANYWHERE}` };
      out[s.name] = v.toLowerCase() === ANYWHERE ? '' : v;
      if (out[s.name]) targets.push(v);
    } else if (s.type === 'yesno') {
      if (!/^(yes|no|true|false)$/i.test(v)) return { error: `${s.name} is yes or no.` };
      out[s.name] = /^(yes|true)$/i.test(v);
    } else {
      const o = s.options.find(([x]) => x === v.toLowerCase());
      if (!o) return { error: `${s.name} is ${listed(s.options.map(([x]) => `"${x}"`))}.` };
      out[s.name] = o[0];
    }
  }
  return { behaviour: out, targets };
}
