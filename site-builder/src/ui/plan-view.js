// Rough sketch of a website plan before anything is built (core/site-plan.js):
// shared Menu bar strip at the top, rough page cards side by side, curved SVG arrows for in-page Buttons and Links,
// optional App and How people use it sub-tabs, and a calm checklist when a finished site is checked against its plan.
import { h } from './dom.js';
import { samePlanName, sitePlanLinks } from '../core/site-plan.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, ...kids) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
};

const W = 186, GAP = 56, H = 260;

const KIND_LABEL = {
  hero: 'Hero',
  section: 'Text section',
  cards: 'Card row',
  gallery: 'Gallery',
  table: 'Table',
  form: 'Form',
  details: 'Show more',
  action: 'Action button',
  app: 'App',
};

function roughItem(item, go) {
  if ((item.kind === 'button' || item.kind === 'link') && item.go) {
    return h('button', {
      type: 'button',
      class: 'plan-item plan-go',
      onclick: () => go(item.go),
    }, `${item.name} →`);
  }
  if (item.kind === 'button' || item.kind === 'link' || item.kind === 'action') {
    return h('div', { class: 'plan-item plan-go' }, item.name);
  }
  if (item.kind === 'hero') {
    return h('div', { class: 'plan-item plan-hero' },
      'Hero',
      item.note ? h('small', {}, item.note) : (!samePlanName(item.name, 'hero') ? h('small', {}, item.name) : null));
  }
  if (item.kind === 'app') {
    return h('div', { class: 'plan-item plan-app' },
      h('b', {}, `App: ${item.name}`),
      item.note ? h('small', {}, item.note) : null);
  }
  const prefix = KIND_LABEL[item.kind];
  const label = prefix && !samePlanName(item.name, prefix) ? `${prefix}: ${item.name}` : (item.name || prefix || '');
  return h('div', { class: 'plan-item' }, label, item.note ? h('small', {}, item.note) : null);
}

function drawPages(plan) {
  const at = (n) => plan.pages.findIndex((p) => samePlanName(p.name, n));
  const links = sitePlanLinks(plan)
    .map((l) => ({ ...l, a: at(l.from), b: at(l.to) }))
    .filter((l) => l.a >= 0 && l.b >= 0);
  const far = (fwd) => Math.max(1, ...links.filter((l) => (l.b > l.a) === fwd).map((l) => Math.abs(l.b - l.a)));
  const top = 28 + 26 * far(true);
  const bottom = 28 + 26 * far(false);
  const width = Math.max(W + 16, plan.pages.length * (W + GAP) - GAP + 16);
  const height = top + H + bottom;
  const mid = (n) => n * (W + GAP) + W / 2 + 8;

  const lines = [];
  const words = [];
  for (const l of links) {
    const fwd = l.b > l.a;
    const y = fwd ? top : top + H;
    const span = Math.abs(l.b - l.a);
    const rise = (fwd ? -1 : 1) * (12 + 24 * span);
    const x1 = mid(l.a) + (fwd ? 20 : -20);
    const x2 = mid(l.b) + (fwd ? -20 : 20);
    const said = l.by.join(' or ');
    lines.push(svg('path', {
      d: `M${x1} ${y}C${x1} ${y + rise * 1.1} ${x2} ${y + rise * 1.1} ${x2} ${y + (fwd ? -4 : 4)}`,
      class: 'plan-line',
      'marker-end': 'url(#plan-tip)',
    }));
    words.push(svg('text', {
      x: (x1 + x2) / 2,
      y: y + rise * 0.83 + (fwd ? -5 : 15),
      'text-anchor': 'middle',
    }, said.length > 30 ? said.slice(0, 29) + '…' : said));
  }

  const picture = svg('svg', { width, height, 'aria-hidden': 'true' },
    svg('defs', {},
      svg('marker', { id: 'plan-tip', viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' },
        svg('path', { d: 'M0 0L8 4L0 8Z', class: 'plan-tip' }))),
    ...lines,
    ...words);

  const go = (name) => cards.forEach((c, idx) => {
    const on = samePlanName(plan.pages[idx].name, name);
    c.classList.toggle('lit', on);
    if (on) {
      c.focus({ preventScroll: true });
      c.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  });

  const cards = plan.pages.map((p, idx) => h('div', {
    class: 'plan-page',
    role: 'group',
    tabindex: '-1',
    'aria-label': `${p.name} page`,
    'data-do': `plan-page:${p.name}`,
    style: `left:${idx * (W + GAP) + 8}px;top:${top}px;width:${W}px;height:${H}px`,
  },
    h('div', { class: 'plan-page-head' },
      h('strong', {}, p.name),
      p.menu === false ? h('span', { class: 'plan-badge' }, 'not in menu') : null),
    ...p.items.map((it) => roughItem(it, go))));

  const flow = h('div', { class: 'plan-flow', style: `width:${width}px;height:${height}px` }, ...cards);
  flow.prepend(picture);

  const menuPages = plan.pages.filter((p) => p.menu !== false);
  const menuBar = menuPages.length > 1
    ? h('div', { class: 'plan-menubar', 'data-do': 'plan-menubar' },
      h('strong', {}, 'Menu bar (every page): '),
      ...menuPages.map((p) => h('button', { type: 'button', class: 'plan-pill', onclick: () => go(p.name) }, p.name)))
    : null;

  return h('div', { class: 'plan-pages-wrap' }, menuBar, h('div', { class: 'plan-scroll' }, flow));
}

function drawApp(plan) {
  const a = plan.app;
  return h('div', { class: 'plan-cards', 'data-do': 'plan-app-panel' },
    h('div', { class: 'plan-card' },
      h('strong', {}, `${a.name}${a.onPage ? ` (on ${a.onPage})` : ''}`),
      a.what ? h('p', {}, h('b', {}, 'What it does: '), a.what) : null,
      a.screens.length ? h('p', {}, h('b', {}, 'Screens: '), a.screens.join(', ')) : null,
      a.messages ? h('p', {}, h('b', {}, 'Messages with page: '), a.messages) : null));
}

function drawUses(plan) {
  return h('div', { class: 'plan-cards', 'data-do': 'plan-uses-panel' },
    ...plan.uses.map((u) => h('div', { class: 'plan-card' },
      h('strong', {}, u.name),
      h('ol', {}, ...u.steps.map((s) => h('li', {}, s.text))))));
}

export function planView(plan, gaps) {
  if (!plan.pages.length) {
    return h('p', { class: 'ai-bad', 'data-do': 'plan-view' }, 'This plan has no pages yet. Ask your AI to send the whole plan again.');
  }
  const views = {
    pages: drawPages(plan),
    ...(plan.app ? { app: drawApp(plan) } : {}),
    ...(plan.uses.length ? { uses: drawUses(plan) } : {}),
  };
  for (const k of Object.keys(views)) views[k].hidden = k !== 'pages';

  const tabSpecs = [
    ['pages', `Pages (${plan.pages.length})`],
    ...(views.app ? [['app', 'App (1)']] : []),
    ...(views.uses ? [['uses', `How people use it (${plan.uses.length})`]] : []),
  ];
  const btns = tabSpecs.map(([id, label]) => h('button', {
    type: 'button',
    class: id === 'pages' ? 'main-button' : '',
    'aria-pressed': String(id === 'pages'),
    'data-do': `plan-show:${id}`,
    onclick: () => {
      for (const k of Object.keys(views)) views[k].hidden = k !== id;
      btns.forEach((b) => {
        const on = b.dataset.do === `plan-show:${id}`;
        b.classList.toggle('main-button', on);
        b.setAttribute('aria-pressed', String(on));
      });
    },
  }, label));

  return h('div', { class: 'plan-view', 'data-do': 'plan-view' },
    h('p', {},
      h('strong', {}, `Your plan for “${plan.name}”. `),
      'It’s only a sketch, so change whatever you like: ask your AI, or edit the words above and press Read it again.'),
    tabSpecs.length > 1 ? h('div', { class: 'plan-tabs', role: 'group', 'aria-label': 'Show' }, ...btns) : null,
    ...Object.values(views),
    gaps.length
      ? h('div', { class: 'plan-gaps', 'data-do': 'plan-gaps' },
        h('strong', {}, 'Worth sorting out first'),
        h('ul', {}, ...gaps.map((g) => h('li', { class: 'bad' }, g))))
      : h('p', { class: 'ai-ok', 'data-do': 'plan-ok' }, 'Every page can be reached, and all links match. Is it what you had in mind?'));
}

export function planCheckView({ found, missing }) {
  const all = found.length + missing.length;
  return h('div', { class: missing.length ? 'plan-gaps' : 'plan-check', 'data-do': 'plan-check' },
    missing.length
      ? [
        h('strong', {}, `${missing.length} of the ${all} things in your plan ${missing.length === 1 ? 'isn’t' : 'aren’t'} there yet`),
        h('ul', {}, ...missing.map((m) => h('li', { class: 'bad' }, m))),
      ]
      : h('p', { class: 'ai-ok' }, `Everything in your plan is there (${all} things).`),
    h('p', { class: 'hint' }, 'This checks the pages, links and parts in your plan. Look over the previews yourself too.'));
}
