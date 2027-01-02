// The page Print makes when it's given settings: an invoice, a quote, a receipt or a report (LANGUAGE.md, Printing a
// page). With no settings, Print still gives export.js's plain table. No DOM in here.
import { asDate, asMoney, ExprError } from '../../../event-core/expr.js';

export const esc = (v) => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// \n in a setting starts a new line, as it does in an email's message
export const linesOf = (text) => String(text ?? '').replace(/\\n/g, '\n').split(/\r?\n/).map((l) => l.trim());
const lines = (text) => { const all = linesOf(text); while (all.length && !all.at(-1)) all.pop(); return all; };
// howMany and how_many are both How many
export const heading = (name) => { const words = name.replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, (m, a, b) => `${a} ${b.toLowerCase()}`).trim(); return words.charAt(0).toUpperCase() + words.slice(1); };
export const PICTURE = /^(?:data:image\/|blob:|https?:|\.{0,2}\/|[\w-]+\/)/i;

export const PRINT_SETTINGS = {
  title: 'The big words, like "Tax invoice 1042". Empty: the app\u2019s name.',
  from: 'Who it\u2019s from. The first line is bold. \\n starts a new line.',
  to: 'Who it\u2019s for: a name, then an address. \\n starts a new line.',
  date: 'What goes under the title, like "{asDate(today())}".',
  logo: 'A picture for the top, like Pictures.logo.',
  columns: 'The columns to print, in order, like "what, cost". Empty: all of them.',
  money: 'The columns that are money, like "each, cost".',
  totals: 'Lines under the table, like "GST: {asMoney(gst)}\\nTotal: {asMoney(total)}". The last is big.',
  note: 'Words at the end, such as how to pay. \\n starts a new line.',
};

function cell(value, field, money, pictureUrl) {
  if (value == null || value === '') return '';
  if (field.type === 'picture') { const src = pictureUrl(value); return PICTURE.test(src) ? `<img src="${esc(src)}" alt="">` : ''; }
  if (money && Number.isFinite(Number(value))) return esc(asMoney(Number(value)));
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) { try { return esc(asDate(value)); } catch { return esc(value); } }
  return esc(Array.isArray(value) ? value.join(', ') : value);
}

// h2 is a part's own heading, so it's smaller than the page's
const PARTS_CSS = `
.plain .from{display:none}.plain .about{margin:0;text-align:left}main{display:block}main>*,main .row>*>*{margin:0 0 14px}main h2,main h3,main h4{font-size:17px;line-height:1.3;margin:22px 0 8px;break-after:avoid}main h3,main h4{font-size:15px}main>:first-child,main .words>:first-child{margin-top:0}
main p{white-space:pre-line;overflow-wrap:anywhere;orphans:3;widows:3}.caption{color:#555;font-size:12px}.words p{margin:0 0 8px}main ul,main ol{padding-left:20px}.tick{list-style:none;margin-left:-20px}blockquote{margin:0 0 8px;padding-left:12px;border-left:3px solid #d9dee2}
pre{font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.row{display:flex;gap:18px;align-items:flex-start}.row>*{min-width:0}.row>*>:last-child{margin-bottom:0}.row h2{margin-top:0}
.field{break-inside:avoid}.field b{display:block;font-size:12px;color:#444}.said{white-space:pre-line;overflow-wrap:anywhere}.blank{height:22px;border-bottom:1px solid #8a9299}.box{margin-right:6px}
figure{margin:0;break-inside:avoid}figure img,.words img{display:block;max-width:100%;max-height:90mm}td figure img{max-width:30mm;max-height:30mm}figcaption{font-size:12px;margin-top:4px}
.grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:12px}.card{border:1px solid #d9dee2;border-radius:6px;padding:10px;break-inside:avoid;overflow-wrap:anywhere}.card>*{margin:0 0 6px}.card>:last-child{margin-bottom:0}.card figure img{max-height:60mm}
.chart{break-inside:avoid;max-width:110mm}.shot img{max-height:45mm}.chart svg{display:block;width:100%;height:auto}.qr{display:block;width:32mm;height:32mm}.bar{display:flex;gap:10px;align-items:center}.bar div{flex:1;height:10px;border:1px solid #8a9299;border-radius:5px;overflow:hidden}.bar i{display:block;height:100%;background:#4b5563}
table.days{table-layout:fixed;font-size:11px;line-height:1.35}.days th,.days td{border:1px solid #b9c0c7;padding:3px 4px!important}.days th{text-align:center}.days td{height:20mm}.days i{display:block;font-style:normal;font-weight:700;text-align:right}.days .other i{color:#8a9299;font-weight:400}.roster td{height:10mm}.days tbody th{text-align:left;overflow-wrap:anywhere}
.on{margin:2px 0;padding-left:5px;border-left:3px solid #5b6472}.dates th{width:22mm;border-bottom:1px solid #d9dee2}
.map{position:relative;overflow:hidden;border:1px solid #8a9299;background:#eef1f4;break-inside:avoid;break-after:avoid;margin-bottom:4px!important}.map img{position:absolute;max-width:none;height:auto}.map b{position:absolute;transform:translate(-50%,-50%);min-width:22px;padding:0 5px;border:2px solid #14171a;border-radius:11px;background:#fff;font-size:12px;line-height:18px;text-align:center;white-space:nowrap}.places{columns:2;column-gap:24px}.places li{break-inside:avoid}
.map,.chart,.bar{-webkit-print-color-adjust:exact;print-color-adjust:exact}.cells td{border:1px solid #d9dee2;padding:6px!important}tfoot{display:table-row-group;font-weight:700}tfoot td{border-top:2px solid #14171a;border-bottom:0}small{font-weight:400;color:#555}`;
// parts: a Container's things, as HTML already safe to use (print-parts.js), in place of the table
// fields: the columns to print, in order, as { name, type }. money: names. The rest are words already worked out
export function printPage({ app, fields = [], rows = [], parts = null, money = [], title, from, to, date, logo, totals, note, pictureUrl = (v) => String(v) }) {
  const isMoney = (f) => money.includes(f.name), right = (f) => (isMoney(f) || f.type === 'number' ? ' class="n"' : '');
  const block = (text, first) => lines(text).map((l, i) => (i === 0 && first ? `<${first}>${esc(l)}</${first}>` : `<div>${esc(l) || '&nbsp;'}</div>`)).join('');
  const name = String(title || app || 'App'), src = logo ? pictureUrl(logo) : '';
  const sums = lines(totals).filter(Boolean).map((l) => { const at = l.indexOf(':'); return at < 0 ? `<div><span>${esc(l)}</span></div>` : `<div><span>${esc(l.slice(0, at))}</span><span>${esc(l.slice(at + 1).trim())}</span></div>`; }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(name)}</title><style>
@page{margin:16mm}*{box-sizing:border-box}body{font:14px/1.5 system-ui,sans-serif;color:#14171a;background:#fff;max-width:180mm;margin:24px auto;padding:0 16px}
header{display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;margin-bottom:28px}.from h2,h1{font-size:21px;line-height:1.2;margin:0 0 4px}.about{margin-left:auto;text-align:right}
.logo{display:block;max-width:60mm;max-height:24mm;margin-bottom:10px}.to{margin-bottom:22px}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:8px 6px;text-align:left;vertical-align:top;border-bottom:1px solid #d9dee2;overflow-wrap:anywhere}td{white-space:pre-line}th{border-bottom:2px solid #14171a;overflow-wrap:normal}
th:first-child,td:first-child{padding-left:0}th:last-child,td:last-child{padding-right:0}.n{text-align:right;white-space:nowrap}td img{max-width:30mm;max-height:30mm}thead{display:table-header-group}tr{break-inside:avoid}.empty{text-align:center}
.totals{width:min(100%,80mm);margin:14px 0 0 auto;break-inside:avoid}.totals div{display:flex;gap:16px;justify-content:space-between;padding:3px 0}.totals div:last-child{font-size:20px;font-weight:700;border-top:2px solid #14171a;margin-top:6px;padding-top:8px}
.note{margin-top:28px;break-inside:avoid}@media print{body{margin:0;padding:0;max-width:none}}${parts == null ? '' : PARTS_CSS}
</style></head><body><header${parts != null && !lines(from).length && !src ? ' class="plain"' : ''}><div class="from">${PICTURE.test(src) ? `<img class="logo" src="${esc(src)}" alt="">` : ''}${block(from, 'h2')}</div><div class="about"><h1>${esc(name)}</h1>${block(date)}</div></header>${lines(to).length ? `<div class="to"><b>For</b>${block(to)}</div>` : ''}${parts != null ? `<main>${parts}</main>` : `<table><thead><tr>${fields.map((f) => `<th${right(f)}>${esc(heading(f.name))}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((r) => `<tr>${fields.map((f) => `<td${right(f)}>${cell(r?.[f.name], f, isMoney(f), pictureUrl)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${Math.max(1, fields.length)}" class="empty">No rows</td></tr>`}</tbody></table>`}${sums ? `<div class="totals">${sums}</div>` : ''}${lines(note).length ? `<div class="note">${block(note)}</div>` : ''}</body></html>`;
}

// "what, cost" -> those columns, in that order
export function columnsFor(fields, words, setting) {
  const names = [...new Set(String(words ?? '').split(',').map((s) => s.trim()).filter(Boolean))];
  const wrong = names.find((n) => !fields.some((f) => f.name === n));
  if (wrong) throw new ExprError(`Print can't find a column called "${wrong}" for ${setting}. There ${fields.length === 1 ? 'is' : 'are'}: ${fields.map((f) => f.name).join(', ')}`);
  return names.map((n) => fields.find((f) => f.name === n));
}
