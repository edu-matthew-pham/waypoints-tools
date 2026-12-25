// The real App Builder with the new setting.
import '../../../../app-builder/src/app.js';
import { S, hooks } from '../../../../app-builder/src/state.js';

window.mockOpen = async (app, tab = 'design', screenName = '') => {
  await hooks.load(JSON.parse(JSON.stringify(app)));
  if (screenName) S.screenId = S.project.screens.find((s) => s.name === screenName).id;
  S.selId = null; hooks.setTab(tab); hooks.refresh();
  document.querySelector('.toast')?.remove();
};
const wait = () => (S.project ? window.parent.mockReady?.('app') : setTimeout(wait, 50));
wait();
