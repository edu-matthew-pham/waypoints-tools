// A test, not a feature: can an agreed plan become starter screens App Builder opens, with no AI?
//   node starter.mjs      writes starter.md from the plan in page.html, reads it back and compares the two
import { readFileSync, writeFileSync } from 'node:fs';
import { factsOf } from './facts.mjs';
const src = readFileSync(new URL('page.html', import.meta.url), 'utf8');
const js = src.slice(src.lastIndexOf('<script>') + 8, src.indexOf("if(typeof document!=='undefined')")).replace('/*FACTS*/', '0');
const { AGREED, readPlan, linksOf, compare } = new Function(js.trim().replace(/^\{/, '') + ';return { AGREED, readPlan, linksOf, compare }')();
const p = readPlan(AGREED), name = (s) => s.replace(/[^\w ]/g, '').split(' ').map((w) => w[0].toUpperCase() + w.slice(1)).join(''), out = ['# App Set lists', '', '- event text: 3', '- size: phone'];
for (const [t, cols] of Object.entries(p.saved)) { out.push(`- table ${t}: ${cols.join(', ')} (remembered)`); if (p.rows[t].length) out.push('', ...[cols, cols.map(() => '---'), ...p.rows[t]].map((r) => `  | ${r.join(' | ')} |`), ''); }
for (const s of p.screens) {
  const events = []; let y = 24; out.push('', `# Screen ${s.name}`, '');
  const put = (line, h) => { out.push(`${line}; x: 24; y: ${y}; width: 342; height: ${h}`); y += h + 10; };
  for (const i of s.items) {
    const n = name(i.name);
    if (i.kind === 'list') { const cols = p.saved[i.name] || []; put(`- ${n}Cards: cards; shows: ${i.name}; titleField: "${cols[0]}"; bodyField: "${cols[1] || cols[0]}"`, 200); s.cards = `${n}Cards`; }
    else if (i.kind === 'box') put(`- ${n}Input: text input; label: "${i.name}"`, 66);
    else if (i.kind === 'choice') put(`- ${n}Picker: dropdown; options: "One, Two"; value: "One"`, 42);
    else if (i.kind === 'button') put(`- ${n}Button: button "${i.name}"`, 46);
    else if (i.kind === 'words') put(`- ${n}Text: text "${i.name}"`, 28);
    if (i.go) events.push(i.kind === 'tap' ? `## ${s.cards}.item clicked` : `## ${n}Button clicked`, `- Go to ${i.go}`);
  }
  out.push('', ...events);
}
writeFileSync(new URL('starter.md', import.meta.url), out.join('\n') + '\n');
const f = factsOf(out.join('\n'));
console.log('errors', f.errors || 'none', '| links in plan', linksOf(p).length, 'in app', f.links?.length);
console.log(f.errors ? '' : compare(p, f).filter((x) => !x[0]).map((x) => x[1]));
console.log(f.problems);
