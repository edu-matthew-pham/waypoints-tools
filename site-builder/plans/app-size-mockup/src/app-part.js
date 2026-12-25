// What the mock-up adds to App Builder: the setting, the line on Design, and the note in Run.
import { h } from '../../../../app-builder/src/ui/dom.js';
import { S, hooks, screen } from '../../../../app-builder/src/state.js';
import { SPACE, fittedSize, lowest } from './app-size.js';

export function fitSettings() {
  const p = S.project, on = p.fit != null, f = fittedSize(p);
  const tick = h('input', { type: 'checkbox', checked: on, 'data-ab': 'prop:fit', onchange: () => { if (on) delete p.fit; else p.fit = SPACE; hooks.commit(); document.querySelector('[data-ab="prop:fit"]')?.focus(); } });
  const space = h('input', { class: 'ctl small', type: 'number', min: 0, max: 400, step: 4, value: p.fit ?? SPACE, 'data-ab': 'prop:fit-space', 'aria-label': 'Space at the bottom', onchange: () => { p.fit = Math.max(0, Math.min(400, Math.round(Number(space.value) || 0))); hooks.commit(); } });
  return h('div', { class: 'fit-box' },
    h('label', { class: 'fit-tick' }, tick, h('span', {}, 'Fit to what’s in it')),
    h('p', { class: 'muted small' }, on
      ? `The app is ${f.w}×${f.h}${f.h < f.full ? ` instead of ${f.w}×${f.full}` : ', the same as before: there’s no empty space to take out'}.${p.screens.length > 1 && f.tallest ? ` ${f.tallest.name} is the tallest screen, so it sets the height for all ${p.screens.length}.` : ''}`
      : 'Leaves out the empty space under your lowest object. Good for an app inside a web page.'),
    on ? h('label', { class: 'f wide' }, h('span', {}, 'Space at the bottom'), space) : null,
    on ? h('p', { class: 'muted small' }, 'Hidden objects already count. Give it more if events move things down.') : null);
}

// On Design: everything under the line is left out. You can still drag into it, and the line follows
let line = null;
export function drawFitLine(stage) {
  line ||= h('div', { class: 'fit-line', 'aria-hidden': 'true' }, h('span', {}));
  if (line.parentElement !== stage.inner) stage.inner.append(line);
  const p = S.project, f = p?.fit != null && fittedSize(p);
  line.hidden = !f || f.h >= stage.size.h || Boolean(stage.size.viewH);
  if (line.hidden) return;
  line.style.top = f.h * stage.scale + 'px';
  const other = f.tallest !== screen() && lowest(screen()) + p.fit < f.h;
  line.firstChild.textContent = other ? `The app ends here. ${f.tallest.name} needs this much room.` : 'The app ends here';
}

// In Run: something an event moved past the bottom would be cut off
export function notePast(host, rt, project) {
  let note = host.querySelector(':scope > .fit-past');
  const { h: tall } = fittedSize(project), cut = project.fit == null ? [] : rt.allInstances.filter((i) => !i.props.parent && i.props.visible !== false && Number(i.props.y) + Number(i.props.h) > tall + 6 && !(rt.screen?.height > 0));
  if (!cut.length) { note?.remove(); return; }
  if (!note) host.append(note = h('p', { class: 'fit-past', role: 'status' }));
  const words = `${cut[0].object} has gone past the bottom of the app, so visitors can’t see all of it. On Design, give it more Space at the bottom.`;
  if (note.textContent !== words) note.textContent = words;
}
