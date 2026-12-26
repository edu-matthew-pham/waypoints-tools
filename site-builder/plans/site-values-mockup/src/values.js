// Site values: a short list of named values the whole site shares. No DOM in here.
//   project.values     [{ name, start, keep? }]   start is true/false, a number or text. keep: remembered between visits
//   project.valuesKey  this site's own name in the browser's storage, so two sites at one address can't mix
//   node.props.showWhen  { name, op, value }      the part shows only while this is true
import { walk } from '../../../src/core/tree.js';

export const NAME = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
export const SIGNS = [['==', 'is'], ['!=', 'is not'], ['>=', 'is at least'], ['<=', 'is at most'], ['>', 'is more than'], ['<', 'is less than']];
export const plain = (v) => typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 200);
export const kindOf = (v) => (typeof v === 'boolean' ? 'yes' : typeof v === 'number' ? 'number' : 'text');
export const written = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
export const valueNamed = (project, name) => (project?.values || []).find((v) => v.name === name);
// The value as typed in text: true, 3 or "red". undefined if it's none of them
export function readPlain(s) {
  const t = String(s).trim().replace(/[“”]/g, '"');
  if (/^(true|false)$/i.test(t)) return /^true$/i.test(t);
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (/^"[^"]*"$/.test(t)) return t.slice(1, -1);
  return undefined;
}
export const readValues = (list) => { const seen = new Set(); return (Array.isArray(list) ? list : []).filter((v) => NAME.test(v?.name) && plain(v.start) && !seen.has(v.name) && seen.add(v.name)).map(({ name, start, keep }) => ({ name, start, ...(keep === true ? { keep } : {}) })); };
export const readShowWhen = (w) => (w && NAME.test(w.name) && SIGNS.some(([s]) => s === w.op) && plain(w.value) ? { name: w.name, op: w.op, value: w.value } : null);
export const whenText = (w) => `Site.${w.name} ${w.op} ${written(w.value)}`;
export function parseWhen(s) { const [, name, op, v] = /^Site\.(\w+)\s*(==|!=|>=|<=|>|<)\s*(.+)$/.exec(String(s).trim()) || []; const value = name && readPlain(v); return value === undefined ? null : readShowWhen({ name, op, value }); }

const nodesOf = (project) => [...[project.navbar, project.footer].filter(Boolean).flatMap((n) => [n, ...[...walk({ children: n.children || [] })].map((f) => f.node)]).map((node) => ({ node, page: null })), ...project.pages.flatMap((page) => [...walk(page)].map((f) => ({ node: f.node, page })))];
const IN_TEXT = /\{Site\.(\w+)\}/g;
// Where a value is used: [{ page, node?, how }]
export function usesOf(project, name) {
  const out = [];
  for (const { node, page } of nodesOf(project)) {
    if (node.props.showWhen?.name === name) out.push({ page, node, how: 'Show when' });
    if (typeof node.props.text === 'string' && [...node.props.text.matchAll(IN_TEXT)].some((m) => m[1] === name)) out.push({ page, node, how: 'in its words' });
  }
  for (const page of project.pages) for (const row of page.events || []) if (row.actions.some((a) => a.type === 'siteValue' && a.name === name)) out.push({ page, how: 'an event' });
  return out;
}
export function renameValue(project, from, to) {
  for (const { node } of nodesOf(project)) {
    if (node.props.showWhen?.name === from) node.props.showWhen.name = to;
    if (typeof node.props.text === 'string') node.props.text = node.props.text.replace(IN_TEXT, (m, n) => (n === from ? `{Site.${to}}` : m));
  }
  for (const page of project.pages) for (const row of page.events || []) for (const a of row.actions) if (a.name === from && a.type === 'siteValue') a.name = to;
  valueNamed(project, from).name = to;
}

// ---- In events ----
export const isSiteAction = (a) => a?.type === 'siteValue' || a?.type === 'resetSite';
export const siteActionOK = (a) => (a?.type === 'resetSite' ? Object.keys(a).length === 1 : a?.type === 'siteValue' ? NAME.test(a.name) && ['=', '+=', '-='].includes(a.op) && plain(a.value) && Object.keys(a).length === 4 : null);
export const siteActionText = (a) => (a.type === 'resetSite' ? 'Reset Site' : `Site.${a.name || '…'} ${a.op} ${written(a.value)}`);
export function readSiteAction(project, a, fail) {
  if (a.type === 'siteValue') {
    const v = valueNamed(project, a.name);
    if (!v) fail(a.name ? `There’s no site value called ${a.name}. Pick another.` : 'Pick a site value.');
    else if (a.op !== '=' && (typeof v.start !== 'number' || typeof a.value !== 'number')) fail(`${a.op === '+=' ? 'Add' : 'Subtract'} needs a number, and ${a.name} isn’t one.`);
    else if (kindOf(v.start) !== kindOf(a.value)) fail(`${a.name} is ${{ yes: 'true or false', number: 'a number', text: 'text' }[kindOf(v.start)]}, so it can’t become ${written(a.value)}.`);
  }
  return { ...a, keys: [] };
}
export function siteActionFromText(text) {
  if (/^Reset Site$/i.test(text)) return { type: 'resetSite' };
  const [, name, op, v] = /^Site\.(\w+)\s*(=|\+=|-=)\s*(.+)$/.exec(text) || [];
  if (!name) return null;
  const value = readPlain(v);
  if (value === undefined) throw new Error(`I can’t read the value ${v}. It can be true, false, a number or words in quotes.`);
  return { type: 'siteValue', name, op, value };
}

// ---- In the finished page ----
export const usesValues = (page, project) => (project?.values || []).length > 0 && typeof page.html !== 'string' && (nodesOf({ pages: [page], navbar: project.navbar, footer: project.footer }).some(({ node }) => node.props.showWhen || /\{Site\.\w+\}/.test(node.props.text || '')) || (page.events || []).some((r) => r.actions.some(isSiteAction)));
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const whenTag = (tag, node, project) => { const w = node.props.showWhen; return w && valueNamed(project, w.name) ? tag.replace(/^<[^\s>]+/, (m) => `${m} data-show-when="${attr(whenText(w))}"`) : tag; };
export const valueWords = (html, project) => (typeof html === 'string' ? html.replace(IN_TEXT, (m, name) => { const v = valueNamed(project, name); return v ? `<span data-site-value="${name}">${attr(String(v.start))}</span>` : m; }) : html);
