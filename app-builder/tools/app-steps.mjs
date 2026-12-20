// Does a few things in a running app before a picture is taken (21 Dec 2026): used by tools/guide-pictures.mjs,
// tools/teacher-pictures.mjs and, vendored beside App Builder, by the tutorials site's render-pictures (lessons' appPicture:).
// The app must already be running (the Run tab open). Steps, in order:
//   { click: 'SaveButton' }            click an object
//   { click: ['Tile', 5] }             click one copy of an object (counting from 0)
//   { type: ['MinutesBox', '20'] }     type into a Text input (replaces what is there)
//   { choose: ['SortBox', 'Price'] }    pick an option in a Dropdown (by its text)
//   { row: ['SongTable', 1] }           click a row of a List or Table (counting from 0, as App Builder does)
//   { draw: 'Canvas' }                 a wavy line across a Drawing space
//   { key: 'Space' }                   press a key in the app (Space, Enter, A, ArrowUp…)
//   { wait: 500 }                      wait (ms), for timers
// Names are the app's object names. Throws when an object is missing or hidden, so a picture never quietly shows the wrong thing.
export const STEP_KINDS = ['click', 'type', 'choose', 'row', 'draw', 'key', 'wait'];

/** Problems with a list of steps (for validators): [] when fine. */
export function stepProblems(steps) {
  if (!Array.isArray(steps) || !steps.length) return ['must be a list of steps, such as - click: SaveButton'];
  const out = [];
  steps.forEach((s, i) => {
    const keys = s && typeof s === 'object' && !Array.isArray(s) ? Object.keys(s) : [];
    if (keys.length !== 1 || !STEP_KINDS.includes(keys[0])) return out.push(`step ${i + 1}: use one of ${STEP_KINDS.join(', ')} (such as - click: SaveButton)`);
    const [k] = keys, v = s[k];
    if (k === 'draw' && !(typeof v === 'string' && v.trim())) out.push(`step ${i + 1}: draw needs an object name`);
    if (k === 'click' && !((typeof v === 'string' && v.trim()) || (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && Number.isInteger(v[1]) && v[1] >= 0))) out.push(`step ${i + 1}: click needs an object name, or [name, copy from 0]`);
    if (k === 'type' && !(Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[1] != null)) out.push(`step ${i + 1}: type needs [object name, text]`);
    if (k === 'choose' && !(Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[1] != null)) out.push(`step ${i + 1}: choose needs [object name, option text]`);
    if (k === 'row' && !(Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && Number.isInteger(v[1]) && v[1] >= 0)) out.push(`step ${i + 1}: row needs [object name, position from 0]`);
    if (k === 'key' && !(typeof v === 'string' && v.trim())) out.push(`step ${i + 1}: key needs a key name, such as Space`);
    if (k === 'wait' && !(Number.isFinite(v) && v >= 0 && v <= 10000)) out.push(`step ${i + 1}: wait needs milliseconds, 0 to 10000`);
  });
  return out;
}

/** Object names a list of steps uses. */
export const stepNames = (steps) => (Array.isArray(steps) ? steps.flatMap((s) => (s?.click ? [[s.click].flat()[0]] : s?.draw ? [s.draw] : (s?.type || s?.choose || s?.row) ? [(s.type || s.choose || s.row)[0]] : [])) : []);

/** Does the steps in page p (Playwright). */
export async function doSteps(p, steps = []) {
  const widget = (name, n = 0) => p.locator(`.view-run [data-ab='widget:${name}']`).nth(n);
  const found = async (name, n = 0) => {
    const w = widget(name, n);
    if (!(await w.count()) || !(await w.isVisible())) throw new Error(`no visible object called ${name}${n ? ` (copy ${n})` : ''} on the running app's screen`);
    return w;
  };
  for (const s of steps) {
    if (s.click) await (await found(...[s.click].flat())).click();
    if (s.type) {
      const w = await found(s.type[0]);
      const box = (await w.locator('input, textarea').count()) ? w.locator('input, textarea').first() : w;
      await box.fill(String(s.type[1]));
      await box.press('Tab');
    }
    if (s.choose) await (await found(s.choose[0])).locator('select').first().selectOption({ label: String(s.choose[1]) });
    if (s.row) {
      const r = (await found(s.row[0])).locator(`.lst-row[data-index='${s.row[1]}']`).first();
      if (!(await r.count())) throw new Error(`${s.row[0]} has no row ${s.row[1]} (rows count from 0)`);
      await r.click();
    }
    if (s.key) { // the app hears keys while its stage has the keyboard
      await p.locator('.view-run .stage').first().focus();
      await p.keyboard.press(String(s.key) === 'Space' ? ' ' : String(s.key));
    }
    if (s.draw) { // a wavy line across the drawing space
      const b = await (await found(s.draw)).boundingBox();
      await p.mouse.move(b.x + 40, b.y + b.height * 0.6); await p.mouse.down();
      for (let i = 1; i <= 24; i++) await p.mouse.move(b.x + 40 + i * (b.width - 80) / 24, b.y + b.height * (0.5 + 0.25 * Math.sin(i / 3)));
      await p.mouse.up();
    }
    await p.waitForTimeout(s.wait ?? 250);
  }
}
