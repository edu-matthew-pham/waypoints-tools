// Settings UI for the App part (choosing, adding and removing embedded App Builder apps).
import { h } from './dom.js';
import { componentsUsing, pagesUsingApp } from '../core/generate.js';
import { APP_DEVICES, appBySlug, appSlug, replaceApp } from '../core/apps.js';
import { find } from '../core/tree.js';
import { keep } from '../media.js';
import { commit, page, say, state } from '../state.js';
import { pickAppFile } from './app-upload.js';

const named = (list) => list.map((c) => `“${c.name}”`).join(' and ');

export function appField({ id, label, value, area, renderProps }) {
  const apps = state.project.apps || [];
  const pickApp = (a) => () => {
    commit(() => {
      const node = find(page(), id).node;
      const prev = appBySlug(state.project, node.props.app);
      if (!node.props.title || node.props.title === prev?.name) node.props.title = a.name;
      node.props.app = a.slug;
    });
    const titleBox = area.querySelector('[name=title]');
    if (titleBox) titleBox.value = find(page(), id).node.props.title;
  };
  const removeApp = (a) => (e) => {
    e.preventDefault(); e.stopPropagation();
    const usedOn = pagesUsingApp(state.project, a.slug);
    if (usedOn.length) {
      say(`${a.name} is used on ${usedOn.map((p) => p.name).join(', ')}. Remove or change it there first.`);
      return;
    }
    const kept = componentsUsing(state.project, { app: a.slug });
    if (kept.length) return say(`${a.name} is part of ${named(kept)}, saved in My components. Delete that component first, or keep the app.`);
    commit(() => { state.project.apps = (state.project.apps || []).filter((x) => x.slug !== a.slug); }, { message: `Removed ${a.name}. Undo brings it back.` });
    renderProps(true);
  };
  const chooseNew = () => pickAppFile(async ({ name, device, dataUrl, size, left }) => {
    const kept = await keep(dataUrl);
    const slug = appSlug(name, state.project.apps);
    commit(() => {
      const node = find(page(), id)?.node;
      if (!node) return;
      state.project.apps = [...(state.project.apps || []), { slug, name, device, data: kept.data, size }];
      const prev = appBySlug(state.project, node.props.app);
      if (!node.props.title || node.props.title === prev?.name) node.props.title = name;
      node.props.app = slug;
    }, { message: `Added ${name} (apps/${slug}/index.html). ${left ? 'What was typed while running it was left out. It’s still in your app’s file.' : 'Press Preview to try it.'}` });
    renderProps(true);
  }, say);
  const replaceExisting = (slug) => pickAppFile(async ({ name, device, dataUrl, size, left }) => {
    const kept = await keep(dataUrl);
    const before = appBySlug(state.project, slug);
    if (!before) return;
    const oldName = before.name;
    const usedPages = pagesUsingApp(state.project, slug);
    const usedComps = componentsUsing(state.project, { app: slug });
    const who = oldName === name ? name : `${oldName} with ${name}`;
    const whereParts = [];
    if (usedPages.length > 1) whereParts.push(`on ${usedPages.length} pages`);
    else if (usedPages.length === 1) whereParts.push(usedPages[0] === page() ? 'on this page' : `on ${usedPages[0].name}`);
    if (usedComps.length) whereParts.push('in My components');
    const where = whereParts.length ? ' ' + whereParts.join(' and ') : '';
    const message = `Replaced ${who}${where}. ${left ? 'What was typed while running it was left out. It’s still in your app’s file. ' : ''}Undo brings the old one back.`;
    commit(() => {
      if (!appBySlug(state.project, slug)) return;
      replaceApp(state.project, slug, { name, device, data: kept.data, size });
    }, { message });
    renderProps(true);
  }, say);
  return h('fieldset', { class: 'field' }, h('legend', {}, label),
    h('div', { class: 'pictures-sub' }, 'Your apps'),
    h('div', { class: 'app-list' },
      ...apps.map((a) => h('div', { class: 'app-tile' },
        h('label', { title: `apps/${a.slug}/index.html` },
          h('input', { type: 'radio', name: 'app', value: a.slug, checked: a.slug === value, onchange: pickApp(a) }),
          h('span', { class: 'app-tile-body' },
            h('strong', {}, a.name),
            h('small', {}, `${APP_DEVICES[a.device] || 'Web'} · apps/${a.slug}`))),
        h('button', { type: 'button', class: 'upload-remove', 'data-remove-app': a.slug, title: `Remove ${a.name}`, 'aria-label': `Remove ${a.name}`, onclick: removeApp(a) }, '×'),
        a.slug === value ? h('div', { class: 'app-tile-actions' },
          h('button', { type: 'button', 'data-do': 'replace-app', 'data-replace-app': a.slug, onclick: () => replaceExisting(a.slug) }, 'Replace…')) : '')),
      h('button', { type: 'button', class: 'upload-add app-add', 'data-do': 'upload-app', onclick: chooseNew }, '+ Choose app file (.app.json, .app.zip, .html)')));
}
