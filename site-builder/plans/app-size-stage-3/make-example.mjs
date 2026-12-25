// Stage 2's Learn Twinkle, with its piano fitted to what's in it.
import { readFileSync, writeFileSync } from 'node:fs';
import { readProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';
import { messageFacts, sizeFacts } from '../../src/core/apps.js';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const piano = read('../app-size-stage-1/piano.app.json'), site = read('../app-size-stage-2/learn-twinkle.site.json');
piano.fit = 16;
const { spare, fit, ...entry } = site.apps[0];
site.apps[0] = { ...entry, data: 'data:application/json;base64,' + Buffer.from(JSON.stringify(piano)).toString('base64'), ...messageFacts(piano), ...sizeFacts(piano) };
// The song's page had a height typed on its app, to make up for the empty space. A typed style wins over the fitted shape
for (const node of site.pages[0].children) if (node.type === 'app') delete node.props.inlineCss;
const checked = readProject(site);
siteFiles(checked); // refuse an example with unresolved events
for (const [name, data] of [['learn-twinkle.site.json', checked], ['piano.app.json', piano]]) writeFileSync(new URL(name, import.meta.url), JSON.stringify(data, null, 2) + '\n');
