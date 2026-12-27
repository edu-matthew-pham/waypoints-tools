// Is a lesson's step done? These read the site itself, never the screen, so any way of getting there counts. In a lesson:
//   tool:
//     name: site-builder
//     check:
//       page: typed                   which kind of page, whatever it's called: typed (the HTML is written by hand) or built
//       with: { has: section, class: hero }   only a page with this counts (a site can have several pages of a kind). with: new page: only ones added since
//                                     the lesson began. with: last page: the one at the end of the tabs
//       needs:                        all of these, in any order
//         - { changed: h1, say: "The main heading still has its first words." }
//         - { has: li, inside: ul, count: 4, say: "Your list needs one more item." }
//   or, for something done and then put back, noticed only while the step is open:
//       in-order:
//         - { has: ul, inside: h2, say: "…" }
//         - { has: ul, outside: h2, say: "…" }
// has: a tag, or a list of tags where any will do. Empty ones don't count.   inside, outside: a tag it's in, or isn't.
// before, after: above or below the first of that tag.   count: how many, in the same `inside` if there is one.
// changed: the first of that tag (in `inside`, if there is one) has words, and not the ones the lesson started with.
// own: true: only ones with the student's own words. Those a new thing comes with ("New heading") don't count, and what they wrote is never judged.
// closed: true: every one of them has its end tag, on a typed page. A browser forgives a missing </li>, but it isn't right.
// described: true: for img on a typed page, each has words in its alt. (A picture that isn't there, or no src, is a mistake, and no step is done with one of those.)
// open: the first of that tag has lost its end tag, on a typed page: for a step that takes one away to see what happens.
// did: something done while the step is open, which the site can't show: preview, back (from Preview), save, code, outline, style, card row or page picked (in the outline),
//   events (that tab is open), class card (a class is open there), event run (an event has run on the page),
//   last page (the one at the end of the tabs is open), or style.css (its code is).
// event: add: an event on the page adds a class to a part. (Or remove, toggle.) class: that class.   to: the kind of part it goes on, as in to: card.
//   count: how many different parts they do it to.
// changed: css, class: hero: that class's own rule in Your CSS isn't the one the lesson started with, and still says something.
// linked: true: with has: a, only one that goes somewhere other than where a new button does.   finished: page: nothing on it still has the words it came with.
// class: hero, not-class: hero: with has, only ones that have that class, or don't.
// made: new page: one more page of that kind than the lesson started with.   named: new page: and all of them have names.
// name: Built: with named, require this exact page name.
// made: page, named: page: there's a page of that kind; it has a name of its own, not Page 2.   changed: look: another look for the site.
// part: which numbered part of the step it's for. That part gets a tick of its own once all its lines are so.
// say: what the panel says is left when it isn't so. Say where to look, not the answer. {count}: how many there are so far.
import { isWritten, pageHtml } from './generate.js';
import { structureOf } from './structure.js';
import { allDescribed } from './check.js';
import { tagPairs } from './tag-pairs.js';
import { STARTING_WORDS } from './types.js';
import { classRule } from './class-style.js';
import { stateClasses } from './behaviour-messages.js';
import { resolvePageEvents } from './behaviour.js';
import { find } from './tree.js';

const list = (v) => (v === undefined || v === null ? [] : [].concat(v).map(String));
const WORDS = ['has', 'inside', 'outside', 'before', 'after', 'count', 'changed', 'own', 'closed', 'did', 'made', 'named', 'name', 'open', 'described', 'class', 'not-class', 'linked', 'finished', 'event', 'to', 'part', 'say'], EVENTS = ['add', 'remove', 'toggle'], KINDS = ['has', 'event', 'changed', 'did', 'made', 'named', 'open', 'finished'], DID = ['preview', 'back', 'save', 'code', 'outline', 'style', 'card row', 'page picked', 'last page', 'style.css', 'picture', 'events', 'class card', 'event run'];
const THERE = new Set(['img', 'svg', 'iframe', 'audio', 'video', 'input', 'textarea', 'select', 'hr']); // there without words
const PAGES = { typed: 'There isn’t a page typed as HTML here.', built: 'There isn’t a page made from parts yet.' };

// The check in a lesson's settings -> { page, needs } or { page, order }, or null when there isn't one. A slip in it is an error,
// so whoever wrote the lesson sees it, not a student whose tick never comes
export function readCheck(raw) {
  if (!raw) return null;
  const rules = raw.needs ?? raw['in-order'], wrong = (what) => { throw new Error(`This lesson has a check Site Builder can’t read: ${what}.`); };
  if (!Object.hasOwn(PAGES, raw.page)) wrong('page is typed or built');
  if (!Array.isArray(rules) || !rules.length || (raw.needs && raw['in-order'])) wrong('it has one list, needs or in-order');
  if (raw.with && !['new page', 'last page'].includes(raw.with)) readRules(raw.with, wrong, false);
  return { page: raw.page, ...(raw.with ? { with: raw.with } : {}), [raw.needs ? 'needs' : 'order']: readRules(rules, wrong) };
}
// The parts of a check. says: each has a `say` (a guide's don't)
export function readRules(rules, wrong, says = true) {
  for (const r of [].concat(rules)) {
    const odd = Object.keys(r || {}).find((k) => !WORDS.includes(k));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (KINDS.filter((k) => r?.[k]).length !== 1) wrong('each part says has or changed, or did, made or named');
    if (r.name !== undefined && (!r.named || typeof r.name !== 'string' || !r.name.trim())) wrong('name needs named and a page name');
    if (r.did && !DID.includes(r.did)) wrong(`it doesn’t know how to see “${r.did}”`);
    if (r.event && !EVENTS.includes(r.event)) wrong('event is add, remove or toggle');
    if (r.to && !r.event) wrong('to goes with event');
    if ((r.event || r.changed === 'css') && !r.class) wrong('event and changed: css need a class');
    if (says && !r.say) wrong('each part has a say');
    if (r.part !== undefined && !(r.part > 0)) wrong('part is a number');
  }
  return [].concat(rules);
}

// Everything on a page in the order it comes, each with what it's in: { node, within: [outermost … nearest] }. The menu made for
// every page isn't the student's, so what's in a <nav> is left out
function everything(page, project, parse) {
  const text = isWritten(page) ? page.html : bodyOf(pageHtml(page, project).lines), all = [];
  const look = (node, within) => node.children.forEach((c) => { if (c.tag === 'nav' || c.added) return c.added ? look(c, within) : undefined; all.push({ node: c, within }); look(c, [...within, c]); });
  look(structureOf(text, parse), []); all.lost = new Set(tagPairs(text).filter((t) => t.alone && text[t.from + 1] !== '/').map((t) => t.name)); all.described = allDescribed(text); all.page = page; return all; // lost: the kinds of tag with one that's missing its end
}
const bodyOf = (lines) => { const t = lines.map((l) => l.text).join('\n'); return t.slice(t.indexOf('>', t.indexOf('<body')) + 1, t.lastIndexOf('</body>')); };
const full = (node) => Boolean(node.words) || THERE.has(node.tag) || node.children.some(full);

// <h1>Title<p>words</p></h1>: the paragraph is there, but in the wrong place, and the checker says so. A rule that asks for it there still can
const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], NOT_IN_HEADING = new Set(['p', 'ul', 'ol', ...HEADINGS]);
const classed = ({ attrs }, rule) => { const all = String(attrs?.class ?? '').split(/\s+/); return (!rule.class || all.includes(rule.class)) && (!rule['not-class'] || !all.includes(rule['not-class'])); };
const isOwn = (node) => Boolean(node.words) && !STARTING_WORDS.has(node.words.trim());
export const hasName = (p) => Boolean(p.name.trim()) && !/^Page \d+$/.test(p.name.trim());
const met = (rule, all, start, more) => stands(rule, all, start, more).ok;
// Is a rule so, and how many of the thing are there?
function stands(rule, all, start, { did, pages, looks, css, project, anywhere, before }) {
  if (rule.did) return { ok: did.has(rule.did), count: 0 };
  if (rule.made) return { ok: pages.length > (rule.made === 'new page' ? before : 0), count: pages.length };
  if (rule.named) return { ok: rule.name !== undefined ? (rule.named !== 'new page' || pages.indexOf(all.page) >= before) && all.page.name.trim() === rule.name : rule.named === 'new page' ? pages.length > before && pages.every(hasName) : pages.some(hasName), count: 0 };
  if (rule.changed === 'look') return { ok: looks[0] !== looks[1], count: 0 };
  if (rule.changed === 'css') { const [now, was] = css.map((text) => (classRule(text, rule.class)?.decls || []).map((d) => `${d.name}: ${d.value}`).join('; ')); return { ok: Boolean(now) && now !== was, count: 0 }; }
  if (rule.event) { const n = marked(rule, all.page, project).size; return { ok: n >= (Number(rule.count) || 1), count: n }; }
  if (rule.finished) return { ok: all.length > 0 && !all.some((x) => STARTING_WORDS.has(String(x.node.words ?? '').trim())), count: 0 };
  if (rule.open) return { ok: all.lost.has(rule.open), count: 0 };
  const first = (tags, from) => from.findIndex((x) => tags.includes(x.node.tag));
  if (rule.changed) {
    const tags = list(rule.changed), box = list(rule.inside), of = (from) => from.find((x) => tags.includes(x.node.tag) && (!box.length || x.within.some((w) => box.includes(w.tag))))?.node.words, now = of(all), was = of(start);
    return { ok: Boolean(now) && now !== was, count: 0 };
  }
  const inside = list(rule.inside), outside = list(rule.outside), above = list(rule.before), below = list(rule.after), at = first(above.length ? above : below, all);
  if ((above.length || below.length) && at < 0) return { ok: false, count: 0 };
  const found = all.filter((x, i) => list(rule.has).includes(x.node.tag) && full(x.node) && classed(x.node, rule) && (!rule.own || isOwn(x.node)) && (!rule.linked || !['', '#', 'https://example.com'].includes(String(x.node.attrs?.href ?? ''))) && (!rule.closed || (!x.node.unclosed && !all.lost.has(x.node.tag)))
    && (anywhere || inside.length || !NOT_IN_HEADING.has(x.node.tag) || !x.within.some((w) => HEADINGS.includes(w.tag)))
    && (!inside.length || x.within.some((w) => inside.includes(w.tag))) && !x.within.some((w) => outside.includes(w.tag))
    && (!above.length || i < at) && (!below.length || i > at));
  if (rule.described && !all.described) return { ok: false, count: found.length };
  const need = Number(rule.count) || 1;
  if (need === 1 || !inside.length) return { ok: found.length >= need, count: found.length };
  const each = new Map(); // how many in each one: two lists of two aren't a list of four
  for (const x of found) { const box = x.within.findLast((w) => inside.includes(w.tag)); each.set(box, (each.get(box) || 0) + 1); }
  const most = Math.max(0, ...each.values()); return { ok: most >= need, count: most };
}

// The different parts that a page's working events do this to. One with something missing doesn't count
function marked(rule, page, project) {
  const out = new Set();
  for (const { row, errors } of resolvePageEvents(project, page)) if (!errors.length) for (const a of row.actions) {
    if (a.type !== 'changeClass' || a.operation !== rule.event || !stateClasses(a).includes(rule.class)) continue;
    if (!rule.to || (a.target.kind === 'part' && find(page, a.target.value)?.node.type === rule.to)) out.add(`${a.target.kind} ${a.target.value}`);
  }
  return out;
}

// What a step works on that an earlier one made (lesson-steps.js), if it isn't there: { say, step }, or null. Wherever on the page it is
export function lacks(uses, page, { project, start, parse }) {
  return (uses || []).find((rule) => !lookAt({ page, needs: [rule] }, { project, start, parse, anywhere: true }).ok) || null;
}

// How a step stands. seen: how many of the in-order parts have happened so far.
// did: a Set of what's been done while it's open.
//   -> { ok, seen, say, next, parts }   say: the first thing that isn't so yet; next: its part; parts: the numbered parts that are done, as in [1, 3]
export function lookAt(check, { project, start, parse, seen = 0, did = new Set(), anywhere = false }) {
  const mine = project.pages.filter((p) => check.page === 'any' || isWritten(p) === (check.page === 'typed'));
  const more = { did, anywhere, before: (start?.pages || []).filter((p) => isWritten(p) === (check.page === 'typed')).length, pages: mine, looks: [project, start].map((p) => JSON.stringify(p?.look)), css: [project, start].map((p) => p?.customCss || ''), project }, first = (check.needs || check.order)[0] || {};
  if (!mine.length) return { ok: false, seen, say: first.made || check.with ? first.say : PAGES[check.page], next: first.part, parts: [] };
  const from = start?.pages.find((p) => isWritten(p) === (check.page === 'typed')), was = from ? everything(from, start, parse) : [];
  const made = mine.map((p) => everything(p, project, parse)), pages = check.with === 'new page' ? made.slice(more.before) : check.with === 'last page' ? made.slice(-1) : check.with ? made.filter((all) => met(check.with, all, was, more)) : made;
  if (!pages.length) return { ok: false, seen, say: String(first.say || ''), next: first.part, parts: [] };
  if (check.order) {
    while (seen < check.order.length && pages.some((all) => met(check.order[seen], all, was, more))) seen++;
    return { ok: seen >= check.order.length, seen, say: check.order[seen]?.say || '', next: check.order[seen]?.part, parts: partsOf(check.order, (r, i) => i < seen) };
  }
  // more than one page of the kind: the one that's furthest along
  const best = pages.map((all) => check.needs.map((r) => ({ r, ...stands(r, all, was, more) }))).sort((a, b) => b.filter((x) => x.ok).length - a.filter((x) => x.ok).length)[0], left = best.find((x) => !x.ok);
  return { ok: !left, seen, say: left ? String(left.r.say || '').replace('{count}', left.count) : '', next: left?.r.part, parts: partsOf(check.needs, (r, i) => best[i].ok) };
}
const partsOf = (rules, ok) => [...new Set(rules.map((r) => r.part).filter(Boolean))].filter((n) => rules.every((r, i) => r.part !== n || ok(r, i)));
