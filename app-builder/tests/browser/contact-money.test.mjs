// Pressing a button that starts an email, a call or a text message: the link the browser gets, and the app stays put (2.56.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);

test('each button opens the person’s own app, says so, and leaves this one open', async () => {
  const r = readEventText(['# App T', '- event text: 3', '# Screen Home', '- Email: button "Email"; x: 20; y: 20', '- Call: button "Call"; x: 20; y: 80', '- Message: button "Text"; x: 20; y: 140', '- Wrong: button "Wrong"; x: 20; y: 200', '- Out: text ""; x: 20; y: 260; width: 400',
    '## Screen starts', '- Out.text = "{asMoney(739.2)} due {asDate("2027-01-05")}"',
    '## Email clicked', '- Open email to "sam@example.com": subject = "Quote & price", message = "Hi,\\nIt is ready."', '## Call clicked', '- Open call to "0400 000 000"',
    '## Message clicked', '- Open text to "0400 000 000": message = "On my way"', '## Wrong clicked', '- Open email to "sam"'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p); await loadProject(p, checkProject(r.project));
  await p.evaluate((firefox) => {
    window.__links = [];
    // the link is never added to the page, so listen on the link itself
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { window.__links.push([this.href, this.target]); if (!firefox) click.call(this); }; // Firefox asks which app to use, and waits
    window.__app.setTab('run');
  }, process.env.BROWSER === 'firefox');
  const at = (n) => p.locator(`.stage:not(.design) [data-ab="widget:${n}"]`);
  await at('Out').getByText('$739.20 due 5 January 2027', { exact: true }).waitFor({ timeout: 5000 });
  const tabs = p.context().pages().length, address = p.url();
  for (const [name, says] of [['Email', 'Opening your email app'], ['Call', 'Opening your phone app'], ['Message', 'Opening your messages app']]) {
    await at(name).click();
    await p.getByText(says, { exact: true }).first().waitFor({ timeout: 5000 });
  }
  await at('Wrong').click();
  await p.getByText(/"sam" isn't an email address/).first().waitFor({ timeout: 5000 });
  const where = process.env.BROWSER === 'webkit' ? '_self' : '_blank'; // Safari would leave a blank tab
  assert.deepEqual(await p.evaluate(() => window.__links), [['mailto:sam@example.com?subject=Quote%20%26%20price&body=Hi%2C%0D%0AIt%20is%20ready.', where], ['tel:0400000000', where], ['sms:0400000000?body=On%20my%20way', where]]);
  assert.deepEqual([p.context().pages().length, p.url()], [tabs, address]);
  assert.deepEqual(p.errors, []);
});
