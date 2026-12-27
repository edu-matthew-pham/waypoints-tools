// A stand-in for the form and its answers sheet, for the tests. It copies what Google is known to do: times in whole
// seconds, one kind for each column (cells of the other kind come back blank), and newest first when asked.
import { QUESTIONS } from './rows.js';

export const SETUP = { form: 'FORM', entries: ['entry.1', 'entry.2', 'entry.3', 'entry.4'], sheet: 'madeupsheet-madeupsheet', gid: '5' };
export class Sheet {
  constructor(clock = Date.UTC(2026, 11, 24, 9, 0, 0)) { this.clock = clock; this.rows = []; this.closed = false; }
  post(body, ms = 1000) {
    this.clock += ms;
    if (this.closed) return; // a form that isn't taking answers says nothing the page can read
    const q = new URLSearchParams(String(body)), cell = (t) => (/^\d+(\.\d+)?$/.test(t) ? Number(t) : t || null);
    this.rows.push([Math.floor(this.clock / 1000) * 1000, ...SETUP.entries.map((e) => cell(q.get(e)))]);
  }
  answer() {
    const kinds = QUESTIONS.map((q, i) => { const v = this.rows.map((r) => r[i + 1]).filter((x) => x != null); return v.filter((x) => typeof x === 'number').length > v.length / 2 ? 'number' : 'string'; });
    const time = (ms) => { if (ms == null) return null; const d = new Date(ms); return { v: `Date(${[d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]})` }; };
    const rows = this.rows.filter((r) => r.some((x) => x != null)).sort((a, b) => (b[0] ?? 0) - (a[0] ?? 0))
      .map((r) => ({ c: [time(r[0]), ...r.slice(1).map((v, i) => (v == null || typeof v !== kinds[i] ? null : { v, f: String(v) }))] }));
    return 'google.visualization.Query.setResponse(' + JSON.stringify({ status: 'ok', table: { cols: [{ label: 'Timestamp', type: 'datetime' }, ...QUESTIONS.map((label, i) => ({ label, type: kinds[i] }))], rows } }) + ');';
  }
}
