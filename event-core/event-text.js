// Event text's shared parts: one block as a line, from its catalog entry's `text` template, and a line read back
// against the same template, so the printer and the reader can't drift apart; and an event sheet as Markdown headings
// (an event is a heading, its conditions joined by "and"/"or", a loop's after "where", and a trigger's when "or" joins them, its actions "- " lines, a sub-event one more #).
// A tool's event text (App Builder: core/event-text.js and core/event-text-read.js) says how each kind of param is
// written and checked, and adds its own sections (the app, screens, objects). No DOM in here.
//
// Kept in step with Site Builder's planned design text (two-way Markdown): same heading-per-thing shape and the
// same template matching, so the two can form one spec later (Project doc claude/site-builder-proposal.md).

// "Once while score >= 10": the once condition goes in front of the checks, as it changes how they run and isn't one of
// them (26 Dec 2026, Matthew: "and" joins only real checks). In the app it's still a condition, kept last.
export const ONCE = 'Once while', ONCE_ALONE = `${ONCE} true`; // alone: an event with no other check

export const MAX_DEPTH = 5; // ## to ######: Markdown has six heading levels

// One condition or action ("cond" / "act") as a line: the entry's text template (or its label) with each {param}
// filled by paramText(param, value, item). A tool decides how each type of param is written.
export function fillTemplate(entry, item, paramText) {
  const line = (entry.text ?? entry.label).replace(/\{(\w+)\}/g, (m, name) => {
    const prm = entry.params.find((p) => p.name === name);
    if (!prm) return m;
    return paramText(prm, item[name] ?? '', item);
  });
  return line.replace(/:\s*$/, '').trim(); // "Add row to songs" when no field is given
}

// A loop's line, as the templates write it. Its own checks go after "where": For each row in songs where row.length > 3
const LOOP = /^(?:For each \w+ in \w+|Repeat (?!==|!=|[<>]).+ times)$/i;
export const isLoopLine = (line) => LOOP.test(line);

// An event's conditions (as lines) joined into its heading: "Once while" in front, a loop's checks after "where". With
// "or", so are a trigger's, as "or" never joins the trigger itself: AddButton clicked where minutes > 5 or days >= 7
export function headWords(conds, or = false, triggered = false) {
  const list = [...conds], joiner = or ? ' or ' : ' and ';
  const once = !or && list.length > 1 && list.at(-1) === ONCE_ALONE && !!list.pop();
  const loop = or && triggered ? 0 : list.findIndex(isLoopLine);
  const words = loop >= 0 && loop < list.length - 1 && (!or || loop === 0)
    ? `${list.slice(0, loop + 1).join(' and ')} where ${list.slice(loop + 1).join(joiner)}` : list.join(joiner);
  return once ? `${ONCE} ${words}` : words;
}

// One event sheet (a list of events) as lines. lineText(kind, item) writes one condition or action, isTrigger(cond) says if one is a trigger.
export function eventLines(events, lineText, isTrigger, depth = 0, out = []) {
  for (const ev of events || []) {
    if (depth === 0 && out.length && out[out.length - 1] !== '') out.push('');
    if (ev.comment != null) {
      out.push(`// ${ev.comment}`);
      continue;
    }
    const conds = (ev.conds || []).map((c) => lineText('cond', c));
    const head = headWords(conds, ev.or, !!ev.conds?.[0] && !!isTrigger?.(ev.conds[0]));
    const words = ev.else ? (head ? `Else if ${head}` : 'Else') : head || 'Always';
    out.push(`${'#'.repeat(2 + Math.min(depth, MAX_DEPTH - 1))} ${words}`);
    for (const a of ev.actions || []) out.push(`- ${lineText('act', a)}`);
    eventLines(ev.children, lineText, isTrigger, depth + 1, out);
  }
  return out;
}

// A template ("{target}.text = {value}") as parts: literal pieces become patterns where a space is optional next to a
// sign (Minutes+=10 reads as Minutes += 10) and needed between words; words match in any capitals.
export function compile(template) {
  const parts = [];
  let at = 0;
  const src = template.trim();
  const add = (lit, before, after) => {
    if (!lit) return;
    let re = '';
    for (const m of lit.matchAll(/(\s+)|([^\s]+)/g)) {
      if (m[1]) {
        const i = m.index;
        const prev = i === 0 ? before : lit[i - 1];
        const next = i + m[1].length >= lit.length ? after : lit[i + m[1].length];
        re += /\w/.test(prev) && /\w/.test(next) ? '\\s+' : '\\s*';
      } else re += m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    parts.push({ lit, re: new RegExp(re, 'iy'), size: lit.replace(/\s/g, '').length });
  };
  for (const m of src.matchAll(/\{(\w+)\}/g)) {
    add(src.slice(at, m.index), 'a', 'a');
    parts.push({ hole: m[1] });
    at = m.index + m[0].length;
  }
  add(src.slice(at), 'a', 'a');
  // a space between a hole and a word (Play {target}) must be there; next to a sign it may be left out
  return parts;
}

// A heading's checks with "Once while" in front of them, as { once, rest }. "Once while true" is the condition itself, not this.
export function takeOnce(words) {
  const m = words.match(/^once\s+while\s+(?!true\s*(?:$|and\s|or\s))(.+)$/i);
  return m ? { once: true, rest: m[1] } : { once: false, rest: words };
}

// Every way the line fits the parts: [{ name: text }], each piece trimmed and whole (quotes and brackets closed).
export function fits(parts, line, shapeOk) {
  const out = [], seen = new Set();
  const go = (pi, pos, acc) => {
    if (pi === parts.length) {
      if (line.slice(pos).trim() !== '') return;
      const key = JSON.stringify(acc);
      if (!seen.has(key)) { seen.add(key); out.push({ ...acc }); }
      return;
    }
    const p = parts[pi];
    if (p.lit) {
      p.re.lastIndex = pos;
      const m = p.re.exec(line);
      if (m) go(pi + 1, pos + m[0].length, acc);
      return;
    }
    for (let end = line.length; end >= pos; end--) {
      const piece = line.slice(pos, end).trim();
      if (!shapeOk(p.hole, piece)) continue;
      acc[p.hole] = piece;
      go(pi + 1, end, acc);
      delete acc[p.hole];
    }
  };
  go(0, 0, {});
  return out;
}

