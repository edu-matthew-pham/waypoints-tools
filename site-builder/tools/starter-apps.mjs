// The App Builder templates that Site Builder's own templates have inside them, as src/core/starter-apps.js. `npm run build` writes it,
// so a template changed in App Builder reaches the site too. App Builder's tests fail if it's out of date (tests/templates.test.js).
import { buildTemplate } from '../../app-builder/src/templates.js';

export const APPS_IN_SITES = ['linear-explorer', 'field-guide', 'flashcards'];
// Reading a template gives everything a new random id. Numbered ones instead, so building twice writes the same file
function numbered(app) {
  const ids = new Map(); let n = 0;
  JSON.stringify(app, (key, value) => { if (key === 'id' && !ids.has(value)) ids.set(value, value[0] + ++n); return value; });
  return JSON.parse(JSON.stringify(app), (key, value) => (typeof value === 'string' && ids.has(value) ? ids.get(value) : value));
}
export const starterApps = () => `// Written by tools/build.mjs from app-builder/src/templates/. Don't edit it here: change the template, then run npm run build.
export const STARTER_APPS = ${JSON.stringify(Object.fromEntries(APPS_IN_SITES.map((id) => [id, numbered(buildTemplate(id, { inSite: true }))])), null, 1)};
`;
