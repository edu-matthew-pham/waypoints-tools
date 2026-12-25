// The HTML and CSS these settings write. No page needed, so core/generate.js can use it.
import { fittedSize, lowest, baseOf } from './app-size.js';
import { messageFacts } from './web-page.js';

export const CAN_FILL = ['app', 'section']; // card rows, galleries, rows and tables would need a box round them, like an app's
export const opensFull = (n) => n.props?.fill === 'yes' && CAN_FILL.includes(n.type);
export const sizeOfApp = (n) => (['wide', 'whole'].includes(n.props?.size) ? n.props.size : '');
export const hasBox = (n) => n.type === 'app' && Boolean(n.props?.app) && (opensFull(n) || sizeOfApp(n) !== ''); // an app gets a box round it only when it needs one
export const boxTag = (n) => `<div class="app-part${opensFull(n) ? ' can-fill' : ''}${sizeOfApp(n) ? ' app-part-' + sizeOfApp(n) : ''}">`;
export const BUTTON = '<button class="full-screen-button" type="button" hidden>Full screen</button>';
export const fitClass = (app) => (app?.fit ? ` app-fit-${app.slug}` : '');

// What Site Builder keeps about an app's size, read from the app's own file when it's added or replaced
export function sizeFacts(app) {
  const f = fittedSize(app);
  if (app.fit != null) return { fit: [f.w, f.h + f.foot], ...messageFacts(app) };
  const spare = baseOf(app)[1] - Math.max(...app.screens.map(lowest));
  return { ...(spare > 100 ? { spare: Math.round(spare) } : {}), ...messageFacts(app) };
}

export function sizeCss(nodes, project) {
  const apps = (project.apps || []).filter((a) => a.fit && nodes.some((n) => n.type === 'app' && n.props.app === a.slug)), out = [];
  const some = (fn) => nodes.some((n) => fn(n));
  for (const a of apps) out.push(`/* App, only as tall as it needs: ${a.name.replace(/\*\//g, '')} */
.app-fit-${a.slug} {
  aspect-ratio: ${a.fit[0]} / ${a.fit[1]};
}`);
  if (some(hasBox)) out.push(`/* App with a size or a full screen button */
.app-part {
  margin: 1.5rem 0;
}

.app-part .app-frame {
  margin-top: 0;
  margin-bottom: 0;
}`);
  if (some((n) => sizeOfApp(n) === 'wide')) out.push(`/* App, wide: past the text, as far as 90rem */
.app-part-wide {
  margin-left: calc(50% - min(50vw - 1.5rem, 45rem));
  margin-right: calc(50% - min(50vw - 1.5rem, 45rem));
}

.app-part-wide .app-frame {
  max-height: calc(100svh - 6rem);
}`);
  if (some((n) => sizeOfApp(n) === 'whole')) out.push(`/* App, whole page: edge to edge, and as tall as the window under the navbar */
.app-part-whole {
  margin-left: calc(50% - 50vw + 0.5rem);
  margin-right: calc(50% - 50vw + 0.5rem);
}

.app-part-whole .app-frame {
  height: calc(100svh - 7rem);
  aspect-ratio: auto;
}`);
  if (some(opensFull)) out.push(`/* Full screen: a button that makes a part fill the window (js/full-screen.js) */
.full-screen-button {
  display: block;
  margin: 0 0 0.5rem auto;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--background);
  color: var(--text);
  font: inherit;
  font-size: 0.95rem;
  cursor: pointer;
}

.full-screen-button[hidden] {
  display: none;
}

.text-section > .full-screen-button {
  float: right;
  margin: 0 0 0.5rem 1rem;
}

.has-full-screen {
  overflow: hidden;
}

.fills-screen {
  position: fixed;
  inset: 0;
  z-index: 10;
  max-width: none;
  margin: 0;
  padding: 3.5rem 2rem 1rem;
  overflow: auto;
  box-sizing: border-box;
  background: var(--background);
  columns: var(--columns, 1);
  column-gap: 3rem;
}

.fills-screen > :not(.full-screen-button) {
  zoom: var(--words, 1);
  break-inside: avoid;
}

.fills-screen > .full-screen-button + * {
  margin-top: 0;
}

.fills-screen > .full-screen-button {
  position: absolute;
  top: 0.5rem;
  right: 1rem;
}

/* An app gets all the room, and grows to fit it */
.app-part.fills-screen {
  display: flex;
  flex-direction: column;
  padding: 3.5rem 0 0;
}

.app-part.fills-screen .app-frame {
  flex: 1;
  width: 100%;
  height: auto;
  max-height: none;
  aspect-ratio: auto;
  box-sizing: border-box;
  border: 0;
  border-radius: 0;
}

.turn-hint {
  display: none;
}

@media (max-width: 40rem) and (orientation: portrait) {
  .fills-screen > .turn-hint {
    display: block;
    position: absolute;
    top: 0.75rem;
    left: 1rem;
    max-width: 50%;
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.3;
  }
}`);
  return out;
}
