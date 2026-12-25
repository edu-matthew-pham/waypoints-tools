// Run in Node by build.mjs: the example site in each state, and the finished pages the mock-up shows, all from core/generate.js.
import { readProject } from '../../../src/core/tree.js';
import { siteFiles } from '../../../src/core/generate.js';
import { appFrameHtml } from '../../../src/core/apps.js';
import { sizeFacts } from './markup.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
export function makeSites(saved, piano, quizText, readEventText) {
  const site = (change = () => {}, app = piano) => {
    const s = copy(saved), data = 'data:application/json;base64,' + Buffer.from(JSON.stringify(app)).toString('base64');
    s.apps = [{ slug: 'piano-chord-finder', name: 'Piano chord finder', device: 'wide', data, ...sizeFacts(app) }];
    const all = s.pages[0].children;
    change(all, all.find((n) => n.type === 'app'));
    return s;
  };
  const fitted = { ...copy(piano), fit: 16 };
  const plain = (all, app) => { delete app.props.inlineCss; };
  const verse = (all) => { const at = all.findIndex((n) => n.props.text === 'Sing and play'); const inside = all.splice(at, all.length - at); all.push({ id: 'nverse001', type: 'section', props: { anchor: '' }, children: inside.filter((n) => ['heading', 'paragraph', 'actionButton', 'row'].includes(n.type)) }, ...inside.filter((n) => !['heading', 'paragraph', 'actionButton', 'row'].includes(n.type))); return all.find((n) => n.id === 'nverse001'); };
  const sites = {
    before: site(),
    unfit: site(plain),
    fitted: site(plain, fitted),
    wide: site((all, app) => { plain(all, app); app.props.size = 'wide'; }, fitted),
    whole: site((all, app) => { plain(all, app); app.props.size = 'whole'; }, fitted),
    section: site((all, app) => { plain(all, app); app.props.fill = 'yes'; verse(all); }, fitted),
    full: site((all, app) => { plain(all, app); app.props.fill = 'yes'; verse(all).props.fill = 'yes'; }, fitted),
  };
  const quiz = readEventText(quizText);
  if (quiz.errors.length) throw new Error(JSON.stringify(quiz.errors));
  const pages = {};
  for (const [name, s] of Object.entries(sites)) {
    const project = readProject(copy(s)), files = Object.fromEntries(siteFiles(project).map((f) => [f.name, f.text]));
    pages[name] = { files, app: appFrameHtml({ name: 'Piano chord finder' }, JSON.stringify(name === 'before' || name === 'unfit' ? piano : fitted), { playerSrc: 'PLAYER' }) };
  }
  return { sites, pages, apps: { piano: fitted, quiz: { ...quiz.project, fit: 16 } } };
}
