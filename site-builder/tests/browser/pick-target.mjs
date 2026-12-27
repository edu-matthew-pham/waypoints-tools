// Choose what an event is about, as someone would: open its button in the Add event window, then press a tile.
// by: a tile's value ('class beginner'), or { name: 'Where to meet' }
export async function pickTarget(root, label, by) {
  const page = root.page?.() ?? root;
  await page.locator(`.behaviour-dialog [data-target="${label}"]`).click();
  const w = page.locator('.target-window');
  await (typeof by === 'string' ? w.locator(`.target-tile[data-value="${by}"]`) : w.locator('.target-tile').filter({ has: page.getByText(by.name, { exact: true }) }).first()).click();
}
export const targetNow = (page, label) => page.locator(`.behaviour-dialog [data-target="${label}"]`).getAttribute('data-value');
