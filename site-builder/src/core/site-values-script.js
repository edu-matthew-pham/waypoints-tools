// The values' script in an exported site, copied from the readable function (as Behaviour's is).
// It runs before the page is drawn, so a part that should be hidden never flashes up.
// Without scripts nothing is hidden, as with page events.
import { bindSiteValues } from '../site-values.js';
// A page called Site values may already have js/site-values.js for its events
export function valuesPath(project) {
  const taken = new Set((project?.pages || []).map((p) => p.file.replace(/\.html$/, '')));
  let name = 'site-values';
  while (taken.has(name)) name += '-list';
  return `js/${name}.js`;
}
export function valuesScript(project) {
  const source = typeof __SITE_VALUES_SOURCE__ === 'string' ? __SITE_VALUES_SOURCE__ : bindSiteValues.toString();
  const list = project.values.map((v) => '  ' + JSON.stringify(v)).join(',\n');
  return `// This site's values, shared by every page. "keep" ones are remembered between visits. The rest last until the tab closes.
const siteValues = [
${list}
];

${source}

// Hide every part with a Show when until its value has been read
const css = document.createElement('style');
css.textContent = '[data-off] { display: none !important; }';
const wait = document.createElement('style');
wait.textContent = '[data-show-when] { visibility: hidden; }';
document.head.append(css, wait);

const site = {};
try { site.visit = sessionStorage; site.kept = localStorage; } catch { /* storage blocked: values last for this page */ }
bindSiteValues(document, siteValues, ${JSON.stringify(project.valuesKey || 'site')}, site);
document.addEventListener('DOMContentLoaded', () => { document.siteValues.draw(); wait.remove(); });
`;
}
