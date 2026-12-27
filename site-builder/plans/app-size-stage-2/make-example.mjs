// Stage 1's Learn Twinkle, with a look for each chord added to both of its events.
import { readFileSync, writeFileSync } from 'node:fs';
import { readProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';
import { linkedCss } from '../../src/core/class-style.js';

const site = JSON.parse(readFileSync(new URL('../app-size-stage-1/learn-twinkle.site.json', import.meta.url), 'utf8'));
const glow = { type: 'classStyle', target: { kind: 'class', value: 'chosen' }, property: 'background', choices: [['C', 'gold'], ['F', 'lightgreen'], ['G', 'lightblue']] };
for (const row of site.pages[0].events) row.actions.push(structuredClone(glow));
site.customCss = linkedCss(site.customCss, [glow]);
const checked = readProject(site);
siteFiles(checked); // refuse an example with unresolved events
writeFileSync(new URL('learn-twinkle.site.json', import.meta.url), JSON.stringify(checked, null, 2) + '\n');
