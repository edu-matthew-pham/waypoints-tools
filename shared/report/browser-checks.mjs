// No requests to Google, even if a real destination has since been configured.
import assert from 'node:assert/strict';
import { fields, form, ideaFields, ideaForm } from './model.js';

const entries = form?.entries || Object.fromEntries(Object.keys(fields).map((k, i) => [k, 'entry.' + i]));
export function enabled(html) {
  const sample = 'https://docs.google.com/forms/d/e/test/viewform?' +
    Object.keys(fields).map((k, i) => 'entry.' + i + '=' + k).join('&');
  const idea = 'https://docs.google.com/forms/d/e/test/viewform?' +
    Object.keys(ideaFields).map((k, i) => 'entry.' + i + '=' + k).join('&');
  return html.replace('PLACEHOLDER_GOOGLE_FORM', sample).replace('PLACEHOLDER_IDEA_FORM', idea);
}
export async function openReport(p) {
  await p.locator('[data-ab=options], [data-do=options]').click();
  await p.getByRole('menuitem', { name: 'Report a problem' }).click();
  const dialog = p.getByRole('dialog', { name: 'Report a problem' });
  await dialog.waitFor();
  return dialog;
}

// An idea sends what's typed, the tool and its version, and nothing about the project.
export async function exerciseIdea(p, name, tool, version) {
  const to = ideaForm?.entries || Object.fromEntries(Object.keys(ideaFields).map((k, i) => [k, 'entry.' + i]));
  await p.fill(name, 'PRIVATE PROJECT');
  await p.locator(name).blur();
  await p.evaluate(() => {
    window.open = href => { window.opened = href; return null; };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
  });
  await p.locator('[data-ab=options], [data-do=options]').click();
  await p.getByRole('menuitem', { name: 'Suggest an idea' }).click();
  const d = p.getByRole('dialog', { name: 'Suggest an idea' });
  await d.waitFor();
  assert.equal(await d.locator('input').count(), 0); // no offer to include their work
  await d.getByLabel(ideaFields.goal).fill('Clap & see 😀');
  await d.getByLabel(ideaFields.now).fill('On paper');
  await d.getByText('Copy idea', { exact: true }).click();
  assert.equal(await p.evaluate(() => window.copied), [ideaFields.goal, 'Clap & see 😀', '', ideaFields.now, 'On paper', '', 'Tool', tool, '', 'Version', version].join('\n'));
  await d.getByRole('button', { name: /Remove Version/ }).click();
  assert.equal(await p.evaluate(() => window.opened), undefined);
  await d.getByText('Open Google Form', { exact: true }).click();
  assert.deepEqual([...new URL(await p.evaluate(() => window.opened)).searchParams],
    [['usp', 'pp_url'], [to.goal, 'Clap & see 😀'], [to.now, 'On paper'], [to.tool, tool]]);
  await p.keyboard.press('Escape');
  await d.waitFor({ state: 'hidden' });
}

export async function exercise(p, name, command, expected, decode) {
  await p.fill(name, 'PRIVATE PROJECT');
  await p.locator(name).blur();
  await p.click(command);
  await p.evaluate(() => {
    window.open = href => { window.opened = href; return null; }; // blocked pop-up
    window.dispatchEvent(new ErrorEvent('error', { message: 'PRIVATE STACK' }));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
  });
  const d = await openReport(p);
  const goal = d.locator('[name=goal]'), copy = d.getByText('Copy report', { exact: true });
  const open = d.getByText('Open Google Form', { exact: true });
  await goal.fill('Try & see 😀');
  await d.getByRole('button', { name: /Remove Browser/ }).click();
  await copy.click();
  const text = await p.evaluate(() => window.copied);
  assert.match(text, /SCRIPT_ERROR/);
  assert.ok(text.includes(expected), text);
  assert.doesNotMatch(text, /PRIVATE|Browser|#open=/);
  assert.equal(await p.evaluate(() => window.opened), undefined);
  await d.getByRole('button', { name: /Remove Last few/ }).first().click();
  await d.locator('[name=include]').check();
  await d.locator('summary').click();
  const work = await d.getByLabel('Full link').inputValue();
  assert.equal((await decode(work.split('#open=')[1])).name, 'PRIVATE PROJECT');
  await open.click();
  const sent = new URL(await p.evaluate(() => window.opened));
  assert.equal(sent.searchParams.get(entries.work), work);
  assert.equal(sent.searchParams.get(entries.goal), 'Try & see 😀');
  assert.ok(!sent.searchParams.has(entries.browser) && !sent.searchParams.has(entries.recent));
  assert.ok(await d.isVisible());
  await d.locator('[name=paste]').check();
  await d.locator('input[type=url]').fill('https://drive.google.com/file/d/example');
  await copy.click();
  assert.match(await p.evaluate(() => window.copied), /drive.google.com/);
  await d.locator('[name=include]').uncheck();
  await goal.fill('😀'.repeat(650));
  assert.ok(await open.isDisabled());
  await copy.click();
  assert.ok((await p.evaluate(() => window.copied)).includes('😀'.repeat(650)));
  await goal.fill('Try again');
  assert.ok(await open.isEnabled());
  await p.context().setOffline(true);
  await d.getByText(/You’re offline/).waitFor();
  assert.ok(await open.isDisabled());
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error()); });
  await copy.click();
  const selected = await d.getByLabel('Report to copy').evaluate(e => e.value.slice(e.selectionStart, e.selectionEnd));
  assert.match(selected, /Try again/);
  assert.doesNotMatch(selected, /drive.google.com|PRIVATE|#open=/);
  await p.keyboard.press('Escape');
  await d.waitFor({ state: 'hidden' });
}
