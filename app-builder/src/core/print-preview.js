// Preview the page, in Design (ui/print-preview.js). No DOM in here.
import { ExprError } from '../../../event-core/expr.js';
import { Runtime } from './runtime.js';

// The page as Design's Preview shows it: the app as it opens on this screen, with its starting rows. -> { html } or { problem }
export function previewPage(project, screen, name, hooks = {}) {
  const attempt = (events) => {
    const copy = structuredClone(project);
    if (!events) for (const sheet of [copy.allScreens || {}, ...copy.screens]) sheet.events = [];
    const rt = new Runtime(copy, { hooks, random: () => 0.5 });
    rt.start(screen.id); rt.tick();
    const inst = rt.instancesOf(name)[0];
    if (!inst) return null;
    rt.printParts(inst);
    return { html: rt.lastPrint.html };
  };
  let problem = '';
  for (const events of [true, false]) { // an event that goes to another screen at once, or hides everything, shouldn't stop it
    try { const got = attempt(events); if (got) return got; } catch (e) { if (!(e instanceof ExprError)) throw e; problem ||= e.message; }
  }
  return { problem: problem || `${name} isn’t on this screen` };
}
