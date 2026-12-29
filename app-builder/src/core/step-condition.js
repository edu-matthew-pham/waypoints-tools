// A step's If, as picks from lists: what to check, how, and what to compare it with (ui/computed-dialog.js). It's kept as the
// ordinary formula (`returnedOn == ""`), so event text and files don't change. No DOM in here.
import { highlight } from '../../../event-core/expr.js';
import { FILTER_OPS } from './catalog.js';

const SIGNS = { '=': '==', '≠': '!=', '≤': '<=', '≥': '>=' }, SHAPES = Object.fromEntries(Object.entries(SIGNS).map(([shape, sign]) => [sign, shape]));
// [id, words]; the first six and "contains" are the words Filter uses. yes and no are for something that is itself true or false
export const CHECKS = [['empty', 'is empty'], ['notEmpty', 'is not empty'], ...FILTER_OPS.filter(([id]) => id !== 'containsAll'), ['yes', 'is true'], ['no', 'is false']];
export const needsValue = (how) => !['empty', 'notEmpty', 'yes', 'no'].includes(how);
const FIXED = { empty: '== ""', notEmpty: '!= ""', yes: '== true', no: '== false' };

// one check as a formula. right can still be blank while it's being written
export const writeCheck = ({ left, how, right = '' }) => (how === 'contains' ? `contains(${left}, ${right})` : needsValue(how) ? `${left} ${SIGNS[how] ?? how} ${right}` : `${left} ${FIXED[how]}`);
export const writeChecks = ({ join, checks }) => checks.map(writeCheck).join(` ${join} `);

const text = (toks) => toks.map(([, t]) => t).join('').trim();
function readCheck(toks) {
  toks = toks.slice(toks.findIndex(([, t]) => t.trim()));
  const [first, ...rest] = toks, at = rest.findIndex(([, t]) => t.trim());
  if (first?.[0] === 'fn' && first[1] === 'contains' && rest[at]?.[1] === '(' && text(toks).endsWith(')')) {
    const inside = rest.slice(at + 1, rest.findLastIndex(([, t]) => t === ')')), comma = inside.findIndex(([, t]) => t === ',');
    const left = inside.slice(0, comma).filter(([, t]) => t.trim()), right = text(inside.slice(comma + 1));
    return comma > 0 && left.length === 1 && left[0][0] === 'name' && right && !splits(inside.slice(comma + 1)) ? { left: left[0][1], how: 'contains', right } : null;
  }
  if (first?.[0] !== 'name') return null;
  if (at < 0) return null; // a true or false value by itself: it stays as it was written
  const sign = rest[at][1], how = SHAPES[sign] ?? sign, after = rest.slice(at + 1), right = text(after);
  if (!['=', '≠', '<', '≤', '>', '≥'].includes(how) || !right || after.some(([k, t]) => k === 'op' && /^(==?|!=|[<>]=?|[≠≤≥])$/.test(t) && !inBrackets(after, t))) return null;
  const fixed = Object.keys(FIXED).find((id) => FIXED[id] === `${SIGNS[how] ?? how} ${right}`);
  return fixed ? { left: first[1], how: fixed, right: '' } : { left: first[1], how, right };
}
// is every one of these inside brackets, such as the == in if(a == b, 1, 2)?
function inBrackets(toks, sign) {
  let deep = 0;
  for (const [k, t] of toks) { if (k !== 'op') continue; if (t === '(' || t === '[') deep++; else if (t === ')' || t === ']') deep--; else if (t === sign && !deep) return false; }
  return true;
}
// a comma outside brackets: more than one value
const splits = (toks) => !inBrackets(toks, ',');

// { join: 'and' | 'or', checks: [{ left, how, right }] }, or null when it says more than the lists can (brackets, and with or, sums on the left)
export function readChecks(src) {
  const groups = [[]], joins = new Set();
  let deep = 0;
  for (const tok of highlight(String(src))) {
    const [k, t] = tok;
    if (k === 'op' && (t === '(' || t === '[')) deep++;
    if (k === 'op' && (t === ')' || t === ']')) deep--;
    if (k === 'op' && !deep && (t === 'and' || t === 'or')) { joins.add(t); groups.push([]); } else groups.at(-1).push(tok);
  }
  if (joins.size > 1) return null;
  const checks = groups.map(readCheck);
  return checks.every(Boolean) ? { join: [...joins][0] ?? 'and', checks } : null;
}
export const checkWords = (how) => CHECKS.find(([id]) => id === how)[1];
