// "Show the events": a behaviour opened up into the events that do the same job, for students to read or copy.
// Only for shortcuts, the behaviours events could already do. Draggable isn't one: it's the basic blocks plus tapping and keys.
// The events are written clear before short (event-core/LANGUAGE.md): one step on each line, one event for each thing that happens.
//
//   eventsFor(project, screen, obj, b) -> { vars: [[name, value]], text, fn: { name, text }, first, notes: [sentence] }, or null
//     vars: what each copy needs to remember; first: the one that's true for the first copy; fn: a function they call
import { childrenOf, sizeOf } from './project.js';
import { functionsOf } from './functions.js';
import { playSize } from '../../../shared/app-size.js';

const free = (name, taken) => { let out = name, n = 2; while (taken.has(out)) out = name + n++; return out; };
const listed = (lines) => lines.filter((l) => l != null).join('\n');

// The objects one behaviour is on: its own, or for One chosen from a group, all that choose from the same group
const partners = (screen, obj, b) => (b.id === 'oneChosen' && b.among
  ? screen.objects.filter((o) => o.behaviours?.some((x) => x.id === b.id && x.among === b.among)) : [obj]);

const EVENTS = {
  countsDown({ o, b, name }) {
    const left = name('secondsRemaining'), going = b.autoStart ? null : name('counting');
    return {
      vars: [[left, b.from], ...(going ? [[going, false]] : [])],
      text: listed([
        b.show ? `## Screen starts\n- ${o}.text = ${o}.${left}\n` : null,
        '## Every 1 seconds',
        `### ${o}.${left} > 0${going ? ` and ${o}.${going} == true` : ''}`,
        `- ${o}.${left} = ${o}.${left} - 1`,
        b.show ? `- ${o}.text = ${o}.${left}` : null,
        `#### ${o}.${left} == 0`,
        `- ${o}.text = "Time’s up!"`,
      ]),
      notes: ['The last event runs once, when the time is up. Put what happens next there.', going ? `Set ${o}.${going} to true to start it.` : null],
    };
  },
  oneChosen({ o, b, name, functionName, kind, inst }) {
    const chosen = name('chosen'), none = functionName('ChooseNone');
    const w = inst.w ?? 120;
    const look = kind === 'image' ? [`width = ${Math.round(w * 1.15)}`, `width = ${w}`]
      : [`colour = "${kind === 'text' ? 'blue' : 'gold'}"`, `colour = "${inst.color || (kind === 'text' ? 'black' : 'light grey')}"`];
    return {
      vars: [[chosen, false]], first: b.firstChosen ? chosen : null,
      fn: { name: none, text: `- ${o}.${chosen} = false` },
      text: listed([
        `## ${o} clicked`, `- ${none}()`, `- ${o}.${chosen} = true`, '',
        `## ${o}.${chosen} == true`, `- ${o}.${look[0]}`, '',
        `## ${o}.${chosen} == false`, `- ${o}.${look[1]}`,
      ]),
      notes: [b.firstChosen ? `Set ${chosen} to true for the first one, so it starts chosen.` : null,
        `${none} is a function, because an event that starts with a click only changes the one that was clicked.`,
        'The behaviour marks it with an outline and a tick, and works with the keyboard. These events change how it looks, so add words or a tick for people who can’t see the difference.'],
    };
  },
  movesWithKeys({ o, b }) {
    const step = Math.max(1, Math.round(b.speed / 60));
    const ways = [['Left', 'A', 'x', '-'], ['Right', 'D', 'x', '+'], ['Up', 'W', 'y', '-'], ['Down', 'S', 'y', '+']]
      .filter(([, , axis]) => b.directions === 'all' || axis === (b.directions === 'across' ? 'x' : 'y'));
    const keys = (arrow, letter) => [b.keys !== 'wasd' && `Key Arrow${arrow} held`, b.keys !== 'arrows' && `Key ${letter} held`].filter(Boolean).join(' or ');
    return {
      vars: [],
      text: ways.map(([arrow, letter, axis, sign]) => `## ${keys(arrow, letter)}\n- ${o}.${axis} = ${o}.${axis} ${sign} ${step}`).join('\n\n'),
      notes: [`These run on every tick, about 60 times a second, so ${step} pixels a tick is about ${step * 60} a second.`, 'The behaviour also shows arrows to press on a phone or tablet. These events only use a keyboard.'],
    };
  },
  staysInside({ o, b, size, many, sameBox }) {
    const box = b.within, start = (axis) => (!box || sameBox ? '0' : `${box}.${axis}`);
    const end = (axis, length) => (!box ? `${axis === 'x' ? size.w : size.h}` : sameBox ? `${box}.${length}` : `${box}.${axis} + ${box}.${length}`);
    const edges = [['x', 'width'], ['y', 'height']].map(([axis, length]) => ({ at: `${o}.${axis}`, least: start(axis), most: `${end(axis, length)} - ${o}.${length}` }));
    return {
      vars: [],
      text: many
        ? listed(['## Every tick', ...edges.flatMap(({ at, least, most }) => [`- ${at} = if(${at} < ${least}, ${least}, ${at})`, `- ${at} = if(${at} > ${most}, ${most}, ${at})`])])
        : edges.flatMap(({ at, least, most }) => [`## ${at} < ${least}\n- ${at} = ${least}`, `## ${at} > ${most}\n- ${at} = ${most}`]).join('\n\n'),
      notes: [many ? `${o} has more than one copy, so each line works out the place for every copy.` : 'Each event looks after one edge.'],
    };
  },
  snapsToGrid({ o, b, inst, has }) {
    const start = (axis, own, size) => { const gap = Math.max(0, Math.round((size - own) / 2)); return b.within ? `${b.within}.${axis}${gap ? ` + ${gap}` : ''}` : `${gap}`; };
    const land = [['x', inst.w, b.width], ['y', inst.h, b.height]].map(([axis, own, size]) => {
      const from = start(axis, own ?? size, size);
      return from === '0' ? `- ${o}.${axis} = round(${o}.${axis} / ${size}) * ${size}` : `- ${o}.${axis} = ${from} + round((${o}.${axis} - (${from})) / ${size}) * ${size}`;
    });
    const keys = has('movesWithKeys') || (has('draggable') ? null : { keys: 'arrows', directions: 'all' });
    const ways = !keys ? [] : [['Left', 'A', 'x', '-', b.width], ['Right', 'D', 'x', '+', b.width], ['Up', 'W', 'y', '-', b.height], ['Down', 'S', 'y', '+', b.height]]
      .filter(([, , axis]) => keys.directions === 'all' || axis === (keys.directions === 'across' ? 'x' : 'y'));
    return {
      vars: [],
      text: [has('draggable') ? listed([`## ${o} dropped`, ...land]) : null,
        ...ways.map(([arrow, letter, axis, sign, size]) => `## Key ${keys.keys === 'wasd' ? letter : `Arrow${arrow}`} pressed\n- ${o}.${axis} = ${o}.${axis} ${sign} ${size}`)].filter(Boolean).join('\n\n'),
      notes: [has('draggable') ? 'Dividing by the size of a square and rounding gives the nearest square. Multiplying again gives its place.' : null,
        ways.length ? 'Each press moves it one square. Holding a key down doesn’t repeat, as it does with the behaviour.' : null,
        ways.length ? 'If it has Moves with keys, take that off first, or both would move it.' : null,
        'These events don’t stop at the edge of the grid.'],
    };
  },
  flips({ o, b, name, kind, kids }) {
    const flipped = name('flipped'), untapped = b.onTap ? null : 'These events turn it when it’s tapped. Yours doesn’t, so put the actions in the event you want instead.';
    if (kind === 'container') {
      const on = (side) => kids.filter((k) => (k.inst.side || 'front') === side).map((k) => k.obj.name).filter((n, i, all) => all.indexOf(n) === i);
      const turn = (show, hide) => [...show.map((n) => `- Show ${n}`), ...hide.map((n) => `- Hide ${n}`)];
      return {
        vars: [[flipped, false]],
        text: listed([
          on('back').length ? listed(['## Screen starts', ...on('back').map((n) => `- Hide ${n}`), '']) : null,
          `## ${o} clicked`,
          `### ${o}.${flipped} == false`, ...turn(on('back'), on('front')), `- ${o}.${flipped} = true`,
          '### Else', ...turn(on('front'), on('back')), `- ${o}.${flipped} = false`,
        ]),
        notes: ['With events, tapping something inside the card isn’t tapping the card. The behaviour looks after that, and draws it turning.', untapped],
      };
    }
    const [front, back] = ['front', 'back'].map(name);
    return {
      vars: [[front, ''], [back, ''], [flipped, false]],
      text: listed([
        '## Screen starts', `- ${o}.${front} = ${o}.text`, '',
        `## ${o} clicked`,
        `### ${o}.${flipped} == false`, `- ${o}.text = ${o}.${back}`, `- ${o}.${flipped} = true`,
        '### Else', `- ${o}.text = ${o}.${front}`, `- ${o}.${flipped} = false`,
      ]),
      notes: [`Type each copy’s ${back} under “Each copy remembers…”. The first event fills in ${front}.`,
        'The behaviour also draws it turning, and a screen reader says the new side.', untapped],
    };
  },
};

export function eventsFor(project, screen, obj, b) {
  const make = EVENTS[b.id];
  if (!make) return null;
  const all = partners(screen, obj, b), inst = obj.instances[0] || {};
  const taken = new Set(all.flatMap((o) => [...o.instanceVars.map((v) => v.name)]));
  const box = b.within && screen.objects.find((o) => o.name === b.within);
  const { w, h } = playSize(project, screen, sizeOf(project, screen));
  const made = make({
    o: b.among || obj.name, b, inst, has: (id) => obj.behaviours?.find((x) => x.id === id), kind: obj.kind, kids: childrenOf(screen, inst.id), size: { w, h }, many: obj.instances.length > 1,
    sameBox: !!box && !!inst.parent && box.instances.some((i) => i.id === inst.parent),
    name: (n) => free(n, taken), functionName: (n) => free(n, new Set(functionsOf(project).map((f) => f.name))),
  });
  return { ...made, notes: made.notes.filter(Boolean) };
}
