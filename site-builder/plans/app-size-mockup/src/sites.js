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
  // The same page and piano, sending each other messages. The chord letters over the words are Action buttons now
  const talking = copy(fitted);
  talking.webPage = { sends: 'chordChosen', listens: 'showChord', choices: { chordChosen: ['C', 'F', 'G'], showChord: ['C', 'F', 'G'] } };
  const events = talking.screens[0].events;
  events[0].actions.push({ type: 'sendToEmbed', target: 'WebPage', message: 'chordChosen', value: 'ChordButtons.text' });
  events.push({ id: 'efrompage', else: false, conds: [{ type: 'onEmbedSends', target: 'WebPage', message: 'showChord' }], actions: [{ type: 'callFunction', fn: 'ChooseChord', args: { name: 'WebPage.showChord' } }], children: [] });
  const talk = (joined) => {
    const s = site((all, app) => {
      plain(all, app); app.props.fill = 'yes';
      const cards = all.find((n) => n.type === 'cards').children;
      ['c', 'f', 'g'].forEach((c, i) => cards[i].props.classes.push(`chord-${c}-use`));
      all.splice(all.findIndex((n) => n.type === 'actionButton'), 1);
      const words = all.find((n) => n.type === 'paragraph' && n.props.text.startsWith('Change chords')); words.props.text = 'Press a letter to see and hear its chord on the piano. Start slowly.';
      for (const row of all.filter((n) => n.type === 'row')) for (const col of row.children) { const p = col.children[0]; col.children[0] = { id: p.id, type: 'actionButton', props: { text: p.props.text.replace(/\*/g, ''), anchor: '', classes: ['verse-chord'] } }; }
      if (joined) verse(all).props.fill = 'yes';
    }, talking);
    const app = s.pages[0].children.find((n) => n.type === 'app').id, mark = { type: 'match', stateClass: 'chosen', choices: ['C', 'F', 'G'].map((c) => [c, { kind: 'class', value: `chord-${c.toLowerCase()}-use` }]) };
    const glow = { type: 'classStyle', target: { kind: 'class', value: 'chosen' }, property: 'background', choices: [['C', 'gold'], ['F', 'lightgreen'], ['G', 'lightblue']] };
    s.pages[0].events = [
      { id: 'eappsends', else: false, conds: [{ type: 'appSends', target: app, message: 'chordChosen', name: 'Piano chord finder' }], actions: [glow, mark], children: [] },
      { id: 'eletters1', else: false, conds: [{ type: 'pressedAny', target: 'verse-chord' }], actions: [{ type: 'send', target: app, message: 'showChord', name: 'Piano chord finder' }, copy(glow), copy(mark)], children: [] },
    ];
    s.customCss = s.customCss.replace(/\.highlight-g[^\n]*/, `.verse-chord { min-width: 2.75rem; padding: .35rem .7rem; border: 0; font: inherit; font-weight: 700; cursor: pointer; }
.chosen { background: var(--chosen-background, gold); outline: 2px solid #b17a11; border-radius: 6px; }
.song-word { padding: .2rem .35rem; }
@media (min-height: 500px) { .app-part:not(.fills-screen) { position: sticky; top: 0; z-index: 1; padding-bottom: .5rem; background: var(--background); } }`);
    return s;
  };
  const sites = {
    talk: talk(true),
    connect: talk(false),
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
    pages[name] = { files, app: appFrameHtml({ name: 'Piano chord finder' }, JSON.stringify(name === 'before' || name === 'unfit' ? piano : ['talk', 'connect'].includes(name) ? talking : fitted), { playerSrc: 'PLAYER' }) };
  }
  return { sites, pages, apps: { talking, piano: fitted, quiz: { ...quiz.project, fit: 16 } } };
}
