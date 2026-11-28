// Auto-save (29 Nov 2026). Every change is already kept in this browser; this keeps the copy the student chose (a
// file on a drive, or on this computer where the browser can write to it again) up to date too, and says how things
// stand beside Save. Students lose work on shared or reset laptops, so the browser alone isn't a safe place.
//
// createAutosave decides when to save; app.js does the saving. Pure (timers and clock passed in), so it's unit-tested.
//   changed()  something changed: save once things are quiet for `quiet` ms, at most once every `gap` ms
//   flush()    save now if anything is waiting (a guided step finished, the page is hidden)
//   pause()    the target can't be written without the student (signed out, permission needed): wait for Save
//   reset(on, at)  a new target (or none): nothing waiting, last saved at `at` (default now; null: unknown)
// save() returns a promise; a rejection with { code: 'signin' | 'permission' } pauses, any other retries later.
export function createAutosave({ save, onState = () => {}, quiet = 20000, gap = 60000, retry = 120000,
  now = () => Date.now(), setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let on = false, pending = false, saving = false, paused = false, failed = null, savedAt = null, lastTry = 0, timer = null, again = false;
  const state = () => ({ on, pending, saving, paused, failed, savedAt });
  const tell = () => onState(state());
  const clear = () => { if (timer != null) clearTimer(timer); timer = null; };
  function schedule(ms) { clear(); timer = setTimer(() => { timer = null; run(); }, Math.max(0, ms)); }
  async function run() {
    if (!on || !pending || paused) return;
    if (saving) { again = true; return; }
    const wait = lastTry + gap - now();
    if (wait > 0) { schedule(wait); return; }
    saving = true; pending = false; again = false; lastTry = now(); tell();
    try {
      await save();
      savedAt = now(); failed = null;
    } catch (e) {
      pending = true; failed = e?.message || 'Couldn’t save.';
      if (e?.code === 'signin' || e?.code === 'permission') paused = true;
      else schedule(retry);
    }
    saving = false; tell();
    if (again && pending && !paused) schedule(quiet);
  }
  return {
    state,
    changed() { if (!on) return; pending = true; if (saving) again = true; else if (!paused) schedule(quiet); tell(); },
    flush() { if (!on || !pending || paused) return; clear(); lastTry = Math.min(lastTry, now() - gap); return run(); },
    pause(message) { paused = true; failed = message || failed; clear(); tell(); },
    reset(target, at = now()) { clear(); on = !!target; pending = false; saving = false; paused = false; failed = null; again = false; savedAt = target ? at : null; lastTry = now(); tell(); },
    stop() { clear(); },
  };
}

// "just now", "3 min ago", "at 2:15 pm": for the status beside Save
export function ago(t, now = Date.now()) {
  const s = Math.round((now - t) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return 'at ' + new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// When to remind a student whose app is only in this browser: after `after` ms of working on it (time with changes,
// counted from the first change), once, and again after `again` ms if still only here. Pure.
export function createNudge({ after = 10 * 60e3, again = 30 * 60e3, now = () => Date.now() } = {}) {
  let start = null, last = null;
  return {
    changed() { start ??= now(); },
    due() {
      if (start == null) return false;
      const t = now();
      if (last == null ? t - start >= after : t - last >= again) { last = t; return true; }
      return false;
    },
    worked: () => (start == null ? 0 : now() - start),
    reset() { start = null; last = null; },
  };
}
