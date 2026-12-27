import test from 'node:test';
import assert from 'node:assert/strict';
import { newNode, newProject, packed, readProject, duplicate, remove, find } from '../src/core/tree.js';
import { newPageEvent, readPageEvents, resolvePageEvents } from '../src/core/behaviour.js';
import { copyPage, addPage } from '../src/core/pages.js';
import { encodeSite, decodeSite, stripShareIds, canShareByLink } from '../src/core/share-link.js';
import { saveText, readSaved } from '../src/core/file.js';
import { siteFiles } from '../src/core/generate.js';
import { buildSave, readSiteFile } from '../src/site-file.js';
import { siteText } from '../src/core/site-text.js';

function clubs() {
  const project = newProject(), page = project.pages[0];
  page.name = 'Clubs';
  const menu = newNode('actionButton'), section = newNode('section'), highlight = newNode('actionButton'), cards = newNode('cards');
  Object.assign(menu.props, { text: 'Menu', anchor: 'menu' });
  Object.assign(section.props, { anchor: 'club-links' });
  section.children[0].props.text = 'Club links';
  section.children.push(newNode('link'), newNode('link'));
  Object.assign(highlight.props, { text: 'Highlight beginner clubs', anchor: 'highlight-clubs' });
  for (const [i, card] of cards.children.entries()) {
    card.children[1].props.text = ['Chess','Sketching','Jazz band'][i];
    if (i !== 2) card.props.classes = ['beginner'];
  }
  page.children = [menu, section, highlight, cards];
  page.events = [
    newPageEvent(menu.id, [{ type: 'disclosure', target: section.id, startOpen: false, name: 'Club links' }], 'Menu'),
    newPageEvent(highlight.id, [{ type: 'changeClass', target: { kind: 'class', value: 'beginner' }, operation: 'toggle', stateClass: 'highlight' }]),
  ];
  project.customCss = '.beginner.highlight { outline: 3px solid #087568; }';
  return { project, page, menu, section, cards, highlight };
}
const check = (project, page = project.pages[0]) => resolvePageEvents(project, page);
const clean = (project, page) => { const rows = check(project,page); assert.deepEqual(rows.map(r => r.errors), [[],[]]); return rows; };

test('Behaviour resolves by stable keys, and author classes count every matching part once', () => {
  const { project, page, menu, section, cards } = clubs();
  const [a,b] = clean(project);
  assert.equal(a.buttonId, 'menu');
  assert.equal(a.actions[0].htmlId, 'club-links');
  assert.equal(b.actions[0].keys.length, 2);
  menu.props.text = 'Navigation'; section.props.anchor = 'new-links';
  cards.children[2].props.classes = ['beginner'];
  assert.equal(clean(project)[0].actions[0].htmlId,'new-links');
  assert.equal(clean(project)[1].actions[0].keys.length,3);
  duplicate(page,cards.children[0].id);
  assert.equal(clean(project)[1].actions[0].keys.length,4);
  duplicate(page,menu.id);
  assert.equal(page.events.length,2);
  assert.equal(clean(project)[0].buttonId,'menu');
});

test('events round-trip through editable JSON and compact links; old pages have no rows', async () => {
  const { project, page } = clubs();
  const extra = addPage(project,'About'); extra.children.push(newNode('heading'));
  const old = newProject(); old.version = 14;
  assert.equal(readProject(old).pages[0].events,undefined);
  const json = readSaved(new TextEncoder().encode(saveText(project)));
  assert.deepEqual(json.pages[0].events,page.events); clean(json);
  const stripped = stripShareIds(project);
  assert.equal(stripped.pages[0].children[0].id,page.children[0].id);
  assert.equal(stripped.pages[1].children[0].id,undefined);
  const shared = await decodeSite(await encodeSite(project));
  assert.deepEqual(shared.pages[0].events,page.events); clean(shared);
  assert.match(siteText(project),/\n## \S+ clicked\n- /);
  project.apps.push({slug:'app'}); assert.equal(canShareByLink(project),false);
});

test('duplicating pages deep copies rows and remaps local references', () => {
  const { project, page } = clubs();
  const copy = copyPage(project,page.id);
  assert.notEqual(copy.events[0].id,page.events[0].id);
  assert.notEqual(copy.events[0].conds[0].target,page.events[0].conds[0].target);
  assert.equal(find(copy,copy.events[0].actions[0].target).node.props.anchor,'club-links');
  clean(project,copy);
  copy.events[1].actions[0].stateClass = 'changed';
  assert.equal(page.events[1].actions[0].stateClass,'highlight');
});

test('deleted targets survive save but are never rebound by label or anchor, and distribution is blocked', async () => {
  const { project, page, section } = clubs();
  remove(page,section.id);
  const other = newNode('section'); other.props.anchor = 'club-links'; page.children.push(other);
  assert.equal(check(project)[0].errors.length,1);
  assert.deepEqual(check(project)[1].errors,[]);
  const reopened = readProject(packed(project));
  assert.equal(reopened.pages[0].events[0].actions[0].target,section.id);
  await assert.rejects(encodeSite(reopened),/Pick a Container, Text section or Hero/);
  assert.throws(() => siteFiles(reopened),/Pick a Container, Text section or Hero/);
});

test('raw markup ambiguity, mixed state, and conflicting buttons are caught', () => {
  const { project, page, cards, menu } = clubs();
  const raw = newNode('html'); raw.props.html = '<div id="club-links" class="beginner">Other</div>'; page.children.push(raw);
  assert.ok(check(project).every(r => r.errors.length));
  page.children.pop(); cards.children[0].props.classes.push('highlight');
  assert.ok(check(project)[1].errors.some(e=>e.includes('same state')));
  page.events.push(newPageEvent(menu.id,[{ type:'changeClass', target:{kind:'class',value:'beginner'},operation:'add',stateClass:'highlight'}]));
  assert.ok(check(project).every(r=>r.errors.length));
});

test('unsupported events and duplicate stable keys are rejected before execution', () => {
  const { project, page } = clubs();
  const broken = structuredClone(page.events);
  broken[0].actions.push({ type:'script', code:'anything' });
  assert.throws(()=>readPageEvents(broken),/malformed/);
  const bad = packed(project);
  bad.pages[0].children[1].id = bad.pages[0].children[0].id;
  assert.throws(()=>readProject(bad),/duplicate part key/);
});

test('editable ZIP keeps Behaviour alongside an app file', async () => {
  const { project, page } = clubs();
  const appBytes = new TextEncoder().encode(JSON.stringify({name:'Counter',screens:[]}));
  project.apps = [{slug:'counter',name:'Counter',device:'phone',data:'media:abcdef12',size:appBytes.length}];
  const app = newNode('app'); app.props.app = 'counter'; page.children.push(app);
  const zip = await buildSave(project,{getBytes:async()=>({bytes:appBytes,type:'application/json'})});
  const opened = await readSiteFile(zip.data,{hasStore:async()=>true,putMedia:async ref=>ref});
  assert.equal(zip.zip,true); assert.equal(opened.missing,0);
  assert.deepEqual(opened.project.pages[0].events,page.events); clean(opened.project);
  assert.equal(canShareByLink(opened.project),false);
});

test('only event pages link local deferred JS; node output stays readable and preview is script-free', () => {
  const { project, page } = clubs();
  const about = addPage(project,'About');
  const files = siteFiles(project);
  assert.match(files.find(f=>f.name==='index.html').text, /<script src="js\/index.js" defer><\/script>/);
  assert.doesNotMatch(files.find(f=>f.name===about.file).text, /<script/);
  const script = files.find(f=>f.name==='js/index.js').text;
  assert.match(script,/function bindPageEvents\(doc, rows/);
  assert.match(script,/bindPageEvents\(document, events\);/);
  assert.doesNotMatch(script,/\beval\s*\(/);
  // The generated file must be valid classic JavaScript.
  assert.doesNotThrow(()=>new Function(script));
});
