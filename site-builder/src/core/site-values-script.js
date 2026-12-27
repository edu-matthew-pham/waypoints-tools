// js/site-values.js in an exported site. The exporter uses the original readable functions, not the minified bundle, as page events' does.
import { bindSiteValues, startSiteValues } from '../site-values.js';

// A page called Site values may already have js/site-values.js for its events
export function valuesPath(project) {
  const taken = new Set((project?.pages || []).map((p) => p.file.replace(/\.html$/, '')));
  let name = 'site-values';
  while (taken.has(name)) name += '-list';
  return `js/${name}.js`;
}
export function valuesScript(project) {
  const source = typeof __SITE_VALUES_SOURCE__ === 'string' ? __SITE_VALUES_SOURCE__ : [bindSiteValues, startSiteValues].map(String).join('\n\n');
  return `// This site's values, shared by every page. "keep" ones are remembered between visits. The rest last until the tab closes.
const siteValues = [
${project.values.map((v) => '  ' + JSON.stringify(v)).join(',\n')}
];

${source}

startSiteValues(siteValues, ${JSON.stringify(project.valuesKey)});
`;
}
