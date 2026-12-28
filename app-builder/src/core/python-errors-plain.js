// A mistake someone made in Python, said so they can find it: "Python does not know aples. Did you mean apples?"
import { explainError } from './python-errors.js';

// r: a run that failed ({ problem, line }, ../code-runner.js) -> the same, in plainer words where there are some
export function inPlainWords(r, code) {
  const { hint, line } = explainError(`${r.problem} on line ${r.line}`, code, { turtle: false }) || {};
  return hint ? { ...r, line: line ?? r.line, problem: hint.replace(/^Line \d+: /, '').replace(/`/g, ''), said: r.problem } : r;
}
// the same for a Code box's run, whose checks can stop with a mistake too
export const boxInPlainWords = (r, code) => {
  const say = (x) => (x.line ? inPlainWords(x, code) : x);
  return r.ok ? { ...r, value: r.value.map((c) => { if (!c.slip) return c; const { problem, line } = say({ problem: c.slip, line: c.line }); return { ...c, slip: problem, line }; }) } : say(r);
};
