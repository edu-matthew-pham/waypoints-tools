// Private field names are the only keys we ever send. The same order is used for Copy report.
export const fields = Object.freeze({
  tool: 'Tool', version: 'Version', goal: 'What were you trying to do?', result: 'What happened instead?',
  browser: 'Browser', size: 'Window size', lesson: 'Lesson', step: 'Step',
  recent: 'Last few things pressed', error: 'Error code', work: 'Link to your work',
});

// Paste a pre-filled link with each answer set to its key above (tool, version, goal, ...).
// Never read the destination from the page URL, a project, storage or a lesson.
const prefilled = 'PLACEHOLDER_GOOGLE_FORM';
export function readForm(link) {
  let url;
  try { url = new URL(link); } catch { return null; }
  if (url.origin !== 'https://docs.google.com' || !/^\/forms\/d\/e\/[\w-]+\/viewform$/.test(url.pathname)) return null;
  const entries = {};
  for (const [id, value] of url.searchParams) {
    if (/^entry\.\d+$/.test(id) && Object.hasOwn(fields, value)) entries[value] = id;
  }
  if (new Set(Object.values(entries)).size !== Object.keys(fields).length) return null;
  return { base: url.origin + url.pathname, entries };
}
export const form = readForm(prefilled);

export function report(config, values) {
  const url = new URL(config.base);
  url.searchParams.set('usp', 'pp_url');
  const lines = [];
  for (const [key, label] of Object.entries(fields)) {
    if (!values[key]) continue;
    url.searchParams.set(config.entries[key], values[key]);
    lines.push(label + '\n' + values[key]);
  }
  return { text: lines.join('\n\n'), href: url.href.length <= 7000 ? url.href : null };
}

// No event text, element labels, key presses, values or user-defined IDs are stored.
// A matched command only ever contributes the literal on the right.
const commands = new Map(Object.entries({
  undo: 'Undo', redo: 'Redo', save: 'Save', preview: 'Preview / Edit', 'add-page': 'Add page',
  full: 'Full code / Edit', templates: 'Templates', 'share-link': 'Share by link', export: 'Export website',
  'tab:design': 'Design', 'tab:events': 'Events', 'tab:run': 'Run / Stop', 'tab:tests': 'Tests',
  'tab:map': 'Map', 'add-condition': 'Add condition', 'add-action': 'Add action',
}));
export function historyOfPresses() {
  const recent = [];
  return {
    press(id) {
      if (!commands.has(id)) return;
      recent.push(commands.get(id));
      if (recent.length > 6) recent.shift();
    },
    list: () => recent.slice(),
  };
}

export function cloudLink(value) {
  let url;
  try { url = new URL(value); } catch { return false; }
  return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
    (['drive.google.com', '1drv.ms', 'onedrive.live.com'].includes(url.hostname) || url.hostname.endsWith('.sharepoint.com'));
}
