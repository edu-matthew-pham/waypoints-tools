// Makes src/core/ready-made-files.js from components/<release>/ (catalog.json and the components' own pages, copied from
// waypoints-components and pinned in shared-components.json). A component is taken from the release its version names,
// so an older version an app was made with stays beside a newer one. A big page (the HAX activities and the 3D viewer) isn't
// put in the module, which every app would then carry: it has `file` instead, fetched when an app uses it (ready-made.js).
import { readFileSync, readdirSync } from 'node:fs';
const BIG = 50_000; // letters
const folder = new URL('../components/', import.meta.url);

export function readyMadeModule() {
  const out = {};
  for (const release of readdirSync(folder).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const { components } = JSON.parse(readFileSync(new URL(`${release}/catalog.json`, folder), 'utf8'));
    for (const { id, interface: face } of components) {
      if (face?.version !== release) continue;
      const file = `${release}/${face.file.split('/').pop()}`, html = readFileSync(new URL(file, folder), 'utf8').replace(/\r\n/g, '\n');
      (out[id] ||= {})[release] = { title: face.label, description: face.hint, face, ...(html.length > BIG ? { file: 'components/' + file } : { html }) };
    }
  }
  return `// Made by tools/build.mjs from components/. Don't edit it here.\n// id -> version -> { title, description, face (its settings, values and actions), html, or file for a big one }\n// An exported app (player-shell.html) is kept small: it carries only the components it uses (standalone-export.js).
export const READY_MADE_FILES = typeof __AB_OWN_PARTS__ !== 'undefined' && __AB_OWN_PARTS__ ? globalThis.__AB_READY_MADE__ || {} : ${JSON.stringify(out, null, 1)};\n`;
}
