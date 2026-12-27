// "Show the steps": a ready-made function opened up into a function of your own that does the same job, for students to
// read or copy. A ready-made function is a shortcut, so how it works has to be something they can see and build
// (Matthew, 27 Dec 2026: useful to have max and sum, and good to know the loop underneath).
// Written clear before short, as behaviour-events.js is: one step on each line.
//
//   stepsFor(name, { start, lists, tables, taken }) -> { vars: [[name, value]], text, notes: [sentence] }, or null
//     start: the app's starting values by name; lists, tables: their names, so the steps can go through one of the app's
//     own: its first list of numbers, or else its first table with a number field; taken: the names already used.
//     vars: the variable the steps need
//     A list or table with a blank number in it gets steps that leave the blanks out, as the function does.
const LOOPS = {
  max: { fn: 'FindBiggest', keeps: 'biggest', sign: '>', note: (on) => `It starts with the first number, not 0. If every number was below 0, starting at 0 would give 0, which isn’t in ${on.name}.` },
  min: { fn: 'FindSmallest', keeps: 'smallest', sign: '<', note: () => 'It starts with the first number, not 0. If every number was above 0, starting at 0 would always give 0.' },
  sum: { fn: 'AddUp', keeps: 'total' },
  average: { fn: 'FindAverage', keeps: 'total', shares: true, note: () => 'It adds everything up, then divides by how many there are.' },
};
const isBlank = (x) => x === null || x === '';
const areNumbers = (values) => values.some((x) => typeof x === 'number') && values.every((x) => typeof x === 'number' || isBlank(x));
const listOn = (name, values = []) => ({ name, first: `${name}[0]`, each: 'item', loop: `For each item in ${name}`, blanks: values.some(isBlank) });
function ownData(start, lists, tables) {
  const list = lists.find((l) => Array.isArray(start[l]) && areNumbers(start[l]));
  if (list) return listOn(list, start[list]);
  for (const name of tables) {
    const rows = start[name] || [], field = Object.keys(rows[0] || {}).find((f) => areNumbers(rows.map((r) => r[f])));
    if (field) return { name, first: `${name}[0].${field}`, each: `row.${field}`, loop: `For each row in ${name}`, blanks: rows.some((r) => isBlank(r[field])) };
  }
  return null;
}

export function stepsFor(name, { start = {}, lists = [], tables = [], taken = [] } = {}) {
  const used = new Set(taken);
  const free = (base) => { let out = base, n = 2; while (used.has(out)) out = base + n++; return out; };
  if (name === 'round') {
    return { vars: [], text: `# Function ${free('RoundTo2')}(x)\n- Return round(x * 100) / 100`,
      notes: ['This keeps 2 decimal places: 5.333 becomes 533.3, then 533, then 5.33. Use 10 for 1 place, or 1000 for 3.'] };
  }
  if (!Object.hasOwn(LOOPS, name)) return null;
  const steps = LOOPS[name], own = ownData(start, lists, tables), on = own || listOn('Scores'), v = free(steps.keeps);
  const skips = on.blanks && name !== 'sum', n = free('howMany'); // a blank adds nothing to a sum
  const counting = skips ? [`- ${n} = ${n} + 1`] : [];
  const lines = steps.sign
    ? [skips ? `- ${n} = 0` : `- ${v} = ${on.first}`, `### ${on.loop}${skips ? ` where ${on.each} != ""` : ''}`, ...counting,
      `#### ${skips ? `${n} == 1 or ` : ''}${on.each} ${steps.sign} ${v}`, `- ${v} = ${on.each}`, '### Always', `- Return ${v}`]
    : [`- ${v} = 0`, ...(skips ? [`- ${n} = 0`] : []), `### ${on.loop}${skips ? ` where ${on.each} != ""` : ''}`, `- ${v} = ${v} + ${on.each}`, ...counting,
      '### Always', `- Return ${steps.shares ? `${v} / ${skips ? n : `count(${on.name})`}` : v}`];
  return {
    vars: [[v, 0], ...(skips ? [[n, 0]] : [])],
    text: [`# Function ${free(steps.fn)}()`, ...lines].join('\n'),
    notes: [steps.note?.(on), skips ? `${on.name} has a blank in it, so where leaves the blanks out, and ${n} counts the rest.` : null,
      !skips && name !== 'sum' ? `${name}() also leaves out blanks. These steps don’t.` : null,
      own ? null : 'Use your own list’s name in place of Scores.'].filter(Boolean),
  };
}
