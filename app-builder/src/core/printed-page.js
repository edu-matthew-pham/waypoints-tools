// The PrintedPage behaviour (behaviours.js): what's on the page when a Container is printed. print-parts.js makes its middle and
// print-page.js the rest. No DOM in here.
import { check } from '../../../event-core/expr.js';
import { COMPONENTS } from './components.js';
import { BEHAVIOURS, behaviourOf, leftOut } from './behaviours.js';
import { rewriteWords, wordsFrom } from './cards.js';
import { exprScopeFor } from './project.js';
import { NOT_PRINTED, SILENT } from './print-parts.js';

const LIVE = BEHAVIOURS.printedPage.settings.filter((s) => s.live).map((s) => s.name);

// Everything in a Container that can be printed, as it's nested: [{ name, kind, label, depth, on }]. What's inside something
// that's left out isn't listed, as it goes too
export function onThePage(screen, obj) {
  const out = [], off = new Set(leftOut(behaviourOf(obj, 'printedPage')?.leaveOut));
  const look = (ids, depth) => {
    for (const o of screen?.objects || []) {
      const mine = o.instances.filter((i) => ids.has(i.parent)).map((i) => i.id);
      if (!mine.length || SILENT.has(o.kind) || NOT_PRINTED.has(o.kind) || out.some((x) => x.name === o.name)) continue;
      const on = !off.has(o.name);
      out.push({ name: o.name, kind: o.kind, label: COMPONENTS[o.kind]?.label || o.kind, depth, on });
      if (on) look(new Set(mine), depth + 1);
    }
  };
  look(new Set(obj.instances.map((i) => i.id)), 0);
  return out;
}
// A tick put on or taken off: the new leaveOut, without any name that's gone from the screen
export function leave(screen, was, name, on) {
  const here = new Set((screen?.objects || []).map((o) => o.name));
  return [...leftOut(was).filter((n) => n !== name && here.has(n)), ...(on ? [] : [name])].join(', ');
}

// Formulas in its words that can't be worked out, before the app runs: [{ s, o, message }]
export function printedProblems(project) {
  return (project.screens || []).flatMap((s) => {
    const some = (s.objects || []).filter((o) => behaviourOf(o, 'printedPage'));
    if (!some.length) return [];
    const scope = exprScopeFor(project, s);
    return some.flatMap((o) => LIVE.flatMap((name) => {
      const found = [];
      wordsFrom(behaviourOf(o, 'printedPage')[name] ?? '', (src) => { const wrong = check(src, scope); if (wrong) found.push({ s, o, message: `${o.name}’s printed page has {${src}} in its ${name}, and that can’t be worked out. ${wrong}` }); return ''; });
      return found;
    }));
  });
}

// Each { } in its words as something a rename can change: [{ live }]
export function livePieces(b) {
  return b.id !== 'printedPage' ? [] : LIVE.flatMap((name) => {
    let count = 0; wordsFrom(b[name] ?? '', () => { count++; return ''; });
    return Array.from({ length: count }, (_, n) => ({
      get live() { let at = 0, got = ''; wordsFrom(b[name], (src) => { if (at++ === n) got = src; return ''; }); return got; },
      set live(v) { let at = 0; b[name] = rewriteWords(b[name], (src) => (at++ === n ? v : src)); },
    }));
  });
}
