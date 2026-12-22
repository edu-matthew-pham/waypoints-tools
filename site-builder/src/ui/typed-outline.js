// The Outline tab on a page typed by hand: the tags, nested as the browser reads them. Not made yet, so its tab doesn't show.
// To fill it in: draw into `area` when renderTypedOutline runs (after every change, and when another page opens), then set
// READY to true. The tab, remembering it, full screen and hiding all of this on built pages are done in panels.js.
export const READY = false;

let area;
export function mountTypedOutline(el) { area = el; }
export function renderTypedOutline() {
  if (!READY) return;
  area.replaceChildren();
}
