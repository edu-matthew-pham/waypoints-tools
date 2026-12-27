// On Design: the squares an object with Snaps to grid lands on, drawn while it's selected so its settings can be matched to the page.
import { h } from './dom.js';
import { behaviourOf } from '../core/behaviours.js';
import { findInstance } from '../core/project.js';

let lines = null;
export function drawGridLines(stage, sc, selId) {
  lines ||= h('div', { class: 'snap-lines', 'aria-hidden': 'true' });
  if (lines.parentElement !== stage.inner) stage.inner.append(lines);
  const obj = selId && findInstance(sc, selId)?.obj, b = obj && behaviourOf(obj, 'snapsToGrid');
  const on = b?.within ? sc.objects.find((o) => o.name === b.within)?.instances.find((i) => i.id !== selId) : null;
  lines.hidden = !b || (!!b.within && !on);
  if (lines.hidden) return;
  let { x, y, w, h: tall } = on || { x: 0, y: 0, ...stage.size };
  for (let p = on && findInstance(sc, on.parent)?.inst, n = 0; p && n < 50; p = findInstance(sc, p.parent)?.inst, n++) { x += p.x; y += p.y; }
  const px = (n) => n * stage.scale + 'px';
  Object.assign(lines.style, { left: px(x), top: px(y), backgroundSize: `${px(b.width)} ${px(b.height)}`,
    width: px(Math.max(1, Math.floor(w / b.width)) * b.width), height: px(Math.max(1, Math.floor(tall / b.height)) * b.height) });
}
