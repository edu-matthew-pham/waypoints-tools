// Left panel: one project tree (screens > objects > copies) plus whole-app variables.
import { kindLabel } from '../ui/component-ui.js';
import { h } from '../ui/dom.js';
import { OBJECT_KINDS } from '../core/catalog.js';
import { insideLayout, isContainerKind, tabNames } from '../core/components.js';
import { hasSides, SIDES } from '../core/behaviours.js';
import { canOfferForm, formFor } from '../ui/table-form.js';
import { addObject, newScreen, duplicateInstance, deleteInstance, findInstance, childrenOf, reparentInstance, moveChildOrder, isIdentifier, parseValue, sizeOf, isList, isTable, newTable, fieldValue, FIELD_TYPES, pasteRows, linkKeys, linksTo, renameKey, unlinkTable, nestedView, tableFields } from '../core/project.js';
import { confirmDeleteObject } from '../views/design.js';
import { openMadeUp } from '../ui/made-up-dialog.js';
import { openMenu } from '../ui/menu.js';
import { FX, colours, formulaWords, openComputed, openHow } from '../ui/computed-dialog.js';
import { computedIn, describe, problemsIn, settleComputed, startAnswers } from '../core/computed.js';
import { stepNames, typedFields } from '../../../event-core/computed.js';
import { fmt } from '../../../event-core/expr.js';
import { openObjectPicker } from '../ui/object-picker.js';
import { moneyValue, tickMoney } from '../core/money-columns.js';
import { addPicked, isReadyMade, settingsUsing, titleOf } from '../core/ready-made.js';
import { renameInput } from '../ui/rename-input.js';
import { renameScreen, renameObject, renameVariable, renameField, nameProblem, renameFunction, functionNamesTaken, renameGroup } from '../core/rename.js';
import { newFunction, functionUsers, paramNames, functionsOf } from '../core/functions.js';
import { codesOf, codeUsers, newCode, renameCode } from '../core/code-parts.js';
import { pickPicture, pickSound } from '../ui/upload.js';
import { VERSION } from '../version.js';
import { assetName, imageData, imageNames, soundNames, soundAssetName } from '../core/assets.js';
import { uploadSize, isRef } from '../core/media.js';
import { keep, usage, mb } from '../media-store.js';
import { S, screen, hooks, SUPABASE, showSide, turned, showAllScreens, showFunctions, showCodes } from '../state.js';
import { allScreensEvents } from '../core/shared.js';
import { hasExtension } from '../core/extensions.js';
import { validateHead } from '../core/pattern-model.js';
import { nowText, liveTable, rememberStore } from '../run-engine.js';
import { openOnlineSetup } from '../ui/online-setup.js';
import { useSource, isOnline, isConnected, isSheet, sheetPage } from '../core/online-source.js';
import { isOwn, isLinked, parentOf, projectOf, missingFields, SHARES, shareOf } from '../core/supabase.js';
import { openTableSetup } from '../ui/supabase-setup.js';
import { forgetCopies } from '../online-loader.js';
import { newEvent } from '../core/project.js';
import { allEvents } from '../../../event-core/events.js';

function addRow(placeholder, onAdd, withValue) {
  const key = placeholder.toLowerCase().replace(/[^a-z]+/g, '-');
  const name = h('input', { class: 'ctl', placeholder, 'aria-label': placeholder, 'data-ab': key + '-name' });
  const val = withValue ? h('input', { class: 'ctl small', placeholder: 'start', value: '0', 'aria-label': 'Starting value', 'data-ab': key + '-value' }) : null;
  const go = () => { if (name.value.trim() && onAdd(name.value.trim(), val ? parseValue(val.value) : null) !== false) { name.value = ''; if (val) val.value = '0'; } };
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  val?.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  return h('div', { class: 'add-row' }, name, val, h('button', { class: 'btn', onclick: go, title: 'Add', 'data-ab': key + '-add' }, '+'));
}

// "Remember between visits": a small toggle on a variable, list or table (level 3 and up)
function rememberBtn(v) {
  if (S.rf && !S.rf.remember) return null;
  return h('button', { class: 'icon remember' + (v.remember ? ' on' : ''), type: 'button', 'aria-pressed': String(!!v.remember), 'data-ab': 'remember:' + v.name,
    title: v.remember ? 'Remembered between visits (the app keeps its value in this browser). Click to stop.' : 'Remember between visits: keep its value in this browser when the app is closed and opened again',
    onclick: () => { if (v.remember) delete v.remember; else v.remember = true; hooks.commit(); } }, '\u{1F4BE}');
}

const kindsAllowed = () => Object.entries(OBJECT_KINDS).filter(([k]) => !S.rf || S.rf.kinds.includes(k));

function selectInTree(sc, id) {
  // If selecting an object inside an inactive tab, switch that Tabs widget so the object is visible on stage
  let cur = findInstance(sc, id)?.inst;
  let switched = false;
  const seen = new Set();
  while (cur?.parent && !seen.has(cur.parent)) {
    seen.add(cur.parent);
    const pHit = findInstance(sc, cur.parent);
    if (pHit?.obj.kind === 'tabs' && cur.tab) {
      const list = tabNames(pHit.inst.tabs);
      if (list.includes(cur.tab) && pHit.inst.value !== cur.tab) {
        pHit.inst.value = cur.tab;
        pHit.inst.index = list.indexOf(cur.tab);
        switched = true;
      }
    }
    cur = pHit?.inst;
  }
  if (showSide(sc, id)) switched = true;
  if (switched) { S.selId = id; hooks.refresh(); }
  else hooks.select(id);
}

function objectMenu(at, o, inst, returnFocus) {
  const sc = screen();
  const many = o.instances.length > 1;
  const parentHit = inst.parent ? findInstance(sc, inst.parent) : null;
  const parentLayout = parentHit ? insideLayout(parentHit.obj.kind, parentHit.inst) : 'free';
  const inFlow = !!parentHit && parentLayout !== 'free';
  openMenu({ x: at.x, y: at.y, returnFocus, items: [
    { label: 'Rename', fn: () => { renamingObj = o.name; hooks.refresh(); } },
    isContainerKind(o.kind) ? { label: 'Add object inside…', fn: () => openObjectPicker({
      allowed: kindsAllowed().map(([k]) => k),
      onPick: (k) => {
        const { inst: created } = addPicked(S.project, sc, k);
        if (o.kind === 'tabs' && (Number(inst.h) || 0) <= 64) inst.h = 260;
        const activeTab = o.kind === 'tabs' ? (inst.value || tabNames(inst.tabs)[0] || '') : null;
        reparentInstance(sc, created.id, inst.id, { tab: activeTab, side: turned.has(inst.id) ? 'back' : null, x: 12, y: 12 });
        S.selId = created.id;
        hooks.commit();
      },
    }) } : null,
    inst.parent ? { label: 'Move out to screen', fn: () => { if (reparentInstance(sc, inst.id, null)) hooks.commit(); } } : null,
    inFlow ? { label: parentLayout === 'row' ? 'Move earlier' : 'Move up', fn: () => { if (moveChildOrder(sc, inst.id, -1)) hooks.commit(); } } : null,
    inFlow ? { label: parentLayout === 'row' ? 'Move later' : 'Move down', fn: () => { if (moveChildOrder(sc, inst.id, 1)) hooks.commit(); } } : null,
    !S.rf || S.rf.instVars || many ? { label: 'Duplicate', fn: () => { const c = duplicateInstance(o, inst, sizeOf(S.project), sc); S.selId = c.id; hooks.commit(); } } : null,
    { label: many ? 'Delete this copy' : 'Delete', danger: true, fn: () => confirmDeleteObject(sc, o, inst) },
  ] });
}

function objectRow(o, sc, seen = new Set()) {
  if (seen.has(o.name)) return null;
  seen.add(o.name);
  const many = o.instances.length > 1;
  const first = o.instances[0];
  const sel = o.instances.find((i) => i.id === S.selId);
  const on = !!sel;
  if (renamingObj === o.name) {
    const done = () => { renamingObj = null; hooks.refresh(); };
    return h('div', { class: 'tree-row obj on' }, renameInput({
      value: o.name, label: 'Object name', notify: hooks.notify, onDone: done,
      taken: [...sc.objects.map((x) => x.name), ...functionsOf(S.project).map((f) => f.name), ...codesOf(S.project).map((c) => c.name), ...paramNames(S.project)],
      onSave: (v) => { renameObject(sc, o.name, v, S.project); renamingObj = null; hooks.commit(); },
    }));
  }
  const kids = isContainerKind(o.kind) && first ? childrenOf(sc, first.id) : [];
  const hasKids = kids.length > 0;
  const foldKey = 'obj:' + first?.id;
  const folded = collapsed.has(foldKey);

  const row = h('div', { class: 'tree-row obj' + (on ? ' on' : '') },
    hasKids ? h('button', { class: 'caret', type: 'button', 'aria-expanded': String(!folded), title: folded ? 'Show objects inside' : 'Hide objects inside',
      onclick: () => { if (folded) collapsed.delete(foldKey); else collapsed.add(foldKey); hooks.refresh(); } }, folded ? '▸' : '▾') : null,
    h('button', { class: 'obj-btn', 'data-ab': 'object:' + o.name, title: `Select ${o.name} (double-click to rename)`, 'aria-current': on ? 'true' : null,
      ondblclick: () => { renamingObj = o.name; hooks.refresh(); },
      onclick: () => selectInTree(sc, on && many ? S.selId : first.id) },
      h('span', { class: 'obj-name' }, o.name),
      o.everyScreen ? h('span', { class: 'muted small', title: 'It shows on every screen' }, ' every screen') : null,
      h('span', { class: 'kind' }, kindLabel(o, OBJECT_KINDS[o.kind]?.label ?? o.kind))),
    many ? h('div', { class: 'chips' }, o.instances.map((i, n) => h('button', {
      class: 'chip' + (i.id === S.selId ? ' on' : ''),
      title: `Select ${o.name} copy ${n + 1}`,
      onclick: () => selectInTree(sc, i.id),
    }, String(n + 1)))) : null,
    on ? h('button', { class: 'icon more', type: 'button', title: 'More', 'aria-label': `More for ${o.name}`, 'data-ab': 'object-menu', 'aria-haspopup': 'menu',
      onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); objectMenu({ x: r.left, y: r.bottom + 4 }, o, sel, e.currentTarget); } }, '\u22ef') : null);

  if (!hasKids || folded) return row;

  if (o.kind === 'tabs') {
    const names = tabNames(first.tabs);
    const activeTab = first.value || names[0] || '';
    const slotNodes = names.map((t) => {
      const tabKids = kids.filter((k) => (k.inst.tab || names[0]) === t);
      const uniqueObjs = [...new Set(tabKids.map((k) => k.obj))];
      return h('div', { class: 'tree-node' },
        h('div', { class: 'tree-row tab-slot' + (t === activeTab ? ' on' : '') },
          h('button', { class: 'tab-slot-btn', type: 'button', 'data-ab': `tab-slot:${o.name}:${t}`, onclick: () => {
            first.value = t;
            first.index = names.indexOf(t);
            S.selId = first.id;
            hooks.refresh();
          } }, `Tab: ${t}`)),
        uniqueObjs.length ? h('div', { class: 'tree-children' }, ...uniqueObjs.map((ko) => objectRow(ko, sc, seen))) : null);
    });
    return h('div', { class: 'tree-node' }, row, h('div', { class: 'tree-children' }, ...slotNodes));
  }

  if (hasSides(o)) { // a card: what's on each side of it
    const slots = SIDES.map(([side, words]) => [side, words, [...new Set(kids.filter((k) => (k.inst.side || 'front') === side).map((k) => k.obj))]]).filter(([side, , objs]) => side !== 'both' || objs.length);
    return h('div', { class: 'tree-node' }, row, h('div', { class: 'tree-children' }, ...slots.map(([side, words, objs]) => h('div', { class: 'tree-node' },
      h('div', { class: 'tree-row tab-slot' + ((side === 'back') === turned.has(first.id) && side !== 'both' ? ' on' : '') },
        h('button', { class: 'tab-slot-btn', type: 'button', 'data-ab': `side-slot:${o.name}:${side}`, onclick: () => { if (side === 'back') turned.add(first.id); else turned.delete(first.id); S.selId = first.id; hooks.refresh(); } }, words)),
      objs.length ? h('div', { class: 'tree-children' }, ...objs.map((ko) => objectRow(ko, sc, seen))) : null))));
  }

  const uniqueKids = [...new Set(kids.map((k) => k.obj))];
  return h('div', { class: 'tree-node' }, row, h('div', { class: 'tree-children' }, ...uniqueKids.map((ko) => objectRow(ko, sc, seen))));
}

// screens whose object list the user has folded away (the screen stays selected)
const collapsed = new Set();
let renaming = null; // id of the screen whose name is being edited
// a new empty screen, opened with its name ready to type (the Map tab's Add screen uses this too)
export function addScreen() {
  const names = new Set(S.project.screens.map((x) => x.name));
  let n = S.project.screens.length + 1; while (names.has('Screen ' + n)) n++;
  const sc2 = newScreen('Screen ' + n); S.project.screens.push(sc2); S.screenId = sc2.id; S.selId = null; renaming = sc2.id; hooks.commit();
}
let renamingObj = null; // name of the object being renamed
let renamingVar = null; // name of the variable being renamed

export function renderSide(el) {
  const sc = screen();

  const startRename = (id) => { renaming = id; hooks.refresh(); };
  const screenMenu = (at, s, returnFocus) => openMenu({ x: at.x, y: at.y, returnFocus, items: [
    { label: 'Rename', fn: () => startRename(s.id) },
    S.project.screens.length > 1 ? { label: 'Delete screen', danger: true, fn: () => {
      S.project.screens = S.project.screens.filter((x) => x !== s);
      S.screenId = S.project.screens[0].id; S.selId = null; hooks.commit();
    } } : null,
  ] });

  const tree = S.project.screens.map((s) => {
    if (s.id !== sc.id) {
      return h('div', { class: 'tree-node' },
        h('div', { class: 'tree-row screen' },
          h('button', { class: 'link', 'data-ab': 'screen:' + s.name, onclick: () => { S.screenId = s.id; S.selId = null; S.sheet = 'screen'; collapsed.delete(s.id); hooks.refresh(); } }, '▸ ' + s.name)));
    }
    const folded = collapsed.has(s.id);
    let nameEl;
    if (renaming === s.id) {
      let done = false;
      const finish = (save) => {
        if (done) return; done = true; renaming = null;
        const v = nameEl.value.trim();
        if (save && v && v !== s.name) { renameScreen(S.project, s, v); hooks.commit(); } else hooks.refresh();
      };
      nameEl = h('input', { class: 'ctl', value: s.name, 'aria-label': 'Screen name' });
      nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); });
      nameEl.addEventListener('blur', () => finish(true));
      queueMicrotask(() => { nameEl.focus(); nameEl.select(); });
    } else {
      nameEl = h('span', { class: 'screen-name', title: 'Double-click to rename', ondblclick: () => startRename(s.id) }, s.name);
    }
    const row = h('div', { class: 'tree-row screen on' },
      h('button', { class: 'caret', type: 'button', 'aria-expanded': String(!folded), title: folded ? 'Show objects' : 'Hide objects',
        onclick: () => { if (folded) collapsed.delete(s.id); else collapsed.add(s.id); hooks.refresh(); } }, folded ? '▸' : '▾'),
      nameEl,
      h('button', { class: 'icon more', type: 'button', title: 'More', 'aria-label': 'More for this screen', 'data-ab': 'screen-menu', 'aria-haspopup': 'menu',
        onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); screenMenu({ x: r.left, y: r.bottom + 4 }, s, e.currentTarget); } }, '\u22ef'));
    const topObjs = s.objects.filter((o) => !o.instances[0]?.parent);
    const seenObjs = new Set();
    return h('div', { class: 'tree-node open' }, row,
      folded ? null : h('div', { class: 'tree-children' },
        ...(s.objects.length ? topObjs.map((o) => objectRow(o, s, seenObjs)) : [h('p', { class: 'muted' }, 'Nothing on this screen yet.')]),
        h('button', { class: 'btn add-obj', type: 'button', 'data-ab': 'add-object', onclick: () => openObjectPicker({
          allowed: kindsAllowed().map(([k]) => k),
          onPick: (k) => { const { inst } = addPicked(S.project, s, k); S.selId = inst.id; hooks.commit(); },
        }) }, '+ Add object')));
  });

  const vars = S.project.variables.map((v, i) => Array.isArray(v.value) ? null : v.computed ? computedVar(v, i) : h('div', { class: 'var' },
    renamingVar === v.name
      ? renameInput({ value: v.name, label: 'Variable name', notify: hooks.notify, taken: usedNames(),
        onDone: () => { renamingVar = null; hooks.refresh(); },
        onSave: (nv) => { renameVariable(S.project, v.name, nv); renamingVar = null; hooks.commit(); } })
      : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingVar = v.name; hooks.refresh(); } }, v.name),
    h('input', { class: 'ctl small', value: String(v.value), title: 'Starting value', 'aria-label': `Starting value of ${v.name}`, onchange: (e) => { v.value = parseValue(e.target.value); hooks.commit(); } }),
    h('span', { class: 'now', 'data-now': v.name }, nowText(v.name)),
    rememberBtn(v),
    h('button', { class: 'icon danger', title: 'Delete variable', onclick: () => { S.project.variables.splice(i, 1); hooks.commit(); } }, '×')));

  el.replaceChildren(
    h('h3', {}, 'Project'),
    h('div', { class: 'tree' }, ...tree, showAllScreens() ? allScreensRow() : null, showFunctions() ? functionsRows() : null, showCodes() ? codesRows() : null,
      hasExtension(S.project, 'supabase') || S.project.supabase ? supabaseRow() : null),
    h('button', { class: 'btn add-screen', type: 'button', 'data-ab': 'add-screen', onclick: addScreen }, '+ Screen'),
    h('h3', {}, 'Variables (whole app)'),
    ...(vars.some(Boolean) ? [h('div', { class: 'var var-head' }, h('span', { class: 'vname' }), h('span', { class: 'col-start' }, 'starts at'), h('span', { class: 'col-now' }, 'now'), h('span', { class: 'col-x' })), ...vars.filter(Boolean)] : [h('p', { class: 'muted' }, 'None yet.')]),
    addRow('New variable', (name, value) => {
      if (!isIdentifier(name)) { hooks.notify('Variable names use letters, numbers and _ only, and can’t start with a number.'); return false; }
      if (S.project.variables.some((v) => v.name === name)) { hooks.notify('There is already a variable called ' + name); return false; }
      if (usedNames().includes(name)) { hooks.notify(`${name} is already the name of a function or a parameter; pick another name`); return false; }
      S.project.variables.push({ name, value }); hooks.commit();
    }, true),
    ...(showComputed() ? [h('button', { class: 'btn add-screen', type: 'button', 'data-ab': 'add-computed', title: 'A value that works itself out from other values, such as a total', onclick: () => editComputed({ variable: '' }) }, '+ Computed value')] : []),
    ...(!S.rf || S.rf.lists ? listSection() : []),
    ...(!S.rf || S.rf.tables || S.project.variables.some(isTable) ? tableSection() : []),
    ...(!S.rf || S.rf.functions || S.project.groups?.length ? groupSection() : []),
    ...(hasExtension(S.project, 'model') || S.project.model ? modelSection() : []),
    // Pictures and sounds: one list of the app's own uploads (thumbnails, and a speaker for sounds), with both upload
    // buttons. Built-in pictures and sounds need no upload.
    ...(!S.rf || S.rf.kinds.includes('image') || S.rf.kinds.includes('sound') ? [
      h('h3', {}, 'Pictures and sounds (whole app)'),
      ...(S.project.assets.length || S.project.sounds?.length ? [h('div', { class: 'pic-list' },
        S.project.assets.map((a) => h('div', { class: 'var pic-row' },
          h('img', { src: imageData(S.project, a.name), alt: '' }), h('span', { class: 'vname' }, a.name),
          h('span', { class: 'muted start-count' }, `${Math.round(uploadSize(a) / 1024)} KB`),
          h('button', { class: 'icon danger', title: 'Delete picture', onclick: () => {
            const users = pictureUsers(a.name);
            if (users.length) { hooks.notify(`${a.name} is still used by ${users.join(', ')}. Change those first.`); return; }
            S.project.assets = S.project.assets.filter((x) => x !== a); hooks.commit();
          } }, '×'))),
        (S.project.sounds || []).map((a) => h('div', { class: 'var pic-row' },
          h('span', { class: 'snd-ico', 'aria-hidden': 'true' }, '🔊'), h('span', { class: 'vname' }, a.name),
          h('span', { class: 'muted start-count' }, `${Math.round(uploadSize(a) / 1024)} KB`),
          h('button', { class: 'icon danger', title: 'Delete sound', onclick: () => {
            const users = soundUsers(a.name);
            if (users.length) { hooks.notify(`${a.name} is still used by ${users.join(', ')}. Change those first.`); return; }
            S.project.sounds = S.project.sounds.filter((x) => x !== a); hooks.commit();
          } }, '×'))))]
        : [h('p', { class: 'muted' }, 'Built-in pictures and sounds are ready to use. Upload your own here, or on an Image or a Sound.')]),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn add-screen', type: 'button', onclick: () => pickPicture(async ({ fileName, data }) => {
          const name = assetName(S.project, fileName);
          S.project.assets.push({ name, ...await keep(data) }); hooks.commit();
        }, hooks.notify), 'data-ab': 'upload-picture' }, '+ Upload picture'),
        h('button', { class: 'btn add-screen', type: 'button', onclick: () => pickSound(async ({ fileName, data }) => {
          const name = soundAssetName(S.project, fileName);
          S.project.sounds.push({ name, ...await keep(data), title: fileName.replace(/\.[^.]*$/, '') }); hooks.commit();
        }, hooks.notify), 'data-ab': 'side-upload-sound' }, '+ Upload sound'))] : []),
    // Web pages for Embeds: only shown once the app has one (pasted or uploaded on an Embed)
    ...((S.project.pages || []).length ? [
      h('h3', {}, 'Web pages (whole app)'),
      h('div', { class: 'pic-list' }, S.project.pages.map((a) => h('div', { class: 'var pic-row', 'data-ab': 'page:' + a.name },
        h('span', { class: 'snd-ico', 'aria-hidden': 'true' }, isReadyMade(a) ? '🧩' : a.kind === 'model' ? '🧊' : '🌐'), h('span', { class: 'vname' }, a.name),
        h('span', { class: 'muted start-count' }, isReadyMade(a) ? titleOf(a) : `${Math.round(uploadSize(a) / 1024)} KB`),
        h('button', { class: 'icon danger', title: isReadyMade(a) ? 'Delete these settings' : a.kind === 'model' ? 'Delete 3D file' : 'Delete web page', onclick: () => {
          const users = S.project.screens.flatMap((sc) => sc.objects.filter((o) => o.instances.some((i) => i.page === a.name)).map((o) => o.name));
          if (a.kind === 'model') users.push(...partUsers('model', a.name));
          if (users.length) { hooks.notify(`${a.name} is still used by ${users.join(', ')}. Change those first.`); return; }
          S.project.pages = S.project.pages.filter((x) => x !== a);
          if (!S.project.pages.length) delete S.project.pages;
          hooks.commit();
        } }, '×'))))] : []),
    ...(S.project.assets.length || S.project.sounds?.length || S.project.pages?.some((a) => !isReadyMade(a)) ? [storageNote()] : []),
    h('p', { class: 'muted legal' }, h('span', { 'data-ab': 'version' }, `App Builder ${VERSION}. `), 'Free for education. Commercial use by permission only.'),
  );
}

// The All screens sheet: events that run on every screen. Opens it in the Events tab.
function allScreensRow() {
  const n = allScreensEvents(S.project).length;
  const on = S.sheet === 'all' && S.tab === 'events';
  return h('div', { class: 'tree-node' }, h('div', { class: 'tree-row screen all-screens' + (on ? ' on' : '') },
    h('button', { class: 'link', type: 'button', 'data-ab': 'all-screens', 'aria-current': on ? 'true' : null,
      title: 'Events that run on every screen, like a Home button on each one',
      onclick: () => { S.sheet = 'all'; if (S.tab === 'events') hooks.refresh(); else hooks.setTab('events'); } },
    '\u29c9 All screens', h('span', { class: 'kind' }, n ? `${n} event${n === 1 ? '' : 's'}` : 'events'))));
}

// Names a whole-app variable, list or table can't take: other variables, functions and parameters
// (a parameter is a plain name inside its function, so the two would mean the same thing there)
function usedNames() { return [...S.project.variables.map((x) => x.name), ...functionsOf(S.project).map((f) => f.name), ...codesOf(S.project).map((c) => c.name), ...paramNames(S.project), ...computedIn(S.project).flatMap((i) => [...stepNames(i.computed)])]; }

// Functions (Level 4): named pieces of event sheet any event can call. Each opens in the Events tab.
let renamingFn = null; // id of the function being renamed
function functionsRows() {
  const fns = functionsOf(S.project);
  const open = (f) => { S.sheet = 'fn:' + f.id; if (S.tab === 'events') hooks.refresh(); else hooks.setTab('events'); };
  const row = (f) => {
    const on = S.sheet === 'fn:' + f.id && S.tab === 'events';
    if (renamingFn === f.id) {
      return h('div', { class: 'tree-row fn on' }, renameInput({ value: f.name, label: 'Function name', notify: hooks.notify,
        taken: functionNamesTaken(S.project, f.name),
        onDone: () => { renamingFn = null; hooks.refresh(); },
        onSave: (v) => { renameFunction(S.project, f.name, v); renamingFn = null; hooks.commit(); } }));
    }
    const menu = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      openMenu({ x: r.left, y: r.bottom + 4, returnFocus: e.currentTarget, items: [
        { label: 'Rename', fn: () => { renamingFn = f.id; hooks.refresh(); } },
        { label: 'Delete function', danger: true, fn: () => {
          const users = functionUsers(S.project, f.name).filter((w) => w !== f.name);
          if (users.length) { hooks.notify(`${f.name} is still called on ${users.join(', ')}. Remove those calls first.`); return; }
          S.project.functions = fns.filter((x) => x !== f);
          if (S.sheet === 'fn:' + f.id) S.sheet = 'screen';
          hooks.commit();
        } },
      ] });
    };
    return h('div', { class: 'tree-row fn' + (on ? ' on' : '') },
      h('button', { class: 'link', type: 'button', 'data-ab': 'function:' + f.name, 'aria-current': on ? 'true' : null, title: `Open ${f.name} (double-click to rename)`,
        ondblclick: () => { renamingFn = f.id; hooks.refresh(); }, onclick: () => open(f) },
      `${f.name}(${f.params.join(', ')})`),
      on ? h('button', { class: 'icon more', type: 'button', title: 'More', 'aria-label': `More for ${f.name}`, 'data-ab': 'function-menu', 'aria-haspopup': 'menu', onclick: menu }, '\u22ef') : null);
  };
  return h('div', { class: 'tree-node fns' },
    h('div', { class: 'tree-row screen fns-head' }, h('span', { class: 'fns-title', title: 'Named lists of actions that any event can call, like SaveEntry(text)' }, '\u0192 Functions'),
      h('span', { class: 'kind' }, fns.length ? `${fns.length}` : '')),
    h('div', { class: 'tree-children' },
      ...fns.map(row),
      h('button', { class: 'btn add-obj', type: 'button', 'data-ab': 'add-function', title: 'A named list of actions you can call from any event', onclick: () => {
        const taken = new Set(functionNamesTaken(S.project));
        let name = 'MyFunction', n = 2;
        while (taken.has(name)) name = 'MyFunction' + n++;
        const f = newFunction(S.project, name);
        renamingFn = f.id; S.sheet = 'fn:' + f.id;
        if (S.tab !== 'events') hooks.setTab('events');
        hooks.commit();
      } }, '+ Function')));
}

// Code (the Code extension): functions written in Python or JavaScript. Each opens in the Events tab, as a function does.
let renamingCode = null; // id of the one being renamed
function codesRows() {
  const parts = codesOf(S.project), open = (c) => { S.sheet = 'code:' + c.id; if (S.tab === 'events') hooks.refresh(); else hooks.setTab('events'); };
  const row = (c) => {
    const on = S.sheet === 'code:' + c.id && S.tab === 'events';
    if (renamingCode === c.id) return h('div', { class: 'tree-row fn on' }, renameInput({ value: c.name, label: 'Name of this code', notify: hooks.notify, taken: functionNamesTaken(S.project, c.name),
      onDone: () => { renamingCode = null; hooks.refresh(); }, onSave: (v) => { renameCode(S.project, c.name, v); renamingCode = null; hooks.commit(); } }));
    const menu = (e) => { const r = e.currentTarget.getBoundingClientRect(); openMenu({ x: r.left, y: r.bottom + 4, returnFocus: e.currentTarget, items: [
      { label: 'Rename', fn: () => { renamingCode = c.id; hooks.refresh(); } },
      { label: 'Delete code', danger: true, fn: () => {
        const users = codeUsers(S.project, c.name);
        if (users.length) { hooks.notify(`${c.name} is still used on ${users.join(', ')}. Remove those events first.`); return; }
        S.project.codes = parts.filter((x) => x !== c); if (!S.project.codes.length) delete S.project.codes;
        if (S.sheet === 'code:' + c.id) S.sheet = 'screen';
        hooks.commit();
      } }] }); };
    return h('div', { class: 'tree-row fn' + (on ? ' on' : '') },
      h('button', { class: 'link', type: 'button', 'data-ab': 'code:' + c.name, 'aria-current': on ? 'true' : null, title: `Open ${c.name} (double-click to rename)`, ondblclick: () => { renamingCode = c.id; hooks.refresh(); }, onclick: () => open(c) }, c.name),
      h('span', { class: 'kind' }, c.lang === 'python' ? 'Python' : 'JavaScript'),
      on ? h('button', { class: 'icon more', type: 'button', title: 'More', 'aria-label': `More for ${c.name}`, 'data-ab': 'code-menu', 'aria-haspopup': 'menu', onclick: menu }, '\u22ef') : null);
  };
  return h('div', { class: 'tree-node fns' },
    h('div', { class: 'tree-row screen fns-head' }, h('span', { class: 'fns-title', title: 'Functions you write yourself in Python or JavaScript, for your events to call' }, '</> Code'), h('span', { class: 'kind' }, parts.length ? `${parts.length}` : '')),
    h('div', { class: 'tree-children' }, ...parts.map(row),
      h('button', { class: 'btn add-obj', type: 'button', 'data-ab': 'add-code', title: 'A function you write in Python or JavaScript', onclick: () => {
        const taken = new Set(functionNamesTaken(S.project)); let name = 'MyCode', n = 2;
        while (taken.has(name)) name = 'MyCode' + n++;
        const c = newCode(S.project, name);
        renamingCode = c.id; S.sheet = 'code:' + c.id;
        if (S.tab !== 'events') hooks.setTab('events');
        hooks.commit();
      } }, '+ Code')));
}

// every event in a list, sub-events included, with where it is ("an event on Home")
function eachEventWhere(cb) {
  const walk = (evs, where) => { for (const ev of evs || []) { cb(ev, where); walk(ev.children, where); } };
  for (const sc of S.project.screens) walk(sc.events, 'an event on ' + sc.name);
  walk(allScreensEvents(S.project), 'an event on All screens');
  for (const f of functionsOf(S.project)) walk(f.events, 'the function ' + f.name);
}

// objects and events that use a picture (so it isn't deleted out from under them)
// objects whose ready-made settings name a picture or 3D file
function partUsers(type, name) {
  const pages = settingsUsing(S.project, type, name);
  return S.project.screens.flatMap((sc) => sc.objects.filter((o) => o.instances.some((i) => pages.includes(i.page))).map((o) => o.name));
}
function pictureUsers(name) {
  const out = new Set(partUsers('picture', name));
  for (const sc of S.project.screens) {
    for (const o of sc.objects) if (o.instances.some((i) => i.image === name)) out.add(o.name);
  }
  eachEventWhere((ev, where) => { if (ev.actions.some((a) => a.type === 'setImage' && a.image === name)) out.add(where); });
  for (const sc of S.project.screens) for (const o of sc.objects) if (o.instances.some((i) => i.background === name)) out.add(o.name);
  for (const t of S.project.variables.filter(isTable)) {
    const pf = t.table.fields.filter((f) => f.type === 'picture');
    if (t.value.some((r) => pf.some((f) => r[f.name] === name))) out.add('the table ' + t.name);
  }
  return [...out];
}

// objects and events that use an uploaded sound
function soundUsers(name) {
  const out = new Set();
  for (const sc of S.project.screens) {
    for (const o of sc.objects) if (o.instances.some((i) => i.sound === name)) out.add(o.name);
  }
  eachEventWhere((ev, where) => { if (ev.actions.some((a) => a.type === 'setSound' && a.sound === name)) out.add(where); });
  for (const t of S.project.variables.filter(isTable)) {
    const sf = t.table.fields.filter((f) => f.type === 'sound');
    if (t.value.some((r) => sf.some((f) => r[f.name] === name))) out.add('the table ' + t.name);
  }
  return [...out];
}

// Lists (whole app): name, starting items typed as  a, b, c  (or a compact 2D grid when items are lists)
function listSection() {
  const is2D = (v) => v.value.length > 0 && v.value.every(Array.isArray);
  const gridEditor = (v) => {
    const cols = Math.max(1, ...v.value.map((r) => r.length));
    for (const r of v.value) while (r.length < cols) r.push(0);
    return h('div', { class: 'grid2d-wrap' },
      h('div', { class: 'tbl-edit' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', { class: 'rn' }, '#'),
          ...Array.from({ length: cols }, (_, ci) => h('th', {}, String(ci))))),
        h('tbody', {}, v.value.map((r, ri) => h('tr', {},
          h('td', { class: 'rn', title: `Row ${ri}: ${v.name}[${ri}]` }, String(ri)),
          ...r.map((cell, ci) => h('td', {}, h('input', { class: 'cell num', value: String(cell ?? ''),
            'aria-label': `${v.name}[${ri}][${ci}]`, 'data-ab': `grid:${v.name}:${ri}:${ci}`,
            onchange: (e) => { r[ci] = parseValue(e.target.value); commitKeepFocus(e.target); } })))))))),
      h('div', { class: 'tbl-tools' },
        h('button', { class: 'btn small', type: 'button', 'data-ab': `grid-add-row:${v.name}`, onclick: () => { v.value.push(Array(cols).fill(0)); hooks.commit(); } }, '+ Row'),
        h('button', { class: 'btn small', type: 'button', 'data-ab': `grid-add-col:${v.name}`, onclick: () => { for (const r of v.value) r.push(0); hooks.commit(); } }, '+ Col'),
        v.value.length > 1 ? h('button', { class: 'btn small', type: 'button', onclick: () => { v.value.pop(); hooks.commit(); } }, '− Row') : null,
        cols > 1 ? h('button', { class: 'btn small', type: 'button', onclick: () => { for (const r of v.value) r.pop(); hooks.commit(); } }, '− Col') : null));
  };
  const rows = S.project.variables.filter(isList).map((v) => {
    const twoD = is2D(v);
    return h('div', { class: 'list-var' },
      h('div', { class: 'var' },
        renamingVar === v.name
          ? renameInput({ value: v.name, label: 'List name', notify: hooks.notify, taken: usedNames(),
            onDone: () => { renamingVar = null; hooks.refresh(); },
            onSave: (nv) => { renameVariable(S.project, v.name, nv); renamingVar = null; hooks.commit(); } })
          : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingVar = v.name; hooks.refresh(); } }, v.name),
        h('span', { class: 'muted start-count' }, twoD ? `${v.value.length}×${v.value[0]?.length || 0} grid` : `${v.value.length} at start`),
        h('span', { class: 'now', 'data-now': v.name }, nowText(v.name)),
        !twoD && (!S.rf || S.rf.tables) ? h('button', { class: 'btn small', type: 'button', 'data-ab': `make-grid:${v.name}`, title: 'Turn into a 2D grid (list of lists)',
          onclick: () => { v.value = v.value.length ? [v.value, Array(v.value.length).fill(0)] : [[0, 0, 0, 0], [0, 0, 0, 0]]; hooks.commit(); } }, '2D') : null,
        rememberBtn(v),
        h('button', { class: 'icon danger', title: 'Delete list', onclick: () => { S.project.variables = S.project.variables.filter((x) => x !== v); hooks.commit(); } }, '\u00d7')),
      twoD ? gridEditor(v) : h('input', { class: 'ctl list-start', value: v.value.join(', '), placeholder: 'Starting items, e.g. Milk, Eggs', 'aria-label': `Starting items of ${v.name}`,
        onchange: (e) => { v.value = e.target.value.split(',').map((x) => x.trim()).filter(Boolean).map(parseValue); hooks.commit(); } }));
  });
  return [
    h('h3', {}, 'Lists (whole app)'),
    ...(rows.length ? rows : [h('p', { class: 'muted' }, 'None yet.')]),
    addRow('New list', (name) => {
      if (!isIdentifier(name)) { hooks.notify('List names use letters, numbers and _ only, and can\u2019t start with a number.'); return false; }
      if (usedNames().includes(name)) { hooks.notify('There is already something called ' + name); return false; }
      S.project.variables.push({ name, value: [] }); hooks.commit();
    }),
  ];
}

// Tables (whole app): a small spreadsheet per table. Columns are fields (text or number), rows are records.
// What is typed here is the table at the start; while the app runs, the live rows show underneath.
let renamingField = null; // `${table}.${field}` being renamed
const jsonOpen = new Set();  // tables whose JSON view is open

// "Rows come from": the app, a Google Sheet (the Google Sheets extension) or the maker's Supabase project (the Supabase
// extension). Null when neither is on. short: for the Properties of a Table on the screen, which has the same choice
const FROM = { app: 'its own rows', sheet: 'the sheet', supabase: 'Supabase' };
export function rowsFrom(v, { short = false } = {}) {
  const online = isOnline(v), ready = isConnected(v), name = v.name, own = isOwn(v), now = own ? 'supabase' : online ? 'sheet' : 'app';
  const sheets = hasExtension(S.project, 'online') || isSheet(v), supabase = hasExtension(S.project, 'supabase') || own;
  if (!sheets && !supabase) return null;
  const setUp = { supabase: () => openTableSetup(name), sheet: () => openOnlineSetup({ table: v, onDone: (chosen) => {
    const t = S.project.variables.find((x) => x.name === name);
    if (!t) return;
    useSource(t, chosen);
    const added = chosen.form ? formButton(name, chosen.form.label) : '';
    hooks.commit(); // the sheet, its fields and the button: one step for Undo
    hooks.notify(`${name} now reads its rows from the sheet.${added ? ` Added a “${added}” button to this screen.` : ''}`);
  } }) };
  const missing = own && ready ? missingFields(v) : [], id = (what) => `${short ? 'props-' : ''}${what}:${name}`;
  const pick = h('select', { class: 'ctl', 'data-ab': id('rows-from'), 'aria-label': `Rows of ${name} come from`, onchange: () => {
    const to = pick.value;
    if (to !== 'app') { pick.value = now; setUp[to](); return; } // nothing changes until setup is finished
    forgetCopies({ variables: [v] }, rememberStore());
    delete v.source; hooks.commit();
    hooks.notify(`${name} keeps its own rows again. ${own ? 'Nothing in Supabase was deleted. ' : ''}Undo goes back to ${FROM[now]}.`);
  } }, h('option', { value: 'app', selected: !online }, 'This app'),
  sheets ? h('option', { value: 'sheet', selected: isSheet(v) }, 'A Google Sheet') : null,
  supabase ? h('option', { value: 'supabase', selected: own }, 'Supabase') : null);
  // the rules are in Supabase, so choosing another opens its window, and nothing changes until they've been checked
  const who = own && ready ? h('select', { class: 'ctl', 'data-ab': id('share'), 'aria-label': `Who can use the rows of ${name}`, onchange: () => { const to = who.value; who.value = shareOf(v); openTableSetup(name, { share: to }); } },
    ...Object.entries(SHARES).map(([value, s]) => h('option', { value, selected: value === shareOf(v) }, s.label))) : null;
  const warn = (text, what) => h('p', { class: 'online-warn small', 'data-ab': what ? id(what) : null }, text);
  return h('div', { class: 'rows-from' },
    h('label', {}, 'Rows come from ', pick),
    who ? h('label', {}, 'Who can use them ', who) : null,
    online ? h('div', { class: 'rows-from-btns' },
      h('button', { class: 'btn small' + (ready && !missing.length ? '' : ' primary'), type: 'button', 'data-ab': id('online-setup'), onclick: setUp[now] }, own && ready ? (missing.length ? 'Add the new fields…' : 'Check…') : 'Set up…'),
      own ? h('button', { class: 'btn small', type: 'button', 'data-ab': id('to-supabase'), onclick: () => hooks.openSupabase() }, 'Supabase settings') : null,
      ready && !own ? h('a', { class: 'btn small', href: sheetPage(v.source), target: '_blank', rel: 'noopener noreferrer' }, 'Open the sheet') : null) : null,
    missing.length ? warn(`${missing.join(' and ')} ${missing.length === 1 ? 'isn’t' : 'aren’t'} in Supabase yet, so nothing there is saved.`, 'not-there') : null,
    online && !ready ? warn(own ? 'It isn’t set up in Supabase yet, so the app shows the example rows.' : 'No sheet is connected yet, so the app shows the example rows.') : null,
    own && ready && isLinked(v) && !parentOf(S.project, v) ? warn('The table it goes with isn’t kept in Supabase with an organiser any more, so the app shows the example rows. Choose Check to pick another.') : null,
    own && ready && !projectOf(S.project) ? warn('No Supabase project is connected, so the app shows the example rows. Choose Supabase settings.') : null,
    short ? null : h('p', { class: 'muted small' }, own ? `People sign in. ${SHARES[shareOf(v)].says}${v.source.lock ? ' Rows lock once they’re sent.' : ''}` : online ? 'Everyone sees the same rows. Your app can read them but not change them.' : 'Each person has their own rows, kept in their browser if you turn on Remember.'),
    ready && !own && !short ? warn('Anyone who uses your app can open the whole spreadsheet, every tab and column.') : null);
}

// Supabase in the Project list: it belongs to the whole app, so it sits with All screens and Functions. Its settings are in Properties
function supabaseRow() {
  const on = projectOf(S.project), picked = S.selId === SUPABASE && S.tab === 'design';
  return h('div', { class: 'tree-node' }, h('div', { class: 'tree-row screen all-screens' + (picked ? ' on' : '') },
    h('button', { class: 'link', type: 'button', 'data-ab': 'supabase', 'aria-current': picked ? 'true' : null, title: 'Your Supabase project, where people’s rows are kept', onclick: () => hooks.openSupabase() },
      '⛁ Supabase', h('span', { class: 'kind' + (on ? '' : ' todo') }, on ? 'connected' : 'set up'))));
}
// The button step 3 of setup offers: made once, on the screen being edited. Later setups change its words. -> its words, if it was made
function formButton(table, label) {
  for (const s of S.project.screens) for (const ev of allEvents(s.events)) {
    if (!(ev.actions || []).some((a) => a.type === 'openForm' && a.table === table)) continue;
    const made = s.objects.find((o) => o.kind === 'button' && o.name === (ev.conds || []).find((c) => c.type === 'onClicked')?.target);
    if (made) made.instances[0].text = label;
    return '';
  }
  const s = screen(), { obj, inst } = addObject(s, 'button', sizeOf(S.project, s));
  inst.text = label;
  inst.w = Math.max(inst.w, Math.min(320, 40 + label.length * 9)); inst.x = Math.round((sizeOf(S.project, s).w - inst.w) / 2);
  s.events.push(newEvent({ conds: [{ type: 'onClicked', target: obj.name }], actions: [{ type: 'openForm', table }] }));
  return label;
}

// ---------- computed values (ui/computed-dialog.js) ----------
// offered with functions (Level 4), and always once a project has some
const showComputed = () => !S.rf || S.rf.functions || computedIn(S.project).length > 0;
let answersNow = null, answersFor = ''; // the starting answers, worked out again only when the project has changed
function answers() {
  const now = JSON.stringify([S.project.variables, S.project.functions]);
  if (now !== answersFor || !answersNow) { answersFor = now; answersNow = startAnswers(S.project); }
  return answersNow;
}
export function editComputed(target, done = () => {}) { // done(name): before it's kept, for what else a new one changes
  const v = S.project.variables.find((x) => x.name === (target.table ?? target.variable)), f = target.field && v.table.fields.find((x) => x.name === target.field);
  const isNew = target.field === '';
  openComputed({ project: S.project, target, nameProblem: (n) => nameProblem(n, isNew ? tableFields(v) : usedNames()),
    onSave: (name, computed) => {
      if (target.variable === '') S.project.variables.push({ name, value: 0, computed }); 
      else if (isNew) v.table.fields.push({ name, type: 'text', computed });
      else (f || v).computed = computed;
      settleComputed(S.project); done(name); hooks.commit();
    },
    onTypeIn: (f || v)?.computed ? () => {
      const item = computedIn(S.project).find((i) => (f ? i.field === f : i.variable === v)), now = answers();
      const got = f ? v.value.map((r, i) => now.valueOf(item, i)) : now.valueOf(item);
      delete (f || v).computed;
      if (f) v.value.forEach((r, i) => { r[f.name] = fieldValue(f.type, got[i]).value ?? (f.type === 'number' ? null : ''); }); else v.value = got ?? 0;
      hooks.commit();
    } : null });
}
const problemOf = (label) => problemsIn(S.project).find((p) => p.item.label === label)?.message || '';
// "fx daysLate * feePerDay": opens the editor
function formulaBtn(item, problem) {
  return h('button', { class: 'formula' + (problem ? ' bad' : ''), type: 'button', 'data-ab': `formula:${item.label}`, title: problem || 'Change how it\u2019s computed', 'aria-label': `How ${item.name} is computed: ${describe(item.computed)}`,
    onclick: () => editComputed(item.table ? { table: item.table.name, field: item.name } : { variable: item.name }) }, problem ? '\u26a0 ' : FX(), ' ', item.computed.f ? formulaWords(item.computed.f, colours(S.project, item)) : describe(item.computed));
}
function howIsIt(item, row) { openHow({ project: S.project, item, row, answers: answers(), onEdit: () => editComputed(item.table ? { table: item.table.name, field: item.name } : { variable: item.name }) }); }
function computedVar(v, i) {
  const item = computedIn(S.project).find((x) => x.variable === v), problem = problemOf(v.name), start = problem ? null : answers().valueOf(item);
  return h('div', { class: 'var computed-var' },
    renamingVar === v.name
      ? renameInput({ value: v.name, label: 'Variable name', notify: hooks.notify, taken: usedNames(), onDone: () => { renamingVar = null; hooks.refresh(); }, onSave: (nv) => { renameVariable(S.project, v.name, nv); renamingVar = null; hooks.commit(); } })
      : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingVar = v.name; hooks.refresh(); } }, v.name),
    h('button', { class: 'answer', type: 'button', 'data-ab': `answer:${v.name}`, title: 'See how it got there', onclick: () => howIsIt(item) }, problem || start === null || start === '' ? '\u2014' : fmt(start)),
    h('span', { class: 'now', 'data-now': v.name }, nowText(v.name)),
    h('button', { class: 'icon danger', title: 'Delete variable', onclick: () => { S.project.variables.splice(i, 1); hooks.commit(); } }, '\u00d7'),
    formulaBtn(item, problem), problem ? h('p', { class: 'computed-bad' }, problem) : null);
}

// Values with a $ (2.94.0). A lesson says what to do itself, so nothing is ticked or turned into numbers there
const canTick = () => !S.locked && !S.rf?.custom && (!S.rf || S.rf.tables);
const canTurn = (v) => (f) => canTick() && !S.project.screens.some((s) => s.objects.some((o) => o.instances.some((i) => i.savesTo === `${v.name}.${f.name}`)));
// -> what to say about it
function moneyCame(v, names = [], turned = []) {
  if (!names.length || !canTick()) return '';
  const shown = tickMoney(S.project, v, names), many = names.length > 1, list = names.join(' and ');
  return ` ${turned.length ? `${turned.join(' and ')} ${turned.length > 1 ? 'are number columns' : 'is a number column'} now. ` : ''}${list} ${shown ? `show${many ? '' : 's'} as money` : 'will show as money in a Table'}.`;
}

function tableSection() {
  const used = usedNames;
  const blocks = S.project.variables.filter(isTable).map((v) => {
    const fields = v.table.fields, columns = computedIn(S.project).filter((i) => i.table === v);
    const fieldHead = (f, fi) => {
      if (renamingField === `${v.name}.${f.name}`) {
        return h('th', {}, renameInput({ value: f.name, label: 'Field name', notify: hooks.notify, taken: fields.map((x) => x.name),
          onDone: () => { renamingField = null; hooks.refresh(); },
          onSave: (nv) => { renameField(S.project, v.name, f.name, nv); renamingField = null; hooks.commit(); } }));
      }
      const item = f.computed && columns.find((i) => i.field === f);
      return h('th', item ? { class: 'computed' } : {}, h('button', { class: 'link-name fld', type: 'button', 'data-ab': `field-menu:${v.name}.${f.name}`, title: `${f.name}: ${f.type === 'number' ? 'numbers' : f.type === 'picture' ? 'pictures' : f.type === 'sound' ? 'sounds' : 'text'}. Click for options`, 'aria-haspopup': 'menu',
        onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); openMenu({ x: r.left, y: r.bottom + 4, returnFocus: e.currentTarget, items: [
          { label: 'Rename', fn: () => { renamingField = `${v.name}.${f.name}`; hooks.refresh(); } },
          showComputed() ? { label: f.computed ? 'Change how it\u2019s computed' : 'Computed\u2026', title: 'Each row works out its own answer', fn: () => editComputed({ table: v.name, field: f.name }) } : null,
          ...(f.computed ? [] : FIELD_TYPES).map(([t, label]) => ({ label: (f.type === t ? '✓ ' : '') + label, disabled: f.type === t, fn: () => {
            const dollars = t === 'number' && v.value.some((r) => moneyValue(r[f.name]) !== null), as = (x) => (t === 'number' ? moneyValue(x) ?? x : x);
            const bad = v.value.filter((r) => fieldValue(t, as(r[f.name])).error).length;
            if (bad) { hooks.notify(`${bad} row${bad === 1 ? ' has' : 's have'} text in ${f.name} that isn't a number. Change ${bad === 1 ? 'it' : 'them'} first.`); return; }
            f.type = t; delete f.to; for (const r of v.value) r[f.name] = fieldValue(t, as(r[f.name])).value;
            const said = dollars ? moneyCame(v, [f.name]) : ''; hooks.commit(); if (said) hooks.notify(said.trim());
          } })),
          // advanced: link this field to another table's rows (by that table's first field)
          ...(fi > 0 && !f.computed ? S.project.variables.filter((t) => isTable(t) && t !== v).map((t) => ({ label: (f.type === 'link' && f.to === t.name ? '✓ ' : '') + `Links to ${t.name}`, 'data-ab': `link-to:${t.name}`,
            disabled: f.type === 'link' && f.to === t.name, fn: () => {
              f.type = 'link'; f.to = t.name; for (const r of v.value) r[f.name] = fieldValue('text', r[f.name]).value; hooks.commit();
              hooks.notify(`${f.name} now names a row of ${t.name} (by its ${t.table.fields[0]?.name ?? 'first field'}).`);
            } })) : []),
          fi > 0 ? { label: 'Move left', fn: () => { fields.splice(fi - 1, 0, fields.splice(fi, 1)[0]); hooks.commit(); } } : null,
          fields.length > 1 ? { label: 'Delete field', danger: true, fn: () => { fields.splice(fi, 1); for (const r of v.value) delete r[f.name]; if (v.source?.columns) delete v.source.columns[f.name]; hooks.commit(); } } : null,
        ] }); } }, f.name, h('small', { class: 'ftype' }, f.type === 'number' ? ' 123' : f.type === 'list' ? ' [ ]' : f.type === 'link' ? ` → ${f.to}` : f.type === 'picture' ? ' 🖼' : f.type === 'sound' ? ' 🔊' : ' abc')), item ? formulaBtn(item, problemOf(item.label)) : null);
    };
    // its answer, which can't be typed over
    const answerCell = (r, ri, f) => {
      const item = columns.find((i) => i.field === f), got = problemOf(item.label) ? null : answers().valueOf(item, ri);
      return h('button', { class: 'cell answer' + (f.type === 'number' ? ' num' : ''), type: 'button', title: 'See how it got there', 'aria-label': `${v.name} row ${ri} ${f.name}: ${got === null || got === '' ? 'blank' : fmt(got)}. See how it got there`, 'data-ab': `cell:${v.name}:${ri + 1}:${f.name}`, onclick: () => howIsIt(item, ri) }, got === null || got === undefined || got === '' ? '\u2014' : fmt(got));
    };
    const cellInput = (r, ri, f) => (f.computed ? answerCell(r, ri, f) : f.type === 'link' ? linkCell(r, ri, f) : f.type === 'picture' ? pictureCell(r, ri, f) : f.type === 'sound' ? soundCell(r, ri, f) : textCell(r, ri, f));
    // a sound field: one of the app's sounds at the start (recordings made while the app runs fill it later)
    const soundCell = (r, ri, f) => {
      const cur = String(r[f.name] ?? ''), names = soundNames(S.project), made = isRef(cur) || cur.startsWith('data:');
      return h('select', { class: 'cell', 'aria-label': `${v.name} row ${ri} ${f.name}`, 'data-ab': `cell:${v.name}:${ri + 1}:${f.name}`,
        onchange: (e) => { r[f.name] = e.target.value; commitKeepFocus(e.target); } },
        h('option', { value: '' }, '—'),
        made ? h('option', { value: cur, selected: true }, 'recorded in the app') : null,
        cur && !made && !names.includes(cur) ? h('option', { value: cur, selected: true }, `${cur} (missing)`) : null,
        names.map((n) => h('option', { value: n, selected: n === cur }, n)));
    };
    // a picture field: one of the app's pictures at the start (pictures made while the app runs fill it later)
    const pictureCell = (r, ri, f) => {
      const cur = String(r[f.name] ?? ''), names = imageNames(S.project), made = isRef(cur) || cur.startsWith('data:');
      return h('span', { class: 'cell-pic-pick' },
        cur ? h('img', { class: 'cell-pic', src: imageData(S.project, cur), alt: '' }) : null,
        h('select', { class: 'cell', 'aria-label': `${v.name} row ${ri} ${f.name}`, 'data-ab': `cell:${v.name}:${ri + 1}:${f.name}`,
          onchange: (e) => { r[f.name] = e.target.value; commitKeepFocus(e.target); } },
          h('option', { value: '' }, '—'),
          made ? h('option', { value: cur, selected: true }, 'made in the app') : null,
          cur && !made && !names.includes(cur) ? h('option', { value: cur, selected: true }, `${cur} (missing)`) : null,
          names.map((n) => h('option', { value: n, selected: n === cur }, n))));
    };
    // a linked field: choose one of the other table's keys (a value that isn't one shows as broken)
    const linkCell = (r, ri, f) => {
      const keys = linkKeys(S.project, f.to), cur = String(r[f.name] ?? '');
      const broken = cur !== '' && !keys.includes(cur);
      return h('select', { class: 'cell link' + (broken ? ' broken' : ''), 'aria-label': `${v.name} row ${ri} ${f.name}`, 'data-ab': `cell:${v.name}:${ri + 1}:${f.name}`,
        title: broken ? `No row of ${f.to} is called "${cur}"` : `A row of ${f.to}`,
        onchange: (e) => { r[f.name] = e.target.value; commitKeepFocus(e.target); } },
        h('option', { value: '' }, '—'),
        broken ? h('option', { value: cur, selected: true }, `${cur} (missing)`) : null,
        keys.filter((k, i) => k !== '' && keys.indexOf(k) === i).map((k) => h('option', { value: k, selected: k === cur }, k)));
    };
    const textCell = (r, ri, f) => h('input', { class: 'cell' + (f.type === 'number' ? ' num' : ''), value: Array.isArray(r[f.name]) ? r[f.name].join(', ') : String(r[f.name] ?? ''), placeholder: f.type === 'list' ? 'a, b, c' : null, 'aria-label': `${v.name} row ${ri} ${f.name}`, 'data-ab': `cell:${v.name}:${ri + 1}:${f.name}`,
      inputmode: f.type === 'number' ? 'decimal' : null,
      onchange: (e) => {
        const dollars = f.type === 'number' ? moneyValue(e.target.value) : null, res = fieldValue(f.type, dollars ?? e.target.value);
        if (res.error) { hooks.notify(`${f.name} holds numbers: ${res.error}.`); e.target.value = String(r[f.name] ?? ''); return; }
        const before = r[f.name];
        r[f.name] = res.value;
        // a key (first field) that other tables link to: their rows follow the new name
        const moved = f === fields[0] && typeof before === 'string' && !v.value.some((x) => x !== r && x[f.name] === before) ? renameKey(S.project, v.name, before, String(res.value)) : 0;
        const said = dollars === null ? '' : moneyCame(v, [f.name]);
        commitKeepFocus(e.target);
        if (said) hooks.notify(said.trim());
        if (moved) hooks.notify(`${moved} linked row${moved === 1 ? '' : 's'} now say${moved === 1 ? 's' : ''} "${res.value}".`);
      },
      // pasting cells from a spreadsheet (more than one cell) fills the table from here, adding rows as needed
      onpaste: (e) => {
        const text = e.clipboardData?.getData('text/plain') ?? '';
        if (!/[\t\n]/.test(text.replace(/\n+$/, ''))) return;
        e.preventDefault();
        const res = pasteRows(v, text, { row: ri + 1, field: f.name, toNumber: canTurn(v) });
        if (res.error) { hooks.notify(`Nothing pasted: ${res.error}.`); return; }
        const said = moneyCame(v, res.money, res.turned); hooks.commit();
        hooks.notify(`Pasted ${res.rows} row${res.rows === 1 ? '' : 's'}${res.skipped ? `; ${res.skipped} cell${res.skipped === 1 ? '' : 's'} past the last field left out (add a field first)` : ''}.${said}`);
      } });
    const grid = h('div', { class: 'tbl-edit' }, h('table', {},
      h('thead', {}, h('tr', {}, h('th', { class: 'rn' }, '#'), fields.map(fieldHead), h('th', { class: 'addf' },
        h('button', { class: 'icon', type: 'button', title: 'Add a field (a column)', 'data-ab': `add-field:${v.name}`, onclick: () => {
          let n = fields.length + 1; while (fields.some((x) => x.name === 'field' + n)) n++;
          const name = 'field' + n; fields.push({ name, type: 'text' }); for (const r of v.value) r[name] = '';
          renamingField = `${v.name}.${name}`; hooks.commit();
        } }, '+')))),
      h('tbody', {}, v.value.map((r, ri) => h('tr', {}, h('td', { class: 'rn', title: `Row ${ri}: ${v.name}[${ri}]` }, String(ri)), fields.map((f) => h('td', f.computed ? { class: 'computed' } : {}, cellInput(r, ri, f))),
        h('td', {}, h('button', { class: 'icon danger', type: 'button', title: `Delete row ${ri}`, onclick: () => { v.value.splice(ri, 1); hooks.commit(); } }, '×')))))));
    const addRowBtn = h('button', { class: 'btn small', type: 'button', 'data-ab': `add-row:${v.name}`, onclick: () => {
      v.value.push(Object.fromEntries(typedFields(fields).map((f) => [f.name, f.type === 'number' ? null : f.type === 'list' ? [] : ''])));
      hooks.commit();
      queueMicrotask(() => document.querySelector(`[data-ab="cell:${v.name}:${v.value.length}:${typedFields(fields)[0]?.name}"]`)?.focus());
    } }, '+ Row');
    const pasteBtn = h('button', { class: 'btn small', type: 'button', 'data-ab': `paste-rows:${v.name}`, title: 'Paste rows copied from a spreadsheet',
      onclick: () => pasteDialog(v) }, 'Paste rows');
    const madeUpBtn = h('button', { class: 'btn small', type: 'button', 'data-ab': `made-up:${v.name}`, title: 'Fill the table with made-up rows, to try your app without real details',
      onclick: () => openMadeUp({ table: v, project: S.project, onRows: (rows, replace) => {
        v.value = replace ? rows : [...v.value, ...rows]; hooks.commit();
        hooks.notify(`${replace ? 'Replaced with' : 'Added'} ${rows.length} made-up row${rows.length === 1 ? '' : 's'}.`);
      } }) }, 'Made-up rows');
    const jsonBtn = h('button', { class: 'btn small', type: 'button', 'aria-pressed': String(jsonOpen.has(v.name)), 'data-ab': `json:${v.name}`, title: 'See the table as JSON: a list of records, the shape JavaScript and Python use',
      onclick: () => { if (jsonOpen.has(v.name)) jsonOpen.delete(v.name); else jsonOpen.add(v.name); hooks.refresh(); } }, '{ } JSON');
    return h('div', { class: 'table-var' },
      h('div', { class: 'var' },
        renamingVar === v.name
          ? renameInput({ value: v.name, label: 'Table name', notify: hooks.notify, taken: used(),
            onDone: () => { renamingVar = null; hooks.refresh(); },
            onSave: (nv) => { forgetCopies({ variables: [v] }, rememberStore()); renameVariable(S.project, v.name, nv); renamingVar = null; hooks.commit(); } })
          : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingVar = v.name; hooks.refresh(); } }, v.name),
        h('span', { class: 'muted start-count' }, isOnline(v) ? `${v.value.length} example row${v.value.length === 1 ? '' : 's'}` : `${v.value.length} row${v.value.length === 1 ? '' : 's'} at start`),
        h('span', { class: 'now', 'data-now': v.name }, nowText(v.name)),
        isOnline(v) ? null : rememberBtn(v), // the last copy does that job
        h('button', { class: 'icon danger', title: 'Delete table', onclick: () => {
          forgetCopies({ variables: [v] }, rememberStore());
          const links = linksTo(S.project, v.name).filter((l) => l.table !== v);
          unlinkTable(S.project, v.name);
          S.project.variables = S.project.variables.filter((x) => x !== v); hooks.commit();
          if (links.length) hooks.notify(`${links.map((l) => `${l.table.name}.${l.field.name}`).join(', ')} no longer link${links.length === 1 ? 's' : ''} anywhere (now plain text).`);
        } }, '×')),
      rowsFrom(v),
      h('div', { class: 'start-head' }, isOnline(v) ? 'Example rows (edit), for designing and tests' : 'Starting rows (edit)'),
      grid,
      ...columns.map((i) => problemOf(i.label)).filter((p, i, all) => p && all.indexOf(p) === i).map((p) => h('p', { class: 'computed-bad', 'data-ab': 'computed-bad' }, p)),
      h('div', { class: 'tbl-tools' }, addRowBtn, pasteBtn, madeUpBtn, jsonBtn, canOfferForm(v) ? h('button', { class: 'btn small', type: 'button', 'data-ab': `make-form:${v.name}`, title: 'A screen with a box for each column, to add and change its rows', onclick: () => { if (S.tab !== 'design') hooks.setTab('design'); formFor(v.name); } }, 'Make a form') : null),
      jsonOpen.has(v.name) ? jsonView(v) : null,
      h('div', { class: 'tbl-live', 'data-now-table': v.name }, liveTable(v.name)));
  });
  return [
    h('h3', {}, 'Tables (whole app)'),
    ...(blocks.length ? blocks : [h('p', { class: 'muted' }, 'None yet. A table keeps records: one row each, with the same fields (like title, artist, length).')]),
    addRow('New table', (name) => {
      const why = nameProblem(name, used());
      if (why) { hooks.notify(why); return false; }
      S.project.variables.push(newTable(name)); hooks.commit();
    }),
  ];
}

// Commit, then put the cursor back where the user tabbed or clicked to (the sidebar is redrawn on commit).
// The JSON view of a table: the rows as a list of records. When another table links to this one, it can also show
// the nested version (each row with its linked rows inside), built from the flat tables to look at and copy.
const nestedOpen = new Map(); // table name -> 'Child.field' shown nested, or ''
function jsonView(v) {
  const links = linksTo(S.project, v.name).filter((l) => l.table !== v);
  const pick = nestedOpen.get(v.name) || '';
  const [child, field] = pick.split('.');
  const nested = pick && links.some((l) => l.table.name === child && l.field.name === field);
  const text = JSON.stringify(nested ? nestedView(S.project, v.name, child, field) : v.value, null, 2);
  const copy = h('button', { class: 'btn small', type: 'button', 'data-ab': `json-copy:${v.name}`, onclick: () => {
    navigator.clipboard?.writeText(text).then(() => hooks.notify('Copied.'), () => hooks.notify('Could not copy here: select the text and copy it.'));
  } }, 'Copy');
  return h('div', { class: 'json-wrap' },
    links.length ? h('label', { class: 'json-nest' }, h('span', {}, 'Show '),
      h('select', { class: 'ctl', 'data-ab': `json-nest:${v.name}`, 'aria-label': `Show ${v.name} as`, onchange: (e) => { nestedOpen.set(v.name, e.target.value); hooks.refresh(); } },
        h('option', { value: '' }, `${v.name} only (as stored)`),
        links.map((l) => h('option', { value: `${l.table.name}.${l.field.name}`, selected: pick === `${l.table.name}.${l.field.name}` }, `${l.table.name} grouped by ${l.field.name} (nested)`)))) : null,
    nested ? h('p', { class: 'muted small' }, `Each row of ${v.name} with its ${child} inside. Built from the two flat tables to look at or copy: the app still keeps them flat, so changing a ${child} row changes one place.`) : null,
    h('pre', { class: 'json', 'data-ab': `json-view:${v.name}`, 'aria-label': `${v.name} as JSON` }, text),
    copy);
}

// Paste rows: a box to paste cells copied from a spreadsheet (one row per line). They are added after the last row,
// in field order; a first line with the field names is skipped.
function pasteDialog(v) {
  const box = h('textarea', { class: 'ctl paste-box', rows: '8', spellcheck: 'false', 'aria-label': `Rows to add to ${v.name}`, 'data-ab': 'paste-text',
    placeholder: typedFields(v.table.fields).map((f) => f.name).join('\t') + '\n…' });
  const dlg = h('dialog', { class: 'es-dlg', 'aria-label': `Paste rows into ${v.name}` },
    h('div', { class: 'dlg-head' }, h('strong', {}, `Paste rows into ${v.name}`)),
    h('div', { class: 'dlg-body' },
      h('p', { class: 'muted' }, `Copy rows from a spreadsheet and paste them here, one row per line. Columns go into the fields in order (${typedFields(v.table.fields).map((f) => f.name).join(', ')}) and are added after the last row.`),
      box),
    h('div', { class: 'dlg-foot' }, h('span', { class: 'spacer' }),
      h('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, 'Cancel'),
      h('button', { class: 'btn primary', type: 'button', 'data-ab': 'paste-add', onclick: () => {
        const res = pasteRows(v, box.value, { row: v.value.length + 1, toNumber: canTurn(v) });
        if (res.error) { hooks.notify(`Nothing added: ${res.error}.`); return; }
        const said = moneyCame(v, res.money, res.turned); dlg.close(); hooks.commit();
        hooks.notify(`Added ${res.rows} row${res.rows === 1 ? '' : 's'}${res.skipped ? `; ${res.skipped} cell${res.skipped === 1 ? '' : 's'} past the last field left out` : ''}.${said}`);
      } }, 'Add rows')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  box.focus();
}

let renamingGroup = null;
function groupSection() {
  const groups = S.project.groups || [];
  const taken = () => [
    ...usedNames(),
    ...groups.map((g) => g.name),
    ...S.project.screens.flatMap((s) => s.objects.map((o) => o.name)),
  ];
  const rows = groups.map((g, i) => h('div', { class: 'var', 'data-ab': 'group:' + g.name },
    renamingGroup === g.name
      ? renameInput({ value: g.name, label: 'Group name', notify: hooks.notify, taken: taken().filter((n) => n !== g.name),
        onDone: () => { renamingGroup = null; hooks.refresh(); },
        onSave: (nv) => { renameGroup(S.project, g.name, nv); renamingGroup = null; hooks.commit(); } })
      : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingGroup = g.name; hooks.refresh(); } }, g.name),
    h('button', { class: 'btn small', type: 'button', 'data-ab': 'group-members:' + g.name,
      title: g.members.length ? g.members.join(', ') : 'Pick objects in this group',
      onclick: () => openGroupDialog(g) }, g.members.length ? `${g.members.length} object${g.members.length === 1 ? '' : 's'}` : 'Pick objects…'),
    h('button', { class: 'icon danger', title: 'Delete group', 'data-ab': 'group-del:' + g.name, onclick: () => {
      S.project.groups.splice(i, 1);
      if (!S.project.groups.length) delete S.project.groups;
      hooks.commit();
    } }, '×')));
  return [
    h('h3', {}, 'Groups (whole app)'),
    ...(rows.length ? rows : [h('p', { class: 'muted' }, 'None yet. Group objects to hide, style, or trigger them with one event.')]),
    addRow('New group', (name) => {
      const why = nameProblem(name, taken());
      if (why) { hooks.notify(why); return false; }
      const g = { name, members: [] };
      (S.project.groups ||= []).push(g);
      hooks.commit();
      openGroupDialog(g);
    }),
  ];
}

function openGroupDialog(g) {
  const seen = new Set();
  const objList = [];
  for (const s of [screen(), ...S.project.screens.filter((x) => x !== screen())]) {
    for (const o of s.objects || []) {
      if (seen.has(o.name)) continue;
      seen.add(o.name);
      objList.push({ name: o.name, kind: kindLabel(o, OBJECT_KINDS[o.kind]?.label ?? o.kind) });
    }
  }
  const picked = new Set(g.members);
  const body = objList.length
    ? h('div', { class: 'group-checks', style: 'display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto' },
        objList.map((o) => h('label', { style: 'display:flex;align-items:center;gap:8px;cursor:pointer' },
          h('input', { type: 'checkbox', checked: picked.has(o.name), 'data-ab': 'group-check:' + o.name,
            onchange: (e) => { if (e.target.checked) picked.add(o.name); else picked.delete(o.name); } }),
          h('span', {}, o.name),
          h('span', { class: 'muted small' }, o.kind))))
    : h('p', { class: 'muted' }, 'Add objects on the Design tab first.');
  const dlg = h('dialog', { class: 'es-dlg', 'aria-label': `Objects in ${g.name}` },
    h('div', { class: 'dlg-head' }, h('strong', {}, `Objects in ${g.name}`)),
    h('div', { class: 'dlg-body' },
      h('p', { class: 'muted' }, 'Tick the objects that belong to this group. One event or action on the group will apply to all of them.'),
      body),
    h('div', { class: 'dlg-foot' }, h('span', { class: 'spacer' }),
      h('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, 'Cancel'),
      h('button', { class: 'btn primary', type: 'button', 'data-ab': 'group-save', onclick: () => {
        g.members = objList.map((o) => o.name).filter((n) => picked.has(n));
        dlg.close();
        hooks.commit();
      } }, 'Done')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function modelSection() {
  const m = S.project.model;
  const pickModel = () => {
    const inp = h('input', { type: 'file', accept: '.json,application/json' });
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        validateHead(parsed);
        S.project.model = { ...parsed, name: f.name.replace(/\.json$/i, '') };
        hooks.commit();
        hooks.notify(`Loaded Pattern Trainer model (${parsed.classes.join(', ')}).`);
      } catch (e) {
        hooks.notify(e?.message || 'Could not load that model file.');
      }
    };
    inp.click();
  };
  return [
    h('h3', {}, 'Pattern Trainer model'),
    m
      ? h('div', { class: 'var pic-row', 'data-ab': 'model-loaded' },
          h('span', { class: 'snd-ico', 'aria-hidden': 'true' }, '🧠'),
          h('span', { class: 'vname', title: `Classes: ${(m.classes || []).join(', ')}` }, `${m.name || 'Model'} (${m.input?.type || 'image'})`),
          h('span', { class: 'muted start-count' }, `${(m.classes || []).length} classes`),
          h('button', { class: 'icon danger', title: 'Remove model', 'data-ab': 'model-remove', onclick: () => { delete S.project.model; hooks.commit(); } }, '×'))
      : h('p', { class: 'muted' }, 'Export a model (.json) from Pattern Trainer and load it here.'),
    h('button', { class: 'btn add-screen', type: 'button', 'data-ab': 'upload-model', onclick: pickModel }, m ? 'Replace model (.json)' : '+ Load model (.json)'),
  ];
}

function commitKeepFocus(input) {
  const where = () => document.activeElement?.getAttribute?.('data-ab');
  setTimeout(() => { // after focus has moved to the next cell
    const next = document.activeElement !== input ? where() : input.getAttribute('data-ab');
    hooks.commit();
    if (next) document.querySelector(`[data-ab="${CSS.escape(next)}"]`)?.focus();
  }, 0);
}

// How much this browser holds for App Builder (projects, pictures, recordings), filled in when the browser says.
function storageNote() {
  const p = h('p', { class: 'muted small', 'data-ab': 'media-usage', title: 'Pictures and recordings are kept in this browser on this computer. Nothing is sent anywhere. Save makes a copy you can keep.' });
  usage().then((u) => { if (u?.quota) p.textContent = `Kept in this browser: ${mb(u.usage)} used of about ${mb(u.quota)}. Save keeps a copy.`; });
  return p;
}
