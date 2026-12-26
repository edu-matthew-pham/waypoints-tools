// Builds the mock-up from the real src/ with these joins put in while it's bundled. Nothing in src/ changes. If a line it looks
// for has moved, it stops and says which.
//   cd site-builder && npm ci && node plans/site-values-mockup/build.mjs [where] [folder for the finished example site]
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bindSiteValues } from './src/bind-values.js';

const here = (p) => new URL(p, import.meta.url), path = (p) => fileURLToPath(here(p)), mine = (f) => JSON.stringify(path('src/' + f));
const first = (what, file) => [null, `import { ${what} } from ${mine(file)};\n`];
const JOINS = {
  'core/tree.js': [first('readShowWhen, readValues', 'values.js'),
    ["  if (classes.length) props.classes = classes;\n", "  if (classes.length) props.classes = classes;\n  const when = readShowWhen(raw?.showWhen); if (when) props.showWhen = when;\n"],
    ["uploads, sounds, components, apps,\n    pages: data.pages.map", "uploads, sounds, components, apps, ...(data.values?.length ? { values: readValues(data.values), valuesKey: text(data.valuesKey, '') || uid() } : {}),\n    pages: data.pages.map"]],
  'core/generate.js': [first('usesValues, valueWords, whenTag', 'values.js'), first('valuesScript', 'export-values.js'),
    ['    if(keepsWords(page,n))', '    text = valueWords(text, project);\n    if(keepsWords(page,n))'],
    ['const open = styledTag(tag, n.props, options);', 'const open = whenTag(styledTag(tag, n.props, options), n, project);'],
    ["  if (page.events?.length && !options.preview)", "  if (!options.preview && usesValues(page, project)) put(1, '<script src=\"js/site-values.js\"></script>');\n  if (page.events?.length && !options.preview)"],
    ["    ...(project.pages.some((p) => usesFullScreen(p, project))", "    ...(project.pages.some((p) => usesValues(p, project)) ? [{ name: 'js/site-values.js', text: valuesScript(project) }] : []),\n    ...(project.pages.some((p) => usesFullScreen(p, project))"]],
  'core/behaviour.js': [first('isSiteAction, readSiteAction, siteActionOK', 'values.js'),
    ["const actionOK = a => messageActionOK(a)", "const actionOK = a => siteActionOK(a) ?? messageActionOK(a)"],
    ["    send: { ...wordsFor('send'", "    siteValue: { label: 'Change a site value', params: [{ name: 'name', type: 'text' }, { name: 'op', type: 'text' }, { name: 'value', type: 'value', optional }], run },\n    resetSite: { label: 'Reset Site', params: [], run },\n    send: { ...wordsFor('send'"],
    ['...row.actions.flatMap(a => isMatch(a)', '...row.actions.flatMap(a => isSiteAction(a)?[]:isMatch(a)'],
    ['    for (const a of next.actions) {\n', '    for (const a of next.actions) {\n      if(isSiteAction(a))continue;\n'],
    ["      if(a.type==='send')return readSend(", "      if(isSiteAction(a))return readSiteAction(project,a,fail);\n      if(a.type==='send')return readSend("]],
  'core/behaviour-script.js': [["actions: r.actions.map(a => a.type==='classStyle'", "actions: r.actions.map(a => a.type==='siteValue' ? {type:a.type,name:a.name,op:a.op,value:a.value} : a.type==='resetSite' ? {type:a.type} : a.type==='classStyle'"]],
  'behaviour-dom.js': [["    if (action.type === 'classStyle') {", "    if (action.type === 'siteValue') {\n      doc.siteValues.change(action.name, action.op, action.value);\n      binding.results.push('Site.' + action.name + ' is now ' + doc.siteValues.now.get(action.name));\n    } else if (action.type === 'resetSite') {\n      doc.siteValues.reset();\n      binding.results.push('Every site value is back to its start');\n    } else if (action.type === 'classStyle') {"],
    ["const bare = a => a.type === 'send'", "const bare = a => a.type === 'siteValue' || a.type === 'resetSite' || a.type === 'send'"]],
  'core/behaviour-draft.js': [first('isSiteAction', 'values.js'),
    ["target = first.type==='send'||", "target = isSiteAction(first)||first.type==='send'||"],
    ["    if(a.type==='classStyle')return checkStyle(a);", "    if(isSiteAction(a))return a;\n    if(a.type==='classStyle')return checkStyle(a);"]],
  'ui/behaviour-messages.js': [first('isSiteAction, siteActionText', 'values.js'), first('siteActionCard, startSiteAction', 'values-ui.js'),
    ["export const actionSays = (a) => (", "export const actionSays = (a) => (isSiteAction(a) ? siteActionText(a) : "],
    ["export const actionFull = (a, row) => (", "export const actionFull = (a, row) => (isSiteAction(a) ? siteActionText(a) : "],
    ["export const startAction = (type) => {\n", "export const startAction = (type) => {\n  if (type === 'siteValue' || type === 'resetSite') return startSiteAction(type);\n"],
    ["export const showAction = (a, row) => {\n", "export const showAction = (a, row) => {\n  if (isSiteAction(a)) return card(siteActionCard(a));\n"]],
  'ui/behaviour.js': [first('isSiteAction', 'values.js'), first('siteActionChoices, siteActionFields', 'values-ui.js'),
    ["...(sendTo(draft).length||a.type==='send'", "...siteActionChoices(),...(sendTo(draft).length||a.type==='send'"],
    ["        a.type==='send'?sendFields(", "        isSiteAction(a)?siteActionFields(a,chooseField,draw,refreshNote):a.type==='send'?sendFields("]],
  'ui/props.js': [first('putValueIn, showWhenField, valuesSection', 'values-ui.js'),
    ["'These change every page.'), cssSettings(),", "'These change every page.'), valuesSection(() => renderProps(true)), cssSettings(),"],
    ["field(f.label, box), note, markdownHelp());", "field(f.label, box), putValueIn(box, () => { set('text')(box.value); check(); }), note, markdownHelp());"],
    ["    componentSection(n),\n    classSettings", "    showWhenField(find(page(), id).node, () => renderProps(true)), componentSection(n),\n    classSettings"]],
  'ui/outline.js': [first('whenBadge', 'values-ui.js'), ["n ? words(n) : h('span', { class: 'snip' }), tag(n))", "n ? words(n) : h('span', { class: 'snip' }), whenBadge(n), tag(n))"]],
  'ui/preview.js': [first('mountValues, runValues', 'values-ui.js'),
    ["look, widths, howTo), scroller);", "look, widths, howTo), mountValues(), scroller);"],
    ["  if (outlinesOn() && !using()) styles[2]", "  styles[2].textContent += ' [data-off] { display: none !important; }';\n  if (outlinesOn() && !using()) styles[2]"],
    ["  if (!using()) {\n    for (const { node } of walk(page())) if (node.type === 'actionButton')", "  runValues(doc, using(), fit);\n  if (!using()) {\n    for (const { node } of walk(page())) if (node.type === 'actionButton')"]],
  'core/site-text.js': [first('whenText, written', 'values.js'),
    ["'headers', 'rows', 'fields', 'html'];", "'headers', 'rows', 'fields', 'html', 'showWhen'];"],
    ["    ...(props.creditBy ?", "    ...(props.showWhen ? [`${under}@show when: ${whenText(props.showWhen)}`] : []),\n    ...(props.creditBy ?"],
    ["  if (typeof project.customCss === 'string') put(cssLines('- css', project.customCss));", "  for (const v of project.values || []) put([`- value ${v.name} = ${written(v.start)}${v.keep ? ' (remembered)' : ''}`]);\n  if (typeof project.customCss === 'string') put(cssLines('- css', project.customCss));"]],
  'core/site-text-read.js': [first('NAME, parseWhen, readPlain, valueNamed', 'values.js'),
    ['@(?:classes|inline-css|made-by|from):|', '@(?:classes|inline-css|made-by|from|show when):|'],
    ["    const typed = htmlHead.exec(full), row =", `    const when = /^( *)@show when:\\s*(.*)$/i.exec(full);
    if (when) {
      const check = parseWhen(when[2]);
      if (!lastOwner?.props || lastOwner.bad || when[1].length !== lastOwner.indent + 2) wrong('Put @show when two spaces inside its part, straight under it.');
      else if (!check) wrong('Write what to check, such as @show when: Site.found >= 6');
      else if (!valueNamed(raw, check.name)) wrong('There’s no site value called ' + check.name + '.' + meant(check.name, (raw.values || []).map((v) => v.name)) + ' Add it under # Site: - value ' + check.name + ' = false');
      else if (typeof check.value !== typeof valueNamed(raw, check.name).start) wrong(check.name + ' starts as ' + JSON.stringify(valueNamed(raw, check.name).start) + ', so it can’t be compared with ' + JSON.stringify(check.value) + '.');
      else lastOwner.props.showWhen = check;
      continue;
    }
    const typed = htmlHead.exec(full), row =`],
    ["    if (place === 'site' && name === 'event text') {", `    const own = place === 'site' && /^value\\s+(\\S+)\\s*=\\s*(.+?)(\\s*\\(remembered\\))?$/i.exec(what);
    if (own) {
      const start = readPlain(own[2]);
      if (!NAME.test(own[1])) { wrong('A value’s name is one word: letters and numbers, starting with a letter.'); return 'bad'; }
      if (start === undefined) { wrong('A value starts as true, false, a number or words in quotes: - value ' + own[1] + ' = "red"'); return 'bad'; }
      if (valueNamed(raw, own[1])) { wrong('There’s already a value called ' + own[1] + '.'); return 'bad'; }
      raw.values = [...(raw.values || []), { name: own[1], start, ...(own[3] ? { keep: true } : {}) }]; raw.valuesKey = base?.valuesKey;
      return true;
    }
    if (place === 'site' && name === 'event text') {`]],
  'core/events-text.js': [first('isSiteAction, siteActionFromText, siteActionText', 'values.js'),
    ["  const action = (a, own) => {\n", "  const action = (a, own) => {\n    if (isSiteAction(a)) return siteActionText(a);\n"],
    ["  function action(text, c) {\n", "  function action(text, c) {\n    const site = siteActionFromText(text); if (site) return site;\n"]],
};
const used = new Set();
const joins = { name: 'joins', setup(b) {
  b.onLoad({ filter: /site-builder[\\/]src[\\/].*\.js$/ }, ({ path: file }) => {
    const key = file.replace(/\\/g, '/').replace(/^.*\/site-builder\/src\//, '');
    if (!JOINS[key]) return undefined;
    let contents = readFileSync(file, 'utf8');
    for (const [from, to] of JOINS[key]) {
      if (from === null) { contents = to + contents; continue; }
      if (contents.split(from).length !== 2) throw new Error(`${key} has moved on: can't find ${from}`);
      contents = contents.replace(from, () => to);
    }
    used.add(key);
    return { contents, loader: 'js' };
  });
} };
// The page events' script is copied out as it's written, so it has to have the joins too
let events = readFileSync(here('../../src/behaviour-dom.js'), 'utf8'); for (const [from, to] of JOINS['behaviour-dom.js']) events = events.replace(from, () => to);
const temp = mkdtempSync(path('.build-'));
try {
  writeFileSync(join(temp, 'events.mjs'), events);
  const { bindPageBehaviour } = await import(pathToFileURL(join(temp, 'events.mjs')).href), { bindFullScreen } = await import('../../src/full-screen.js');
  const define = { __PAGE_BEHAVIOUR_SOURCE__: JSON.stringify(bindPageBehaviour.toString()), __FULL_SCREEN_SOURCE__: JSON.stringify(bindFullScreen.toString()), __SITE_VALUES_SOURCE__: JSON.stringify(bindSiteValues.toString()) };
  const common = { bundle: true, write: false, target: 'es2022', legalComments: 'none', plugins: [joins] };
  const out = await build({ ...common, entryPoints: [path('src/main.js')], minify: true, format: 'iife', inject: [path('src/storage.js')], define: { ...define, localStorage: 'mockStorage', indexedDB: 'mockDb' } });
  const missed = Object.keys(JOINS).filter((k) => !used.has(k)); if (missed.length) throw new Error('Never used: ' + missed.join(', '));
  const js = out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript').replace(/<!--/g, '<\\x21--');
  const css = readFileSync(here('../../src/style.css'), 'utf8') + readFileSync(here('src/mock.css'), 'utf8');
  const file = process.argv[2] || path('index.html');
  writeFileSync(file, `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex">\n<title>Mock-up: site values</title>\n<style>\n${css}</style>\n</head>\n<body>\n<div id="app"></div>\n<script>\n${js}\n</script>\n</body>\n</html>\n`);
  console.log(file);
  // The example site, finished: the same files Export website makes
  if (process.argv[3]) {
    const node = await build({ ...common, stdin: { resolveDir: path('src'), sourcefile: 'node.js', contents: "export { trailSite } from './site.js'; export { siteFiles } from '../../../src/core/generate.js'; export { siteText } from '../../../src/core/site-text.js'; export { readSiteText } from '../../../src/core/site-text-read.js';" }, format: 'esm', define });
    writeFileSync(join(temp, 'site.mjs'), node.outputFiles[0].text);
    const { trailSite, siteFiles, siteText, readSiteText } = await import(pathToFileURL(join(temp, 'site.mjs')).href), site = trailSite();
    const text = siteText(site), again = readSiteText(text, { base: site });
    if (again.errors.length || siteText(again.project) !== text) throw new Error('The text doesn’t come back the same: ' + JSON.stringify(again.errors));
    for (const f of siteFiles(site)) { const to = join(process.argv[3], f.name); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, f.text); }
    console.log(process.argv[3]);
  }
} finally { rmSync(temp, { recursive: true }); }
