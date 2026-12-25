// Stage 3's Learn Twinkle, with its piano Wide and kept in view.
import { readFileSync, writeFileSync } from 'node:fs';
import { readProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';

const site = JSON.parse(readFileSync(new URL('../app-size-stage-3/learn-twinkle.site.json', import.meta.url), 'utf8'));
for (const node of site.pages[0].children) if (node.type === 'app') Object.assign(node.props, { size: 'wide', keep: 'yes' });
const checked = readProject(site);
siteFiles(checked); // refuse an example with unresolved events
writeFileSync(new URL('learn-twinkle.site.json', import.meta.url), JSON.stringify(checked, null, 2) + '\n');
