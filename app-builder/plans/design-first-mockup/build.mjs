// Puts what App Builder reads from the two example apps into page.html, as index.html
import { readFileSync, writeFileSync } from 'node:fs';
import { factsOf } from './facts.mjs';
const at = (f) => new URL(f, import.meta.url), facts = (f) => { const { problems, ...rest } = factsOf(readFileSync(at(f), 'utf8')); return rest; };
writeFileSync(at('index.html'), readFileSync(at('page.html'), 'utf8').replace('/*MAP*/', () => 'data:image/jpeg;base64,' + readFileSync(at('starter-map.jpg')).toString('base64')).replace('/*FACTS*/', () => JSON.stringify({ first: facts('first-reply.md'), second: facts('second-reply.md') })));
