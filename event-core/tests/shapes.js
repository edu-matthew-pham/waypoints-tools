// Which of the standard's six line shapes a catalog entry's text is (LANGUAGE.md, The shape of a line), or null when it's none
// of them. Each tool's tests run every entry through it, so a new line can't invent its own form.
import { NOUNS, VERBS } from '../dictionary.js';

// What fills each hole, for the shape: a one-word name (N), or a value (V)
const HOLE = { expr: 'V', picture: 'V', sound: 'V', value: 'V', key: 'N', operator: '==', filterOp: '==', onoff: 'true', enable: 'true', posSize: 'width', showhide: 'Show', sortdir: ': order = V', fields: 'a = V', args: 'a = V', choices: 'V = N' };
const filled = (entry) => entry.text.replace(/\{(\w+)\}/g, (m, name) => { const p = entry.params.find((x) => x.name === name); return (p && HOLE[p.type]) || 'N'; });

const KIND = '(?:class|Key|Dialog)', NAME = '[A-Za-z]\\w*(?:\\[V\\])*(?:\\.\\w+){0,2}', PAIRS = '(?:: \\w+ = (?:V|true)(?:, \\w+ = (?:V|true))*)?';
const one = (...parts) => new RegExp(`^${parts.join('')}$`);
const EVENTS = [
  ['timing', /^(?:Every V seconds|After V seconds|Every tick|Once while true|For each (?:item|row) in N|For each row in N\.result|Repeat V times)$/],
  ['happened', one(`(?:${KIND} )?(?:${NAME}|V) (?:sends param N|dropped on N|[a-z]+)`)],
  ['true now', one(`(?:${NAME}|V) (?:==|contains) (?:V|true)`)],
];
const THING = `(?:(?:class )?${NAME}|V)`;
const ACTIONS = [
  ['call', /^N\(a = V\)$/],
  ['change', one(`(?:class )?${NAME} (?:=|\\+=|-=) (?:V|true)`)],
  ['send', /^Send to N: param N = V$/],
  ['go', /^Go (?:to N|back)$/],
  ['match', /^Match (?:class )?N(?:\.\w+)? to V: V = N$/],
  ['put', one(`(?:Add (?:row|${THING}) to|Remove ${THING} from|Toggle class N on|Clear classes from|Import (?:pictures|CSV|data|text|form answers) to|Export pictures from|Paste answer to) ${THING}${PAIRS}|Remove N\\[V\\]|Remove rows from N where row\\.N == V`)],
  ['do', one(`(?:(?:${VERBS.join('|')})(?: (?:${NOUNS.join('|')}))?(?: ${THING})?(?: (?:for|with|by|at) (?:N == V|V == V|V, V|${THING}))?${PAIRS}|Open (?:email|call|text) to ${THING}${PAIRS})`)],
];
// The one line allowed to be different: a plain condition with no operator
export const EXCEPTIONS = ['Key {key} held'];

export function shapeOf(kind, entry) {
  if (EXCEPTIONS.includes(entry.text)) return 'exception';
  const text = filled(entry), shape = (kind === 'cond' ? EVENTS : ACTIONS).find(([, re]) => re.test(text))?.[0] ?? null;
  if (shape === 'happened' && !entry.trigger) return null; // something happening starts an event
  return shape;
}
