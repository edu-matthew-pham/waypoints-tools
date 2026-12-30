// Undo after removing (31 Dec 2026): an app setting (project.undo), off until it's chosen. When something a person did took a
// row out of a table, or an item out of a list, the app says so with an Undo button for a few seconds.
// Rules only, no DOM and no running app: runtime.js does it, player.js shows it.
//
// Undo puts back everything that one tap changed in the app's variables, lists and tables, not only the row: a tap that
// moves a job to `finished` and adds 1 to a total is undone as one thing, or there'd be two of the job and a wrong total.
// Rows are never changed in place (a changed row is a new one), so remembering which rows were there is enough.

// What a person does. A removal by a timer, or as a screen starts, isn't a slip of theirs
export const BY_PEOPLE = new Set(['clicked', 'itemClicked', 'dayClicked', 'confirmed', 'submitted', 'changed', 'edited', 'dropped', 'keyDown']);

export const dataNow = (globals, skip = () => false) => new Map([...globals].filter(([name]) => !skip(name)).map(([name, v]) => [name, Array.isArray(v) ? [...v] : v]));
export const sameData = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => x === b[i]) : a === b);

// What to offer after a tap: { words, changes: [{ name, was, now }] }, or null when it took nothing out
export function toUndo(before, after) {
  const changes = [...after].filter(([name, now]) => before.has(name) && !sameData(before.get(name), now)).map(([name, now]) => ({ name, was: before.get(name), now }));
  const less = changes.reduce((n, { was, now }) => n + (Array.isArray(was) && Array.isArray(now) ? Math.max(0, was.length - now.length) : 0), 0);
  if (!less) return null;
  const moved = changes.some(({ was, now }) => Array.isArray(was) && Array.isArray(now) && now.length > was.length);
  return { words: moved ? 'Done' : less === 1 ? 'Removed' : `${less} removed`, changes };
}
// only while everything it would put back is still as the tap left it, or it would undo something else as well
export const canUndo = (offer, globals) => !!offer && offer.changes.every(({ name, now }) => sameData(now, globals.get(name)));
