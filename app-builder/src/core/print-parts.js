// What a Container prints (LANGUAGE.md, Printing a page): the things in it, in the order and the rows they have on the screen.
//   partsHtml(rt, box) -> the HTML between a page's top and its end, or '' when nothing in it can be printed
// Only what's showing is printed, so a hidden thing isn't; the Container itself can be hidden, to be a page and nothing else.
// Every Tab is printed, under its name, as nobody can tap paper. Nothing in an app's words can be HTML. No DOM in here.
import { asDate, asMoney, fmt, isRecord } from '../../../event-core/expr.js';
import { chartSvg } from './chart.js';
import { dropdownChoice, dropdownOptions, insideLayout, progressOf, tabNames, tickedFrom } from './components.js';
import { blocksOf } from './formatted.js';
import { heldText } from './input-kinds.js';
import { isPictureValue, isSoundValue } from './media.js';
import { markLabel } from './pdf.js';
import { calendarPage, mapPage } from './print-dates-places.js';
import { PICTURE, esc, heading } from './print-page.js';
import { tableColumns } from './project.js';
import { headingsOf, isMoney, summaryOf, summaryValue } from './table-view.js';

// What has nothing to say on paper, and nobody would expect it to: a button, a menu, a player
export const SILENT = new Set(['button', 'menu', 'sound', 'video', 'recorder', 'scanner', 'piano', 'group']);
// What people might expect on paper, and can't have yet: the event sheet says so (sheet-hints.js)
export const NOT_PRINTED = new Set(['pdf', 'embed', 'lineargraph', 'microbit', 'phonesensors']);

const para = (text, cls = '') => (String(text ?? '').trim() ? `<p${cls ? ` class="${cls}"` : ''}>${esc(text)}</p>` : '');
const box = (on) => `<span class="box">${on ? '\u2611' : '\u2610'}</span>`;
// a question and its answer. Nothing there yet: a line to write on
const answer = (label, value) => `<div class="field">${label ? `<b>${esc(label)}</b>` : ''}${String(value ?? '') === '' ? '<div class="blank"></div>' : `<div class="said">${esc(value)}</div>`}</div>`;
const nice = (v) => { if (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)) { try { return asDate(v); } catch { /* not a real date */ } } return fmt(v ?? ''); };

// leaveOut: the names of things not to print (the PrintedPage behaviour)
export function partsHtml(rt, panel, leaveOut = []) {
  const url = (v) => String(rt.hooks.pictureUrl?.(v) ?? v);
  const picture = (v, words = '', cls = 'pic') => { const src = v ? url(v) : ''; return PICTURE.test(src) ? `<figure class="${cls}"><img src="${esc(src)}" alt="${esc(words)}">${words && cls === 'shot' ? `<figcaption>${esc(words)}</figcaption>` : ''}</figure>` : ''; };
  const all = rt.allInstances, fieldsOf = (p) => (rt.tables.has(p.source) ? rt.fieldsOf(p.source) : []);
  const rowsOf = (inst) => { const rows = rt.viewItems(inst); return Array.isArray(rows) ? rows : []; };
  const childrenOf = (inst) => all.filter((i) => i.props.parent === inst.id && !leaveOut.includes(i.object) && i.props.visible !== false && (!rt.isCard(inst) || rt.onSideShown(i, inst)));

  // ---- where things go ----
  const sized = (i) => ({ x: +i.props.x || 0, y: +i.props.y || 0, w: +i.props.w || 0, h: +i.props.h || 0, html: one(i) });
  function within(inst, kids = childrenOf(inst)) {
    const layout = insideLayout(inst.kind, inst.props), things = kids.map(sized).filter((t) => t.html);
    return layout === 'free' ? arranged(things) : layout === 'row' ? inARow(things) : things.map((t) => t.html).join('');
  }

  // ---- each kind ----
  function one(inst) {
    const p = inst.props, label = p.label || '';
    if (SILENT.has(inst.kind) || NOT_PRINTED.has(inst.kind)) return '';
    switch (inst.kind) {
      case 'text': { const text = rt.ruleOf(inst, 'flips') ? rt.sideShown(inst) : p.text; return p.style === 'heading' && String(text ?? '').trim() ? `<h2>${esc(text)}</h2>` : para(text, p.style === 'caption' ? 'caption' : ''); }
      case 'shape': return para(p.text);
      case 'formatted': return `<div class="words">${formatted(p.text, url)}</div>`;
      case 'input': { const held = heldText(p.takes, p.text); return answer(label, p.takes === 'date' ? nice(held) : held); }
      case 'dropdown': {
        const items = p.source ? rt.getVar(p.source) : null, options = dropdownOptions(p, items, tableColumns(rt.project, p));
        return answer(label, p.filters ? p.value : dropdownChoice(p, options, !!rt.working(inst, 'mustBeFilledIn')));
      }
      case 'ticklist': {
        const options = [...new Set(dropdownOptions(p, p.source ? rt.getVar(p.source) : null, tableColumns(rt.project, p)))], on = tickedFrom(p.chosen, options);
        return `<div class="field">${label ? `<b>${esc(label)}</b>` : ''}${options.map((o) => `<div>${box(on.includes(o))}${esc(o)}</div>`).join('')}</div>`;
      }
      case 'toggle': return `<p>${box(p.on)}${esc(p.text)}</p>`;
      case 'slider': return para(fmt(p.value));
      case 'progress': {
        const now = progressOf(p);
        return now.steps ? para(now.words) : `<div class="bar"><div><i style="width:${Math.round(now.part * 100)}%"></i></div>${esc(now.words)}</div>`;
      }
      case 'image': return picture(rt.ruleOf(inst, 'flips') ? rt.sideShown(inst) || p.image : p.image, p.text);
      case 'photo': case 'drawing': return picture(rt.pictureOf(inst));
      case 'qrcode': { const q = String(p.text ?? '').trim() && rt.hooks.qrShape?.(String(p.text).trim()); return q ? `<svg class="qr" viewBox="-4 -4 ${q.n + 8} ${q.n + 8}" shape-rendering="crispEdges"><path d="${esc(q.path)}"/></svg>` : ''; }
      case 'codebox': return String(p.text ?? '').trim() ? `<pre>${esc(p.text)}</pre>` : '';
      case 'table': return table(inst);
      case 'list': { const rows = rt.viewItems(inst); return Array.isArray(rows) && rows.length ? `<ul>${rows.map((r) => `<li>${isPictureValue(r) ? picture(r) : esc(nice(r))}</li>`).join('')}</ul>` : para('Nothing in the list', 'caption'); }
      case 'repeater': return cards(inst);
      case 'gallery': {
        const field = p.pictureField || fieldsOf(p).find((f) => f.type === 'picture')?.name, rows = rt.viewItems(inst);
        const shots = (Array.isArray(rows) ? rows : []).map((r) => picture(isRecord(r) ? (field ? r[field] : Object.values(r).find(isPictureValue)) : r, isRecord(r) && p.titleField ? nice(r[p.titleField]) : '', 'shot')).join('');
        return shots ? grid(shots, p.cols, 3) : para('No photos', 'caption');
      }
      case 'chart': { const rows = rt.viewItems(inst); return Array.isArray(rows) && rows.length ? `<div class="chart">${chartSvg(p, rows, tableColumns(rt.project, p))}</div>` : para('No rows to chart', 'caption'); }
      case 'calendar': return calendarPage(p, fieldsOf(p).map((f) => f.name), rowsOf(inst));
      case 'map': return mapPage(p, fieldsOf(p).map((f) => f.name), rowsOf(inst), rt.hooks.mapTile);
      case 'grid': { const rows = rt.gridRows(inst), lines = Array.isArray(rows) ? (rows.every(Array.isArray) ? rows : [rows]) : []; return lines.length ? `<table class="cells"><tbody>${lines.map((r) => `<tr>${r.map((v) => `<td>${esc(nice(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''; }
      case 'tabs': {
        const names = tabNames(p.tabs), kids = childrenOf(inst);
        return names.map((name) => { const html = within(inst, kids.filter((i) => (i.props.tab || names[0]) === name)); return html && `<h2>${esc(name)}</h2>${html}`; }).join('');
      }
      case 'container': return within(inst);
      default: return '';
    }
  }

  function cell(v, name, p, types) {
    const mark = markLabel(v);
    if (mark) return esc(mark);
    if (isSoundValue(v)) return 'Recording';
    if (v !== '' && v != null && (types.get(name) === 'picture' || isPictureValue(v))) return picture(v);
    if (isMoney(p, name) && v !== '' && v != null && Number.isFinite(Number(v))) return esc(asMoney(Number(v)));
    return esc(nice(v));
  }
  function table(inst) {
    const p = inst.props, rows = rt.viewItems(inst), names = tableColumns(rt.project, p), types = new Map(fieldsOf(p).map((f) => [f.name, f.type])), heads = headingsOf(p), sums = summaryOf(p);
    if (!names.length) return '';
    const side = (f) => (isMoney(p, f) || types.get(f) === 'number' ? ' class="n"' : '');
    const last = rows.length && names.some((f) => sums[f]) ? `<tfoot><tr>${names.map((f) => `<td${side(f)}>${sums[f] ? `<small>${esc(sums[f])}</small> ${esc(summaryValue(sums[f], rows, f, p))}` : ''}</td>`).join('')}</tr></tfoot>` : '';
    return `<table><thead><tr>${names.map((f) => `<th${side(f)}>${esc(heads[f] || heading(f))}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((r) => `<tr>${names.map((f) => `<td${side(f)}>${cell(r?.[f] ?? '', f, p, types)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${names.length}" class="empty">No rows</td></tr>`}</tbody>${last}</table>`;
  }
  function cards(inst) {
    const p = inst.props, deck = rt.cardsShown(inst), cols = p.layout === 'stack' ? 1 : p.cols || 2;
    if (deck) {
      const kids = childrenOf(inst), own = new Map(deck.keys.map((k) => [k, []]));
      for (const k of kids) own.get(k.card?.key)?.push(k);
      const html = [...own.values()].map((mine) => `<div class="card">${within(inst, mine)}</div>`).join('');
      return html ? grid(html, cols, 3) : para('No rows', 'caption');
    }
    const rows = rt.viewItems(inst), fields = fieldsOf(p), pic = p.pictureField || fields.find((f) => f.type === 'picture')?.name || '', plain = fields.map((f) => f.name).filter((f) => f !== pic && f !== p.colourField);
    const title = p.titleField || plain[0], body = p.bodyField || plain[1];
    if (!Array.isArray(rows) || !rows.length) return para('No rows', 'caption');
    return grid(rows.map((r) => `<div class="card">${isRecord(r) ? `${pic ? picture(r[pic]) : ''}<b>${esc(nice(r[title]))}</b>${body ? para(nice(r[body])) : ''}` : isPictureValue(r) ? picture(r) : para(nice(r))}</div>`).join(''), cols, 3);
  }
  return within(panel);
}

const grid = (html, cols, usual) => `<div class="grid" style="--cols:${Math.max(1, Math.min(4, Number(cols) || usual))}">${html}</div>`;
// Side by side, each as wide as it is beside the others
const inARow = (things) => (things.length < 2 ? things.map((t) => t.html).join('') : `<div class="row">${things.map((t) => `<div style="flex:${Math.max(1, Math.round(t.w))} 1 0">${t.html}</div>`).join('')}</div>`);

// Things put where they are by hand: cut into rows wherever a line goes across without touching one, then each row into columns, and so
// on. Ones that overlap both ways go under each other, from the top. CLOSE: a few pixels over each other still counts as apart
const CLOSE = 6;
function cut(things, at, size) {
  const groups = []; let end = -Infinity;
  for (const t of [...things].sort((a, b) => a[at] - b[at])) {
    if (t[at] >= end - CLOSE) groups.push([]);
    groups.at(-1).push(t); end = Math.max(end, t[at] + t[size]);
  }
  return groups;
}
export function arranged(things) {
  if (things.length < 2) return things.map((t) => t.html).join('');
  const rows = cut(things, 'y', 'h');
  if (rows.length > 1) return rows.map(arranged).join('');
  const columns = cut(things, 'x', 'w');
  if (columns.length > 1) return inARow(columns.map((c) => ({ w: Math.max(...c.map((t) => t.x + t.w)) - Math.min(...c.map((t) => t.x)), html: arranged(c) })));
  return [...things].sort((a, b) => a.y - b.y || a.x - b.x).map((t) => t.html).join('');
}

// Formatted text, as ui/formatted-view.js draws it. A link is its words, with the address after it when that isn't what they say
function formatted(text, url) {
  const TAG = { bold: 'strong', italic: 'em', gone: 's' };
  const plain = (list) => list.map((w) => (typeof w === 'string' ? w : w.text ?? plain(w.kids || []))).join('');
  const inline = (list) => list.map((w) => {
    if (typeof w === 'string') return esc(w);
    if (w.t === 'br') return '<br>';
    if (w.t === 'code') return `<code>${esc(w.text)}</code>`;
    if (w.t === 'picture') { const src = url(w.to.replace(/^Pictures\./, '')); return PICTURE.test(src) ? `<img src="${esc(src)}" alt="${esc(w.text)}">` : esc(w.text); }
    if (w.t === 'link') return inline(w.kids) + (/^https?:/i.test(w.to) && plain(w.kids) !== w.to ? ` (${esc(w.to)})` : '');
    return `<${TAG[w.t]}>${inline(w.kids)}</${TAG[w.t]}>`;
  }).join('');
  const block = (b) => {
    if (b.t === 'h') return `<h${b.level + 1}>${inline(b.words)}</h${b.level + 1}>`;
    if (b.t === 'p') return `<p>${inline(b.words)}</p>`;
    if (b.t === 'line') return '<hr>';
    if (b.t === 'code') return `<pre>${esc(b.text)}</pre>`;
    if (b.t === 'quote') return `<blockquote>${b.blocks.map(block).join('')}</blockquote>`;
    if (b.t === 'table') return `<table><thead><tr>${b.head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const tag = b.numbered ? 'ol' : 'ul';
    return `<${tag}${b.start > 1 ? ` start="${b.start}"` : ''}>${b.items.map((i) => `<li${i.done === undefined ? '' : ' class="tick"'}>${i.done === undefined ? '' : box(i.done)}${inline(i.words)}${i.blocks.map(block).join('')}</li>`).join('')}</${tag}>`;
  };
  return blocksOf(text).map(block).join('');
}
