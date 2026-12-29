// Putting a new version of an app where the old one was, everywhere it's used, in one step to undo.
import { componentsUsing, pagesUsingApp } from '../core/generate.js';
import { appBySlug, replaceApp } from '../core/apps.js';
import { keep } from '../media.js';
import { commit, page, state } from '../state.js';

// app: from readAppUploadBytes. from: where it came from, when it wasn't a file. -> what was said, or null if the app has gone
export async function putAppInPlace(slug, { name, device, dataUrl, size, left, messages, fit, spare }, { from = '', stillHere = () => true } = {}) {
  const kept = await keep(dataUrl);
  const before = appBySlug(state.project, slug);
  if (!before || !stillHere()) return null;
  const oldName = before.name;
  const usedPages = pagesUsingApp(state.project, slug);
  const usedComps = componentsUsing(state.project, { app: slug });
  const who = oldName === name ? name : `${oldName} with ${name}`;
  const whereParts = [];
  if (usedPages.length > 1) whereParts.push(`on ${usedPages.length} pages`);
  else if (usedPages.length === 1) whereParts.push(usedPages[0] === page() ? 'on this page' : `on ${usedPages[0].name}`);
  if (usedComps.length) whereParts.push('in My components');
  const where = whereParts.length ? ' ' + whereParts.join(' and ') : '';
  const message = from ? `${name} is updated${where}, with your changes from ${from}. Undo brings the old one back.`
    : `Replaced ${who}${where}. ${left ? 'What was typed while running it was left out. It’s still in your app’s file. ' : ''}Undo brings the old one back.`;
  commit(() => {
    if (!appBySlug(state.project, slug)) return;
    replaceApp(state.project, slug, { name, device, data: kept.data, size, messages, fit, spare });
  }, { message });
  return message;
}
