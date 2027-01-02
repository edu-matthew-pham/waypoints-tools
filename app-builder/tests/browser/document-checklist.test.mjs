// Document Checklist on a phone: a usual list, a link, a person's check, the message in their email, and what's kept after a reload.
// SHOTS=<folder> saves a picture of each step.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { buildTemplate } from '../../src/templates.js';
import { encodePlay } from '../../src/core/share-link.js';
import { page, close, BASE } from './helpers.mjs';
after(close);
const at = (p, n) => p.locator(`[data-ab="widget:${n}"]`), shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + '.png') }); };
const press = (p, n) => at(p, n).locator('button').or(at(p, n).and(p.locator('button'))).first().click();
const fill = (p, n, words) => at(p, n).locator('input, textarea').first().fill(words), typed = (p, n) => at(p, n).locator('input, textarea').first().inputValue();

test('a usual list, a link, a check and a message, on a phone', async () => {
  const p = await page({ view: [390, 800], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  // what would open outside the app is only noted: a web page in a new tab, and an email
  await p.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="mailto:"]'); if (a) { e.preventDefault(); window.__opened.push(a.href); } }, true); const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.href.startsWith('mailto:')) window.__opened.push(this.href); else click.call(this); }; });
  const opened = () => p.evaluate(() => window.__opened.at(-1)), open = async (words) => { await at(p, 'DocumentCards').getByText(words, { exact: true }).last().click(); await at(p, 'WhatText').getByText(words).waitFor(); };
  await p.goto(BASE + 'index.html#play=' + await encodePlay(buildTemplate('document-checklist')));
  await at(p, 'CountText').getByText('3 still to come, 1 of them late. 1 to check.').waitFor(); await shot(p, 'dc-1-list');
  await press(p, 'AddUsualButton'); await fill(p, 'WhoForInput', 'Cy'); await at(p, 'JobTicks').getByText('New staff member').click();
  await at(p, 'ListCards').getByText('Signed contract').waitFor(); assert.equal(await at(p, 'JobTicks').locator('button').count(), 3, 'each list once'); await at(p, 'ListCards').getByText('Photo ID').waitFor({ state: 'detached' }); await shot(p, 'dc-2-usual');
  await press(p, 'AddAllButton'); await open('Signed contract'); await shot(p, 'dc-3-coming');
  await fill(p, 'LinkInput', 'contract.pdf'); await press(p, 'ArrivedButton'); await p.getByText('That isn’t a web link').waitFor(); assert.equal(await at(p, 'CheckPart').isVisible(), false);
  await fill(p, 'LinkInput', 'https://example.com/contract'); await press(p, 'ArrivedButton'); await at(p, 'CheckPart').waitFor(); await shot(p, 'dc-4-check');
  await press(p, 'OpenButton'); assert.equal(await opened(), 'https://example.com/contract');
  await fill(p, 'ProblemInput', 'Page 2 is missing.'); await press(p, 'AnotherButton'); await at(p, 'AskTitle').getByText('Ask Cy').waitFor(); await shot(p, 'dc-5-ask');
  await p.waitForFunction(() => /Thank you/.test(document.querySelector('[data-ab="widget:AskInput"] textarea, textarea[data-ab="widget:AskInput"]')?.value));
  const message = await typed(p, 'AskInput'); assert.match(message, /- Bank details form\n- Signed contract\. We need another one: Page 2 is missing\.|- Signed contract\. We need another one: Page 2 is missing\.\n- Bank details form/);
  await press(p, 'EmailButton'); const mail = new URL(await opened()); assert.equal(mail.protocol, 'mailto:'); assert.equal(mail.searchParams.get('body').replace(/\r\n/g, '\n'), message);
  await press(p, 'SentButton'); await at(p, 'ChaseText').getByText('1 to ask today').waitFor(); await shot(p, 'dc-7-who'); await at(p, 'MainMenu').getByText('Documents', { exact: true }).click(); await open('Signed contract'); await at(p, 'ProblemText').waitFor(); await press(p, 'ArrivedButton'); await fill(p, 'NameInput', 'Lee'); await press(p, 'CheckedButton');
  await at(p, 'CountText').getByText('4 still to come').waitFor();
  await p.reload(); await open('Signed contract'); await at(p, 'CheckedText').getByText('Checked by Lee').waitFor(); await shot(p, 'dc-6-checked'); assert.equal(await at(p, 'LinkInput').isVisible(), false);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(p.errors, []);
});
