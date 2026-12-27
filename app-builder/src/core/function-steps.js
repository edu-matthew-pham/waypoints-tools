// "Show the steps": a ready-made function opened up into a function of your own that does the same job, for students to
// read or copy. A ready-made function is a shortcut, so how it works has to be something they can see and build
// (Matthew, 27 Dec 2026: useful to have max and sum, and good to know the loop underneath).
// Written clear before short, as behaviour-events.js is: one step on each line.
//
//   stepsFor(name, { start, lists, tables, taken }) -> { vars: [[name, value]], text, notes: [sentence] }, or null
//     start: the app's starting values by name; lists, tables: their names, so the steps can go through one of the app's
//     own: its first list of numbers, or else its first table with a number field; taken: the names already used.
//     vars: the variable the steps need
const LOOPS = {
  max: { fn: 'FindBiggest', keeps: 'biggest', first: (on) => on.first, loop: (v, on) => `#### ${on.each} > ${v}\n- ${v} = ${on.each}`,
    note: (on) => `It starts with the first number, not 0. If every number was below 0, starting at 0 would give 0, which isn’t in ${on.name}.` },
  min: { fn: 'FindSmallest', keeps: 'smallest', first: (on) => on.first, loop: (v, on) => `#### ${on.each} < ${v}\n- ${v} = ${on.each}`,
    note: () => 'It starts with the first number, not 0. If every number was above 0, starting at 0 would always give 0.' },
  sum: { fn: 'AddUp', keeps: 'total', first: () => '0', loop: (v, on) => `- ${v} = ${v} + ${on.each}` },
  average: { fn: 'FindAverage', keeps: 'total', first: () => '0', loop: (v, on) => `- ${v} = ${v} + ${on.each}`, gives: (v, on) => `${v} / count(${on.name})`,
    note: () => 'It adds everything up, then divides by how many there are.' },
};
const isNumbers = (list) => Array.isArray(list) && list.length > 0 && list.every((x) => typeof x === 'number');
const listOn = (name) => ({ name, first: `${name}[0]`, each: 'item', loop: `For each item in ${name}` });
function ownData(start, lists, tables) {
  const list = lists.find((l) => isNumbers(start[l]));
  if (list) return listOn(list);
  for (const name of tables) {
    const row = start[name]?.[0], field = row && Object.keys(row).find((f) => typeof row[f] === 'number');
    if (field) return { name, first: `${name}[0].${field}`, each: `row.${field}`, loop: `For each row in ${name}` };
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
  return {
    vars: [[v, 0]],
    text: [`# Function ${free(steps.fn)}()`, `- ${v} = ${steps.first(on)}`, `### ${on.loop}`, steps.loop(v, on), '### Always',
      `- Return ${steps.gives ? steps.gives(v, on) : v}`].join('\n'),
    notes: [steps.note?.(on), own ? null : 'Use your own list’s name in place of Scores.'].filter(Boolean),
  };
}
