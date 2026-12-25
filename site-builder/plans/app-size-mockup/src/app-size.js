// How tall an app needs to be. Both tools would share this (as shared/app-size.js), so they always agree.
//   project.fit   nothing, or the space to leave under the lowest object, in the app's own pixels
const DEVICES = { web: [800, 600], wide: [1200, 720], phone: [390, 700] };
export const SPACE = 16, LEAST = 80, LINE = 26; // LINE: the small line under an app, such as the sound credits
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const noRoom = (kind, i) => (kind === 'sound' && i.player === false) || (kind === 'embed' && i.showBox === false);

// Where the lowest object on a screen ends. Hidden ones count, as an event may show them. What's inside a box doesn't: the box does
export const lowest = (screen) => Math.max(0, ...(screen?.objects || []).flatMap((o) => o.instances.filter((i) => !i.parent && !noRoom(o.kind, i)).map((i) => num(i.y) + num(i.h))));
export const baseOf = (project) => DEVICES[project?.device] || DEVICES.web;
const isTall = (project, screen) => num(screen.height) > baseOf(project)[1]; // a screen given its own Page height scrolls, as it does now
export function footOf(project) {
  const quiet = (project.screens || []).some((s) => s.objects.some((o) => o.kind === 'sound' && o.instances.some((i) => i.player === false)));
  return (project.extensions || []).includes('instruments') || quiet ? LINE : 0;
}
// { w, h, foot, tallest }: one size for the whole app, so the page under it doesn't jump when the screen changes. It never makes an app taller
export function fittedSize(project, space = project.fit ?? SPACE) {
  const [w, full] = baseOf(project), heights = project.screens.map((s) => (isTall(project, s) ? full : lowest(s) + num(space)));
  const h = Math.min(full, Math.max(LEAST, ...heights));
  return { w, h, full, foot: footOf(project), tallest: project.screens[heights.indexOf(Math.max(...heights))] };
}
// The size the player uses. An app without the setting gets exactly what it gets now
export function playSize(project, screen, sizeNow) {
  if (project.fit == null || isTall(project, screen)) return sizeNow;
  const { w, h } = fittedSize(project);
  return { w, h, label: sizeNow.label };
}
