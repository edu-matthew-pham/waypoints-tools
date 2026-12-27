// What the mock-up adds to Site Builder's Behaviour, without a page: one new thing that starts an event, a button group, and two actions.
import { readClasses, walk } from '../../../src/core/tree.js';

export const appOf = (project, node) => (project.apps || []).find((a) => a.slug === node?.props.app);
const appNodes = (page) => (typeof page.html === 'string' ? [] : [...walk(page)].map((f) => f.node).filter((n) => n.type === 'app' && n.props.app));
// Each copy of an app has its own id in the page, so a message goes to that copy only
export function appHtmlId(page, node) {
  const same = appNodes(page).filter((n) => n.props.app === node.props.app), at = same.indexOf(node);
  return `app-${node.props.app}${at > 0 ? '-' + (at + 1) : ''}`;
}
export const talkingApps = (project, page) => appNodes(page).map((node) => ({ node, app: appOf(project, node), name: node.props.title || appOf(project, node)?.name || 'App', messages: appOf(project, node)?.messages })).filter((a) => a.messages);
export const appById = (project, page, id) => talkingApps(project, page).find((a) => a.node.id === id);

const text = (v, max = 200) => typeof v === 'string' && v.length > 0 && v.length <= max;
const only = (v, fields) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => fields.includes(k));
const targetOK = (t) => only(t, ['kind', 'value']) && ['part', 'class'].includes(t.kind) && text(t.value);
// Set class style: the properties an event can change, and the plain CSS property that says whether a value is right for it.
// A background is checked as a colour, so a message can never make the page load a picture from somewhere
export const STYLES = { background: 'color', color: 'color', 'border-color': 'color', 'font-size': 'width', 'border-radius': 'width', opacity: 'opacity' };
export const plainCss = (v) => text(v, 100) && !/[;{}\\]|(var|env|attr|url|src|image|image-set)\s*\(/i.test(v);
export const styleVar = (name, property) => `--${name}-${property}`;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const changesStyle = (css, name, property) => new RegExp(`\\.${escapeRe(name)}\\s*\\{[^}]*${property}\\s*:\\s*var\\(\\s*${escapeRe(styleVar(name, property))}\\s*,`).test(css || '');
export const condOK = (c) => (c?.type === 'pressed' ? only(c, ['type', 'target', 'name']) && text(c.target) && (c.name === undefined || text(c.name))
  : c?.type === 'pressedAny' ? only(c, ['type', 'target']) && text(c.target)
    : c?.type === 'appSends' && only(c, ['type', 'target', 'message', 'name']) && text(c.target) && text(c.message));
export const newActionOK = (a) => (a?.type === 'send' ? only(a, ['type', 'target', 'message', 'value', 'name']) && text(a.target) && text(a.message) && (a.value === undefined || text(a.value, 1000))
  : a?.type === 'match' ? only(a, ['type', 'stateClass', 'choices']) && text(a.stateClass) && Array.isArray(a.choices) && a.choices.length > 0 && a.choices.every((c) => Array.isArray(c) && c.length === 2 && text(c[0], 1000) && targetOK(c[1]))
    : a?.type === 'classStyle' ? only(a, ['type', 'target', 'property', 'value', 'choices']) && targetOK(a.target) && a.target.kind === 'class' && Object.hasOwn(STYLES, a.property) &&
      (a.value === undefined || plainCss(a.value)) && (a.choices === undefined || (a.value === undefined && Array.isArray(a.choices) && a.choices.length > 0 && a.choices.every((c) => Array.isArray(c) && c.length === 2 && text(c[0], 1000) && plainCss(c[1]))))
      : null);
export const actionParts = (a) => (a.type === 'classStyle' ? [] : a.type === 'send' ? [a.target] : a.type === 'match' ? a.choices.filter(([, t]) => t.kind === 'part').map(([, t]) => t.value) : null);

// Which parts start an event, and what's wrong if it can't
export function readTrigger(project, page, c, eligible, fail) {
  if (c.type === 'pressedAny') {
    const found = eligible.filter((p) => readClasses(p.node.props.classes).includes(c.target));
    if (!found.length || found.some((p) => p.node.type !== 'actionButton')) fail(`Every part with class ${c.target} must be an Action button.`);
    return { buttonClass: c.target, count: found.length, keys: found.map((p) => p.node.id) };
  }
  const a = appById(project, page, c.target);
  if (!a || !a.messages.sends.includes(c.message)) { fail(`${a?.name || c.name || 'That app'} doesn’t send ${c.message} any more. Pick another.`); return { keys: [] }; }
  return { app: appHtmlId(page, a.node), appName: a.name, message: c.message, keys: [`${c.target} ${c.message}`] };
}
export function readNewAction(project, page, a, c, targetsFor, reserved, fail) {
  if (a.type === 'send') {
    const to = appById(project, page, a.target);
    if (!to || !to.messages.listens.includes(a.message)) fail(`${to?.name || a.name || 'That app'} doesn’t listen for ${a.message} any more. Pick another.`);
    if (c.type === 'appSends' && c.target === a.target) fail('An app can’t be sent something by its own message: it could go round for ever.');
    const allowed = to?.messages.choices[a.message];
    if (a.value !== undefined && allowed && !allowed.includes(a.value)) fail(`${a.message} is one of ${allowed.join(', ')}.`);
    return { ...a, app: to ? appHtmlId(page, to.node) : '', appName: to?.name || '', keys: [] };
  }
  if (a.type === 'classStyle') {
    if (!changesStyle(project.customCss, a.target.value, a.property)) fail(`Give class ${a.target.value} a ${a.property} to start with.`);
    return { ...a, variable: styleVar(a.target.value, a.property), check: STYLES[a.property], keys: [] };
  }
  const choices = a.choices.map(([value, t]) => { const found = targetsFor(t); if (!found.length) fail(`Pick the part to mark for ${value}.`); return { value, target: t, keys: found.map((p) => p.node.id) }; });
  if (reserved(a.stateClass) || page.events.some((r) => r.actions.some((x) => (x.type === 'match' ? x.choices.map(([, t]) => t) : x.type === 'changeClass' ? [x.target] : []).some((t) => t.kind === 'class' && t.value === a.stateClass)))) fail('A state class must not be a target or built-in class.');
  return { ...a, choices, keys: [...new Set(choices.flatMap((x) => x.keys))] };
}
// Buttons that any event picks by class keep their words on the page while the script loads: “C” above a lyric is part of the song
export const keepsWords = (page, node) => node.type === 'actionButton' && (page?.events || []).some((r) => r.conds[0].type === 'pressedAny' && readClasses(node.props.classes).includes(r.conds[0].target));
export const usesApp = (page, node) => (page?.events || []).some((r) => (r.conds[0].type === 'appSends' && r.conds[0].target === node.id) || r.actions.some((a) => a.type === 'send' && a.target === node.id));
