// node make.mjs <the form's public link>  -> out/index.html and out/join-us.html, which git ignores as they hold the form's address
import { mkdirSync, writeFileSync } from 'node:fs';
import { makeSite } from './site.js';
import { readQuestions, sendAddress } from './questions.js';

const link = process.argv[2] || '', action = sendAddress(link), r = await fetch(link);
if (!r.ok) throw new Error('Google answered ' + r.status);
const questions = readQuestions(await r.text()), out = new URL('out/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, html] of Object.entries(makeSite(action, questions))) writeFileSync(new URL(name, out), html);
for (const q of questions) console.log(`${q.label}: ${q.kind}${q.required ? ', required' : ''}${q.rule ? ', checked by Google' : ''}${q.options.length ? ' (' + q.options.join(', ') + ')' : ''}`);
