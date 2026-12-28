// "Try to break the rules": one made-up person tries to get at another's row, and says what Supabase did. It touches only a
// blank row it adds for the first person, and deletes that at the end. Both sign-ins last as long as the try and are never kept.
import { Account, SupabaseProblem } from './supabase-client.js';
import { HIDDEN, newRowId } from './core/supabase.js';

const nowhere = { get: () => null, set: () => false };
// Supabase refusing is the answer we want. Anything else (offline, a missing table) stops the try
const refused = async (go) => { try { await go(); return false; } catch (e) { if (e.why === '42501') return true; throw e; } };

// owner, other: { email, password }; source: a table's { table, columns } -> { tries: [{ what, held }], left: is the blank row still there? }
// same: true when both are one person. what: read, change, delete, add, stranger. held: the rules stopped it
export async function tryRules(project, source, owner, other, options = {}) {
  const account = () => new Account(project, { ...options, tab: nowhere, kept: nowhere });
  const a = account(), b = account(), key = newRowId(), forged = newRowId(), row = `/rest/v1/${encodeURIComponent(source.table)}`;
  const tries = [];
  let left = false;
  try {
    const ana = await a.signIn(owner.email, owner.password), ben = await b.signIn(other.email, other.password);
    if (ana.user === ben.user) return { same: true, tries, left };
    left = true;
    await a.add(source, [{ key, now: {} }]);
    const token = await b.token(), as = (query, more) => b.ask(`${row}?${new URLSearchParams(query)}`, { token, ...more });
    const got = await as({ select: HIDDEN.id, [HIDDEN.owner]: `neq.${ben.user}`, limit: '1' });
    tries.push({ what: 'read', held: Array.isArray(got) && !got.length });
    // Supabase says "fine" and changes nothing when a rule stops a change, so the owner looks at the row before and after
    const look = async () => (await a.ask(`${row}?${new URLSearchParams({ select: HIDDEN.added, [HIDDEN.id]: `eq.${key}` })}`, { token: await a.token() }))?.[0]?.[HIDDEN.added];
    const before = await look();
    if (!before) throw new SupabaseProblem('unreachable'); // its owner can't see it, so there's nothing to compare
    const attack = (method, body) => refused(() => as({ [HIDDEN.id]: `eq.${key}` }, { method, body, prefer: 'return=minimal' }));
    await attack('PATCH', { [HIDDEN.added]: '2000-01-01T00:00:00Z' });
    const after = await look();
    tries.push({ what: 'change', held: after === before });
    await attack('DELETE');
    tries.push({ what: 'delete', held: !!(await look()) });
    tries.push({ what: 'add', held: await refused(() => as({}, { method: 'POST', body: [{ [HIDDEN.id]: forged, [HIDDEN.owner]: ana.user }], prefer: 'return=minimal' })) });
    tries.push({ what: 'stranger', held: await a.refusesStrangers(source.table) });
  } finally {
    if (left) try { await a.remove(source, [key, forged]); left = false; } catch { /* said in the answer */ }
    await a.signOut(); await b.signOut();
  }
  return { tries, left };
}
