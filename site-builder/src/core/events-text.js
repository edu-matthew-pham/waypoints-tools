// A page's events as text, and back: "## menu-button clicked", then its actions, each starting with "- ". The rules are in
// event-core/LANGUAGE.md, and the forms in plans/events-text-plan.md. The lines come from the Events tab's own catalog, so the words here
// and on that tab's screen can't drift apart, and what's read is checked by the same rules that check a saved event. No DOM.
//
//   eventsText(project, page)        -> lines. Throws if an event names a part that's gone: the text would lose it
//   readEvents(project, page, rows)  -> { events, errors, notes }. rows: [{ line, text }], from the first event to the page's end
// A bare name is one part, by its id. "class name" is every part with that class. An app is named as on its own line,
// and a second copy of it on the page is name[1], as App Builder counts from 0.
import { compile, fits } from '../../../event-core/event-text.js';
import { CAN_HIDE, SITE_CATALOG, eligibleParts, readPageEvents, resolvePageEvents } from './behaviour.js';
import { isMatch, talkingApps } from './behaviour-messages.js';
import { partName } from './behaviour-draft.js';
import { STYLES, linkedCss } from './class-style.js';
import { CLASS_TOKEN, uid, walk } from './tree.js';
import { meant, oneOf } from './near.js';
import { isSiteAction, siteActionFromText, siteActionText, valueNamed } from './site-values.js';

export const EVENT_TEXT_NUMBER = 3; // the version of LANGUAGE.md's rules, as in App Builder
const { conditions, actions } = SITE_CATALOG, words = actions.changeClass.words;

// Is this heading an event, and not a page or something else? So "page-turner sends param x" is never read as a page
const isEventHead = (head) => /^\S.*\s(clicked|pressed)$/i.test(head.trim()) || /^\S+\s+sends\s+(param\s+)?\S+$/i.test(head.trim());

// "# Page Get clicked" is a page called Get clicked: one #, and a name. An event has two
export const isEventLine = (line) => /^\s*#/.test(line) && !/^\s*#\s*(site|every page|page)[\s:]/i.test(line) && isEventHead(line.replace(/^\s*#+\s*/, ''));

// ---- Writing ----
const fill = (template, slots) => template.replace(/\{(\w+)\}/g, (m, name) => slots[name]);
const quoted = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const appNodes = (page) => (typeof page.html === 'string' ? [] : [...walk(page)].map((f) => f.node).filter((n) => n.type === 'app' && n.props.app));
function appName(page, id) {
  const node = appNodes(page).find((n) => n.id === id), at = node && appNodes(page).filter((n) => n.props.app === node.props.app).indexOf(node);
  return node && node.props.app + (at ? `[${at}]` : '');
}
function writer(page) {
  const ids = new Map(eligibleParts(page).map(({ node }) => [node.id, node.props.anchor]));
  const need = (name, what) => { if (!name) throw new Error(what); return name; };
  const part = (id) => need(ids.get(id), 'a part it uses is missing, or has no id');
  const app = (id) => need(appName(page, id), 'an app it uses is missing');
  const target = (t) => (t.kind === 'class' ? 'class ' + t.value : part(t.value));
  const pairs = (choices, say) => choices.map(([value, to]) => `${quoted(value)} = ${say(to)}`).join(', ');
  const action = (a, own) => {
    if (isSiteAction(a)) return siteActionText(a);
    if (a.type === 'send') return fill(actions.send.text, { target: app(a.target), message: a.message, value: a.value === undefined ? own : quoted(a.value) });
    if (a.type === 'disclosure') return fill(actions.disclosure.text, { target: part(a.target) }) + (a.startOpen ? ': open = true' : '');
    if (a.type === 'classStyle') {
      const look = `class ${a.target.value}.${a.property}`;
      return a.choices ? fill(words.match.text, { target: look, value: own, choices: pairs(a.choices, quoted) }) : fill(actions.classStyle.text, { target: look, value: a.value === undefined ? own : quoted(a.value) });
    }
    if (isMatch(a)) return fill(words.match.text, { target: 'class ' + a.stateClass, value: own, choices: pairs(a.choices, target) });
    return fill(words[a.operation].text, { classes: a.stateClass, target: target(a.target) });
  };
  return (row) => {
    const c = row.conds[0], sends = c.type === 'appSends';
    const head = sends ? fill(conditions.appSends.text, { target: app(c.target), message: c.message }) : fill(conditions.pressed.text, { target: c.type === 'pressedAny' ? 'class ' + c.target : part(c.target) });
    return ['## ' + head, ...row.actions.map((a) => '- ' + action(a, sends ? 'app.' + c.message : 'button.text'))];
  };
}
export function eventsText(project, page) {
  const write = writer(page);
  return (page.events || []).flatMap((row, i) => {
    try { return ['', ...write(row)]; } catch (e) { throw Object.assign(new Error(`An event on ${page.name} needs fixing in Events first: ${e.message}.`), { page: page.id, row: i }); }
  });
}

// ---- Reading ----
const NAME = /^[^\s,:="]+$/, CLASS = /^class\s+(\S+)$/i;
const LOOK = /^class\s+([^\s.]+)\.([a-z-]+)$/i;
const straight = (s) => s.replace(/[“”]/g, '"');
const QUOTED = /"(?:[^"\\]|\\.)*"/y;
const isClasses = (s) => !!s && s.split(/\s+/).every((c) => CLASS_TOKEN.test(c));
const isTarget = (s) => NAME.test(s) || CLASS.test(s);
// A value written on a line: { own: name } is the event's own (button.text, app.name), { value } is plain
function readValue(s) {
  const own = /^(button\.text|app\.(\w+))$/i.exec(s);
  if (own) return { own: own[2] ? 'app.' + own[2] : 'button.text' };
  if (/^"(?:[^"\\]|\\.)*"$/.test(s)) try { return { value: JSON.parse(s.replace(/[\n\t]/g, ' ')) }; } catch { return null; }
  if (/^-?\d+(\.\d+)?$/.test(s)) return { value: Number(s) };
  return /^(true|false)$/i.test(s) ? { value: /^true$/i.test(s) } : null;
}
// "C" = class c-use, "F" = "gold" -> [[value, what's on the right]], or null
function readPairs(s) {
  const out = []; let at = 0;
  const take = (re) => { re.lastIndex = at; const m = re.exec(s); if (m) at = re.lastIndex; return m?.[0]; };
  while (at < s.length) {
    take(/\s*/y);
    const value = take(QUOTED) ?? take(/[^\s=,"]+/y); if (!value || !take(/\s*=\s*/y)) return null;
    const to = take(QUOTED) ?? take(/[^,"]+/y); if (!to) return null;
    out.push([value, to.trim()]); take(/\s*/y);
    if (at < s.length && !take(/,/y)) return null;
  }
  return out.length ? out : null;
}
const SHAPES = { classes: isClasses, target: isTarget, message: (s) => NAME.test(s), value: (s) => !!readValue(s), choices: (s) => !!s };
const shaped = (hole, s) => SHAPES[hole](s);
const anyValue = (hole, s) => (hole === 'value' ? !!s && !/^=/.test(s) : shaped(hole, s)); // a value at the end of a line: what's wrong with it is said later
const forms = (entry) => [entry.text, ...(entry.was || [])].map(compile);
const ACTIONS = [
  ...['add', 'remove', 'toggle', 'clear'].map((id) => ({ id, parts: forms(words[id]) })),
  { id: 'match', parts: forms(words.match), shape: (hole, s) => (hole === 'target' ? CLASS.test(s) || LOOK.test(s) : shaped(hole, s)) },
  { id: 'send', parts: forms(actions.send), shape: anyValue },
  { id: 'style', parts: forms(actions.classStyle), shape: (hole, s) => (hole === 'target' ? LOOK.test(s) : anyValue(hole, s)) },
  { id: 'show', parts: forms(actions.disclosure), shape: (hole, s) => NAME.test(s) },
];
const LIKE = { add: 'Add class highlight to class beginner', remove: 'Remove class highlight from judo', clear: 'Clear classes from class beginner', match: 'Match class chosen to button.text: "C" = class chord-c, "F" = class chord-f',
  send: 'Send to my-app: param level = "hard"', toggle: 'Toggle menu, or Toggle class highlight on judo', class: 'class chosen.background = "gold"', site: 'Site.found += 1', reset: 'Reset Site' };

export function readEvents(project, page, rows) {
  const errors = [], notes = [], events = [], lines = [];
  const parts = eligibleParts(page).map((p) => p.node), ids = parts.filter((n) => n.props.anchor), nodes = appNodes(page), talks = talkingApps(project, page);
  const used = [...new Set([...walk(page)].flatMap((f) => f.node.props.classes || []))];
  const byName = (list, name, nameOf) => list.find((x) => nameOf(x) === name) || list.find((x) => nameOf(x).toLowerCase() === name.toLowerCase());
  let row = null, lost = false;

  const oops = (message) => { throw new Error(message); };
  const part = (name) => {
    const n = byName(ids, name, (x) => x.props.anchor);
    if (n) return n;
    if (used.includes(name)) oops(`There’s no part with the id ${name} on ${page.name}. ${name} is a class, so write class ${name}.`);
    return oops(`There’s no part with the id ${name} on ${page.name}.${meant(name, ids.map((x) => x.props.anchor)) || ` Give the part a name on its own line, such as , id ${name}`}`);
  };
  const group = (name) => {
    if (!CLASS_TOKEN.test(name)) oops(`${name} isn’t a class name.`);
    if (!used.includes(name)) oops(`No part on ${page.name} has the class ${name}.${meant(name, used)}`);
    return name;
  };
  const app = (name) => {
    const names = nodes.map((n) => appName(page, n.id)), n = byName(nodes, name, (x) => appName(page, x.id));
    if (!n) oops(`There’s no app called ${name} on ${page.name}.${meant(name, names) || (names.length ? ' ' + oneOf(names) : '')}`);
    return talks.find((t) => t.node.id === n.id) || oops(`${name} doesn’t send or get anything yet. Turn on its messages in App Builder.`);
  };
  const param = (a, kind, name) => {
    const list = a.messages[kind], found = byName(list, name, String), what = kind === 'sends' ? 'send' : 'get';
    return found || oops(`${a.node.props.app} doesn’t ${what} param ${name}.${meant(name, list) || (list.length ? ` It ${what}s: ${list.join(', ')}.` : '')}`);
  };
  const target = (s) => { const c = CLASS.exec(s); return c ? { kind: 'class', value: group(c[1]) } : { kind: 'part', value: part(s).id }; };
  const plain = (name) => (CLASS_TOKEN.test(name) ? name : oops(`${name} isn’t a class name. Use letters, numbers and dashes, such as chosen.`));
  const named = (t) => ({ name: (t.kind === 'class' ? '.' + t.value : partName(parts.find((n) => n.id === t.value))).slice(0, 200) });

  function start(head) {
    const from = [conditions.appSends.text, ...(conditions.appSends.was || [])].map(compile).flatMap((p) => fits(p, head, shaped))[0];
    if (from) {
      const a = app(from.target), message = param(a, 'sends', from.message);
      return { type: 'appSends', target: a.node.id, message, name: a.name.slice(0, 200) };
    }
    const [, who] = /^(.+?)\s+(?:is\s+)?(?:clicked|pressed)$/i.exec(head) || [], any = CLASS.exec(who || '');
    if (!who) oops('I can’t read this. It’s written like: ## my-app sends param level');
    if (any) return { type: 'pressedAny', target: group(any[1]) };
    if (!NAME.test(who)) oops(`I can’t read “${who}”. Use one button’s id, such as ## menu-button clicked, or ## class name clicked for every button with a class.`);
    const n = part(who);
    if (n.type !== 'actionButton') oops(`Only an Action button can be clicked to start an event, and ${who} isn’t one.`);
    return { type: 'pressed', target: n.id, name: partName(n).slice(0, 200) };
  }
  // The event's own value, or a plain one. Someone else's (app.level in a button's event) is a mistake
  function valueOf(s, c, own) {
    const v = readValue(s);
    if (!v) oops(`I can’t read the value ${s}. Text goes in quotes: "${s.replace(/"/g, '')}".`);
    if (v.own && v.own.toLowerCase() !== own.toLowerCase()) oops(`This event’s value is ${own}, not ${v.own}.`);
    return v.own ? undefined : v.value;
  }
  function action(text, c) {
    const site = siteActionFromText(text);
    if (site?.name && !valueNamed(project, site.name)) oops(`There’s no site value called ${site.name}.${meant(site.name, (project.values || []).map((v) => v.name))} Add it under # Site: - value ${site.name} = false`);
    if (site) return site;
    const own = c.type === 'appSends' ? 'app.' + c.message : 'button.text';
    const open = /^(toggle\s.*?)\s*:\s*open\s*=\s*(true|false|yes|no)$/i.exec(text), said = open ? open[1] : text;
    const hit = ACTIONS.map((x) => ({ id: x.id, got: x.parts.flatMap((p) => fits(p, said, x.shape || shaped))[0] })).find((x) => x.got && (!open || x.id === 'show'));
    if (!hit) {
      const first = /^\w*/.exec(text)[0].toLowerCase(), like = Object.hasOwn(LIKE, first) && LIKE[first];
      oops(like ? `I can’t read this. It’s written like: - ${like}` : `There’s no action called ${text.split(' ')[0].slice(0, 30)}.${meant(first, Object.keys(LIKE)) || ` They start with Add class, Remove class, Toggle, Clear classes, Match, Send to, class name.look =, Site.name = or Reset Site`}`);
    }
    const { id, got } = hit;
    if (id === 'show') { const n = part(got.target); if (!CAN_HIDE.includes(n.type)) oops(`Toggle shows and hides a Container, a Text section or a Hero, and ${got.target} isn’t one. To change its look: Toggle class highlight on ${got.target}`); return { type: 'disclosure', target: n.id, startOpen: /true|yes/i.test(open?.[2] || ''), ...named({ kind: 'part', value: n.id }) }; }
    if (id === 'send') {
      const a = app(got.target), message = param(a, 'listens', got.message), value = valueOf(got.value, c, own);
      return { type: 'send', target: a.node.id, message, ...(value === undefined ? {} : { value }), name: a.name.slice(0, 200) };
    }
    if (id === 'style' || (id === 'match' && LOOK.test(got.target))) {
      const [, name, property] = LOOK.exec(got.target), look = { type: 'classStyle', target: { kind: 'class', value: name }, property: property.toLowerCase() }; plain(name);
      if (!Object.hasOwn(STYLES, look.property)) oops(`An event can’t change ${property}.${meant(property, Object.keys(STYLES)) || ' ' + oneOf(Object.keys(STYLES))}`);
      if (id === 'match') { valueOf(got.value, c, own); return { ...look, choices: pairs(got.choices, '"C" = "gold", "F" = "lightgreen"', (to) => { const v = readValue(to); return v && !v.own ? String(v.value) : oops(`I can’t read ${to}. A value goes in quotes: "${to}".`); }) }; }
      const value = valueOf(got.value, c, own);
      return { ...look, ...(value === undefined ? {} : { value: String(value) }) };
    }
    if (id === 'match') {
      if (valueOf(got.value, c, own) !== undefined) oops(`Match follows the event’s own value: Match ${got.target} to ${own}: …`);
      return { type: 'changeClass', operation: 'match', stateClass: plain(CLASS.exec(got.target)[1]), choices: pairs(got.choices, '"C" = class chord-c, "F" = class chord-f', target) };
    }
    const to = target(got.target), classes = got.classes?.split(/\s+/);
    if (id === 'toggle' && classes.length > 1) oops('Toggle changes one class at a time. Use a line for each.');
    return { type: 'changeClass', operation: id, target: to, ...(classes ? { stateClass: [...new Set(classes)].join(' ') } : {}), ...named(to) };
  }
  function pairs(s, like, read) {
    const list = readPairs(s); if (!list) oops(`I can’t read these pairs. They’re written like: ${like}`);
    const seen = new Set();
    return list.map(([left, right]) => {
      const value = left[0] === '"' ? readValue(left).value : left;
      if (!value) oops('A value can’t be empty.');
      if (seen.has(value)) oops(`The value ${quoted(value)} is here twice.`);
      seen.add(value); return [value, read(right)];
    });
  }

  for (const { line, text: typed } of rows) {
    const text = straight(typed.trim()), wrong = (message) => errors.push({ line, text: typed.trim(), message });
    if (!text || /^(-{3,}|\*{3,})$/.test(text)) continue;
    if (text.startsWith('//')) { notes.push({ line, text, message: 'Notes aren’t kept in a page’s events, so this one is left out.' }); continue; }
    try {
      if (text[0] === '#') {
        const head = text.replace(/^#+\s*/, ''); row = null; lost = true;
        if (/^#{3,}/.test(text) || /^(else|if|every|after|for each|repeat)\b/i.test(head)) oops('A page’s event is one start and its actions. For steps, checks and timers, put them in an app.');
        if (!isEventHead(head)) oops('An event starts with a click or a message: ## menu-button clicked, ## class letter clicked, or ## my-app sends param level');
        row = { id: uid(), else: false, conds: [start(head)], actions: [], children: [] }; lost = false; events.push(row); lines.push({ line, text });
        continue;
      }
      const [, said] = /^[-*•+]\s+(.+)$/.exec(text) || [];
      if (!said) oops('Each action starts with - and what to do. The page’s own parts go above its first event.');
      if (!row) { if (!lost) oops('This action has no event above it.'); continue; } // its event has been pointed out
      row.actions.push(action(said, row.conds[0]));
    } catch (e) { wrong(e.message); }
  }
  events.forEach((r, i) => { if (!r.actions.length && !errors.some((e) => e.line > lines[i].line && e.line < (lines[i + 1]?.line ?? Infinity))) errors.push({ ...lines[i], message: 'This event has no actions. Put what it does on the lines below it.' }); });
  // Anything a saved event can't hold, such as a value that's too long. Said on its line, never a crash
  events.forEach((r, i) => { if (r.actions.length) try { readPageEvents([r]); } catch { errors.push({ ...lines[i], message: 'Something in this event can’t be kept. Check its values: they can’t be empty or very long, or hold ; { } or a web address.' }); } });
  if (errors.length || !events.length) return { events: [], errors: errors.sort((a, b) => a.line - b.line), notes };

  // The same checks a saved event has, on a copy with its CSS made ready for Set class style
  const css = linkedCss(project.customCss, events.flatMap((r) => r.actions));
  const tried = { ...page, events: readPageEvents(events) }, whole = { ...project, ...(css || project.customCss !== undefined ? { customCss: css } : {}), pages: project.pages.map((p) => (p === page ? tried : p)) };
  resolvePageEvents(whole, tried).forEach((r, i) => [...new Set(r.errors)].forEach((message) => errors.push({ ...lines[i], message })));
  return { events: errors.length ? [] : tried.events, errors, notes, ...(css !== (project.customCss || '') ? { customCss: css } : {}) };
}
