// Saved reusable components ("My components").
// Each component keeps a starter tree (copied once when added) and a shared CSS class (one rule in style.css).
// Designed so a future "linked" / custom Web Component mode can sit on the same id, className and template without migrating saved sites.
import { TYPES, holds } from './types.js';
import { removeUntouchedComponentRule } from './component-looks.js';

export const COMPONENT_TYPES = ['card', 'hero', 'section', 'row', 'cards', 'gallery', 'footer', 'container'];
export const COMPONENT_SURFACES = [
  ['default', 'Plain'],
  ['tinted', 'Tinted'],
  ['solid', 'Solid'],
];
export const COMPONENT_ALIGNS = [
  ['default', 'Left'],
  ['centred', 'Centred'],
];
export const COMPONENT_BORDERS = [
  ['default', 'Default'],
  ['yes', 'Show'],
  ['no', 'None'],
];

export const RESERVED_CLASSES = new Set([
  'navbar', 'navbar-name', 'button', 'hero', 'hero-centred', 'text-section',
  'row', 'row-middle', 'column', 'card-row', 'card', 'gallery', 'table-wrap', 'data-table', 'site-form', 'site-footer', 'app-frame', 'app-frame-empty', 'app-frame-wide', 'app-frame-phone', 'app-placeholder', 'app-part', 'app-part-wide', 'app-part-whole', 'app-part-keep', 'can-fill', 'full-screen-button', 'fills-screen', 'has-full-screen', 'holds-full-screen', 'turn-hint', 'web-img-placeholder', 'picture-credit', 'custom-html',
]);

const slug = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const canSaveComponent = (node) => !!node && COMPONENT_TYPES.includes(node.type) && !(node.type === 'footer' && node.props?.shared === 'yes');

export const defaultComponentLook = () => ({ surface: 'default', align: 'default', border: 'default' });

export function readComponentLook(v) {
  const ok = (list, x) => list.some(([id]) => id === x);
  return {
    surface: ok(COMPONENT_SURFACES, v?.surface) ? v.surface : 'default',
    align: ok(COMPONENT_ALIGNS, v?.align) ? v.align : 'default',
    border: ok(COMPONENT_BORDERS, v?.border) ? v.border : 'default',
  };
}

// Clean, unique CSS class name (kebab-case; also a valid custom-element base name for later).
export function componentClassName(name, existing = [], excludeId = null) {
  let base = slug(name) || 'my-component';
  if (/^\d/.test(base) || RESERVED_CLASSES.has(base) || base.startsWith('app-fit-')) base = 'my-' + base;
  const used = new Set(existing.filter((c) => c.id !== excludeId).map((c) => c.className));
  let out = base;
  for (let n = 2; used.has(out) || RESERVED_CLASSES.has(out); n++) out = `${base}-${n}`;
  return out;
}

// A clean starter snapshot of a node (no ids, no page-unique anchors, no component link).
export function stripForTemplate(node) {
  const props = { ...node.props };
  delete props.anchor;
  delete props.component;
  if (node.type === 'footer') props.shared = '';
  return {
    type: node.type,
    props,
    ...(holds(node.type) ? { children: (node.children || []).map(stripForTemplate) } : {}),
  };
}

export const componentById = (project, id) => (project?.components || []).find((c) => c.id === id) || null;

export function componentCss(comp) {
  const look = readComponentLook(comp.look);
  const rules = [];
  const boxed = ['section', 'row', 'cards', 'gallery', 'footer', 'container'].includes(comp.baseType);
  if (look.surface === 'tinted') {
    rules.push('  background: var(--soft);');
    rules.push('  color: var(--text);');
    rules.push('  --link: var(--primary);');
  } else if (look.surface === 'solid') {
    rules.push('  background: var(--primary);');
    rules.push('  color: var(--on-primary);');
    rules.push('  --link: var(--on-primary);');
  }
  if (look.border === 'yes') rules.push('  border: 1px solid var(--line);');
  else if (look.border === 'no') rules.push('  border: none;');
  if (boxed && (look.surface !== 'default' || look.border === 'yes')) {
    rules.push('  padding: 1.5rem;');
    rules.push('  border-radius: var(--radius);');
  }
  if (look.align === 'centred') rules.push('  text-align: center;');
  if (!rules.length) return '';
  let css = `/* My component: ${comp.name.replace(/\*\//g, "* /").replace(/<(?=\/style)/gi, "< ")} */\n.${comp.className} {\n${rules.join('\n')}\n}`;
  if (look.align === 'centred') {
    css += `\n\n.${comp.className} img {\n  margin-left: auto;\n  margin-right: auto;\n}`;
  }
  return css;
}

// How many times a component is used across all built pages, and which pages use it.
export function componentUsage(project, compId) {
  let count = 0;
  const pages = [];
  const scan = (list) => {
    let found = 0;
    for (const n of list || []) {
      if (n.props?.component === compId) found++;
      if (n.children?.length) found += scan(n.children);
    }
    return found;
  };
  for (const p of project?.pages || []) {
    if (typeof p.html === 'string') continue;
    const c = scan(p.children);
    if (c) { count += c; pages.push(p); }
  }
  return { count, pages };
}

export function createComponent(project, node, name, uidFn) {
  const cleanName = String(name ?? '').replace(/\s+/g, ' ').trim() || `My ${TYPES[node.type].label.toLowerCase()}`;
  const list = project.components || [];
  const comp = {
    id: uidFn(),
    name: cleanName,
    className: componentClassName(cleanName, list),
    baseType: node.type,
    template: stripForTemplate(node),
  };
  project.components = [...list, comp];
  node.props.component = comp.id;
  return comp;
}

export function renameComponent(project, compId, newName) {
  const comp = componentById(project, compId);
  if (!comp) return null;
  const cleanName = String(newName ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanName) return null;
  comp.name = cleanName;
  if (!project.customCss?.trim() && !project.pages?.some(p => p.customCss?.trim())) comp.className = componentClassName(cleanName, project.components || [], compId);
  return comp;
}

export function deleteComponent(project, compId) {
  const removed = componentById(project, compId);
  project.components = (project.components || []).filter((c) => c.id !== compId);
  const detach = (list) => {
    for (const n of list || []) {
      if (n.props?.component === compId) delete n.props.component;
      if (n.children?.length) detach(n.children);
    }
  };
  for (const p of project.pages || []) detach(p.children);
  if (project.footer) detach([project.footer]);
  if (removed) removeUntouchedComponentRule(project, removed);
}
