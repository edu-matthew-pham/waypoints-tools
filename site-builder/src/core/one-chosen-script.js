// js/one-chosen.js in an exported site, for pages where a class has the One chosen behaviour.
// The exporter uses the original readable function, not the minified bundle, as page events' does.
import { bindOneChosen } from '../one-chosen.js';
import { chosenClasses } from './behaviours.js';

export const usesOneChosen = (page) => chosenClasses(page).length > 0;

// A page called One chosen may already have js/one-chosen.js for its events
export function oneChosenPath(project) {
  const taken = new Set((project?.pages || []).map((p) => p.file.replace(/\.html$/, '')));
  let name = 'one-chosen';
  while (taken.has(name)) name += '-buttons';
  return `js/${name}.js`;
}
// One file for the whole site: a class another page doesn't use finds no buttons there
export function oneChosenScript(project) {
  const source = typeof __ONE_CHOSEN_SOURCE__ === 'string' ? __ONE_CHOSEN_SOURCE__ : bindOneChosen.toString();
  const names = [...new Set(project.pages.flatMap(chosenClasses))];
  return `// One chosen: pressing a button in one of these classes marks it, and clears the others.\n${source}\n\nbindOneChosen(document, ${JSON.stringify(names)});\n`;
}
