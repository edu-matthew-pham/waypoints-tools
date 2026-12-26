// Full screen on an app or a Text section: which parts have it, and the script an exported site gets for it.
// The exporter uses the original readable function, not the minified bundle, as page events' does.
import { bindFullScreen } from '../full-screen.js';
import { appBySlug } from './apps.js';
import { walk } from './tree.js';

export const CAN_FILL = ['app', 'section']; // card rows, galleries, rows and tables would need a box round them, like an app's
export const opensFull = (node, project) => node?.props?.fill === 'yes' && CAN_FILL.includes(node.type) && (node.type !== 'app' || Boolean(appBySlug(project, node.props.app)));
export const usesFullScreen = (page, project) => typeof page.html !== 'string' && [...walk(page)].some((f) => opensFull(f.node, project));
export const FULL_BUTTON = '<button class="full-screen-button" type="button" hidden>Full screen</button>';

// A page called Full screen may already have js/full-screen.js for its events
export function fullScreenPath(project) {
  const taken = new Set((project?.pages || []).map((p) => p.file.replace(/\.html$/, '')));
  let name = 'full-screen';
  while (taken.has(name)) name += '-button';
  return `js/${name}.js`;
}
export function fullScreenScript() {
  const source = typeof __FULL_SCREEN_SOURCE__ === 'string' ? __FULL_SCREEN_SOURCE__ : bindFullScreen.toString();
  return '// Full screen buttons. The page still works without this file: the buttons just don’t show.\n' + source + '\n\nbindFullScreen(document);\n';
}
