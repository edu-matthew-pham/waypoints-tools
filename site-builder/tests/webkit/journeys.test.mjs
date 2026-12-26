// Fixes from the Safari/WebKit report: Backspace in the outline, touch double-tap, OGG support, and attached file inputs.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { webkit } from 'playwright';
import { setReading } from '../browser/top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
import { fromStarter } from '../../src/core/starters.js';
import { readZip } from '../../../shared/zip.js';
import { siteText } from '../../src/core/site-text.js';
const APP_AI = readFileSync(new URL('../../app-ai.js', import.meta.url), 'utf8');
const PLAYER = readFileSync(new URL('../../../app-builder/app-player.js', import.meta.url), 'utf8');
const URL_ = 'http://127.0.0.1:8132/site-builder/';
const browser = await webkit.launch();
after(() => browser.close());

async function open({ width = 1366, height = 768, hasTouch = false, init } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route(URL_ + 'app-ai.js**', r => r.fulfill({contentType:'application/javascript',body:APP_AI}));
  await ctx.route('http://127.0.0.1:8132/app-builder/app-player.js', r => r.fulfill({contentType:'application/javascript',body:PLAYER}));
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  if (init) await p.addInitScript(init);
  await p.goto(URL_);
  return p;
}

test('Backspace in the outline or read-only Code tab is prevented and never navigates away', async () => {
  const p = await open();
  await p.goto('about:blank');
  await p.goto(URL_);
  await p.click('.tile[data-add=paragraph]');
  await p.keyboard.type('Stay here');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Enter'); // exits inline edit and focuses outline row
  const preventedInOutline = await p.evaluate(() => {
    const ev = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  assert.equal(preventedInOutline, true);
  await p.keyboard.press('Backspace');
  assert.equal(p.url(), URL_);
  assert.equal(await p.frameLocator('.sheet iframe').locator('p').textContent(), 'Stay here');

  // Also in read-only Code tab
  await p.click('#panel-code');
  await p.focus('#code');
  const preventedInCode = await p.evaluate(() => {
    const ev = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  assert.equal(preventedInCode, true);
  await p.keyboard.press('Backspace');
  assert.equal(p.url(), URL_);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

// A finger doesn't wait for the page to finish with the first tap, so neither does this: on a slow machine, waiting put
// the second tap past the 400 ms a double-tap has.
async function doubleTap(p, box) {
  const x = box.x + box.width / 2, y = box.y + box.height / 2, first = p.touchscreen.tap(x, y);
  await new Promise((r) => setTimeout(r, 80));
  await Promise.all([first, p.touchscreen.tap(x, y)]);
}

test('double-tapping on a touch screen edits words on the page and renames a page tab', async () => {
  const p = await open({ width: 1180, height: 820, hasTouch: true });
  await p.locator('[data-do=example]').tap();
  const h1 = await p.frameLocator('.sheet iframe').locator('h1').boundingBox();
  await doubleTap(p, h1);
  await p.waitForSelector('textarea.editor');
  await p.locator('textarea.editor').fill('Tapped on iPad');
  await p.keyboard.press('Escape');
  assert.equal(await p.frameLocator('.sheet iframe').locator('h1').textContent(), 'Tapped on iPad');

  const tab = await p.locator('.pages [data-page]').first().boundingBox();
  await doubleTap(p, tab);
  await p.waitForSelector('.pages input.tab-name');
  await p.locator('.pages input.tab-name').fill('Start');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('.pages [data-page]').first().textContent(), 'Start');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Choose sound does not offer OGG when the browser cannot play it', async () => {
  const p = await open({
    init: () => {
      const orig = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (type) {
        return /ogg/i.test(type) ? '' : orig.call(this, type);
      };
    },
  });
  await p.click('[data-do=write]');
  await p.click('[data-do=choose-sound]');
  const [chooser1] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]);
  const accept = await p.$eval('input[data-file-picker]', (el) => el.accept);
  assert.doesNotMatch(accept, /ogg/i);
  await chooser1.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
  await p.waitForFunction(() => /Choose a sound file: MP3, M4A or WAV\./.test(document.querySelector('.choose[open] .problem').textContent));

  const [chooser2] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]);
  await chooser2.setFiles({ name: 'clip.ogg', mimeType: 'audio/ogg', buffer: Buffer.from('OggS') });
  await p.waitForFunction(() => /can’t play OGG files/.test(document.querySelector('.choose[open] .problem').textContent));
  assert.deepEqual(p.errors, []);
  await p.context().close();
});


test('top bar controls fit at report sizes including large reading', async () => {
  for (const [width,height,hasTouch] of [[1366,768,false],[1180,820,true],[1280,600,false]]) {
    const p = await open({width,height,hasTouch});
    try {
      await setReading(p,'large');
      await p.click('[data-do=example]');
      const layout = await p.locator('.top').evaluate(e => {
        const centres = [...e.children].filter(c=>c.getBoundingClientRect().width && getComputedStyle(c).position !== 'absolute').map(c=>{const r=c.getBoundingClientRect();return r.y+r.height/2});
        return {height:e.offsetHeight, spread: Math.max(...centres)-Math.min(...centres), overflow:e.scrollWidth-e.clientWidth};
      });
      console.log(width,height,layout);
      assert.ok(layout.spread < (width < 1270 ? 60 : 15) && layout.overflow <= 1, JSON.stringify(layout));
      for (const sel of ['[data-do=file]','[data-do=options]','[data-do=share]']) {
        const b=await p.locator(sel).boundingBox(); assert.ok(b.x>=0 && b.x+b.width<=width && b.y+b.height<=layout.height);
      }
    } finally { await p.context().close(); }
  }
});

const frame = p => p.frameLocator('iframe[title="Preview of your page"]');
const color = (f,s) => f.locator(s).first().evaluate(e=>getComputedStyle(e).color);
const sizes = [{width:1366,height:768},{width:1180,height:820,hasTouch:true}];
async function act(p, sel, touch) {
  const el=p.locator(sel); await (touch ? el.tap() : el.click());
}

test('The Text tab: a change goes onto the page, Tab indents, and a mistake is listed', async () => {
  for (const size of sizes) {
    const p=await open(size), touch=size.hasTouch, box='#text-panel .text-typing';
    await act(p,'[data-do=example]',touch); await act(p,'#panel-text',touch);
    await p.waitForFunction(b=>document.querySelector(b).value.startsWith('# Site Bush Club'),box);
    await p.fill(box,'# Site Kites\n# Page Home\n- List'); await p.focus(box);
    await p.evaluate(b=>{const e=document.querySelector(b);e.setSelectionRange(e.value.length,e.value.length);},box);
    await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.type('Red one');
    await frame(p).locator('li:text-is("Red one")').waitFor({state:'attached'});
    await p.keyboard.press('Enter'); await p.keyboard.press('Shift+Tab'); await p.keyboard.type('Kite');
    await p.locator('#text-panel .found li').waitFor({state:'attached'});
    assert.deepEqual(p.errors,[]); await p.context().close();
  }
});
test('Create with text / AI, CSS at all scopes, link sharing and Show more', async () => {
  for (const size of sizes) {
    const p=await open(size), touch=size.hasTouch;
    const press=sel=>act(p,sel,touch);
    try {
      await press('[data-do=create]'); await press('.menu [data-do=ai]');
      await p.fill('[name=ai-what]','Honey shop');
      await press('[data-do=ai-copy]');
      await p.waitForFunction(()=>document.querySelector('[data-do=ai-copy]').textContent==='Copied');
      await press('[data-do=ai-next]');
      await p.fill('[name=ai-reply]',siteText(fromStarter('small-business')));
      await press('[data-do=ai-read]');
      await p.locator('.ai-ok').waitFor();
      await press('[data-do=ai-make]');
      assert.equal(await p.inputValue('.site-name'),'Hill Road Honey');
      await press('[data-do=look]');
      await press('.css-fold summary');
      await p.fill('.css-fold [name=custom-css]','h1 { color: purple; }');
      assert.equal(await color(frame(p),'h1'),'rgb(128, 0, 128)');
      await press('[data-settings=page]');
      await press('[data-do=add-page-css]');
      await p.fill('.css-wide textarea','h1 { color: green; }');
      await p.keyboard.press('Escape');
      assert.equal(await color(frame(p),'h1'),'rgb(0, 128, 0)');
      await press('[data-do=fold-all]');
      await p.locator('[role=treeitem][data-tag^=h1]').first().click();
      await press('.css-inline summary');
      await p.fill('[name=inline-css]','color: blue;');
      assert.equal(await color(frame(p),'h1'),'rgb(0, 0, 255)');
      await press('.tile[data-add=details]');
      await press('[data-do=preview]');
      const d=frame(p).locator('details').first();
      const summary=d.locator('summary');
      assert.equal(await d.getAttribute('open'),null);
      await (touch?summary.tap():summary.click());
      assert.notEqual(await d.getAttribute('open'),null);
      await (touch?summary.tap():summary.click());
      assert.equal(await d.getAttribute('open'),null);
      await press('[data-do=preview]');
      await press('[data-do=share]'); await press('.menu [data-do=share-link]');
      const url=await p.inputValue('[data-do=share-url]');
      await press('[data-sb=share-starter] summary');
      const starter=await p.inputValue('[data-do=share-open-url]');
      assert.ok(starter.includes('#open='));
      const before=await p.evaluate(()=>localStorage.getItem('site-builder.project'));
      assert.ok(url.includes('#view='));
      const view=await p.context().newPage();
      await view.goto(url);
      const vf=view.frameLocator('[data-sb=view-frame]');
      assert.equal(await color(vf,'h1'),'rgb(0, 0, 255)');
      const sd=vf.locator('details').first();
      await (touch?sd.locator('summary').tap():sd.locator('summary').click());
      assert.notEqual(await sd.getAttribute('open'),null);
      assert.equal(await view.evaluate(()=>localStorage.getItem('site-builder.project')),before);
      await view.close();
      const copy=await p.context().newPage();
      await copy.goto(starter);
      await copy.waitForFunction(()=>document.querySelector('.site-name')?.value==='Hill Road Honey');
      assert.equal(await color(frame(copy),'h1'),'rgb(0, 0, 255)');
      await copy.close();
      assert.deepEqual(p.errors,[]);
    } finally { await p.context().close(); }
  }
});

const tiny = name => ({
  version:2,name,device:'web',variables:[],screens:[{id:'s1',name:'Home',
    objects:[
      {name:'Label',kind:'text',instanceVars:[],instances:[{id:'o1',x:40,y:40,w:240,h:48,text:name,visible:true,vars:{}}]},
      {name:'TapBtn',kind:'button',instanceVars:[],instances:[{id:'o2',x:40,y:110,w:160,h:48,text:'Tap me',visible:true,vars:{}}]}
    ],events:[{id:'e1',conds:[{type:'onClicked',target:'TapBtn'}],actions:[{type:'setText',target:'Label',value:'"Tapped"'}],children:[]}]}]
});
test('upload, run, Escape, and Replace an embedded App Builder app', async () => {
  for (const size of sizes) {
    const p=await open(size), touch=size.hasTouch;
    const press=sel=>act(p,sel,touch);
    try {
      await press('.tile[data-add=app]');
      async function upload(sel,name) {
        const [chooser]=await Promise.all([p.waitForEvent('filechooser'),press(sel)]);
        await chooser.setFiles({name:name+'.app.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tiny(name)))});
      }
      await upload('[data-do=upload-app]','First');
      await p.locator('[data-do=replace-app]').waitFor();
      async function run(name) {
        await press('[data-do=preview]');
        const f=p.frameLocator('iframe.live-app-frame');
        const b=f.locator('[data-ab="widget:TapBtn"]'), label=f.locator('[data-ab="widget:Label"]');
        await b.waitFor(); assert.equal(await label.textContent(),name);
        await (touch?b.tap():b.click()); await f.getByText('Tapped',{exact:true}).waitFor(); assert.equal(await label.textContent(),'Tapped');
        const player=p.locator('iframe.live-app-frame');
        assert.equal(await player.getAttribute('sandbox'),'allow-scripts');
        // A message from the parent or an unrelated frame must not exit Preview.
        await p.evaluate(() => new Promise(resolve => {
          const other=document.createElement('iframe');
          other.hidden=true; other.sandbox='allow-scripts';
          other.srcdoc='<script>parent.postMessage("site-builder:preview-escape","*")</script>';
          const heard=e=>{
            if(e.source!==other.contentWindow) return;
            window.removeEventListener('message',heard); other.remove(); resolve();
          };
          window.addEventListener('message',heard);
          window.postMessage('site-builder:preview-escape','*');
          document.body.append(other);
        }));
        assert.equal(await player.count(),1);
        await p.keyboard.press('Escape');
        await player.waitFor({state:'detached'});
        assert.equal(await p.locator('[data-do=preview]').evaluate(e=>document.activeElement===e),true);
      }
      await run('First');
      await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
      await upload('[data-do=replace-app]','Second');
      await p.waitForFunction(()=>document.querySelector('.app-tile')?.textContent.includes('Second'));
      await run('Second');
      await press('[data-do=share]');
      const [dl]=await Promise.all([p.waitForEvent('download'),press('.menu [data-do=export]')]);
      const files=await readZip(new Uint8Array(readFileSync(await dl.path())));
      assert.ok(files.has('apps/app-player.js'));
      const exported=new TextDecoder().decode(files.get('apps/first/index.html'));
      assert.match(exported,/Second/);
      assert.doesNotMatch(exported,/site-builder:preview-escape/);
      assert.deepEqual(p.errors,[]);
    } finally {await p.context().close();}
  }
});

test('combined AI reply with CSS, unsafe review and runnable app on touch', async () => {
  const p=await open(sizes[1]), press=sel=>act(p,sel,true);
  const reply = name => readFileSync(new URL('../../../tests/evals/site-css-ai/'+name+'-reply.txt',import.meta.url),'utf8');
  try {
    await press('[data-do=create]'); await press('.menu [data-do=ai]');
    await press('[data-do=ai-next]');
    await p.fill('[name=ai-reply]',reply('css').replace('color: purple;', 'background: url(https://example.test/pixel.png);'));
    await press('[data-do=ai-read]');
    assert.equal(await p.isDisabled('[data-do=ai-make]'),true);
    assert.equal(await p.locator('.ai-pages iframe').count(),0);
    await p.fill('[name=ai-reply]',reply('combined'));
    await press('[data-do=ai-read]');
    await p.locator('.ai-part[data-part=app] .ai-ok').waitFor();
    assert.equal(await p.isDisabled('[data-do=ai-make]'),false);
    assert.match(await p.locator('.ai-css-review').textContent(),/2 site rules/);
    const f=p.frameLocator('iframe.ai-app-frame');
    await f.locator('[data-ab="widget:AddBtn"]').tap();
    await f.getByText('Books read: 1',{exact:true}).waitFor();
    await press('[data-do=ai-make]');
    await p.locator('.window.ai').waitFor({state:'hidden'});
    await press('[data-do=preview]');
    const live=p.frameLocator('iframe.live-app-frame');
    await live.locator('[data-ab="widget:AddBtn"]').tap();
    await live.getByText('Books read: 1',{exact:true}).waitFor();
    assert.deepEqual(p.errors,[]);
  } finally { await p.context().close(); }
});
