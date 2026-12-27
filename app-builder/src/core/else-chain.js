// Which events an Else belongs with: the event it follows, then every Else after that, as places in the list. Comments
// between them don't break it, as when the app runs (runChain in event-core/runtime.js). A trigger has no Else.
// Returns [] for an event with no Else, and for an Else with nothing to follow (the sheet warns about that one).
import { CONDITIONS } from './catalog.js';

const isTrigger = (ev) => (ev.conds || []).some((c) => CONDITIONS[c.type]?.trigger);

// stopAtComments: the "Comments only" view, where each comment starts a section of its own
export function elseChain(list, i, stopAtComments = false) {
  let first = i;
  while (first >= 0 && (list[first].comment != null || list[first].else)) {
    if (stopAtComments && list[first].comment != null) return [];
    first--;
  }
  if (first < 0 || isTrigger(list[first])) return [];
  const chain = [first];
  for (let j = first + 1; j < list.length; j++) {
    if (list[j].comment != null) { if (stopAtComments) break; continue; }
    if (!list[j].else) break;
    chain.push(j);
  }
  // a comment belongs only when there's an Else after it
  return chain.length > 1 && i <= chain[chain.length - 1] ? chain : [];
}

// Why an Else can't go below this event, or '' when it can
export function noElse(list, i) {
  const ev = list[i];
  if (isTrigger(ev)) return 'Not below a ⚡ event. Add a sub-event with a condition, then an Else below that';
  if (!ev.conds.length) return ev.else ? 'This Else already runs if nothing above did' : 'This event always runs. Add a condition first';
  return '';
}
