// "Try to break the rules": one made-up person tries to get at another's row, and says what Supabase did. It touches only a
// blank row it adds for the first person, and deletes that at the end. Both sign-ins last as long as the try and are never kept.
import { Account, SupabaseProblem } from './supabase-client.js';
import { HIDDEN, ORGANISERS, newRowId } from './core/supabase.js';

const nowhere = { get: () => null, set: () => false };
// Supabase refusing is the answer we want. Anything else (offline, a missing table) stops the try
const refused = async (go) => { try { await go(); return false; } catch (e) { if (e.why === '42501') return true; throw e; } };

// What people may do to each other's rows in a shared table. Everything else should be stopped
const ALLOWED = { '': [], own: ['read'], all: ['read', 'change', 'delete'], organiser: [] };

// owner, other: { email, password }; source: a table's { table, columns, share }; field: one of its fields, { name, type }
//   -> { tries: [{ what, held, allowed }], left: is the blank row still there? }
// organiser: a third person, only for a table that has them. They should see and change the row, and still not take it
// same: true when two of them are one person. already: the second one is an organiser, so there's nothing to break
// what: read, change, take, delete, add, stranger. held: the rules stopped it. allowed: they should let it
export async function tryRules(project, source, field, owner, other, { organiser, ...options } = {}) {
  const account = () => new Account(project, { ...options, tab: nowhere, kept: nowhere });
  const a = account(), b = account(), c = account(), key = newRowId(), forged = newRowId(), row = `/rest/v1/${encodeURIComponent(source.table)}`;
  const tries = [], allowed = ALLOWED[source.share || ''], note = (what, held) => tries.push({ what, held, allowed: allowed.includes(what) });
  const column = source.columns[field.name], value = { number: 1, list: ['x'] }[field.type] ?? 'x';
  let left = false;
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
    if (organiser) {
      const list = `/rest/v1/${ORGANISERS}`;
      note('promote', await refused(() => b.ask(list, { token, method: 'POST', body: [{ person: ben.user }], prefer: 'return=minimal' })));
      const oliveToken = await c.token(), try1 = (method, body) => c.ask(`${row}?${new URLSearchParams({ [HIDDEN.id]: `eq.${key}`, select: HIDDEN.id })}`, { token: oliveToken, method, body, prefer: method === 'GET' ? undefined : 'return=representation' });
      tries.push({ what: 'sees', held: !(await try1('GET')).length, allowed: true });
      tries.push({ what: 'answers', held: !(await try1('PATCH', { [column]: value })).length, allowed: true });
      await refused(() => try1('PATCH', { [HIDDEN.owner]: olive.user }));
      note('keeps', (await look())?.[HIDDEN.owner] === ana.user);
    }
    note('stranger', await a.refusesStrangers(source.table));
  } finally {
    if (left) try { await a.remove(source, [key, forged]); left = false; } catch { /* said in the answer */ }
    await a.signOut(); await b.signOut(); await c.signOut();
  }
  return { tries, left };
}
