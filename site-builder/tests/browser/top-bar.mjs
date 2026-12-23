// Reaching what's in the top bar's menus, for the browser tests.
//   fromFile(p, 'new')   New, Open and Save as, by their data-do names. Open File itself with p.click('[data-do=file]')
export const fromFile = async (p, name) => { await p.click('[data-do=file]'); await p.click(`.menu [data-do=${name}]`); };
export const fromCreate = async (p, name) => { await p.click('[data-do=create]'); await p.click(`.menu [data-do=${name}]`); }; // templates or ai, outside a lesson
export const fromShare = async (p, name) => { await p.click('[data-do=share]'); await p.click(`.menu [data-do=${name}]`); }; // share-link or export
export const setReading = async (p, look) => { await p.click('[data-do=options]'); await p.click(`[data-reading="${look}"]`); };
export const readingNow = (p) => p.evaluate(() => document.documentElement.className);
