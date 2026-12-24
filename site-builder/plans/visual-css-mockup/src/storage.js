// Mock-up. Used in place of localStorage and indexedDB (see build.mjs), and empty on every visit.
const kept = new Map();
export const mockStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); }, key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } };
export const mockDb = { open() { throw new Error('The mock-up keeps nothing.'); } };
