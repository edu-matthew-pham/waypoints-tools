// "Try to break the rules": one made-up person tries to get at another's row, and says what Supabase did. It touches only a
// blank row it adds for the first person, and deletes that at the end. Both sign-ins last as long as the try and are never kept.
import { Account, SupabaseProblem } from './supabase-client.js';
import { HIDDEN, ORGANISERS, newRowId, photoBucket, photoValue } from './core/supabase.js';

const nowhere = { get: () => null, set: () => false };
// Supabase refusing is the answer we want. Anything else (offline, a missing table) stops the try
const refused = async (go) => { try { await go(); return false; } catch (e) { if (e.why === '42501') return true; throw e; } };

// What people may do to each other's rows in a shared table. Everything else should be stopped
const ALLOWED = { '': [], own: ['read'], all: ['read', 'change', 'delete'], organiser: [] };

// A tiny picture for the first person's row, which the second person and a stranger go after. It's gone again at the end
const DOT = () => new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))], { type: 'image/png' });
async function tryPicture(a, b, { table, photos = [], follow }, key, note, shared) {
  if (!photos.length) return;
  const path = `${key}/${newRowId()}.png`, turnedAway = async (go) => { try { await go(); return false; } catch (e) { if (e.code === 'refused') return true; throw e; } };
  const says = async (value) => refused(async () => a.ask(`/rest/v1/${encodeURIComponent(table)}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}` })}`, { token: await a.token(), method: 'PATCH', body: { [photos[0]]: value }, prefer: 'return=minimal' }));
  await a.addPhoto(table, path, DOT());
  try {
    const inUse = !follow?.log && !(await says(photoValue(path))); // the row names it, so nobody can delete it
    note('photo', await turnedAway(() => b.photo(table, path)), shared);
    await turnedAway(() => b.removePhotos(table, [path]));
    note('photocut', !(await turnedAway(() => a.photo(table, path))));
    if (inUse) { await turnedAway(() => a.removePhotos(table, [path])); note('photokeep', !(await turnedAway(() => a.photo(table, path)))); }
    note('photoout', await turnedAway(() => a.ask(`/storage/v1/object/public/${photoBucket(table)}/${path}`, { blob: true })));
    if (inUse) await says(null);
  } finally { await a.removePhotos(table, [path]).catch(() => {}); }
}

// owner, other: { email, password }; source: a table's { table, columns, share }; field: one of its fields, { name, type }
//   -> { tries: [{ what, held, allowed }], left: is the blank row still there? }
// organiser: a third person, only for a table that has them. They should see and change the row, and still not take it
// same: true when two of them are one person. already: the second one is an organiser, so there's nothing to break
// what: read, change, take, delete, add, stranger. held: the rules stopped it. allowed: they should let it
// In a table that locks rows, the first person also tries to decide for themselves and to change a row they've sent, and the
// organiser tries to change what they wrote and to remove it
export async function tryRules(project, source, field, owner, other, { organiser, ...options } = {}) {
  const account = () => new Account(project, { ...options, tab: nowhere, kept: nowhere });
  const a = account(), b = account(), c = account(), key = newRowId(), forged = newRowId(), row = `/rest/v1/${encodeURIComponent(source.table)}`;
  const tries = [], allowed = ALLOWED[source.share || ''], note = (what, held) => tries.push({ what, held, allowed: allowed.includes(what) });
  const lock = source.lock, column = source.columns[field.name], typed = lock && column !== lock.column && !lock.only.includes(column); // a field people fill in
  const value = { number: 1, list: ['x'] }[field.type] ?? 'x';
  let left = false, open = null; // open: puts a sent row back, so it can be deleted
  try {
    const ana = await a.signIn(owner.email, owner.password), ben = await b.signIn(other.email, other.password);
    const olive = organiser && await c.signIn(organiser.email, organiser.password);
    if (new Set([ana.user, ben.user, olive?.user]).size < 3) return { same: true, tries, left };
    // can this person see themselves on the list of organisers?
    const listed = async (account) => !!(await account.ask(`/rest/v1/${ORGANISERS}?select=person`, { token: await account.token() }))?.length;
    if (organiser && await listed(b)) return { already: true, tries, left };
    left = true;
    await a.add(source, [{ key, now: {} }]);
    const token = await b.token(), as = (query, more) => b.ask(`${row}?${new URLSearchParams(query)}`, { token, ...more });
    const got = await as({ select: HIDDEN.id, [HIDDEN.owner]: `neq.${ben.user}`, limit: '1' });
    note('read', Array.isArray(got) && !got.length);
    await tryPicture(a, b, source, key, (what, held, yes) => tries.push({ what, held, allowed: !!yes }), allowed.includes('read'));
    // Supabase says "fine" and changes nothing when a rule stops a change, so the owner looks at the row before and after
    const look = async () => (await a.ask(`${row}?${new URLSearchParams({ select: `${HIDDEN.owner},${column}`, [HIDDEN.id]: `eq.${key}` })}`, { token: await a.token() }))?.[0];
    if (!(await look())) throw new SupabaseProblem('unreachable'); // its owner can't see it, so there's nothing to compare
    const attack = (method, body) => refused(() => as({ [HIDDEN.id]: `eq.${key}` }, { method, body, prefer: 'return=minimal' }));
    await attack('PATCH', { [column]: value });
    note('change', (await look())?.[column] == null);
    if (allowed.includes('change')) { // they may change the row, so can they make it theirs?
      await attack('PATCH', { [HIDDEN.owner]: ben.user });
      note('take', (await look())?.[HIDDEN.owner] === ana.user);
    }
    await attack('DELETE');
    note('delete', !!(await look()));
    note('add', await refused(() => as({}, { method: 'POST', body: [{ [HIDDEN.id]: forged, [HIDDEN.owner]: ana.user }], prefer: 'return=minimal' })));
    if (lock) {
      const mine = async (body) => { const t = await a.token(); return refused(() => a.ask(`${row}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}` })}`, { token: t, method: 'PATCH', body, prefer: 'return=minimal' })); };
      note('decide', await mine({ [lock.column]: 'Trying to decide' }));
      const boss = await listed(c), again = { [lock.column]: lock.open };
      if (boss && lock.hide) note('early', !(await c.ask(`${row}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}`, select: HIDDEN.id })}`, { token: await c.token() })).length);
      if (boss ? typed || lock.hide : typed && lock.back) {
        open = () => reopen(boss && c, a, source.table, key, lock);
        await mine({ [lock.column]: lock.sent });
        if (typed) { await mine({ [column]: value }); note('sent', (await look())?.[column] == null); }
      }
    }
    if (organiser) {
      const list = `/rest/v1/${ORGANISERS}`;
      note('promote', await refused(() => b.ask(list, { token, method: 'POST', body: [{ person: ben.user }], prefer: 'return=minimal' })));
      const oliveToken = await c.token(), try1 = (method, body) => c.ask(`${row}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}`, select: HIDDEN.id })}`, { token: oliveToken, method, body, prefer: method === 'GET' ? undefined : 'return=representation' });
      tries.push({ what: 'sees', held: !(await try1('GET')).length, allowed: true });
      tries.push({ what: 'answers', held: !(await try1('PATCH', lock ? { [lock.column]: 'Looked at' } : { [column]: value })).length, allowed: true });
      await refused(() => try1('PATCH', { [HIDDEN.owner]: olive.user }));
      note('keeps', (await look())?.[HIDDEN.owner] === ana.user);
      if (lock && !tries.find((t) => t.what === 'sees').held) {
        open = () => reopen(c, a, source.table, key, lock);
        if (typed && !lock.all) { await refused(() => try1('PATCH', { [column]: value })); note('rewrite', (await look())?.[column] == null); }
        if (!lock.remove) { await refused(() => c.ask(`${row}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}` })}`, { token: oliveToken, method: 'DELETE', prefer: 'return=minimal' })); note('erase', !!(await look())); }
      }
    }
    note('stranger', await a.refusesStrangers(source.table));
  } finally {
    if (left) try { await open?.(); await a.remove(source, [key, forged]); left = false; } catch { /* said in the answer */ }
    await a.signOut(); await b.signOut(); await c.signOut();
  }
  return { tries, left };
}

// Puts a sent row back to the word its owner can delete it with. boss: an organiser, when there's one to send it back
async function reopen(boss, owner, table, key, { column, open, hide }) {
  if (boss) await boss.change({ table }, key, { [column]: hide ?? open });
  if (!boss || hide) await owner.change({ table }, key, { [column]: open });
}

// The same for a table that goes with another. The first person adds a row to the other table and one here that belongs to it.
// source also has { follow, parent: the other table's { table, columns, lock } }
export async function tryLinked(project, source, field, owner, other, { organiser, ...options } = {}) {
  const account = () => new Account(project, { ...options, tab: nowhere, kept: nowhere });
  const a = account(), b = account(), c = account(), { follow, parent, lock } = source, top = newRowId(), key = newRowId(), late = newRowId();
  const path = (table, query = {}) => `/rest/v1/${encodeURIComponent(table)}?${new URLSearchParams(query)}`, one = { [HIDDEN.id]: `eq.${key}` };
  const tries = [], note = (what, held, allowed = false) => tries.push({ what, held, allowed });
  const column = source.columns[field.name], typed = column !== follow.column && !follow.only.includes(column), value = { number: 1, list: ['x'] }[field.type] ?? 'x';
  let left = false, open = null;
  try {
    const ana = await a.signIn(owner.email, owner.password), ben = await b.signIn(other.email, other.password), olive = await c.signIn(organiser.email, organiser.password);
    if (new Set([ana.user, ben.user, olive.user]).size < 3) return { same: true, tries, left };
    const listed = async (who) => !!(await who.ask(path(ORGANISERS, { select: 'person' }), { token: await who.token() }))?.length;
    if (await listed(b)) return { already: true, tries, left };
    left = true;
    await a.add(parent, [{ key: top, now: {} }]); await a.add(source, [{ key, now: { [follow.column]: top } }]);
    const as = async (who, query, more) => who.ask(path(source.table, query), { token: await who.token(), ...more }), quiet = 'return=minimal';
    const look = async () => (await as(a, { ...one, select: `${HIDDEN.owner},${column}` }))?.[0], change = (who, body) => refused(() => as(who, one, { method: 'PATCH', body, prefer: quiet }));
    if (!(await look())) throw new SupabaseProblem('unreachable');
    note('read', !(await as(b, { ...one, select: HIDDEN.id })).length);
    await tryPicture(a, b, source, key, note);
    if (typed) { await change(b, { [column]: value }); note('change', (await look())?.[column] == null); }
    await refused(() => as(b, one, { method: 'DELETE', prefer: quiet })); note('delete', !!(await look()));
    note('slip', await refused(() => as(b, {}, { method: 'POST', body: [{ [HIDDEN.id]: late, [follow.column]: top }], prefer: quiet })));
    const boss = await listed(c), seesIt = async () => !!(await as(c, { ...one, select: HIDDEN.id })).length;
    if (boss && lock?.hide) note('early', !(await seesIt()));
    const set = (who, status) => who.change({ table: parent.table }, top, { [lock.column]: status });
    if (typed && follow.log) { await change(a, { [column]: value }); note('fixed', (await look())?.[column] == null); }
    if (lock && (boss && lock.hide || (typed && !follow.log && (boss || lock.back)))) {
      open = () => reopen(boss && c, a, parent.table, top, lock);
      await set(a, lock.sent);
      if (typed && !follow.log) { await change(a, { [column]: value }); note('late', (await look())?.[column] == null); }
    }
    note('sees', !(await seesIt()), true);
    if (boss && typed && !follow.log && lock && !lock.all) { await change(c, { [column]: value }); note('rewrite', (await look())?.[column] == null); }
    if (boss && (follow.log || (lock && !lock.remove))) { await refused(() => as(c, one, { method: 'DELETE', prefer: quiet })); note('erase', !!(await look())); }
    note('stranger', await a.refusesStrangers(source.table));
  } finally {
    // the row here goes with the one it belongs to
    if (left) try { await open?.(); await a.remove(parent, [top]); left = false; } catch { /* said in the answer */ }
    await a.signOut(); await b.signOut(); await c.signOut();
  }
  return { tries, left };
}
