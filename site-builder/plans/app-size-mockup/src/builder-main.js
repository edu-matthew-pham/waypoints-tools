// The real Site Builder with the new settings. The mock-up's own page (shell.js) opens a site in it.
import '../../../src/app.js';
import { chooseSet, openMade, page, pick, setView, state } from '../../../src/state.js';
import { readProject } from '../../../src/core/tree.js';

window.mockOpen = (site, picked, words) => {
  if (state.view !== 'edit') setView('edit');
  openMade(readProject(JSON.parse(JSON.stringify(site)))); chooseSet(3);
  pick(page().children.find((n) => n.type === picked)?.id);
  requestAnimationFrame(() => { (document.querySelector('.as-sizes') || document.querySelector('.props [name=fill]')?.closest('label'))?.scrollIntoView({ block: words || 'nearest' }); const m = document.querySelector('.message'); if (m) m.hidden = true; });
};
const frame = document.querySelector('.sheet iframe'), ready = () => { window.mockReady = true; window.parent.mockReady?.('builder'); };
if (frame.contentDocument?.head?.querySelectorAll('style').length === 3) ready(); else frame.addEventListener('load', ready, { once: true });
