// Adding the end tag: type <p> and </p> appears after the caret. Only as the > is typed, so one that's deleted never comes back.
//   on(): should it? Off while a lesson's step has them type their own, or if they've turned it off in Options
//   added(value, caret)  -> the end tag to put after the caret, or ''
//   spare(value, caret)  -> how much after the caret to take away: they typed an end tag that was already there
//   enter(value, caret)  -> what Enter does beside an end tag: { insert, caret } or { to: go here first }, or null for an ordinary new line
import { endsItself, isTag } from '../core/check.js';
import { tagPairs } from '../core/tag-pairs.js';

const KEY = 'site-builder.end-tags', BOXES = new Set(['ul', 'ol', 'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'figure', 'table', 'tr', 'form']);
let wanted = true, byHand = false;
try { wanted = localStorage.getItem(KEY) !== 'off'; } catch { /* on */ }
export const wants = () => wanted, on = () => wanted && !byHand;
export function want(v) { wanted = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* this visit only */ } }
export function typeByHand(v) { byHand = v; } // the lesson's step

const lineAfter = (value, caret) => value.slice(caret).split('\n')[0];
export function added(value, caret) {
  const t = tagPairs(value).find((x) => x.to === caret && value[x.from + 1] !== '/');
  return t && !t.mate && isTag(t.name) && !endsItself(t.name) && !lineAfter(value, caret).trim().replace(/^<\/[a-z0-9]+>$/i, '') ? `</${t.name}>` : '';
}
export function spare(value, caret) {
  const name = /<\/([a-z][a-z0-9]*)>$/i.exec(value.slice(0, caret))?.[1], next = name && new RegExp(`^\\s*</${name}>`, 'i').exec(value.slice(caret))?.[0]; if (!next) return 0;
  return tagPairs(value).some((x) => x.alone && x.to === caret + next.length) ? next.length : 0;
}
export function enter(value, caret) {
  const next = /^<\/([a-z][a-z0-9]*)>/i.exec(value.slice(caret)), start = value.lastIndexOf('\n', caret - 1) + 1, before = value.slice(start, caret), indent = /^[ \t]*/.exec(before)[0];
  if (!next || lineAfter(value, caret).trim() !== next[0]) return null;
  const name = next[1].toLowerCase();
  if (new RegExp(`<${name}(\\s[^<>]*)?>$`, 'i').test(before)) return BOXES.has(name) ? { insert: `\n${indent}  \n${indent}`, caret: caret + indent.length + 3 } : null;
  return before.trim() && !BOXES.has(name) ? { to: caret + next[0].length } : null;
}
