// How tall an app needs to be when it's fitted to what's in it. App Builder's player and Site Builder both ask here, so they
// always agree. No DOM.
//   project.fit   nothing (the app is the size of its screen), or the space to leave under the lowest object, in app pixels
export const SIZES = { web: { w: 800, h: 600 }, wide: { w: 1200, h: 720 }, phone: { w: 390, h: 700 } };
export const SPACE = 16, MOST_SPACE = 400, LEAST = 80, LINE = 26; // LINE: a small line under an app (sound credits, the keyboard hint)
const KEYED = new Set(['onKey', 'onKeyUp', 'keyHeld']); // a test keeps this the same as App Builder's catalog
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const noRoom = (kind, i) => (kind === 'sound' && i.player === false) || (kind === 'embed' && i.showBox === false);

// A saved setting that isn't a whole number from 0 is dropped
export const fitOf = (value) => (Number.isInteger(value) && value >= 0 ? Math.min(MOST_SPACE, value) : undefined);

// Where the lowest object on a screen ends. Hidden ones count, as an event may show them. What's inside a box doesn't: the box does
export const lowest = (screen) => Math.max(0, ...(screen?.objects || []).flatMap((o) => (o.instances || []).filter((i) => !i.parent && !noRoom(o.kind, i)).map((i) => num(i.y) + num(i.h))));
export const baseOf = (project) => SIZES[project?.device] || SIZES.web;
const isTall = (project, screen) => num(screen?.height) > baseOf(project).h; // a screen given its own Page height scrolls

function usesKeyboard(node) {
  if (Array.isArray(node)) return node.some(usesKeyboard);
  if (!node || typeof node !== 'object') return false;
  if ((node.conds || []).some((c) => KEYED.has(c?.type))) return true;
  if ((node.objects || []).some((o) => (o?.behaviours || []).some((b) => b?.id === 'movesWithKeys'))) return true;
  return usesKeyboard(node.children || []) || usesKeyboard(node.events || []);
}
// The lines under the app that need their own room
export function footOf(project) {
  const screens = project.screens || [];
  const credits = (project.extensions || []).includes('instruments') || screens.some((s) => (s.objects || []).some((o) => o.kind === 'sound' && (o.instances || []).some((i) => i.player === false)));
  const keys = usesKeyboard(screens) || usesKeyboard(project.allScreens?.events || []);
  const account = (project.variables || []).some((v) => v?.table && v.source?.kind === 'supabase' && v.source.table) && !!project.supabase // who's signed in
    || (project.extensions || []).includes('supabase') && /\bPerson\.organiser\b/.test(JSON.stringify([project.screens, project.allScreens, project.functions])); // or which side to look at
  return (credits ? LINE : 0) + (keys ? LINE : 0) + (account ? LINE : 0);
}

// { w, h, foot, full, tallest }: one size for the whole app, so the page under it doesn't jump when the screen changes. It never makes an app taller
export function fittedSize(project, space = project.fit ?? SPACE) {
  const { w, h: full } = baseOf(project), screens = project.screens || [];
  const heights = screens.map((s) => (isTall(project, s) ? full : lowest(s) + num(space)));
  const h = Math.min(full, Math.max(LEAST, ...heights));
  return { w, h, full, foot: footOf(project), tallest: screens[heights.indexOf(Math.max(...heights))] };
}
// The size the player uses. An app without the setting gets exactly what it gets now
export function playSize(project, screen, sizeNow) {
  if (project.fit == null || isTall(project, screen)) return sizeNow;
  const { w, h } = fittedSize(project);
  return { w, h, label: sizeNow.label };
}

// What Site Builder keeps about an app's size, read from the app's own file when it's added or replaced:
//   fit   [width, height] of a fitted app, with the lines under it
//   spare how much empty space an app that isn't fitted has, for a note in its settings (only when it's worth saying)
export function sizeFacts(project) {
  if (fitOf(project.fit) !== undefined) {
    const f = fittedSize(project, fitOf(project.fit));
    return { fit: [f.w, f.h + f.foot] };
  }
  const full = baseOf(project).h, used = Math.max(0, ...(project.screens || []).map((s) => (isTall(project, s) ? full : lowest(s))));
  const spare = used ? Math.round(full - used) : 0;
  return spare > 100 ? { spare } : {};
}
