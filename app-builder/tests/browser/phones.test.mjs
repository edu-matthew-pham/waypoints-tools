// "Rearrange on phones": off, an app is only smaller on a phone; on, its things go one under another, and turning the
// phone keeps what was typed.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject, launch, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { TEMPLATES, buildTemplate } from '../../src/templates.js';

after(close);
const PLAYER = readFileSync(ROOT + 'app-player.js', 'utf8');
const { project: APP, errors } = readEventText(`# App Bookings
- event text: 3
- rearrange on phones: on
- table visits: who
  | who |
  | --- |
  | Ana |
  | Ben |

# Screen Home
- Title: text "Bookings"; x: 24; y: 16; width: 400; height: 40
- People: table; x: 24; y: 70; width: 340; height: 480; source: visits
- Name: text input; x: 420; y: 70; width: 340; height: 42
- Add: button "Add"; x: 420; y: 130; width: 160; height: 46
- More: button "More"; x: 600; y: 130; width: 160; height: 46
- Notes: list; x: 420; y: 200; width: 340; height: 340; source: visits
- Form: container; x: 420; y: 200; width: 340; height: 300; visible: no
- Extra: text input; in: Form; width: 300; height: 42

## More clicked
- Show Form
`);

async function framed(project, view = { width: 390, height: 700 }) {
  const ctx = await (await launch()).newContext({ viewport: view });
  const p = await ctx.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route('http://phone.test/**', (r) => (r.request().url().endsWith('app-player.js') ? r.fulfill({ contentType: 'application/javascript', body: PLAYER })
    : r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body{margin:0;height:100%}.app-player{width:100%;height:100%}</style><body><script type="application/json" data-app-player>${JSON.stringify(project).replace(/</g, '\\u003c')}</script><script src="app-player.js"></script>` })));
  await p.goto('http://phone.test/');
  await p.waitForSelector('.stage .w');
  return p;
}
const at = (p, name) => p.locator(`[data-ab="widget:${name}"]`).boundingBox();
const narrow = (p) => p.locator('.stage.narrow').count();

test('without the setting a phone shows the whole screen, smaller, as before', async () => {
  assert.deepEqual(errors, []);
  const off = structuredClone(APP); delete off.phones;
  const p = await framed(off);
  assert.equal(await narrow(p), 0);
  assert.match(await p.locator('.stage').evaluate((e) => e.style.transform), /^scale\(0\.4/);
  await p.context().close();
});

test('with it, things go one under another at full size, and an event’s form is brought into sight', async () => {
  const p = await framed(APP);
  assert.equal(await narrow(p), 1);
  const [title, table, name, add, more] = await Promise.all(['Title', 'People', 'Name', 'Add', 'More'].map((n) => at(p, n)));
  assert.ok(title.y < table.y && table.y + table.height <= name.y && name.y + name.height <= add.y);
  assert.equal(add.y, more.y, 'the two buttons stay side by side');
  assert.ok(add.height >= 44 && name.width > 300);
  for (const b of [title, table, name, add, more]) assert.ok(b.x >= 0 && b.x + b.width <= 390);
  await p.click('[data-ab="widget:More"]');
  await p.waitForTimeout(900);
  const form = await at(p, 'Form');
  assert.ok(form.y >= 0 && form.y + 40 < 700, `the form is in sight (${form.y})`);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('turning the phone, or its keyboard opening, keeps what was typed', async () => {
  const p = await framed(APP);
  await p.fill('[data-ab="widget:Name"] input', 'Olive');
  await p.setViewportSize({ width: 390, height: 300 }); // a keyboard
  await p.waitForTimeout(150);
  assert.equal(await narrow(p), 1);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(150);
  assert.equal(await narrow(p), 0);
  const [table, name] = [await at(p, 'People'), await at(p, 'Name')];
  assert.ok(name.x > table.x + table.width, 'side by side again, as designed');
  assert.equal(await p.inputValue('[data-ab="widget:Name"] input'), 'Olive');
  await p.setViewportSize({ width: 390, height: 700 });
  await p.waitForTimeout(150);
  assert.equal(await narrow(p), 1);
  assert.equal(await p.inputValue('[data-ab="widget:Name"] input'), 'Olive');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the tick in Properties, and the Phone button in Run', async () => {
  const p = await page();
  await openApp(p);
  const off = structuredClone(APP); delete off.phones;
  await loadProject(p, off);
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.locator("[data-ab='run-phone']").isVisible(), false);
  await p.click("[data-ab='tab:design']");
  await p.check("[data-ab='prop:phones']");
  await p.click("[data-ab='tab:run']");
  assert.equal(await narrow(p), 0, 'a laptop sees it as designed');
  await p.click("[data-ab='run-phone']");
  await p.waitForSelector('.view-run .stage.narrow');
  await p.click("[data-ab='run-phone']");
  await p.waitForFunction(() => !document.querySelector('.stage.narrow'));
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('every template can be rearranged: nothing off the side, nothing over anything else', async () => {
  for (const t of TEMPLATES.filter((x) => !x.pageUrl && !x.modelUrl)) {
    const project = buildTemplate(t.id);
    if (project.device === 'phone') continue;
    project.phones = true;
    const p = await framed(project);
    const wrong = !(await narrow(p)) ? [] : await p.evaluate(() => {
      const all = [...document.querySelectorAll('.stage > .w:not(.hidden, .noplayer, .nobox)')].map((e) => ({ n: e.dataset.ab, shape: e.matches('.w-shape'), r: e.getBoundingClientRect() })).filter((x) => x.r.width && x.r.height);
      const out = all.filter((x) => x.r.left < 0 || x.r.right > innerWidth).map((x) => `${x.n} is off the side`);
      for (const a of all) for (const b of all) if (a !== b && !a.shape && !b.shape && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push(`${a.n} is over ${b.n}`);
      return out;
    });
    assert.deepEqual(wrong, [], t.id);
    assert.deepEqual(p.errors, [], t.id);
    await p.context().close();
  }
});
