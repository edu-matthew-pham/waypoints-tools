// Is a lesson's step done? These read the site itself, never the screen, so any way of getting there counts. In a lesson:
//   tool:
//     name: site-builder
//     check:
//       page: typed                   which kind of page, whatever it's called: typed (the HTML is written by hand) or built
//       needs:                        all of these, in any order
//         - { changed: h1, say: "The main heading still has its first words." }
//         - { has: li, inside: ul, count: 4, say: "Your list needs one more item." }
//   or, for something done and then put back, noticed only while the step is open:
//       in-order:
//         - { has: ul, inside: h2, say: "…" }
//         - { has: ul, outside: h2, say: "…" }
// has: a tag, or a list of tags where any will do. Empty ones don't count.   inside, outside: a tag it's in, or isn't.
// before, after: above or below the first of that tag.   count: how many, in the same `inside` if there is one.
// changed: the first of that tag has words, and not the ones the lesson started with.
// say: what Check my work says when it isn't so. Say where to look, not the answer.
import { isWritten, pageHtml } from './generate.js';
import { structureOf } from './structure.js';

const list = (v) => (v === undefined || v === null ? [] : [].concat(v).map(String));
const WORDS = ['has', 'inside', 'outside', 'before', 'after', 'count', 'changed', 'say'];
const THERE = new Set(['img', 'svg', 'iframe', 'audio', 'video', 'input', 'textarea', 'select', 'hr']); // there without words
const PAGES = { typed: 'There isn’t a page typed as HTML here.', built: 'There isn’t a page made from parts yet.' };

// The check in a lesson's settings -> { page, needs } or { page, order }, or null when there isn't one. A slip in it is an error,
// so whoever wrote the lesson sees it, not a student whose tick never comes
export function readCheck(raw) {
  if (!raw) return null;
  const rules = raw.needs ?? raw['in-order'], wrong = (what) => { throw new Error(`This lesson has a check Site Builder can’t read: ${what}.`); };
  if (!Object.hasOwn(PAGES, raw.page)) wrong('page is typed or built');
  if (!Array.isArray(rules) || !rules.length || (raw.needs && raw['in-order'])) wrong('it has one list, needs or in-order');
  return { page: raw.page, [raw.needs ? 'needs' : 'order']: readRules(rules, wrong) };
}
// The parts of a check. says: each has a `say` (a guide's parts don't)
export function readRules(rules, wrong, says = true) {
  for (const r of [].concat(rules)) {
    const odd = Object.keys(r || {}).find((k) => !WORDS.includes(k));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (!r?.has === !r?.changed) wrong('each part says has or changed');
    if (says && !r.say) wrong('each part has a say');
  }
  return [].concat(rules);
}

// Everything on a page in the order it comes, each with what it's in: { node, within: [outermost … nearest] }. The menu made for
// every page isn't the student's, so what's in a <nav> is left out
function everything(page, project, parse) {
  const text = isWritten(page) ? page.html : bodyOf(pageHtml(page, project).lines), all = [];
  const look = (node, within) => node.children.forEach((c) => { if (c.tag === 'nav' || c.added) return c.added ? look(c, within) : undefined; all.push({ node: c, within }); look(c, [...within, c]); });
  look(structureOf(text, parse), []); return all;
}
const bodyOf = (lines) => { const t = lines.map((l) => l.text).join('\n'); return t.slice(t.indexOf('>', t.indexOf('<body')) + 1, t.lastIndexOf('</body>')); };
const full = (node) => Boolean(node.words) || THERE.has(node.tag) || node.children.some(full);

function met(rule, all, start) {
  const first = (tags, from) => from.findIndex((x) => tags.includes(x.node.tag));
  if (rule.changed) {
    const tags = list(rule.changed), now = all[first(tags, all)]?.node.words, was = start[first(tags, start)]?.node.words;
    return Boolean(now) && now !== was;
  }
  const inside = list(rule.inside), outside = list(rule.outside), above = list(rule.before), below = list(rule.after), at = first(above.length ? above : below, all);
  if ((above.length || below.length) && at < 0) return false;
  const found = all.filter((x, i) => list(rule.has).includes(x.node.tag) && full(x.node)
    && (!inside.length || x.within.some((w) => inside.includes(w.tag))) && !x.within.some((w) => outside.includes(w.tag))
    && (!above.length || i < at) && (!below.length || i > at));
  const need = Number(rule.count) || 1;
  if (need === 1 || !inside.length) return found.length >= need;
  const each = new Map(); // how many in each one: two lists of two aren't a list of four
  for (const x of found) { const box = x.within.findLast((w) => inside.includes(w.tag)); each.set(box, (each.get(box) || 0) + 1); }
  return Math.max(0, ...each.values()) >= need;
}

// How a step stands. seen: how many of the in-order parts have happened so far.
//   -> { ok, seen, say }   say: the first thing that isn't so yet
export function lookAt(check, { project, start, parse, seen = 0 }) {
  const mine = project.pages.filter((p) => isWritten(p) === (check.page === 'typed'));
  if (!mine.length) return { ok: false, seen, say: PAGES[check.page] };
  const from = start?.pages.find((p) => isWritten(p) === (check.page === 'typed')), was = from ? everything(from, start, parse) : [];
  const pages = mine.map((p) => everything(p, project, parse));
  if (check.order) {
    while (seen < check.order.length && pages.some((all) => met(check.order[seen], all, was))) seen++;
    return { ok: seen >= check.order.length, seen, say: check.order[seen]?.say || '' };
  }
  // more than one page of the kind: the one that's furthest along
  const left = pages.map((all) => check.needs.filter((r) => !met(r, all, was))).sort((a, b) => a.length - b.length)[0];
  return { ok: !left.length, seen, say: left[0]?.say || '' };
}
