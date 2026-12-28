// app.md → app.json, the app this page plays. node experiments/form-messages/make-app.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { readEventText } from '../../src/core/event-text-read.js';
const at = (f) => new URL(f, import.meta.url), { project, errors, notes } = readEventText(readFileSync(at('app.md'), 'utf8'));
for (const n of [...errors, ...notes]) console.log(`${n.line}: ${n.message}`);
if (errors.length) process.exit(1);
writeFileSync(at('app.json'), JSON.stringify(project) + '\n');
