// Features: what a project (or a lesson) lets the student see and use.
//
// project.features = { level: 1-4, allow?: { cond?: [ids], act?: [ids] }, ui?: { sub, else, pick, instVars, choice, lists, remember, tables, allScreens, functions, text, inputKinds } }
//   (text = the Events tab's Blocks / Text switch: Level 4, or a lesson turns it on earlier with ui.text)
//   (inputKinds = a Text input's label and What people type: Level 3, or a lesson turns it on earlier)
//   (choice = the "choose between two values" builder; typed if() always works)
//   Functions start as a plain list of actions; each function has its own small buttons for checks, giving back a
//   value and Copy picked (views/events.js), so students open those up when they need them.
//   level  a named preset (Starter, Conditions, Copies, Everything)
//   allow  a lesson's own list of catalog ids; overrides the level's lists (like a MakeCode tutorial toolbox)
//   ui     optional overrides for the UI switches
// Nothing is deleted: things already in a project always show and run. Features only decide
// what the "add" menus and panels OFFER.
//
// No features set (older projects) means everything is available.
import { BEHAVIOUR_LIST } from '../core/behaviours.js';
import { CONDITIONS, ACTIONS, actionNow } from '../core/catalog.js';
import { EXTENSIONS, EXTENSION_KINDS, EXTENSION_CONDS, EXTENSION_ACTS, allowedByExtensions } from '../core/extensions.js';

import { COMPONENTS } from '../core/components.js';
const BASIC_KINDS = ['button', 'text', 'input', 'shape', 'image', 'sound', 'video', 'toggle', 'slider', 'dropdown']; // levels 2-3; new components start at level 4 unless placed here
const ALL_KINDS = Object.keys(COMPONENTS);
const L1_COND = ['onStart', 'onClicked'];
const L1_ACT = ['setText', 'setVar', 'addTo', 'subtractFrom', 'goToScreen', 'setVisible'];
const L2_COND = [...L1_COND, 'everyTick', 'compareVar', 'compareValues', 'onChanged',
  'onPressed', 'onReleased', 'onToggled', 'onSlid', 'onChosen', 'onSubmitted', 'isOn', 'onKey', 'onKeyUp', 'onEvery', 'onAfter', 'triggerOnce', 'compareText', 'isPlaying', 'onEnded'];
const L3_COND = [...L2_COND, 'compareInst', 'keyHeld', 'forEach', 'repeat', 'listHas', 'onItemClicked', 'onDrawn', 'onRecorded', 'onPhotoTaken', 'onTabChanged', 'onConfirmed', 'onDragged', 'onDropped', 'onDroppedOn', 'onCountedDown', 'onReordered', 'isChosen', 'isFlipped', 'formPassed', 'hasTicked'];
const L2_ACT = [...L1_ACT, 'goBack', 'resetVars', 'setEnabled', 'setOn', 'setSlider', 'setChoice', 'setSize', 'setImage', 'playSound', 'stopSound', 'setSound', 'setVideo', 'openLink', 'setColour', 'setBackground'];
const MAKE_MEDIA = ['clearDrawing', 'undoDrawing', 'setPenColour', 'setPenSize', 'setDrawingBackground', 'takePhoto', 'setImageFrom'];
const L3_ACT = [...L2_ACT, ...MAKE_MEDIA, 'setSoundNamed', 'setInst', 'addToInst', 'listAdd', 'listRemoveAt', 'listRemoveValue', 'listSet', 'listSort', 'listShuffle', 'listClear', 'listSetAll', 'setTab', 'showToast', 'askConfirm', 'askInput', 'setDraggable', 'setSecondsRemaining', 'setCountsDown', 'setChosen', 'setOneChosen', 'setMovesWithKeys', 'setStaysInside', 'setSnapsToGrid', 'setFlipped', 'setBack', 'setFlips', 'setMustBeFilledIn', 'setHasBlanks', 'setPrintedPage', 'setReorders', 'setChecksForm', 'setTicked'];
// Level 4 only (level 4 offers everything; these lists say which entries are new there, so none is forgotten)
export const L4_ONLY = {
  cond: ['forEachRow', 'onFormSaved', 'onEdited', 'onDayClicked', 'onScanned', 'onPdfMarked', 'onPdfMarkClicked', 'onPdfBoxed', 'onPdfOpened', 'onShaken', 'onSent', 'forEachResult', 'onCodeFinished', 'onCodeFailed', 'onBoxFinished', 'onBoxFailed', 'onEmbedSends', 'onPianoPlayed', 'onMidiNote', 'onMidiNoteOff', 'onMidiCC', 'onModelReady', 'onBackupRestored', 'onAnswerPasted', 'onImported', 'onLocationFound', 'onSpeechFinished', 'onTableLoaded', 'onTableFailed'],
  act: ['setFormPassed', 'setOpensForm', 'setSavesForm', 'setRemovesRow', 'openEmail', 'openCall', 'openText', 'runBox', 'setIcon', 'setCalendarDate', 'setCalendarView', 'importCsv', 'importText', 'importAnswers', 'importData', 'findLocation', 'centreMap', 'openPdf', 'gotoPdfMark', 'sayAloud', 'stopSpeech', 'pauseSpeech', 'resumeSpeech', 'listenFor', 'copyPrompt', 'pasteAnswer', 'importPictures', 'exportPictures', 'tableAdd', 'tableSet', 'tableAddTo', 'tableRemove', 'tableRemoveWhere', 'tableClear', 'tableSort', 'tableShuffle', 'filterView', 'listSet2D', 'highlightGridCell', 'setPianoInstrument', 'highlightNote', 'clearHighlights', 'setGridRows', 'callFunction', 'nameValue', 'setReturn', 'sendToEmbed', 'createCopy', 'createCopyWithContents', 'destroy', 'playNote', 'stopNote', 'playDrum', 'setSynthWave', 'classifyPicture', 'exportCsv', 'exportXlsx', 'exportBackup', 'importBackup', 'printTable', 'printShown', 'refreshTable', 'openForm', 'openSheet'],
};

export const LEVELS = {
  1: { name: 'Starter',    kinds: ['button', 'text'], cond: L1_COND, act: L1_ACT, sub: false, else: false, pick: true, instVars: false, choice: false },
  2: { name: 'Conditions', kinds: BASIC_KINDS,          cond: L2_COND, act: L2_ACT, sub: true,  else: true,  pick: true, instVars: false, choice: false },
  3: { name: 'Copies & lists',     kinds: [...BASIC_KINDS, 'list', 'drawing', 'photo', 'recorder', 'container', 'tabs', 'menu', 'ticklist', 'progress'],          cond: L3_COND, act: L3_ACT, sub: true,  else: true,  pick: true, instVars: true,  choice: true, lists: true, remember: true, allScreens: true, behaviours: true, inputKinds: true },
  4: { name: 'Everything', kinds: ALL_KINDS,          cond: null,    act: null,    sub: true,  else: true,  pick: true, instVars: true,  choice: true, lists: true, remember: true, tables: true, allScreens: true, functions: true, text: true, behaviours: true, inputKinds: true },
};

export function resolve(feat, extensions = null) {
  const level = LEVELS[feat?.level] ? feat.level : 4;
  const lv = LEVELS[level];
  const ext = extensions ? allowedByExtensions({ extensions }) : null;
  const filterKinds = (list) => (ext ? list.filter((k) => !EXTENSION_KINDS.has(k) || ext.kinds.has(k)) : list);
  const allCond = () => Object.keys(CONDITIONS).filter((c) => !EXTENSION_CONDS.has(c) || ext.cond.has(c));
  const allAct = () => Object.keys(ACTIONS).filter((a) => !EXTENSION_ACTS.has(a) || ext.act.has(a));
  const out = {
    level, name: lv.name, kinds: filterKinds(lv.kinds),
    cond: lv.cond ? new Set(lv.cond) : (ext ? new Set(allCond()) : null),
    act: lv.act ? new Set(lv.act) : (ext ? new Set(allAct()) : null),
    sub: lv.sub, else: lv.else, pick: lv.pick, instVars: lv.instVars, choice: lv.choice, lists: !!lv.lists, remember: !!lv.remember, tables: !!lv.tables, allScreens: !!lv.allScreens, functions: !!lv.functions, text: !!lv.text, behaviours: !!lv.behaviours, inputKinds: !!lv.inputKinds,
    custom: !!feat?.allow,
  };
  if (feat?.allow?.cond) out.cond = new Set(feat.allow.cond);
  if (feat?.allow?.act) out.act = new Set(feat.allow.act.map(actionNow));
  // a lesson's allow-list that uses table entries shows the Tables section too
  const allowed = feat?.allow ? [...(feat.allow.cond || []), ...(feat.allow.act || [])] : [];
  if (allowed.some((id) => (L4_ONLY.cond.includes(id) && !EXTENSIONS.code.cond.includes(id)) || (L4_ONLY.act.includes(id) && !['callFunction', 'nameValue', 'setReturn'].includes(id)))) out.tables = true;
  // ... one with a drag block shows Behaviours
  if (allowed.some((id) => BEHAVIOUR_LIST.some((b) => b.blocks.cond.includes(id) || b.blocks.act.includes(id)))) out.behaviours = true;
  // ... and one that calls functions shows the Functions section
  if (allowed.includes('callFunction') || allowed.includes('setReturn') || allowed.some((id) => EXTENSIONS.code.cond.includes(id))) out.functions = true;
  for (const k of ['sub', 'else', 'pick', 'instVars', 'choice', 'lists', 'remember', 'tables', 'allScreens', 'functions', 'text', 'behaviours', 'inputKinds']) if (typeof feat?.ui?.[k] === 'boolean') out[k] = feat.ui[k];
  return out;
}

// kind: 'cond' | 'act'. A null resolved set means "everything".
export function canUse(rf, kind, type) {
  if (!rf) return true;
  const set = kind === 'cond' ? rf.cond : rf.act;
  return !set || set.has(type);
}

// ?level=1&allow=onClicked,addTo,setText&lock=1
export function fromParams(search) {
  const p = new URLSearchParams(search);
  const out = { locked: p.get('lock') === '1' };
  const level = Number(p.get('level'));
  if (LEVELS[level]) out.level = level;
  const allow = p.get('allow');
  if (allow) {
    const ids = [...new Set(allow.split(',').map((s) => actionNow(s.trim())).filter(Boolean))];
    out.allow = { cond: ids.filter((i) => CONDITIONS[i]), act: ids.filter((i) => ACTIONS[i]) };
  }
  return out;
}
