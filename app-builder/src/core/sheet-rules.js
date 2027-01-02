// Declarative Rules and "How it works" reading view for the Event Sheet (plans/rules-in-the-sheet/PLAN.md).
// Pure core module (no DOM). Every rule points straight at the live project setting (never a copy):
//   - Computed values (app computed variables & table computed columns)
//   - On the screen (Cards/Table `where` filters, user `filters:` controls, live Texts with `{ }`)
//   - Must be true (`MustBeFilledIn`)
//   - Behaviours (all other object behaviours, with `Show the events` via behaviour-events.js)
// Also builds deterministic plain-English sentences for the "How it works" view (no AI),
// and cross-links between Rules and Events when an object has both.
import { parse } from '../../../event-core/expr.js';
import { allEvents } from '../../../event-core/events.js';
import { BEHAVIOURS, behaviourText, leftOut } from './behaviours.js';
import { sayWhen } from './needed-when.js';
import { eventsFor as behaviourEvents } from './behaviour-events.js';
import { isTable } from './project.js';
import { liveTexts, wordsSetByEvents } from './live-text.js';
import { FILTER_TARGET_KINDS, parseFilterSpec, whereToRules } from './row-filters.js';
import { sheetEventText } from './event-text.js';

const low = (s) => String(s ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
const cap = (s) => String(s ?? '').replace(/^([a-z])/, (_, c) => c.toUpperCase());
const listWords = (arr, conj = 'and') => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} ${conj} ${arr.at(-1)}`);

// ---- Plain-English formula translator (deterministic, no AI) ----
const SAY_OP = {
  '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by', '%': 'left over after dividing by', '&': 'joined to',
  '=': 'is', '==': 'is', '≠': 'is not', '!=': 'is not', '<': 'is less than', '≤': 'is at most', '<=': 'is at most',
  '>': 'is greater than', '≥': 'is at least', '>=': 'is at least', and: 'and', or: 'or',
};

const FN_SAY = {
  today: () => 'today',
  time: () => 'the time now',
  asDate: (a) => `${a} as a date`,
  asMoney: (a) => `${a} as money`,
  daysBetween: (a, b) => `the days from ${a} to ${b}`,
  minutesBetween: (a, b) => `the minutes from ${a} to ${b}`,
  daysAgo: (a) => `${a} days ago`,
  addDays: (a, b) => `${a} plus ${b} days`,
  addWorkingDays: (a, b, c) => `${a} plus ${b} working days${c ? `, skipping the dates in ${c}` : ''}`,
  count: (a) => `how many are in ${a}`,
  length: (a) => `the length of ${a}`,
  floor: (a) => `${a} rounded down`,
  round: (a, b) => (b ? `${a} rounded to ${b} decimal places` : `${a} rounded`),
  indexOf: (a, b) => `the place in ${a} of ${b}`,
  contains: (a, b) => `${a} contains ${b}`,
  join: (a, b) => `${a} joined with ${b}`,
  min: (a, b) => `the smaller of ${a} and ${b}`,
  max: (a, b) => `the larger of ${a} and ${b}`,
  uppercase: (a) => `${a} in capitals`,
  lowercase: (a) => `${a} in small letters`,
};

function kindOf(project, name) {
  if (!project || !name) return '';
  for (const v of project.variables || []) {
    if (v.name === name) return isTable(v) ? 'table' : Array.isArray(v.value) ? 'list' : 'variable';
    if (isTable(v) && v.table.fields.some((f) => f.name === name)) return 'column';
  }
  if ((project.functions || []).some((f) => f.name === name)) return 'function';
  if ((project.screens || []).some((s) => s.name === name)) return 'screen';
  return '';
}

function named(project, name, forceKind = '') {
  const k = forceKind || kindOf(project, name);
  if (k === 'table') return `the table ${name}`;
  if (k === 'column') return `the column ${low(name)}`;
  if (k === 'variable') return `the variable ${low(name)}`;
  if (k === 'list') return `the list ${low(name)}`;
  if (k === 'function') return `the function ${name}`;
  if (k === 'screen') return `the screen ${name}`;
  return /^[A-Z]/.test(name) ? name : low(name);
}

function sayAst(node, project) {
  if (!node) return '';
  switch (node.k) {
    case 'num': return String(node.v);
    case 'bool': return node.v ? 'yes' : 'no';
    case 'str': return node.v === '' ? 'empty' : `“${node.v}”`;
    case 'neg': return `minus ${sayAst(node.e, project)}`;
    case 'list': return node.items.length ? listWords(node.items.map((x) => sayAst(x, project))) : 'an empty list';
    case 'var': return named(project, node.name);
    case 'prop': {
      if (node.obj === 'row' || node.obj === 'item') return named(project, node.prop, 'column');
      if (node.prop === 'text' || node.prop === 'value') return `what’s in ${node.obj}`;
      if (node.prop === 'clickedItem') return `the tapped row in ${node.obj}`;
      return `${node.obj}’s ${low(node.prop)}`;
    }
    case 'field': return `the ${low(node.name)} of ${sayAst(node.e, project)}`;
    case 'index': return `row ${sayAst(node.i, project)} of ${sayAst(node.e, project)}`;
    case 'truth': return sayAst(node.e, project);
    case 'logic': return `${sayAst(node.l, project)} ${node.op} ${sayAst(node.r, project)}`;
    case 'cmp': {
      if ((node.op === '=' || node.op === '≠') && node.r.k === 'str' && node.r.v === '') {
        return `${sayAst(node.l, project)} is ${node.op === '≠' ? 'not ' : ''}empty`;
      }
      return `${sayAst(node.l, project)} ${SAY_OP[node.op] || node.op} ${sayAst(node.r, project)}`;
    }
    case 'bin': return `${sayAst(node.l, project)} ${SAY_OP[node.op] || node.op} ${sayAst(node.r, project)}`;
    case 'if': return `${sayAst(node.yes, project)} if ${sayAst(node.cond, project)}, otherwise ${sayAst(node.no, project)}`;
    case 'call': {
      const f = node.name, args = node.args;
      if (f === 'max' && args.length === 2 && args[0].k === 'num') return `${sayAst(args[1], project)}, or ${args[0].v} if that’s less`;
      if (f === 'count' && args[0]?.k === 'call' && args[0].name === 'filter' && args[0].args.length === 3) {
        const [tbl, col, val] = args[0].args;
        return `how many rows of ${sayAst(tbl, project)} have ${col.k === 'str' ? named(project, col.v, 'column') : sayAst(col, project)} = ${sayAst(val, project)}`;
      }
      if (f === 'sum' && args.length === 2) return `${args[1].k === 'str' ? named(project, args[1].v, 'column') : sayAst(args[1], project)} added up for every row of ${sayAst(args[0], project)}`;
      if (f === 'find' && args.length === 3) return `the row of ${sayAst(args[0], project)} where ${args[1].k === 'str' ? named(project, args[1].v, 'column') : sayAst(args[1], project)} is ${sayAst(args[2], project)}`;
      if (FN_SAY[f]) return FN_SAY[f](...args.map((a) => sayAst(a, project)));
      return `the answer from ${named(project, f, 'function')}${args.length ? ` using ${listWords(args.map((a) => sayAst(a, project)))}` : ''}`;
    }
    default: return '';
  }
}

export function sayFormula(src, project = null, isCondition = false) {
  const s = String(src ?? '').trim();
  if (!s) return '';
  try {
    const ast = isCondition ? parse(`if(${s}, true, false)`).cond : parse(s);
    return sayAst(ast, project);
  } catch {
    return s;
  }
}

export function sayTemplateWords(text, project = null) {
  const s = String(text ?? '');
  return '“' + s.replace(/\{([^{}]*)\}/g, (_, inner) => `[${sayFormula(inner, project)}]`) + '”';
}

// One plain-English sentence pattern for each of App Builder's behaviours.
export function sayBehaviour(b, objName, objKind = '', project = null, screen = null) {
  const btn = objKind === 'button';
  switch (b.id) {
    case 'draggable': return `${objName} can be dragged ${b.dropOn ? `onto ${b.dropOn}` : 'anywhere'}${b.dropOn ? `. If it misses, it ${b.missed === 'back' ? 'goes back to where it was' : 'stays where it’s dropped'}` : ''}`;
    case 'countsDown': return `${objName} counts down from ${b.from} seconds, starting ${b.autoStart ? 'when the screen opens' : 'when an event says'}`;
    case 'oneChosen': return `${objName} lets people choose one of ${b.among || 'its copies'}${b.firstChosen ? ', starting with the first' : ''}`;
    case 'movesWithKeys': return `${objName} moves ${({ all: 'every way', across: 'left and right', upDown: 'up and down' })[b.directions] || 'every way'} with ${({ both: 'the arrow keys or W A S D', arrows: 'the arrow keys', wasd: 'W A S D' })[b.keys] || 'the arrow keys'}, at ${b.speed} pixels a second`;
    case 'staysInside': return `${objName} can’t go past the edges of ${b.within || 'the screen'}`;
    case 'snapsToGrid': return `${objName} lands on a grid over ${b.within || 'the screen'}, in squares ${b.width} wide and ${b.height} high`;
    case 'flips': return `${objName} turns over ${b.onTap ? 'when tapped' : 'when an event says'}`;
    case 'reorders': return `${objName} lets people drag its rows into a different order`;
    case 'mustBeFilledIn': return `${objName} must be filled in${b.when ? ` when ${sayWhen(b.when, project, screen) || sayFormula(b.when, project, true)}` : ''}${b.message ? `. If not, it says “${b.message}”` : ''}`;
    case 'hasBlanks': return `Words in [square brackets] in ${objName} are blanks to fill in${b.canChange ? ', and people can change the other words too' : ''}`;
    case 'printedPage': return `${objName} is a page to print${b.title ? `, called ${sayTemplateWords(b.title, project)}` : ''}${b.leaveOut ? `. It leaves out ${leftOut(b.leaveOut).join(', ')}` : ''}`;
    case 'checksForm': return `When ${objName} is tapped, it checks the boxes ${b.within ? `in ${b.within}` : 'on the whole screen'} and says what to fix`;
    case 'opensForm': return `When ${btn ? `${objName} is tapped` : `a row in ${objName} is tapped`}, it opens ${btn ? 'an empty form' : 'that row in the form'} on ${b.screen ? `the screen ${b.screen}` : 'this screen'}`;
    case 'savesForm': return `When ${objName} is tapped, it saves the form to ${b.table ? `the table ${b.table}` : '(choose a table)'}, then ${b.then === 'new' ? 'stays here, ready for a new one' : b.then ? `goes to the screen ${b.then}` : 'stays here and keeps it open'}. It ${b.adds ? 'can add new rows' : 'can only change rows already there'}`;
    case 'removesRow': return `When ${objName} is tapped, it removes the open row from ${b.table ? `the table ${b.table}` : '(choose a table)'}, then ${b.then ? `goes to the screen ${b.then}` : 'stays here'}`;
    default: return `${objName} has ${BEHAVIOURS[b.id]?.label || b.id}`;
  }
}

// ---- Collect live rules for a screen (or whole app when screen is null) ----
export const RULE_GROUPS = ['Computed values', 'On the screen', 'Must be true', 'Behaviours'];

export function rulesFor(project, screen = null) {
  const out = [];
  if (!project) return out;

  // 1. Computed values (app variables & table columns)
  for (const v of project.variables || []) {
    if (v.computed) {
      const f = v.computed.formula || '';
      out.push({
        id: `comp-var:${v.name}`,
        group: 'Computed values',
        kind: 'comp-var',
        title: v.name,
        subtitle: 'Computed variable',
        variable: v,
        sentence: f ? `${named(project, v.name, 'variable')} is ${sayFormula(f, project)}` : `${named(project, v.name, 'variable')} is worked out in steps`,
        text: f ? `- computed ${v.name} = ${f}` : `- computed ${v.name}`,
        eventsNote: 'No events run for this — App Builder keeps it up to date automatically.',
        eventsText: '',
        objects: [],
      });
    }
    if (isTable(v)) {
      for (const field of v.table.fields || []) {
        if (!field.computed) continue;
        const f = field.computed.formula || '';
        out.push({
          id: `comp-col:${v.name}.${field.name}`,
          group: 'Computed values',
          kind: 'comp-col',
          title: `${v.name}.${field.name}`,
          subtitle: `Computed column in the table ${v.name}`,
          table: v,
          field,
          sentence: f ? `For each row of ${named(project, v.name, 'table')}, ${named(project, field.name, 'column')} is ${sayFormula(f, project)}` : `For each row of ${named(project, v.name, 'table')}, ${named(project, field.name, 'column')} is worked out in steps`,
          text: f ? `- computed ${field.name} = ${f}` : `# Computed ${v.name}.${field.name}`,
          eventsNote: 'No events run for this — App Builder works it out for every row automatically.',
          eventsText: '',
          objects: [],
        });
      }
    }
  }

  const screens = screen ? [screen] : (project.screens || []);
  const setByEvents = wordsSetByEvents(project);

  for (const sc of screens) {
    const live = liveTexts(project, sc, setByEvents);
    for (const o of sc.objects || []) {
      const inst = o.instances?.[0];
      if (!inst) continue;

      // 2a. Maker `where` filter on Cards / Table
      if (FILTER_TARGET_KINDS.includes(o.kind) && inst.where) {
        const parsed = whereToRules(inst.where);
        const evLines = parsed?.rules?.length
          ? `## Screen starts\n${parsed.rules.map((r) => `- Filter ${o.name} by "${r.column}" ${r.op === 'empty' ? '== ""' : r.op === 'notEmpty' ? '!= ""' : r.op === 'yes' ? '== true' : r.op === 'no' ? '== false' : `${r.op} ${JSON.stringify(r.value)}`}`).join('\n')}`
          : '';
        out.push({
          id: `where:${sc.id}:${o.name}`,
          group: 'On the screen',
          kind: 'where',
          title: o.name,
          subtitle: o.kind === 'repeater' ? 'Cards filter' : o.kind === 'pdf' ? 'PDF filter' : 'Table filter',
          screen: sc,
          obj: o,
          inst,
          sentence: `${o.name} ${o.kind === 'pdf' ? 'marks' : 'lists'} rows from ${named(project, inst.source, 'table')} where ${sayFormula(inst.where, project, true)}`,
          text: `- ${o.name}: ${o.kind === 'repeater' ? 'cards' : o.kind}; ${o.kind === 'pdf' ? 'marks' : 'lists'}: ${inst.source} where ${inst.where}`,
          eventsNote: 'No events run for this. These show what you’d have to write without it.',
          eventsText: evLines,
          objects: [o.name],
        });
      }

      // 2b. User filter control (`filters:`)
      if (inst.filters) {
        const spec = parseFilterSpec(inst.filters);
        if (spec) {
          const how = o.kind === 'ticklist' && inst.look === 'buttons' ? 'buttons'
            : o.kind === 'ticklist' ? 'a tick list'
            : o.kind === 'dropdown' ? 'a dropdown'
            : o.kind === 'toggle' ? 'a toggle'
            : spec.op === '>=' ? 'a “from” box'
            : spec.op === '<=' ? 'a “to” box'
            : 'a text box';
          out.push({
            id: `filter-ctrl:${sc.id}:${o.name}`,
            group: 'On the screen',
            kind: 'filter-ctrl',
            title: o.name,
            subtitle: `Filters ${spec.target}`,
            screen: sc,
            obj: o,
            inst,
            spec,
            sentence: `${o.name} lets people filter ${spec.target} by ${named(project, spec.column, 'column')} (${how})`,
            text: `- ${o.name}: ${o.kind === 'ticklist' ? 'tick list' : o.kind === 'input' ? 'text input' : o.kind}; filters: ${JSON.stringify(inst.filters)}`,
            eventsNote: 'No events run for this — App Builder filters the rows automatically.',
            eventsText: '',
            objects: [o.name, spec.target],
          });
        }
      }

      // 2c. Live Text (`{ }` in Text)
      if (o.kind === 'text' && live.has(o.name)) {
        out.push({
          id: `live-text:${sc.id}:${o.name}`,
          group: 'On the screen',
          kind: 'live-text',
          title: o.name,
          subtitle: 'Self-updating text',
          screen: sc,
          obj: o,
          inst,
          sentence: `${o.name} displays ${sayTemplateWords(inst.text, project)}`,
          text: `- ${o.name}: text ${JSON.stringify(inst.text)}`,
          eventsNote: 'No events run for this — the Text keeps itself up to date whenever those values change.',
          eventsText: `## Screen starts\n- ${o.name}.text = ${JSON.stringify(inst.text)}`,
          objects: [o.name],
        });
      }

      // 3 & 4. Object behaviours
      for (const b of o.behaviours || []) {
        const def = BEHAVIOURS[b.id];
        const made = behaviourEvents(project, sc, o, b);
        const evText = made?.events?.length ? sheetEventText(project, { screen: { ...sc, events: made.events } }) : '';
        out.push({
          id: `beh:${sc.id}:${o.name}:${b.id}`,
          group: b.id === 'mustBeFilledIn' ? 'Must be true' : 'Behaviours',
          kind: 'behaviour',
          title: o.name,
          subtitle: def?.label || b.id,
          screen: sc,
          obj: o,
          inst,
          behaviour: b,
          sentence: sayBehaviour(b, o.name, o.kind, project, sc),
          text: `- ${behaviourText(b)}`,
          eventsNote: made?.events?.length ? 'The behaviour does the job, so these events don’t run — they show what it would take to write by hand.' : (made?.notes?.[0] || ''),
          eventsText: evText,
          objects: [o.name],
        });
      }
    }
  }
  return out;
}

// ---- Cross-links between Rules and Events on the same screen ----
// Finds objects that appear in BOTH a Rule and an Event, so each side can show a quiet jump link.
export function eventCrossLinks(rules, events, objectNames = []) {
  const names = new Set(objectNames);
  const eventsForObject = new Map();
  const rulesForEvent = new Map();
  const rulesByObj = new Map();

  for (const r of rules || []) {
    for (const o of r.objects || []) {
      const list = rulesByObj.get(o) || [];
      list.push(r.id);
      rulesByObj.set(o, list);
    }
  }

  for (const ev of allEvents(events || [])) {
    if (ev.comment != null) continue;
    const hit = new Set();
    const scan = (item) => {
      for (const [k, v] of Object.entries(item || {})) {
        if (k === 'type' || k === 'id' || typeof v !== 'string') continue;
        if (names.has(v)) hit.add(v);
        for (const m of v.matchAll(/\b([A-Z][A-Za-z0-9_]*)\./g)) if (names.has(m[1])) hit.add(m[1]);
      }
    };
    for (const c of ev.conds || []) scan(c);
    for (const a of ev.actions || []) scan(a);
    for (const objName of hit) {
      if (!rulesByObj.has(objName)) continue;
      const evs = eventsForObject.get(objName) || [];
      if (!evs.includes(ev.id)) evs.push(ev.id);
      eventsForObject.set(objName, evs);
      const rlist = rulesForEvent.get(ev.id) || [];
      rlist.push({ objName, ruleId: rulesByObj.get(objName)[0] });
      rulesForEvent.set(ev.id, rlist);
    }
  }
  return { eventsForObject, rulesForEvent };
}

// ---- Plain-English translation of an event-text line (for "How it works") ----
export function sayEventLine(line, project = null) {
  const raw = String(line ?? '').trim();
  if (!raw || raw.startsWith('//')) return '';
  const body = raw.replace(/^(#+|-)\s*/, '').trim();
  let m;
  if (body === 'Screen starts') return 'When the screen opens';
  if (body === 'Always') return 'Always';
  if (body === 'Else') return 'Otherwise';
  if ((m = body.match(/^Else if (.+)$/))) return `Otherwise, if ${sayFormula(m[1], project, true)}`;
  if ((m = body.match(/^([A-Za-z_]\w*)\.item clicked$/))) return `When a row in ${m[1]} is tapped`;
  if ((m = body.match(/^([A-Za-z_]\w*)\.text changed$/))) return `When someone types in ${m[1]}`;
  if ((m = body.match(/^([A-Za-z_]\w*) clicked$/))) return `When ${m[1]} is tapped`;
  if ((m = body.match(/^([A-Za-z_]\w*) changed$/))) return `When ${m[1]} changes`;
  if ((m = body.match(/^([A-Za-z_]\w*) switched$/))) return `When ${m[1]} is switched`;
  if ((m = body.match(/^([A-Za-z_]\w*) edited$/))) return `When a cell in ${m[1]} is changed`;
  if ((m = body.match(/^Every (.+) seconds$/))) return `Every ${sayFormula(m[1], project)} seconds`;
  if ((m = body.match(/^After (.+) seconds$/))) return `After ${sayFormula(m[1], project)} seconds`;
  if ((m = body.match(/^For each row in (\w+)(?: where (.+))?$/))) return `For each row in ${named(project, m[1], 'table')}${m[2] ? ` where ${sayFormula(m[2], project, true)}` : ''}`;
  if ((m = body.match(/^For each item in (\w+)(?: where (.+))?$/))) return `For each item in ${named(project, m[1], 'list')}${m[2] ? ` where ${sayFormula(m[2], project, true)}` : ''}`;
  if ((m = body.match(/^Go to (.+)$/))) return `Go to ${named(project, m[1].trim(), 'screen')}`;
  if ((m = body.match(/^Show (.+)$/))) return `Show ${m[1].trim()}`;
  if ((m = body.match(/^Hide (.+)$/))) return `Hide ${m[1].trim()}`;
  if ((m = body.match(/^Toast (.+)$/))) return `Briefly say ${sayFormula(m[1], project)}`;
  if ((m = body.match(/^Return (.+)$/))) return `Give back ${sayFormula(m[1], project)}`;
  if ((m = body.match(/^Filter (\w+) by "(\w+)" (==|!=|<=|>=|<|>|contains) (.+)$/))) return `Filter ${m[1]} so ${named(project, m[2], 'column')} ${SAY_OP[m[3]] || m[3]} ${sayFormula(m[4], project)}`;
  if ((m = body.match(/^(.+?)\s*\+=\s*(.+)$/))) return `Add ${sayFormula(m[2], project)} to ${sayFormula(m[1], project)}`;
  if ((m = body.match(/^(.+?)\s*-=\s*(.+)$/))) return `Take ${sayFormula(m[2], project)} from ${sayFormula(m[1], project)}`;
  if ((m = body.match(/^(.+?)\s*=\s*(.+)$/))) return `Set ${sayFormula(m[1], project)} to ${sayFormula(m[2], project)}`;
  if (/^#/.test(raw)) return `If ${sayFormula(body, project, true)}`;
  return cap(body);
}

// Builds the full "How it works" document for the app (used by ui/how-it-works.js and Copy for AI chat).
export function howItWorks(project) {
  const rules = rulesFor(project, null);
  const sections = [];
  for (const sc of project.screens || []) {
    const text = sheetEventText(project, { screen: sc });
    const lines = text.split('\n').filter((l) => l.trim()).map((l) => {
      if (l.trim().startsWith('//')) return { depth: 0, comment: l.trim().replace(/^\/\/\s*/, ''), say: '' };
      const hashes = /^(#+)\s/.exec(l)?.[1]?.length || 0;
      const depth = hashes ? Math.max(0, hashes - 2) : 1;
      return { depth, comment: '', say: sayEventLine(l, project), raw: l };
    });
    if (lines.length) sections.push({ title: `Screen ${sc.name}`, lines });
  }
  if (project.allScreens?.events?.length) {
    const text = sheetEventText(project, { all: true });
    const lines = text.split('\n').filter((l) => l.trim()).map((l) => {
      if (l.trim().startsWith('//')) return { depth: 0, comment: l.trim().replace(/^\/\/\s*/, ''), say: '' };
      const hashes = /^(#+)\s/.exec(l)?.[1]?.length || 0;
      const depth = hashes ? Math.max(0, hashes - 2) : 1;
      return { depth, comment: '', say: sayEventLine(l, project), raw: l };
    });
    if (lines.length) sections.push({ title: 'All screens', lines });
  }
  for (const fn of project.functions || []) {
    const text = sheetEventText(project, { fn });
    const lines = text.split('\n').filter((l) => l.trim()).map((l) => {
      if (l.trim().startsWith('//')) return { depth: 0, comment: l.trim().replace(/^\/\/\s*/, ''), say: '' };
      const hashes = /^(#+)\s/.exec(l)?.[1]?.length || 0;
      const depth = hashes ? Math.max(0, hashes - 2) : 1;
      return { depth, comment: '', say: sayEventLine(l, project), raw: l };
    });
    if (lines.length) sections.push({ title: `Function ${fn.name}(${(fn.params || []).join(', ')})`, lines });
  }

  const md = [
    `# How ${project.name || 'this app'} works`,
    '',
    '## Rules',
    ...(rules.length ? rules.map((r) => `- ${cap(r.sentence)}.`) : ['- None yet.']),
    '',
    '## Events',
    ...(sections.length
      ? sections.flatMap((sec) => [`### ${sec.title}`, ...sec.lines.map((l) => (l.comment ? `- *${l.comment}*` : `${'  '.repeat(l.depth)}- ${cap(l.say)}`))])
      : ['- None yet.']),
  ].join('\n');

  return { rules, sections, markdown: md };
}

// Removes a declarative rule directly from the live project.
export function removeRule(project, rule) {
  if (!rule) return false;
  if (rule.kind === 'where' && rule.inst) { delete rule.inst.where; return true; }
  if (rule.kind === 'filter-ctrl' && rule.inst) { delete rule.inst.filters; return true; }
  if (rule.kind === 'behaviour' && rule.obj) {
    rule.obj.behaviours = (rule.obj.behaviours || []).filter((x) => x !== rule.behaviour);
    return true;
  }
  return false;
}
