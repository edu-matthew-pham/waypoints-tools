// A form's Number and Choices boxes, and a box an app fills in (field.from). The business and the class names are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { newProject, readProject, walk } from '../src/core/tree.js';
import { linesToText, pageHtml, siteCss, siteFiles } from '../src/core/generate.js';
import { behaviourDescription } from '../src/core/behaviour-script.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { matchFields, testAnswers } from '../src/core/google-form.js';
import { attachAppToSite, stripAppNodes } from '../src/core/site-app-ai.js';

const DATA = 'data:application/json;base64,e30=';
const finder = (choices = {}) => ({ slug: 'class-finder', name: 'Class finder', device: 'web', data: DATA, messages: { sends: ['classChosen'], listens: [], choices } });
const TEXT = `# Site Thimblewick Pottery
- style: Clean
- colours: Ocean

# Page Home
- title: Thimblewick Pottery
- App class-finder: Find a class
- Form: Send
  - Short text: Which class?
    @filled in by: class-finder.classChosen
  - Number: How many people?
  - Choices: Have you been before?
    - No, first time
    - Yes`;
const read = (text = TEXT, app = finder()) => { const base = newProject(); base.apps = [app]; return readSiteText(text, { base }); };
const formOf = (project) => [...walk(project.pages[0])].map((f) => f.node).find((n) => n.type === 'form');
const page = (project, options) => linesToText(pageHtml(project.pages[0], project, options).lines);

test('text there and back, a saved file, and valid HTML', () => {
  const r = read(); assert.deepEqual([r.errors, r.notes], [[], []]);
  assert.deepEqual(formOf(r.project).props.fields, [
    { label: 'Which class?', kind: 'text', from: { app: 'class-finder', message: 'classChosen' } }, { label: 'How many people?', kind: 'number' },
    { label: 'Have you been before?', kind: 'choice', options: ['No, first time', 'Yes'] }]);
  const text = siteText(r.project); assert.ok(text.includes(TEXT.slice(TEXT.indexOf('- Form')))); assert.equal(siteText(readSiteText(text, { base: r.project }).project), text);
  assert.deepEqual(formOf(readProject(JSON.parse(JSON.stringify(r.project)))).props, formOf(r.project).props);
  const html = page(r.project); assert.match(html, /<input type="text" name="which-class" data-filled-by="class-finder\.classChosen">/); assert.match(html, /<input type="number" step="any" name="how-many-people">/);
  assert.match(html, /<select name="have-you-been-before">\s*<option value="">Choose one<\/option>\s*<option>No, first time<\/option>\s*<option>Yes<\/option>\s*<\/select>/);
  assert.match(linesToText(siteCss(r.project)), /\.site-form select/);
  const form = html.match(/<form[\s\S]*<\/form>/)[0], { results } = new HtmlValidate({ extends: ['html-validate:standard'] }).validateStringSync(form); assert.deepEqual((results[0]?.messages || []).map((m) => m.ruleId), []);
});

test('the page gets a script only when an app here fills in a box', () => {
  const { project } = read(), names = () => siteFiles(project).map((f) => f.name);
  assert.match(page(project), /<iframe id="app-class-finder"/); assert.match(page(project), /<script src="js\/index\.js" defer>/); assert.ok(names().includes('js/index.js'));
  assert.deepEqual(behaviourDescription(project, project.pages[0]), [{ id: 'fill-1', app: 'app-class-finder', message: 'classChosen', choices: [], actions: [{ type: 'fill', from: 'class-finder.classChosen', appName: 'Find a class', count: 1 }] }]);
  const form = formOf(project), kept = form.props.fields[0].from; delete form.props.fields[0].from;
  assert.doesNotMatch(page(project), /<script|iframe id=/); assert.ok(!names().includes('js/index.js'));
  form.props.fields[0].from = kept; form.props.google = { page: 'https://forms.gle/abc' }; assert.doesNotMatch(page(project), /<script/); // no boxes on the page
  delete form.props.google; project.pages[0].children = project.pages[0].children.filter((n) => n.type !== 'app'); assert.doesNotMatch(page(project), /<script/);
});

test('what goes wrong is said on its line', () => {
  const errors = (from, to, app) => read(TEXT.replace(from, to), app).errors.map((e) => [e.line, e.message]);
  const one = (list, line, says) => { assert.equal(list.length, 1, JSON.stringify(list)); assert.equal(list[0][0], line); assert.match(list[0][1], says); };
  one(errors('class-finder.classChosen', 'clas-finder.classChosen'), 10, /no app called clas-finder on this page/);
  one(errors('class-finder.classChosen', 'class-finder.classPicked'), 10, /doesn’t send classPicked/);
  one(errors('class-finder.classChosen', 'the app'), 10, /such as @filled in by: class-finder\.classChosen/);
  one(errors('    @filled', '  @filled'), 10, /two spaces inside a form’s box/);
  one(errors('    - No, first time\n    - Yes', ''), 12, /Choices needs what people can pick/);
  one(errors('    - Yes', '    - no, FIRST time'), 14, /here twice/);
  one(errors('  - Number: How many people?', '  - Number: How many people?\n    - 4'), 12, /Nothing goes inside a form’s box/);
  const odd = read(TEXT.replace('    @filled in by: class-finder.classChosen\n', '').replace('been before?', 'been before?\n    @filled in by: class-finder.classChosen'), finder({ classChosen: ['Yes', 'Maybe'] }));
  assert.deepEqual(odd.errors, []); assert.match(odd.notes[0].message, /“Maybe”, which isn’t one of/);
});

test('a site and its app from one reply: the box follows the app’s real name, and a wrong message is an error', () => {
  const r = readSiteText(TEXT, { allowApp: true }); assert.deepEqual(r.errors, []);
  const app = (sends) => ({ name: 'Find a class', webPage: { sends } }), join = (sends) => attachAppToSite(r.project, r.appRefs, app(sends), r.eventText);
  const good = join(['classChosen']); assert.deepEqual(good.errors, []); assert.deepEqual(formOf(good.project).props.fields[0].from, { app: 'find-a-class', message: 'classChosen' });
  assert.match(join(['other']).errors[0].message, /doesn’t send classChosen/);
  assert.equal(formOf(stripAppNodes(good.project)).props.fields[0].from, undefined);
});

test('a file can’t bring in anything but words and names', () => {
  const { project } = read(), raw = JSON.parse(JSON.stringify(project)), [a, , c] = formOf(raw).props.fields;
  a.from = { app: 'x" onfocus="y', message: 'z' }; c.options = [' Yes ', 'Yes', '', null, '<b>No</b>'];
  const props = formOf(readProject(raw)).props; assert.equal(props.fields[0].from, undefined); assert.deepEqual(props.fields[2].options, ['Yes', '<b>No</b>']);
});

test('Google: a number and a choice find their question, and test answers fit', () => {
  const fields = [{ label: 'People', kind: 'number', entry: 'entry.1' }, { label: 'Been before', kind: 'choice', options: ['No', 'Yes'], entry: 'entry.2' }];
  assert.deepEqual(matchFields(fields, [{ entry: 'entry.2', asks: 'Yes' }, { entry: 'entry.1', asks: '3' }]), ['entry.1', 'entry.2']);
  assert.deepEqual(testAnswers(fields), [['entry.1', '1'], ['entry.2', 'No']]);
});
