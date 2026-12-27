// Shared app state and the few functions views call back into the shell with.
// Views import this instead of importing app.js, so there are no import cycles.
// rf = resolved features (what the add menus offer); locked = URL says the level can't be changed;
// guided = beginner-friendly event editing (dialogs) vs quick inline editing.
// sheet = which event sheet the Events tab shows: 'screen' (the open screen's), 'all' (the All screens sheet) or
//         'fn:<id>' (a function's body, core/functions.js).
// sheetView = 'blocks' or 'text' (the Events tab's switch); textWhole = the text view shows the whole app.
// storeKey = where this copy of App Builder keeps its work; "Remember between visits" values go under it too.
export const S = { project: null, screenId: null, selId: null, tab: 'design', rf: null, locked: false, guided: true, sheet: 'screen', sheetView: 'blocks', textWhole: false, storeKey: 'appbuilder.prototype.v1' };
// the All screens sheet is offered from Level 3, and always once a project has shared events
export const showAllScreens = () => !!S.project && (!S.rf || S.rf.allScreens || (S.project.allScreens?.events?.length > 0));
// functions are offered at Level 4, and always once a project has some
export const showFunctions = () => !!S.project && (!S.rf || S.rf.functions || (S.project.functions?.length > 0));
// the Events tab's Blocks / Text switch (event text, read-only for now) is offered at Level 4, or when a lesson turns it on
export const showText = () => !!S.project && (!S.rf || !!S.rf.text);
export const SUPABASE = '(Supabase)'; // S.selId when Supabase is selected in the Project list. No object has an id like it
export const openFunction = () => (S.sheet.startsWith('fn:') && S.project.functions?.find((f) => 'fn:' + f.id === S.sheet)) || null;
export const screen = () => S.project.screens.find((s) => s.id === S.screenId) || S.project.screens[0];

// Assigned by app.js at boot.
export const hooks = {
  commit: (/* source */) => {}, // record an undo step, autosave, refresh
  refresh: (/* source */) => {},
  select: (/* instanceId */) => {},
  openSupabase: () => {}, // Supabase's own settings, in Properties
  notify: (/* message */) => {},
  setTab: (/* tab */) => {},
  load: (/* project */) => {}, // open another app (the one you had goes into Recent)
};
