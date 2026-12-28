// A Code box (the Code extension): people using the app write code in it, and it runs, sealed off, beside the app
// (../code-runner.js). Its checks are rows of a table: `try` is worked out after their code, and has to give the same as
// `expect`, both written in the box's language. `printed` in either is what their code printed.
import { langCalled } from './langs.js';
import { fmt, isRecord } from '../../../event-core/expr.js';

export const BOX_LANGS = { python: 'Python', javascript: 'JavaScript', html: 'Web page' };
export const boxLang = (word) => langCalled(word) || (/^(html|web ?page)$/i.test(String(word)) ? 'html' : null);
// what formulas can read, beside text, once it has run
export const BOX_START = { printed: '', problem: '', problemLine: null, passed: 0, total: 0, wrong: '', results: [], running: false, ran: false };
// a web page is drawn beside its code: shown is the page as it last ran, and runs counts them, so pressing Run starts it afresh

const cell = (row, name, nth) => { const keys = Object.keys(row), key = keys.find((k) => k.toLowerCase() === name) ?? keys[nth]; return key ? fmt(row[key]).trim() : ''; };
export const checksFrom = (rows) => (Array.isArray(rows) ? rows : []).filter(isRecord).map((r) => ({ try: cell(r, 'try', 0), expect: cell(r, 'expect', 1) })).filter((c) => c.try);

// A finished run, as what the box now holds
export function boxAfter(checks, r) {
  if (!r.ok) return { ...BOX_START, ran: true, printed: r.printed || '', problem: r.line ? `Line ${r.line}: ${r.problem}` : r.problem, problemLine: r.line ?? null, total: checks.length };
  const results = checks.map((c, i) => ({ ...c, ok: !!r.value?.[i]?.ok, got: r.value?.[i]?.got ?? '', slip: r.value?.[i]?.slip ?? '', line: r.value?.[i]?.line ?? null }));
  const miss = results.find((x) => !x.ok);
  return { ...BOX_START, ran: true, printed: r.printed || '', results, passed: results.filter((x) => x.ok).length, total: results.length, wrong: miss ? missed(miss) : '', problemLine: miss?.slip ? miss.line : null };
}
export const missed = (c) => (c.slip ? `${c.try} stopped${c.line ? ` on line ${c.line}` : ''}: ${c.slip}` : `${c.try} gave ${c.got}. It should be ${c.expect || 'true'}.`);
