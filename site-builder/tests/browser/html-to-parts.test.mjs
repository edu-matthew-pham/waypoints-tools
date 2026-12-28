// Turning typed HTML into built parts (src/core/html-to-parts.js), in real Chromium DOMParser.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { exampleProject, add, newProject } from '../../src/core/tree.js';
import { linesToText, pageHtml, siteCss } from '../../src/core/generate.js';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const page = await browser.newPage();
const out = await build({
  entryPoints: [fileURLToPath(new URL('../../src/core/html-to-parts.js', import.meta.url))],
  bundle: true, format: 'iife', globalName: 'H', write: false,
});
await page.addScriptTag({ content: out.outputFiles[0].text });

const convert = (html, project = {}) => page.evaluate(
  ([h, p]) => H.htmlToParts(h, p, (t) => new DOMParser().parseFromString(t, 'text/html')),
  [html, project],
);

// Compare two HTML body fragments by DOM structure, attributes (ignoring class order) and collapsed text
const sameDom = (a, b) => page.evaluate(([x, y]) => {
  const parse = (s) => new DOMParser().parseFromString(`<!DOCTYPE html><body>${s}</body>`, 'text/html').body;
  const norm = (el) => {
    const out = [];
    for (const c of el.childNodes) {
      if (c.nodeType === 8) continue;
      if (c.nodeType === 3) {
        const t = c.nodeValue.replace(/\s+/g, ' ').trim();
        if (t) out.push({ t });
      } else if (c.nodeType === 1) {
        const attrs = {};
        for (const a of [...c.attributes].sort((p, q) => p.name.localeCompare(q.name))) {
          attrs[a.name] = a.name === 'class' ? a.value.trim().split(/\s+/).sort().join(' ') : a.value.replace(/\s+/g, ' ').trim();
        }
        out.push({ tag: c.localName, attrs, kids: norm(c) });
      }
    }
    return out;
  };
  return JSON.stringify(norm(parse(x))) === JSON.stringify(norm(parse(y)));
}, [a, b]);

function bodyOf(children, project = newProject()) {
  const p = { id: 'p', name: 'Built', title: 'Built', file: 'built.html', children };
  const full = linesToText(pageHtml(p, { ...project, pages: [p] }).lines);
  return full.slice(full.indexOf('<body>') + 6, full.indexOf('</body>')).trim();
}

test('Plan page 1: simple typed page converts completely and round-trips DOM', async () => {
  const html = `<h1>My garden</h1>
<p>I grow <strong>herbs</strong> and <a href="about.html">flowers</a>.</p>
<img src="images/river.svg" alt="A river by the trees">
<h2>Jobs this week</h2>
<ul>
  <li>Water the mint</li>
  <li>Check the <em>tomatoes</em></li>
</ul>`;
  const r = await convert(html);
  assert.deepEqual(r.children.map((c) => c.type), ['heading', 'paragraph', 'image', 'heading', 'list']);
  assert.equal(r.children[0].props.level, '1');
  assert.equal(r.children[1].props.text, 'I grow **herbs** and [flowers](about.html).');
  assert.equal(r.children[2].props.picture, 'river');
  assert.equal(r.children[2].props.decorative, '');
  assert.equal(r.children[4].children.map((i) => i.props.text).join('|'), 'Water the mint|Check the *tomatoes*');
  assert.deepEqual(r.kept, []);
  assert.deepEqual(r.needsAlt, []);
  assert.equal(await sameDom(html, bodyOf(r.children)), true);

  // Missing </p> (before another block) and </li> convert; missing alt converts with decorative: '' and needsAlt; alt="" is decorative
  const relaxed = `<p>First line\n<p>Second line\n<ul>\n<li>One\n<li>Two\n</ul>\n<img src="images/forest.svg">\n<img src="images/coast.svg" alt="">`;
  const r2 = await convert(relaxed);
  assert.deepEqual(r2.children.map((c) => c.type), ['paragraph', 'paragraph', 'list', 'image', 'image']);
  assert.equal(r2.children[3].props.alt, '');
  assert.equal(r2.children[3].props.decorative, '');
  assert.equal(r2.needsAlt.length, 1);
  assert.equal(r2.needsAlt[0].id, r2.children[3].id);
  assert.equal(r2.children[4].props.decorative, 'yes');
  assert.deepEqual(r2.kept, []);
});

test('Plan page 2: hero and card row convert cleanly, and typed <nav> stays Custom HTML', async () => {
  const html = `<nav class="navbar">
  <a href="index.html">Home</a>
  <a href="about.html">About</a>
</nav>
<section class="hero-centred hero" id="top">
  <h1>Welcome</h1>
  <p>Short intro.</p>
  <a class="button" href="#cards">See more</a>
</section>
<div class="card-row" id="cards">
  <article class="card">
    <img src="images/forest.svg" alt="Tall trees">
    <h2>Walks</h2>
    <p>Every Thursday.</p>
  </article>
  <article class="card">
    <img src="images/coast.svg" alt="Rocky coast">
    <h2>Beach</h2>
    <p>Every Friday.</p>
  </article>
</div>`;
  const r = await convert(html);
  assert.deepEqual(r.children.map((c) => c.type), ['html', 'hero', 'cards']);
  assert.equal(r.kept.length, 1);
  assert.equal(r.kept[0].tag, 'nav');
  assert.match(r.kept[0].reason, /menu/i);
  assert.equal(r.children[1].props.layout, 'centred');
  assert.equal(r.children[1].props.anchor, 'top');
  assert.deepEqual(r.children[1].children.map((c) => c.type), ['heading', 'paragraph', 'button']);
  assert.equal(r.children[2].props.anchor, 'cards');
  assert.equal(r.children[2].children.length, 2);
  assert.deepEqual(r.children[2].children[0].children.map((c) => c.type), ['image', 'heading', 'paragraph']);

  // Without the <nav>, the hero + card-row round-trips to the exact same DOM
  const withoutNav = html.slice(html.indexOf('<section'));
  assert.equal(await sameDom(withoutNav, bodyOf(r.children.slice(1))), true);
});

test('Plan page 3: student classes convert container and keep odd piece as Custom HTML inside, plus My components', async () => {
  const html = `<section class="hero">
  <h1 class="big-title">Space club</h1>
  <p>We meet on Fridays.</p>
</section>
<div class="callout">
  <h2>Next launch</h2>
  <p>Bring binoculars.</p>
</div>`;
  const r = await convert(html);
  assert.deepEqual(r.children.map((c) => c.type), ['hero', 'container']);
  assert.deepEqual(r.children[0].children.map((c) => c.type), ['html', 'paragraph']);
  assert.equal(r.children[0].children[0].props.html, '<h1 class="big-title">Space club</h1>');
  assert.equal(r.kept.length, 1);
  assert.equal(r.kept[0].id, r.children[0].children[0].id);
  assert.match(r.kept[0].reason, /\.big-title/);
  assert.deepEqual(r.children[1].props.classes, ['callout']); assert.deepEqual(r.children[1].children.map((c) => c.type), ['heading', 'paragraph']);

  // A saved My component class on a supported container links props.component
  const project = { components: [{ id: 'c1', name: 'Event section', baseType: 'section', className: 'event-section' }] };
  const rComp = await convert('<section class="text-section event-section"><h2>Events</h2></section>', project);
  assert.equal(rComp.children[0].type, 'section');
  assert.equal(rComp.children[0].props.component, 'c1');
  assert.deepEqual(rComp.kept, []);
});

test('Plan page 4: mistake stays raw in Custom HTML with mistake message, while clean sections convert', async () => {
  // In real HTML5, an unclosed <h2> swallows <p> and <section> until another heading, so everything it swallowed stays raw Custom HTML
  const swallowed = `<h2>About us
<p>We build small sites.</p>
<section class="hero">
  <h1>Hello</h1>
  <p>Welcome
</section>`;
  const rSwallowed = await convert(swallowed);
  assert.deepEqual(rSwallowed.children.map((c) => c.type), ['html']);
  assert.equal(rSwallowed.children[0].props.html, swallowed);
  assert.equal(rSwallowed.kept[0].mistake, true);
  assert.ok(rSwallowed.kept[0].reason.length > 5, 'mistake reason should explain what went wrong');

  // When a clean hero is separate from the unclosed <h2>, the hero converts (including optional </p>) and only the mistake stays Custom HTML
  const mixed = `<section class="hero">
  <h1>Hello</h1>
  <p>Welcome
</section>
<h2>About us
<p>We build small sites.</p>`;
  const r = await convert(mixed);
  assert.deepEqual(r.children.map((c) => c.type), ['hero', 'html']);
  assert.deepEqual(r.children[0].children.map((c) => c.type), ['heading', 'paragraph']);
  assert.equal(r.children[0].children[1].props.text, 'Welcome');
  assert.equal(r.children[1].props.html, '<h2>About us\n<p>We build small sites.</p>');
  assert.equal(r.kept.length, 1);
  assert.equal(r.kept[0].mistake, true);
  assert.ok(r.kept[0].reason.length > 5);

  // Unfinished tag (traced: false) keeps the whole page as one Custom HTML block
  const broken = await convert('<h1 class="open>Hello</h1>');
  assert.equal(broken.children.length, 1);
  assert.equal(broken.children[0].type, 'html');
  assert.equal(broken.kept[0].mistake, true);

  // Pasted whole HTML page with <!DOCTYPE> and <meta content="..."> never crashes and stays Custom HTML with a mistake note
  const wholePage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Test</title>
</head>
<body>
  <h1>Hello</h1>
</body>
</html>`;
  const rWhole = await convert(wholePage);
  assert.equal(rWhole.parts, 0);
  assert.equal(rWhole.children.length, 1);
  assert.equal(rWhole.children[0].type, 'html');
  assert.equal(rWhole.kept[0].mistake, true);
  assert.ok(rWhole.kept[0].reason.length > 5);
});

test('Plan page 5: HTML copied from another website groups into one Custom HTML block', async () => {
  const html = `<header class="site-header">
  <nav aria-label="Main"><ul><li><a href="/">Home</a></li></ul></nav>
</header>
<main class="container" style="max-width: 900px">
  <h1 data-testid="hero-title">News</h1>
  <p>Read the <a href="https://example.com" target="_blank" rel="noopener">article</a>.</p>
  <button type="button" onclick="alert(1)">Subscribe</button>
  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>
</main>`;
  const r = await convert(html);
  assert.equal(r.parts, 0);
  assert.equal(r.children.length, 1);
  assert.equal(r.children[0].type, 'html');
  assert.equal(r.kept.length, 1);
  assert.match(r.children[0].props.html, /site-header/);
  assert.match(r.children[0].props.html, /<svg/);
});

test('containers that cannot hold Custom HTML keep the whole container as typed', async () => {
  const cardRowBad = `<div class="card-row">
  <article class="card"><h2>OK</h2></article>
  <div class="ad">Promo</div>
</div>`;
  const r1 = await convert(cardRowBad);
  assert.deepEqual(r1.children.map((c) => c.type), ['html']);
  assert.equal(r1.parts, 0);

  const galleryBad = `<div class="gallery">
  <img src="images/river.svg" alt="River">
  <img src="https://example.com/photo.jpg" alt="External">
</div>`;
  const r2 = await convert(galleryBad);
  assert.deepEqual(r2.children.map((c) => c.type), ['html']);
  assert.equal(r2.parts, 0);

  const listBad = `<ul>
  <li>One</li>
  <li>Two <span>extra</span></li>
</ul>`;
  const r3 = await convert(listBad);
  assert.deepEqual(r3.children.map((c) => c.type), ['html']);
  assert.equal(r3.parts, 0);
});

test('every built Site Builder part (except Navbar) round-trips through pageHtml and htmlToParts', async () => {
  const project = exampleProject();
  const p = project.pages[0];
  add(p, null, 'section');
  add(p, null, 'gallery');
  add(p, null, 'table');
  const boxes = add(p, null, 'form').props.fields; boxes.push({ label: 'People', kind: 'number' }, { label: 'Been before?', kind: 'choice', options: ['No', 'Yes & no'], from: { app: 'class-finder', message: 'before' } });
  add(p, null, 'row', 'pictureText');
  add(p, null, 'link');
  add(p, null, 'html');
  const html = bodyOf(p.children, project);
  const r = await convert(html, project);
  assert.deepEqual(r.children.map((c) => c.type), p.children.map((c) => c.type));
  assert.deepEqual(r.children.find((c) => c.type === 'form').props.fields, boxes);
  assert.equal(r.kept.length, 1, 'only the existing custom-html block stays in kept');
  assert.equal(await sameDom(html, bodyOf(r.children, project)), true);
});

test('visual check: .custom-html wrapper inside Hero, Row and Card keeps layout and styling intact', async () => {
  const project = newProject();
  const p = project.pages[0];
  const hero = add(p, null, 'hero');
  hero.children = [
    { id: 'c1', type: 'html', props: { html: '<h1 class="big-title">Space club</h1>' } },
    { id: 'c2', type: 'paragraph', props: { text: 'We meet on Fridays.' } },
  ];
  const row = add(p, null, 'row', 'columns2');
  row.children[0].children.push({ id: 'c3', type: 'html', props: { html: '<p class="note">Left</p>' } });
  row.children[1].children.push({ id: 'c4', type: 'paragraph', props: { text: 'Right' } });
  const cards = add(p, null, 'cards');
  cards.children[0].children.push({ id: 'c5', type: 'html', props: { html: '<p class="badge">New</p>' } });

  const css = linesToText(siteCss(project));
  const body = bodyOf(p.children, project);
  const testPage = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await testPage.setContent(`<!DOCTYPE html><html><head><style>${css}</style></head><body>${body}</body></html>`);
  const metrics = await testPage.evaluate(() => {
    const heroH1 = document.querySelector('.hero h1');
    const cols = [...document.querySelectorAll('.row > .column')].map((c) => c.getBoundingClientRect());
    const card = document.querySelector('.card').getBoundingClientRect();
    const badge = document.querySelector('.card .badge').getBoundingClientRect();
    return {
      heroH1Size: parseFloat(getComputedStyle(heroH1).fontSize),
      colsSideBySide: Math.abs(cols[0].top - cols[1].top) < 5 && cols[1].left > cols[0].right,
      badgeInsideCard: badge.left >= card.left && badge.right <= card.right && badge.bottom <= card.bottom,
    };
  });
  await testPage.close();
  assert.ok(metrics.heroH1Size >= 35, `Hero h1 inside .custom-html still gets .hero h1 size, got ${metrics.heroH1Size}`);
  assert.equal(metrics.colsSideBySide, true, 'Row columns stay side by side');
  assert.equal(metrics.badgeInsideCard, true, 'Custom HTML inside Card stays inside the card');
});

test('Real student page: finished Type your first page converts completely to parts', async () => {
  // Done as a student following content/code/site-builder/type-your-first-page/lesson.md
  const studentHtml = `<h1>Basketball</h1>
<p>I play basketball every Saturday morning at the local courts.</p>
<img src="images/court.svg" alt="A basketball court with a hoop">
<ul>
  <li>Games have four quarters</li>
  <li>A shot from outside the arc is worth three points</li>
  <li>Good passing beats dribbling every time</li>
</ul>`;
  const r = await convert(studentHtml);
  assert.deepEqual(r.children.map((c) => c.type), ['heading', 'paragraph', 'image', 'list']);
  assert.equal(r.children[0].props.level, '1');
  assert.equal(r.children[0].props.text, 'Basketball');
  assert.equal(r.children[1].props.text, 'I play basketball every Saturday morning at the local courts.');
  assert.equal(r.children[2].props.picture, 'court');
  assert.equal(r.children[2].props.alt, 'A basketball court with a hoop');
  assert.equal(r.children[3].children.length, 3);
  assert.deepEqual(r.kept, []);
  assert.deepEqual(r.needsAlt, []);
  assert.equal(await sameDom(studentHtml, bodyOf(r.children)), true);

  // Every picture offered in the lesson converts cleanly
  for (const name of ['plant', 'river', 'forest', 'city', 'desk', 'tools', 'court', 'bowl', 'book', 'planet']) {
    const picRes = await convert(`<img src="images/${name}.svg" alt="A ${name}">`);
    assert.equal(picRes.children[0]?.type, 'image', `${name}.svg should convert to an Image part`);
    assert.equal(picRes.children[0]?.props.picture, name);
    assert.deepEqual(picRes.kept, []);
  }
});

test('In-between spectrum: mixed clean parts, inline styles, <code>, <h4>, target=_blank, external img, missing alt, and mid-page mistakes', async () => {
  // 1. Mix of convertible parts and small unsupported tweaks on one page
  const mixed = `<h1>Club news</h1>
<p style="color: red">Big announcement!</p>
<p>Normal text with <strong>bold</strong> and <a href="about.html">a link</a>.</p>
<p>Type <code>npm test</code> to run.</p>
<h4>Smaller heading</h4>
<a href="https://example.com" target="_blank">Opens new tab</a>
<img src="https://example.com/cat.jpg" alt="External cat">
<img src="images/river.svg">`;
  const r1 = await convert(mixed);
  // h1 (part), p[style] (html), p (part), p>code + h4 + a[target] + external img (grouped into 1 html block), river img (part, needsAlt)
  assert.deepEqual(r1.children.map((c) => c.type), ['heading', 'html', 'paragraph', 'html', 'image']);
  assert.equal(r1.kept.length, 2);
  assert.match(r1.kept[0].reason, /inline style/);
  assert.match(r1.kept[1].reason, /<code>/);
  assert.equal(r1.needsAlt.length, 1);
  assert.equal(r1.needsAlt[0].picture, 'river');

  // 2. Mistake partway down the page: clean parts above still convert; unclosed <ul> stays raw Custom HTML
  const halfBroken = `<h1>My pets</h1>
<p>I have two dogs.</p>
<ul>
  <li>Rex</li>
  <li>Max
<p>They love the park.</p>`;
  const r2 = await convert(halfBroken);
  assert.deepEqual(r2.children.map((c) => c.type), ['heading', 'paragraph', 'html']);
  assert.equal(r2.kept.length, 1);
  assert.equal(r2.kept[0].mistake, true);
  assert.match(r2.children[2].props.html, /^<ul>/);

  // 3. Card row where one card has an extra <small> badge inside: card-row + cards convert, only <small> stays Custom HTML
  const mixedCards = `<div class="card-row">
  <article class="card">
    <h2>Walks</h2>
    <p>Thursdays</p>
  </article>
  <article class="card">
    <small>New</small>
    <h2>Kayaking</h2>
    <p>Fridays</p>
  </article>
</div>`;
  const r3 = await convert(mixedCards);
  assert.deepEqual(r3.children.map((c) => c.type), ['cards']);
  assert.deepEqual(r3.children[0].children[0].children.map((c) => c.type), ['heading', 'paragraph']);
  assert.deepEqual(r3.children[0].children[1].children.map((c) => c.type), ['html', 'heading', 'paragraph']);
  assert.equal(r3.children[0].children[1].children[0].props.html, '<small>New</small>');
  assert.equal(r3.kept.length, 1);

  // 4. Two-column Row where one column has a <details> accordion and the other has normal parts
  const mixedRow = `<div class="row">
  <div class="column">
    <h2>FAQ</h2>
    <details><summary>When?</summary><p>3pm</p></details>
  </div>
  <div class="column">
    <img src="images/hills.svg" alt="Green hills">
  </div>
</div>`;
  const r4 = await convert(mixedRow);
  assert.deepEqual(r4.children.map((c) => c.type), ['row']);
  assert.deepEqual(r4.children[0].children.map((c) => c.type), ['column', 'column']);
  assert.deepEqual(r4.children[0].children[0].children.map((c) => c.type), ['heading', 'details']);
  assert.deepEqual(r4.children[0].children[1].children.map((c) => c.type), ['image']);
  assert.equal(r4.kept.length, 0);
});

test('Show more converts only supported complete disclosures', async () => {
  const raw='<details open><summary>Need a hint?</summary><p>Try again.</p><ul><li>One</li></ul><a href="index.html">Home</a></details>';
  const ok=await convert(raw);
  assert.equal(ok.kept.length,0); assert.equal(ok.children[0].type,'details');
  assert.deepEqual(ok.children[0].props,{label:'Need a hint?',open:'yes'});
  assert.deepEqual(ok.children[0].children.map(n=>n.type),['paragraph','list','link']);
  const styled=await convert(raw.replace('<details open>', '<details open class="hint-box">'));
  assert.deepEqual(styled.children[0].props.classes,['hint-box']);
  for(const unsupported of [
    '<details name="faq"><summary>Hint</summary><p>One</p></details>',
    '<details><summary><b>Hint</b></summary><p>One</p></details>',
    '<details><summary>Hint</summary><p>One</p><details><summary>Two</summary><p>Two</p></details></details>',
    '<details><summary> </summary><p>One</p></details>',
  ]) {
    const r=await convert(unsupported);
    assert.equal(r.children.length,1); assert.equal(r.children[0].type,'html');
    assert.equal(r.parts,0); assert.ok(r.kept[0].reason);
  }
});

test('Show mores that share a name and a class become Only one open, and any other name stays as HTML', async () => {
  const ask = (n, attrs) => `<details ${attrs}><summary>Question ${n}</summary><p>Answer</p></details>`;
  const html = ask(1, 'class="faq" name="faq"') + '\n' + ask(2, 'class="big faq" name="faq"');
  const r = await convert(html);
  assert.equal(r.kept.length, 0);
  assert.deepEqual(r.behaviours, [{ id: 'onlyOneOpen', class: 'faq' }]);
  const p = newProject(); p.pages[0].children = r.children; p.pages[0].behaviours = r.behaviours;
  const made = linesToText(pageHtml(p.pages[0], p).lines);
  assert.ok(await sameDom(made.slice(made.indexOf('<body>') + 6, made.indexOf('</body>')), html));
  for (const [one, two] of [['name="faq"', 'name="faq"'], ['class="faq" name="faq"', 'class="faq"'], ['class="faq" name="faq"', 'name="faq"'], ['class="a b" name="a"', 'class="b" name="b"']]) {
    const kept = await convert(ask(1, one) + '\n' + ask(2, two));
    assert.ok(kept.kept.length > 0, one + ' and ' + two); assert.ok(!kept.behaviours, one + ' and ' + two);
  }
});

test('a fitted app’s iframe becomes an App part, with or without its shape’s class', async () => {
  const project = { apps: [{ slug: 'strip', name: 'Strip', device: 'wide', data: 'media:1', fit: [1200, 166] }] };
  const html = bodyOf([{ id: 'a', type: 'app', props: { app: 'strip', title: 'Strip' } }], { ...newProject(), ...project });
  assert.match(html, /class="app-frame app-frame-wide app-fit-strip"/);
  for (const typed of [html, html.replace(' app-fit-strip', '')]) {
    const r = await convert(typed, project);
    assert.deepEqual(r.children.map((c) => [c.type, c.props.app]), [['app', 'strip']], typed);
  }
  // the fit has since been turned off: the old class doesn't stop it
  const off = await convert(html, { apps: [{ ...project.apps[0], fit: undefined }] });
  assert.deepEqual(off.children.map((c) => c.type), ['app']);
});

test('an app’s box is read back as one App part, with its size; a changed box stays as typed', async () => {
  const apps = [{ slug: 'strip', name: 'Strip', device: 'wide', data: 'd' }];
  for (const [size, keep] of [['wide', ''], ['whole', ''], ['', 'yes'], ['wide', 'yes']]) {
    const project = { ...newProject(), apps };
    const node = { id: 'a', type: 'app', props: { app: 'strip', title: 'Strip', ...(size ? { size } : {}), ...(keep ? { keep } : {}) } };
    const r = await convert(bodyOf([node], project), project);
    assert.deepEqual(r.children.map((c) => [c.type, c.props.size || '', c.props.keep || '']), [['app', size, keep]]);
    assert.deepEqual(r.kept, []);
  }
  const frame = (src) => `<iframe class="app-frame app-frame-wide" src="${src}" title="Strip"></iframe>`;
  for (const html of [
    `<div class="app-part app-part-wide featured">${frame('apps/strip/index.html#grow')}</div>`,
    `<div class="app-part app-part-wide">${frame('apps/strip/index.html#grow')}<p>Hello</p></div>`,
    `<div class="app-part">${frame('apps/strip/index.html')}</div>`,
    frame('apps/strip/index.html#grow'),
  ]) assert.equal((await convert(html, { ...newProject(), apps })).children.some((c) => c.type === 'app'), false, html);
});

test('a full screen button is read back as the tick, on an app and on a Text section', async () => {
  const apps = [{ slug: 'strip', name: 'Strip', device: 'wide', data: 'd' }], project = { ...newProject(), apps };
  const app = (props) => ({ id: 'a', type: 'app', props: { app: 'strip', title: 'Strip', fill: 'yes', ...props } });
  const section = { id: 's', type: 'section', props: { anchor: 'verse', fill: 'yes' }, children: [{ id: 'h', type: 'heading', props: { text: 'Verse', level: '2', anchor: '' } }, { id: 'p', type: 'paragraph', props: { text: 'One' } }, app({})] };
  const r = await convert(bodyOf([app({ size: 'wide' }), section], project), project);
  assert.deepEqual(r.kept, []);
  assert.deepEqual(r.children.map((c) => [c.type, c.props.fill]), [['app', 'yes'], ['section', 'yes']]);
  assert.deepEqual(r.children[1].children.map((c) => [c.type, c.props.fill]), [['heading', undefined], ['paragraph', undefined], ['app', 'yes']]);
  // A changed button, or none, stays as typed
  for (const html of ['<section class="text-section can-fill"><h2>Verse</h2></section>', '<section class="text-section can-fill"><button class="full-screen-button" type="button" hidden>Go big</button><h2>Verse</h2></section>']) {
    assert.deepEqual((await convert(html, project)).children.map((c) => c.type), ['html'], html);
  }
});

test('a typed div becomes a Container, with its id and classes, and makes the same page again', async () => {
  const img = '<img src="images/river.svg" alt="A river">', project = { components: [{ id: 'c1', name: 'Photo', baseType: 'container', className: 'photo' }, { id: 'c2', name: 'Tip', baseType: 'section', className: 'tip' }] };
  for (const [html, props] of [
    [`<div>${img}<p>Hi</p></div>`, { anchor: '' }],
    [`<div id="meeting-place" class="big wide-one"><p>Hi</p></div>`, { anchor: 'meeting-place', classes: ['big', 'wide-one'] }],
    [`<div class="photo big"><p>Hi</p></div>`, { anchor: '', component: 'c1', classes: ['big'] }],
    ['<div><div class="a"><p>Hi</p></div><div class="row"><div class="column"><p>One</p></div><div class="column"><p>Two</p></div></div></div>', { anchor: '' }],
  ]) {
    const r = await convert(html, project);
    assert.deepEqual(r.children.map((c) => [c.type, c.props]), [['container', props]], html); assert.deepEqual(r.kept, []);
    assert.equal(await sameDom(html, bodyOf(r.children, { ...newProject(), ...project })), true, html);
  }
});

test('a div that can’t be a Container stays as it was typed', async () => {
  const project = { components: [{ id: 'c2', name: 'Tip', baseType: 'section', className: 'tip' }] };
  for (const html of ['<div>Hello</div>', '<div></div>', '<div class="line"></div>', '<div class="tip"><p>Hi</p></div>', '<div class="custom-html big"><p>Hi</p></div>', '<div title="x"><p>Hi</p></div>', '<div id="MeetHere"><p>Hi</p></div>', '<div class="card-row big"><p>Hi</p></div>',
    '<div class="photos"><p>Hi</p><span>there</span></div>']) { // its CSS may count on the span being straight inside it
    const r = await convert(html, project);
    assert.deepEqual(r.children.map((c) => c.type), ['html'], html); assert.equal(r.children[0].props.html, html); assert.equal(r.parts, 0, html); assert.equal(r.kept.length, 1, html);
  }
  assert.match((await convert('<div class="photos"><p>Hi</p><span>there</span></div>')).kept[0].reason, /something straight inside it/);
  // One with no class of its own keeps the odd piece inside it
  const r = await convert('<div id="a"><p>Hi</p><span>there</span></div>');
  assert.deepEqual(r.children[0].children.map((c) => c.type), ['paragraph', 'html']);
});

test('a Container doesn’t let a row into a typed card', async () => {
  const r = await convert('<div class="card-row"><article class="card"><div><p>Hi</p><div class="row"><p>One</p></div></div></article></div>');
  assert.deepEqual(r.children[0].children[0].children.map((c) => c.type), ['container']);
  assert.deepEqual(r.children[0].children[0].children[0].children.map((c) => c.type), ['paragraph', 'html']);
});
