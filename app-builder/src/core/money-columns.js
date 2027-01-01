// Ticking Money for people when it's clear (2.94.0). Only as rows are first listed in a Table, or values with a $ come in:
// an app that's already made is never changed. Unclear names, such as total (it could be hours), are left alone. No DOM.
const MONEY = '(?:costs?|prices?|fees?|wages?|salary|salaries|rent|deposits?|refunds?)';
const NAMED = new RegExp(`(?:^| )(?:${MONEY}(?: (?:each|paid|due|owing|total))?|(?:amount|money|total) (?:paid|due|owing|owed|spent|charged))$`);
// cost, hirePrice, amount_paid: yes. total, amount, priceRating, feeCount: no
export const namedMoney = (name) => NAMED.test(String(name).replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/_+/g, ' ').toLowerCase().trim());

// "$1,450.00" is 1450, and ($20) or -$20 is -20, as spreadsheets write them. Anything else is null
export function moneyValue(text) {
  const m = /^(\()?(-)?\$\s*(-)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\))?$/.exec(String(text ?? '').trim());
  if (!m || !!m[1] !== !!m[6] || [m[1], m[2], m[3]].filter(Boolean).length > 1) return null;
  const n = Number(m[4].replace(/,/g, '') + (m[5] || ''));
  return m[1] || m[2] || m[3] ? -n : n;
}

const seen = new WeakSet(); // columns whose values came with a $, for a Table made later. Not saved
export const startsAsMoney = (field) => field.type === 'number' && (namedMoney(field.name) || seen.has(field));

// A Table that has just been given a table to list
export function startMoney(project, inst) {
  const v = project.variables.find((x) => x.name === inst.source && x.table), names = (v?.table.fields || []).filter(startsAsMoney).map((f) => f.name);
  if (names.length) inst.money = names.join(', '); else delete inst.money;
}

// Values with a $ came into these columns: tick Money on the Tables that list them. -> how many Tables list them
export function tickMoney(project, table, names) {
  const fields = table.table.fields.filter((f) => f.type === 'number' && names.includes(f.name));
  for (const f of fields) seen.add(f);
  let n = 0;
  if (fields.length) for (const s of project.screens) for (const o of s.objects) if (o.kind === 'table') for (const i of o.instances) if (i.source === table.name) {
    i.money = [...new Set([...String(i.money ?? '').split(',').map((x) => x.trim()).filter(Boolean), ...fields.map((f) => f.name)])].join(', '); n++;
  }
  return n;
}
