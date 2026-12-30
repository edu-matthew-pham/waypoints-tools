// A computed value's steps as event text, and back (LANGUAGE.md › Computed values). Written as a function's body is:
//
//   - until = returnedOn            name a value
//   ## returnedOn == ""             if. One more # for a step inside it
//   - until = countUpTo
//   ## Else                         (or ## Else if days > 7)
//   - …
//   ## Always                       back out: what comes after the if
//   - Return days                   the answer

// days += x + 1 as the name's new value: days + (x + 1)
export const changedBy = (name, sign, by) => `${name} ${sign} ${/^[\w.]+$/.test(by.trim()) ? by.trim() : `(${by.trim()})`}`;

export function stepLines(steps, depth = 2, out = []) {
  let after = false; // an if has been written at this level, so a plain line would look as if it's inside it
  for (const s of steps) {
    if ('if' in s) {
      heading(out, depth, s.if);
      stepLines(s.then || [], depth + 1, out);
      for (let no = s.else; no?.length;) {
        const only = no.length === 1 && 'if' in no[0] ? no[0] : null;
        heading(out, depth, only ? `Else if ${only.if}` : 'Else');
        stepLines(only ? only.then || [] : no, depth + 1, out);
        no = only?.else;
      }
      after = true;
      continue;
    }
    if (after) { heading(out, depth, 'Always'); after = false; }
    out.push('note' in s ? `// ${s.note}` : 'return' in s ? `- Return ${s.return}` : `- ${s.set} = ${s.to}`);
  }
  return out;
}
function heading(out, depth, words) { if (out.length && out.at(-1) !== '') out.push(''); out.push(`${'#'.repeat(depth)} ${words}`); }

// lines: [{ n, text }] under the heading. -> { steps, errors: [{ line, text, message }] }
export function readSteps(lines) {
  const errors = [], rows = [];
  for (const l of lines) {
    const t = l.text.trim(), err = (message) => errors.push({ line: l.n, text: l.text, message });
    let m;
    if (!t) continue;
    if ((m = t.match(/^\/\/\s*(.*)$/))) { if (m[1]) rows.push({ l, step: { note: m[1] } }); continue; }
    if ((m = t.match(/^(#{2,})\s*(.*)$/))) { if (m[2]) rows.push({ l, depth: m[1].length, words: m[2].trim() }); else err('Write what to check after the #, such as days > 7. Or Else, or Always.'); continue; }
    if (/^#/.test(t)) { err('A step\'s heading starts with ##.'); continue; }
    const body = t.replace(/^-\s*/, '');
    if ((m = body.match(/^Return\s+(.+)$/i))) rows.push({ l, step: { return: m[1].trim() } });
    else if ((m = body.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*(.+)$/))) rows.push({ l, step: { set: m[1], to: m[2].trim() } });
    else if ((m = body.match(/^([A-Za-z_]\w*)\s*([+-])=\s*(.+)$/))) rows.push({ l, step: { set: m[1], to: changedBy(m[1], m[2], m[3]) } });
    else err('A step is a name for a value, like days = 3, or Return and the answer. Steps can\'t do anything else.');
  }
  const top = Math.min(2 + 98, ...rows.filter((r) => r.depth).map((r) => r.depth)); // every heading one # too deep reads as well
  let i = 0;
  const block = (depth) => {
    const steps = [];
    for (; i < rows.length;) {
      const r = rows[i];
      if (r.step) { steps.push(r.step); at.set(r.step, r.l); i++; continue; }
      if (r.depth < depth) return steps;
      if (r.depth > depth) { errors.push({ line: r.l.n, text: r.l.text, message: 'This heading has too many #. A step inside another has one more # than the one above it.' }); i++; continue; }
      i++;
      if (/^always$/i.test(r.words)) { steps.push(...block(depth + 1)); continue; }
      const other = /^else(?:\s+if\s+(.+))?$/i.exec(r.words);
      const test = other ? other[1] : r.words;
      const inside = block(depth + 1);
      if (!other) { const step = { if: test, then: inside }; steps.push(step); at.set(step, r.l); continue; }
      let last = steps.at(-1);
      while (last?.else?.length === 1 && 'if' in last.else[0]) [last] = last.else;
      if (!last || !('if' in last) || last.else) { errors.push({ line: r.l.n, text: r.l.text, message: 'Else needs a condition above it at the same level.' }); continue; }
      const step = other[1] ? { if: test, then: inside } : null;
      if (step) at.set(step, r.l);
      last.else = step ? [step] : inside;
      if (!last.else.length) delete last.else;
    }
    return steps;
  };
  const at = new Map(); // step -> its line, for a mistake in it
  return { steps: block(top), errors, at };
}
