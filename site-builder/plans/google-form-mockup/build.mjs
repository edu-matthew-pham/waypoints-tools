// The mock-up: the real Site Builder with the Google Form settings put in while it's bundled. Nothing in src/ changes.
//   node plans/google-form-mockup/build.mjs <where to write the page>     (from site-builder/, after npm install)
// If a line it looks for has moved, it stops and says which.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url), src = new URL('../../src/', here), MOCK = JSON.stringify(fileURLToPath(new URL('google-part.js', here))), LINK = JSON.stringify(fileURLToPath(new URL('google-link.js', here)));
const PRETEND = 'This form isn’t connected yet, so nothing was sent.';
const CHANGES = {
  'core/types.js': [["{ name: 'submit', label: 'Button text', kind: 'text' },", "{ name: 'submit', label: 'Button text', kind: 'text' },\n      { name: 'google', label: 'Where answers go', kind: 'google' },"],
    ['In Preview, Send only pretends: a real form needs a server to receive the answers.', 'In Preview, Send only pretends.']],
  'ui/props.js': [["if (f.kind === 'form') {", "if (f.kind === 'google') return googlePart({ id, renderProps });\n    if (f.kind === 'form') {"], ["fields.push({ label: 'New field', kind: 'text' });", "fields.push({ label: 'New field', kind: 'text', ...nextEntry(find(page(), id).node.props) });"], ["import { syncPropTip } from './tips.js';", `import { syncPropTip } from './tips.js';\nimport { googlePart } from ${MOCK};\nimport { nextEntry } from ${LINK};`]],
  'core/generate.js': [
    ['form: (n) => [`<form class="site-form" action="#"${idAttr(n)}>`', `form: (n) => [n.props.google ? \`<form class="site-form" method="post" action="\${sendAddress(n.props.google.form)}"\${idAttr(n)}>\` : \`<form class="site-form" method="dialog" onsubmit="this.lastElementChild.hidden = false"\${idAttr(n)}>\``],
    ["else if (n.type === 'form') {", "else if (n.type === 'form' && n.props.google?.page) put(depth, `<a class=\"button\" href=\"${escapeAttr(n.props.google.page)}\"${idAttr(n)}>Fill in the form</a>`, n.id);\n    else if (n.type === 'form') {"],
    ['usedNames.add(fname);', "usedNames.add(fname);\n        const nameAttr = n.props.google ? (f.entry ? ` name=\"${f.entry}\"` : '') : ` name=\"${escapeAttr(fname)}\"`;\n        if (n.props.google && !f.entry) put(depth + 1, '<!-- No question for this one in the Google Form, so it isn’t sent -->', n.id);"],
    ['`<textarea name="${escapeAttr(fname)}" rows="4"></textarea>`', '`<textarea${nameAttr} rows="4"></textarea>`'],
    ['name="${escapeAttr(fname)}">`, n.id);', '${nameAttr}>`.replace(/  +name/, " name"), n.id);'],
    ["|| 'Send'}</button>`, n.id);", `|| 'Send'}</button>\`, n.id);\n      if (!n.props.google) put(depth + 1, '<p role="status" hidden>${PRETEND}</p>', n.id);`],
    ["import { formatCredit", `import { sendAddress } from ${LINK};\nimport { formatCredit`]],
  'core/tree.js': [["kind: FORM_KINDS.has(x.kind) ? x.kind : 'text' }));", "kind: FORM_KINDS.has(x.kind) ? x.kind : 'text', ...cleanEntry(x) }));\n  const google = cleanGoogle(raw.google); if (google !== undefined) props.google = google;"],
    ['function cleanFormProps(', `import { cleanEntry, cleanGoogle } from ${LINK};\nfunction cleanFormProps(`]],
  'ui/try-form.js': [["h('p', {}, 'Nothing was really sent. A real form needs a server to receive the answers.' + (list.length ? ' This is what it would get:' : '')),",
    "h('p', {}, toGoogle(key) ? 'Preview never sends. On your finished website, this goes to your Google Form, and the visitor then sees Google’s page:' : 'Nothing was really sent, and the finished website only pretends too. To get answers, connect a Google Form in the form’s settings.'),\n    toGoogle(key) ? h('p', { class: 'g-says' }, '“Your response has been recorded.”') : '',"],
    ["h('div', {}, h('dt', {}, name)", "h('div', {}, h('dt', {}, labelFor(key, name))"],
    ['no name="…" in the code, so a server wouldn’t get', '${toGoogle(key) ? "no question in the Google Form" : `no name="…" in the code`}, so ${toGoogle(key) ? "Google" : "a server"} wouldn’t get'],
    ['function answers(form, button) {', "const boxesOf = (key) => groups.find((g) => g.key === key).pairs;\nconst toGoogle = (key) => /docs\\.google\\.com/.test(boxesOf(key)[0][0].form?.action || '');\nconst labelFor = (key, name) => (toGoogle(key) && boxesOf(key).find(([, r]) => r.name === name)?.[1].getAttribute('aria-label')) || name;\nfunction answers(form, button) {"]],
  'view-page.js': [["showNote('Forms don’t send anywhere in a shared preview.');", "showNote(/docs\\.google\\.com/.test(e.target.closest('form')?.action || '') ? 'Forms don’t send in a shared preview. On the finished website, this one goes to a Google Form.' : 'Forms don’t send anywhere in a shared preview.');"]],
};
const used = new Set();
const put = { name: 'mock-up', setup(b) { b.onLoad({ filter: /site-builder[\\/]src[\\/].*\.js$/ }, ({ path }) => {
  const name = path.replaceAll('\\', '/').split('/site-builder/src/')[1]; let text = readFileSync(path, 'utf8');
  for (const [from, to] of CHANGES[name] || []) { if (!text.includes(from)) throw new Error(`${name} no longer has: ${from}`); text = text.replaceAll(from, () => to); used.add(name); }
  return { contents: text, loader: 'js' };
}); } };
const out = await build({ entryPoints: [fileURLToPath(new URL('app.js', src))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', plugins: [put] });
for (const name of Object.keys(CHANGES)) if (!used.has(name)) throw new Error('Never reached ' + name);
const js = out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript').replace(/<!--/g, '<\\x21--');
const css = readFileSync(new URL('style.css', src), 'utf8') + readFileSync(new URL('mockup.css', here), 'utf8');
writeFileSync(process.argv[2], `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex">\n<title>Mock-up: a form that sends to a Google Form</title>\n<style>\n${css}</style>\n</head>\n<body>\n<div id="app"></div>\n<script>\n${js}\n</script>\n</body>\n</html>\n`);
