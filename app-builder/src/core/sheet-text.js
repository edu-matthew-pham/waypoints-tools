// The whole project as plain text, one line per event, written the way the event sheet reads.
// Used by pages that embed App Builder (lesson checks look for phrases in it) and by people reading a
// project without opening it. Stable on purpose: change the wording only with the checks that use it.
//
//   all screens                                            (only when the All screens sheet has events; its event: lines follow)
//   function SaveEntry(text)                               (one per function, its event: lines follow; "(only the picked ones)" at the end if Copy picked is set)
//   event: always | do: Add text to the end of list journal; Call Refresh     (a call: Call Total with price = 3, qty = Qty.text)
//   screen Home
//   variable minutes = 0
//   list journal = ["a", "b"]
//   table songs = [title, artist, length] 3 rows    (a linked field: playlist (links to playlists))          (any variable, list or table can end "(remembered)")
//   object SaveButton (button) text "Save"                 (a sound adds  sound calm, a video  link "https://…", an embed  page "pendulum")
//   event: when SaveButton is clicked | do: Add 15 to variable minutes; Set TotalText text to "You've " & minutes
//   event: when SaveButton is clicked > when TotalText text = "x" | do: ...      (a sub-event repeats its parents)
//   event: else | do: ...
import { computedIn, inSteps } from '../../../event-core/computed.js';
import { stepLines } from '../../../event-core/computed-text.js';
import { INPUT_SETTINGS } from './input-kinds.js';
import { behaviourText } from './behaviours.js';
import { messageNames } from './embed-bridge.js';
import { entryFor, KEYS, SORT_DIRS } from './catalog.js';
import { COMPONENTS } from './components.js';
import { allScreensEvents } from './shared.js';
import { functionsOf } from './functions.js';
import { isOwn, isShared } from './supabase.js';

const SHOW = { showhide: { show: 'Show', hide: 'Hide' }, onoff: { on: 'on', off: 'off' }, enable: { enable: 'Enable', disable: 'Disable' }, posSize: { w: 'width', h: 'height', x: 'x position', y: 'y position' }, sortdir: Object.fromEntries(SORT_DIRS) };
const KEY_NAMES = Object.fromEntries(KEYS);

export function itemText(kind, item, screens) {
  return labelParts(kind, item, screens).map((x) => x.text).join('').trim();
}

// The same wording in pieces: [{ text }, { text, value: name }], a piece per {param} marked with its name, so a page
// can draw the block's values as the editor does (the event text guide). Joined, it is exactly itemText.
export function labelParts(kind, item, screens) {
  const entry = entryFor(kind, item.type);
  if (!entry) return [{ text: `(unknown ${item.type})` }];
  const out = kind === 'cond' && item.not ? [{ text: 'not ' }] : [];
  let at = 0;
  for (const m of entry.label.matchAll(/\{(\w+)\}/g)) {
    if (m.index > at) out.push({ text: entry.label.slice(at, m.index) });
    at = m.index + m[0].length;
    const name = m[1];
    const prm = entry.params.find((p) => p.name === name);
    if (!prm) { out.push({ text: m[0] }); continue; }
    out.push({ text: paramWords(prm, item[name] ?? '', screens), value: name });
  }
  if (at < entry.label.length) out.push({ text: entry.label.slice(at) });
  return out;
}

function paramWords(prm, v, screens) {
  if (prm.type === 'screen') return screens.find((s) => s.id === v)?.name ?? v;
  if (prm.type === 'key') return KEY_NAMES[v] ?? v;
  if (prm.type === 'fields' && !prm.names) return Object.entries(v || {}).filter(([, x]) => String(x).trim() !== '').map(([f, x]) => `${f} = ${x}`).join(', ');
  if (prm.type === 'args' || prm.names) { const set = Object.entries(v || {}).filter(([, x]) => String(x).trim() !== ''); return set.length ? 'with ' + set.map(([a, x]) => `${a} = ${x}`).join(', ') : ''; }
  if (prm.words) return prm.words[v] ?? v;
  if (SHOW[prm.type]) return SHOW[prm.type][v] ?? v;
  return String(v);
}

// An event's conditions, each "when …", as one line. With "or", the checks after a loop or a trigger start with where: the first isn't one of them.
export function joinWhens(ev, whens) {
  if (!ev.or) return whens.join(' and ');
  const lead = entryFor('cond', ev.conds[0]?.type);
  if ((lead?.loop || lead?.trigger) && whens.length > 1) return `${whens[0]} where ${whens.slice(1).join(' or ')}`;
  return whens.join(' or ');
}

export function sheetText(project) {
  const out = [];
  const val = (v) => JSON.stringify(v);
  if (project.theme && project.theme !== 'light') out.push(`theme ${project.theme}`);
  for (const ext of project.extensions || []) out.push(`extension ${ext}`);
  for (const g of project.groups || []) out.push(`group ${g.name} = [${(g.members || []).join(', ')}]`);
  for (const v of project.variables || []) {
    if (!v.table && v.computed) continue;
    const line = v.table ? `table ${v.name} = [${(v.table.fields || []).map((f) => (f.computed ? `${f.name} (computed)` : f.type === 'link' ? `${f.name} (links to ${f.to})` : f.name)).join(', ')}] ${v.value.length} row${v.value.length === 1 ? '' : 's'}`
      : Array.isArray(v.value) ? `list ${v.name} = ${val(v.value)}` : `variable ${v.name} = ${val(v.value)}`;
    out.push(line + (isOwn(v) ? ` (${isShared(v) ? 'shared' : 'own'} rows, from Supabase)` : v.table && v.source?.kind ? ' (from a Google Sheet)' : '') + (v.remember ? ' (remembered)' : ''));
  }
  for (const i of computedIn(project)) out.push(`computed ${i.label}${inSteps(i.computed) ? `: ${stepLines(i.computed.steps).filter(Boolean).join(' | ')}` : ` = ${i.computed.f}`}`);
  const walk = (events, path) => {
    for (const ev of events || []) {
      if (ev.comment != null) continue;
      const conds = (ev.conds || []).map((c) => 'when ' + itemText('cond', c, project.screens));
      const condPart = joinWhens(ev, conds);
      const here = [...(ev.else ? ['else'] : []), ...(condPart ? [condPart] : [])].join(' and ') || 'always';
      const full = [...path, here];
      const acts = (ev.actions || []).map((a) => itemText('act', a, project.screens)).join('; ');
      out.push(`event: ${full.join(' > ')} | do: ${acts}`);
      walk(ev.children, full);
    }
  };
  if (allScreensEvents(project).some((ev) => ev.comment == null)) { out.push('all screens'); walk(allScreensEvents(project), []); }
  for (const f of functionsOf(project)) { out.push(`function ${f.name}(${f.params.join(', ')})${f.copyPicked ? ' (only the picked ones)' : ''}`); walk(f.events, []); }
  for (const c of project.codes || []) out.push(`code ${c.name} (${c.lang}): ${val(c.code)}`);
  for (const s of project.screens || []) {
    out.push(`screen ${s.name}`);
    for (const o of s.objects || []) {
      const i = o.instances[0] || {};
      const parentObj = i.parent ? (s.objects || []).find((x) => x.instances.some((inst) => inst.id === i.parent)) : null;
      const inNote = parentObj ? ` in ${parentObj.name}${i.tab ? ` tab ${val(i.tab)}` : ''}${i.side ? ` side ${i.side}` : ''}` : '';
      out.push(`object ${o.name} (${COMPONENTS[o.kind]?.label.toLowerCase() ?? o.kind}) text ${val(i.text ?? '')}${(o.kind === 'list' || o.kind === 'table' || o.kind === 'dropdown' || o.kind === 'ticklist' || o.kind === 'repeater' || o.kind === 'gallery' || o.kind === 'map' || o.kind === 'calendar' || o.kind === 'grid' || o.kind === 'chart') && i.source ? ` shows ${i.source}` : ''}${o.everyScreen ? ' on every screen' : ''}${o.kind === 'progress' ? (i.steps ? ` steps ${val(i.steps)}` : ` out of ${val(i.max)}`) : ''}${o.kind === 'menu' && i.screens ? ` screens ${val(i.screens)}` : ''}${o.kind === 'container' && i.layout ? ` layout ${i.layout}` : ''}${o.kind === 'tabs' && i.tabs ? ` tabs ${val(i.tabs)}` : ''}${o.kind === 'chart' && i.chartType ? ` chart ${i.chartType}` : ''}${o.kind === 'sound' ? ` sound ${i.sound ?? ''}${i.player === false ? ' (no player)' : ''}` : ''}${o.kind === 'input' ? INPUT_SETTINGS.filter((k) => i[k] !== undefined).map((k) => ` ${k} ${val(i[k])}`).join('') : ''}${o.kind === 'toggle' && i.look === 'tick' ? ' (tick box)' : ''}${o.kind === 'video' && i.link ? ` link ${val(i.link)}` : ''}${o.kind === 'embed' && i.page ? ` page ${val(i.page)}` : ''}${o.kind === 'embed' && i.showBox === false ? ' (no box)' : ''}${o.kind === 'embed' && messageNames(i.sends).length ? ` sends ${messageNames(i.sends).join(', ')}` : ''}${o.kind === 'embed' && messageNames(i.listens).length ? ` listens ${messageNames(i.listens).join(', ')}` : ''}${inNote}${o.instances.length > 1 ? ` copies ${o.instances.length}` : ''}`);
      for (const b of o.behaviours || []) out.push(`object ${o.name} ${behaviourText(b)}`);
      for (const iv of o.instanceVars || []) out.push(`object variable ${o.name}.${iv.name} = ${val(iv.value)}`);
    }
    walk(s.events, []);
  }
  return out.join('\n');
}
