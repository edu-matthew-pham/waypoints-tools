// Stage 4's Learn Twinkle, with full screen on its piano and on its verse, which is a Text section now.
import { readFileSync, writeFileSync } from 'node:fs';
import { readProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';

const site = JSON.parse(readFileSync(new URL('../app-size-stage-4/learn-twinkle.site.json', import.meta.url), 'utf8'));
const all = site.pages[0].children;
all.find((n) => n.type === 'app').props.fill = 'yes';
const at = all.findIndex((n) => n.props.text === 'Sing and play'), end = all.findIndex((n) => n.type === 'footer');
all.splice(at, end - at, { id: 'nverse001', type: 'section', props: { anchor: '', fill: 'yes' }, children: all.slice(at, end) });
const checked = readProject(site);
siteFiles(checked); // refuse an example with unresolved events
writeFileSync(new URL('learn-twinkle.site.json', import.meta.url), JSON.stringify(checked, null, 2) + '\n');
