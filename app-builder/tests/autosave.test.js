// Auto-save's timing (src/autosave.js), on a pretend clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutosave, createNudge, ago } from '../src/autosave.js';

function clock() {
  let t = 1_000_000, id = 0;
  const timers = new Map();
  return {
    now: () => t,
    setTimer: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; },
    clearTimer: (i) => timers.delete(i),
    async tick(ms) {
      const end = t + ms;
      for (;;) {
        const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > end) break;
        timers.delete(next[0]); t = next[1].at; next[1].fn();
        await new Promise((r) => setImmediate(r));
      }
      t = end;
      await new Promise((r) => setImmediate(r));
    },
  };
}
const setup = (save) => { const c = clock(); const saves = []; const a = createAutosave({ save: save || (async () => { saves.push(c.now()); }), now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer }); return { a, c, saves }; };

test('nothing saves until there is somewhere to save to', async () => {
  const { a, c, saves } = setup();
  a.changed(); await c.tick(300000);
  assert.equal(saves.length, 0);
  assert.equal(a.state().on, false);
});

test('saves once things are quiet for 20 s, and not within a minute of the last save', async () => {
  const { a, c, saves } = setup();
  a.reset(true);                          // just saved by hand
  a.changed(); await c.tick(10000);
  a.changed(); await c.tick(19000);       // still typing: nothing yet
  assert.equal(saves.length, 0);
  await c.tick(1000);                     // quiet for 20 s, but only 30 s since the hand save
  assert.equal(saves.length, 0);
  await c.tick(30000);                    // a minute after the hand save
  assert.equal(saves.length, 1);
  assert.equal(a.state().pending, false);
  assert.equal(a.state().savedAt, c.now());
  a.changed(); await c.tick(20000);       // the next change: quiet, but within a minute
  assert.equal(saves.length, 1);
  await c.tick(40000);
  assert.equal(saves.length, 2);
});

test('flush saves straight away, and only when something is waiting', async () => {
  const { a, c, saves } = setup();
  a.reset(true);
  await a.flush();
  assert.equal(saves.length, 0);
  a.changed(); await c.tick(1000);
  await a.flush();
  assert.equal(saves.length, 1);
  await c.tick(120000);
  assert.equal(saves.length, 1, 'the timer was cleared');
});

test('signed out: waits for the student (no retry loop); other failures try again later', async () => {
  let fail = { code: 'signin', message: 'Sign in again to use your OneDrive.' }, n = 0;
  const { a, c } = setup(async () => { n++; if (fail) throw fail; });
  a.reset(true); a.changed(); await c.tick(60000);
  assert.equal(n, 1);
  assert.equal(a.state().paused, true);
  assert.match(a.state().failed, /Sign in again/);
  a.changed(); await c.tick(600000);
  assert.equal(n, 1, 'paused: no more tries');
  a.reset(true); fail = new Error('network'); a.changed(); await c.tick(60000);
  assert.equal(n, 2);
  assert.equal(a.state().paused, false);
  fail = null; await c.tick(120000);
  assert.equal(n, 3, 'tried again after two minutes');
  assert.equal(a.state().failed, null);
  assert.equal(a.state().pending, false);
});

test('a change while saving saves again afterwards', async () => {
  let release;
  const c = clock(); let n = 0;
  const a = createAutosave({ save: () => { n++; return new Promise((r) => { release = r; }); }, now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer });
  a.reset(true); a.changed(); await c.tick(60000);
  assert.equal(n, 1);
  a.changed();                            // while the save is still going
  release(); await c.tick(0);
  assert.equal(a.state().pending, true);
  await c.tick(60000); release();
  assert.equal(n, 2);
});

test('the reminder: after 10 minutes of work, then every 30 minutes', () => {
  let t = 0; const n = createNudge({ now: () => t });
  assert.equal(n.due(), false, 'no changes, no reminder');
  n.changed(); t = 9 * 60e3; assert.equal(n.due(), false);
  t = 10 * 60e3; assert.equal(n.due(), true);
  assert.equal(n.due(), false, 'once');
  t = 39 * 60e3; assert.equal(n.due(), false);
  t = 40 * 60e3; assert.equal(n.due(), true);
  n.reset(); t = 60 * 60e3; assert.equal(n.due(), false, 'saved: starts again');
});

test('ago', () => {
  const t = Date.now();
  assert.equal(ago(t - 10e3, t), 'just now');
  assert.equal(ago(t - 3 * 60e3, t), '3 min ago');
  assert.match(ago(t - 2 * 3600e3, t), /^at /);
});
