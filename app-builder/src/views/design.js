// Design tab: drag-and-drop stage + properties panel.
import { SENSORS } from '../core/sensors.js';
import { programUrl } from '../ui/sensor-view.js';
import { BOX_LANGS } from '../core/code-box.js';
import { INSTRUMENT_NAMES } from '../core/instruments.js';
import { kindLabel } from '../ui/component-ui.js';
import { h } from '../ui/dom.js';
import { Stage } from '../ui/stage.js';
import { OBJECT_KINDS } from '../core/catalog.js';
import { TEXT_STYLES, dropdownOptions, insideLayout, isContainerKind, tabNames, tickedFrom, ticksHeight } from '../core/components.js';
import { cardWidth, cardsOf, rowProps } from '../core/cards.js';
import { INPUT_KINDS, inputKind, limitOf, changeKind, changeLabel } from '../core/input-kinds.js';
import { drawFitLine, fitSettings } from '../ui/fit-settings.js';
import { phoneSettings } from '../ui/phone-settings.js';
import { undoSettings } from '../ui/undo-settings.js';
import { CLOSEST, placeFields } from '../core/geo.js';
import { calendarFields } from '../core/calendar.js';
import { linksIn, placeFor } from '../core/formatted.js';
import { addObject, duplicateInstance, deleteInstance, findInstance, childrenOf, descendantsOf, canReparent, reparentInstance, moveChildOrder, isIdentifier, parseValue, sizeOf, tableColumns, isList, isTable, tableFields, THEMES, DEVICES } from '../core/project.js';
import { S, screen, hooks, SUPABASE, showSide, turned } from '../state.js';
import { supabaseProps } from '../ui/supabase-props.js';
import { editComputed, rowsFrom } from '../panels/side.js';
import { rowsNote, rowsProps } from '../ui/show-rows.js';
import { filterProps } from '../ui/filter-props.js';
import { lookOf } from '../core/show-rows.js';
import { isOnline } from '../core/online-source.js';
import { renameInput } from '../ui/rename-input.js';
import { keep, keepBlob, keepPage, getFile } from '../media-store.js';
import { pickPicture, pickSound, pickPage, pageCap } from '../ui/upload.js';
import { modal } from '../ui/sheet-dialogs.js';
import { openObjectPicker } from '../ui/object-picker.js';
import { startMoney } from '../core/money-columns.js';
import { addPicked, isReadyMade } from '../core/ready-made.js';
import { readyMadeProps } from '../ui/ready-made-props.js';
import { badNames, embedPrompt, embedStarterHtml } from '../core/embed-bridge.js';
import { webPageSettings } from '../ui/web-page-settings.js';
import { createEmbedCodeEditor } from '../ui/embed-code-editor.js';
import { imageNames, imageData, assetName, soundNames, soundInfo, soundAssetName, videoSource, BUILTIN_SOUNDS, pageNames, pageAssetName, embedSource, pdfNames, pdfAssetName } from '../core/assets.js';
import { PDF_LARGE_BYTES } from '../core/pdf.js';
import { BEHAVIOURS, behaviourOf, hasSides, SIDES } from '../core/behaviours.js';
import { behaviourProps } from '../ui/behaviour-props.js';
import { BOX_KINDS, NOT_SAVED, columnOf } from '../core/form-row.js';
import { formNotes, matchOffer, tagBoxes } from '../ui/form-match.js';
import { tagAsk } from '../ui/table-form.js';
import { createScreenText, viewNow } from '../ui/screen-text.js';
import { createObjectsView } from '../ui/objects-view.js';
import { canChangeRows, canType, namesOf } from '../core/table-view.js';
import { renameInstVar } from '../core/rename.js';
import { drawGridLines } from '../ui/grid-lines.js';
import { screenItems } from '../ui/screen-items.js';
import { menuScreens } from '../core/every-screen.js';

// What people can do to a Table in the running app (core/table-view.js)
function peopleCan(inst, table, showing) {
  const tick = (on, words, name, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, 'data-ab': name, onchange: (e) => { set(e.target.checked); hooks.commit(); } }), h('span', {}, words));
  const can = showing.filter((f) => canType(table.table.fields.find((x) => x.name === f))), now = namesOf(inst.edits);
  return h('fieldset', { class: 'f wide cols', 'data-ab': 'people-can' }, h('legend', {}, 'People can'),
    tick(!!inst.sorts, 'Tap a heading to sort', 'prop:sorts', (v) => { inst.sorts = v; }),
    tick(!!inst.search, 'Search the rows', 'prop:search', (v) => { inst.search = v; }),
    canChangeRows(table) ? can.map((f) => tick(now.includes(f), `Change ${f}`, `edits:${f}`, (v) => { inst.edits = showing.filter((x) => (x === f ? v : now.includes(x))).join(', '); })) : h('p', { class: 'muted small' }, 'Its rows come from a Google Sheet, so they’re changed there, not here.'));
}

let renamingIvar = null;

// what a Code box will make of the table chosen for its checks
function checksNote(fields, name) {
  const has = (f) => fields.some((x) => x.toLowerCase() === f);
  if (has('try') && has('expect')) return `Each row is one check: try has to give the same as expect. To use only some of the rows, filter them: Filter ${name}.`;
  return `This table needs a column called try and one called expect. Its first two, ${fields.slice(0, 2).join(' and ')}, are used until then.`;
}

export function confirmDeleteObject(sc, obj, inst) {
  const kids = descendantsOf(sc, inst.id);
  if (!kids.length) {
    deleteInstance(sc, inst.id);
    S.selId = null;
    hooks.commit();
    return;
  }
  const n = kids.length;
  let m;
  const body = h('p', { class: 'hint' }, `${obj.name} has ${n} object${n === 1 ? '' : 's'} inside it. What should happen to them?`);
  const foot = h('div', { class: 'btn-row' },
    h('button', { class: 'btn primary', type: 'button', 'data-ab': 'delete-keep-children', onclick: () => {
      deleteInstance(sc, inst.id, { deleteChildren: false }); S.selId = null; m.close(); hooks.commit();
    } }, 'Keep objects on screen'),
    h('button', { class: 'btn danger', type: 'button', 'data-ab': 'delete-with-children', onclick: () => {
      deleteInstance(sc, inst.id, { deleteChildren: true }); S.selId = null; m.close(); hooks.commit();
    } }, `Delete all (${n + 1})`),
    h('button', { class: 'btn', type: 'button', 'data-ab': 'cancel', onclick: () => m.close() }, 'Cancel'));
  m = modal(`Delete ${obj.name}?`, body, foot);
}

function addInsideContainer(sc, containerInst, tab = null) {
  const allowed = Object.keys(OBJECT_KINDS).filter((k) => !S.rf || S.rf.kinds.includes(k));
  openObjectPicker({
    allowed,
    onPick: (k) => {
      const { inst: created } = addPicked(S.project, sc, k);
      const parentHit = findInstance(sc, containerInst.id);
      if (parentHit?.obj.kind === 'tabs' && (Number(containerInst.h) || 0) <= 64) containerInst.h = 260;
      reparentInstance(sc, created.id, containerInst.id, { tab, side: turned.has(containerInst.id) ? 'back' : null, x: 12, y: 12 });
      S.selId = created.id;
      hooks.commit();
    },
  });
}

// Starts a card from what the plain one shows: its picture, title and details, each now an object to move and change
function designCard(sc, inst, tbl) {
  const fields = tbl?.table.fields || [], pic = fields.find((f) => (inst.pictureField ? f.name === inst.pictureField : f.type === 'picture'));
  const words = fields.filter((f) => f !== pic && f.name !== inst.colourField && f.type !== 'picture' && f.type !== 'sound').map((f) => f.name);
  const title = inst.titleField || words[0], details = inst.bodyField || words.find((w) => w !== title);
  const put = (kind, base, set) => { const { inst: made } = addObject(sc, kind, sizeOf(S.project), base); reparentInstance(sc, made.id, inst.id); Object.assign(made, set); return made; };
  const wide = cardWidth(inst) - 24;
  if (pic) put('image', 'CardPicture', { h: 90, w: wide, fromRow: { picture: `row.${pic.name}` } });
  put('text', 'CardTitle', { h: 26, w: wide, text: tbl ? `{row.${title}}` : '{item}' });
  if (details) put('text', 'CardDetails', { h: 24, w: wide, text: `{row.${details}}` });
  S.selId = inst.id;
  hooks.commit();
}

export function initDesign(root) {
  const asText = createScreenText(), asLines = createObjectsView({ remove: confirmDeleteObject });
  const stageHost = h('div', { class: 'stage-host' });
  const title = h('div', { class: 'screen-title' });
  const props = h('div', { class: 'props' });
  const notes = h('div', { class: 'form-notes', hidden: true });
  const stageCol = h('div', { class: 'stage-col' }, title, stageHost, notes);
  root.append(asLines.pane, asText.pane, stageCol, props);

  const stage = new Stage(stageHost, {
    design: true,
    on: {
      select: (id) => hooks.select(id),
      guest: ({ name, home }) => hooks.notify(`${name} is on every screen. To change it, open ${S.project.screens.find((s) => s.id === home)?.name}, where it was made.`),
      move: (id, patch) => { Object.assign(findInstance(screen(), id).inst, patch); sync(); renderProps(true); },
      tabPick: (id, tabName) => {
        const hit = findInstance(screen(), id);
        if (!hit || hit.obj.kind !== 'tabs') return;
        const list = tabNames(hit.inst.tabs);
        hit.inst.value = tabName;
        hit.inst.index = Math.max(0, list.indexOf(tabName));
        sync();
        renderProps();
      },
      reorder: (id, insertBeforeId) => {
        const sc = screen();
        const hit = findInstance(sc, id);
        if (!hit) return;
        const fromIdx = sc.objects.indexOf(hit.obj);
        if (fromIdx < 0) return;
        if (insertBeforeId) {
          const bHit = findInstance(sc, insertBeforeId);
          if (!bHit || bHit.obj === hit.obj) return;
          sc.objects.splice(fromIdx, 1);
          const toIdx = sc.objects.indexOf(bHit.obj);
          sc.objects.splice(toIdx, 0, hit.obj);
        } else {
          sc.objects.splice(fromIdx, 1);
          sc.objects.push(hit.obj);
        }
        hooks.commit();
      },
      commit: () => hooks.commit(),
    },
  });

  stage.fitTo(stageCol, () => innerHeight - 170);
  const items = () => screenItems(S.project, screen(), turned);
  function sync() { stage.setTheme(S.project.theme); stage.sync(items()); tagBoxes(stage, S.project, screen()); tagAsk(stage); stage.setSelected(S.selId); drawFitLine(stage); drawGridLines(stage, screen(), S.selId); }
  addEventListener('resize', () => S.project && (drawFitLine(stage), drawGridLines(stage, screen(), S.selId)));

  // the Starting text box takes the same thing as the Text input itself
  function startAs(box, takes) { if (takes !== 'long') { box.type = takes; if (takes === 'number') box.step = 'any'; } }

  function numField(label, key, inst, min = 0) {
    const input = h('input', { class: 'ctl small', type: 'number', value: inst[key], min, 'aria-label': label, 'data-k': key, 'data-ab': 'prop:' + key,
      oninput: () => { inst[key] = Math.max(min, Math.round(Number(input.value) || 0)); sync(); },
      onchange: () => hooks.commit() });
    return h('label', { class: 'f' }, h('span', {}, label), input);
  }

  // A Text input's label, what it takes, and the limits for a number, date or time (core/input-kinds.js)
  function inputProps(inst) {
    const kind = inputKind(inst.takes);
    const limit = (key) => h('label', { class: 'f' }, h('span', {}, kind[key]),
      h('input', { class: 'ctl', type: kind.id, step: kind.id === 'number' ? 'any' : null, value: inst[key] ?? '', 'data-ab': 'prop:' + key, 'aria-label': kind[key],
        onchange: (e) => { const v = limitOf(kind.id, e.target.value); if (v === undefined) delete inst[key]; else inst[key] = v; hooks.commit(); } }));
    const backwards = inst.from !== undefined && inst.to !== undefined && inst.from > inst.to;
    return [
      h('label', { class: 'f wide' }, h('span', {}, 'Label (shown above the box)'),
        h('input', { class: 'ctl', value: inst.label || '', placeholder: 'e.g. Your name', 'data-ab': 'prop:label', onchange: (e) => { changeLabel(inst, e.target.value); hooks.commit(); } })),
      h('label', { class: 'f wide' }, h('span', {}, 'What people type'),
        h('select', { class: 'ctl', 'data-ab': 'prop:takes', onchange: (e) => { changeKind(inst, e.target.value); hooks.commit(); } },
          INPUT_KINDS.map((k) => h('option', { value: k.id, selected: k.id === kind.id }, k.label)))),
      kind.from ? h('div', { class: 'limits' }, limit('from'), limit('to')) : null,
      backwards ? h('p', { class: 'small limit-bad' }, `${kind.from} comes after ${kind.to.toLowerCase()}, so nothing fits. Swap them.`) : null,
      kind.id === 'number' ? h('p', { class: 'muted small' }, 'In events, its value is a number, ready for maths. A limit guides the box but doesn’t stop someone typing past it. Give the form’s button Checks form to catch that.') : null,
      kind.id === 'date' ? h('p', { class: 'muted small' }, 'In events, a date is text like 2027-02-13, the same as today() gives.') : null,
    ].filter(Boolean);
  }

  // suggestions are for people making their own app: a lesson says what to match itself
  const offers = () => !S.locked && !S.rf?.custom && (!S.rf || S.rf.tables);
  const showRows = (obj, inst, table) => rowsProps(S.project, screen(), obj, inst, { commit: hooks.commit, notify: hooks.notify, addComputed: isOnline(table) ? null : (done) => editComputed({ table: table.name, field: '' }, done) });
  function renderNotes() {
    const saves = !S.rf || !!S.rf.behaviours, found = offers() ? formNotes(S.project, screen(), S.selId, { commit: hooks.commit, remember: !S.rf || !!S.rf.remember, saves, inLines: viewNow() === 'objects' }) : [];
    const more = !found.length && offers() && saves && rowsNote(S.project, screen(), { made: ({ screen: to, id }) => { S.screenId = to.id; S.selId = id; hooks.commit(); } });
    if (more) found.push(more);
     notes.replaceChildren(...found); notes.hidden = !found.length;
  }
  function renderProps(light) {
    const hit = S.selId && findInstance(screen(), S.selId);
    if (S.selId === SUPABASE) { if (!light) props.replaceChildren(h('h3', {}, 'Properties'), ...supabaseProps()); return; }
    if (!hit) {
      const themeSel = h('select', { class: 'ctl', 'data-ab': 'project-theme', 'aria-label': 'App theme', onchange: (e) => {
        if (e.target.value === 'light') delete S.project.theme; else S.project.theme = e.target.value;
        hooks.commit();
      } }, Object.entries(THEMES).map(([k, v]) => h('option', { value: k, selected: (S.project.theme || 'light') === k }, v.label)));
      const devSel = h('select', { class: 'ctl', 'data-ab': 'prop:device', 'aria-label': 'Screen size', onchange: (e) => { S.project.device = e.target.value; hooks.commit(); } },
        Object.entries(DEVICES).map(([id, d]) => h('option', { value: id, selected: (S.project.device || 'web') === id }, `${d.label} (${d.w}×${d.h})`)));
      const baseH = (DEVICES[S.project.device] || DEVICES.web).h;
      const curScr = screen();
      const pageH = h('input', { class: 'ctl small', type: 'number', min: baseH, max: 3000, step: 40, value: curScr.height || baseH,
        'data-ab': 'prop:screen-height', 'aria-label': 'Page height',
        onchange: (e) => {
          const n = Math.round(Number(e.target.value) || baseH);
          if (n <= baseH) delete curScr.height; else curScr.height = Math.min(3000, n);
          hooks.commit();
        } });
      props.replaceChildren(
        h('h3', {}, 'Properties'),
        h('p', { class: 'muted' }, 'Click something on the screen to edit it, or add an object from the left. Drag to move; drag the corner to resize.'),
        h('h4', {}, 'App appearance'),
        h('label', { class: 'f wide' }, h('span', {}, 'Theme'), themeSel),
        h('label', { class: 'f wide' }, h('span', {}, 'Screen size'), devSel),
        h('label', { class: 'f wide' }, h('span', {}, 'Page height (scrolls if taller)'), pageH),
        ...[phoneSettings(), undoSettings(), fitSettings()].filter(Boolean), // each only for the sizes it suits; replaceChildren would write "null"
        ...(!S.rf || S.rf.kinds.includes('embed') ? [webPageSettings()] : []), // at the levels that have Embed
      );
      return;
    }
    if (light) { // while dragging, just refresh the numbers
      props.querySelectorAll('input[data-k]').forEach((el) => { el.value = hit.inst[el.dataset.k]; });
      return;
    }
    const { obj, inst } = hit;
    const n = obj.instances.indexOf(inst) + 1;
    const text = h('input', { class: 'ctl', 'data-ab': 'prop:text', value: inst.text, 'aria-label': 'Text', oninput: (e) => { inst.text = e.target.value; sync(); }, onchange: () => hooks.commit() });
    if (obj.kind === 'input' && inst.takes) startAs(text, inst.takes);
    const showCopies = !S.rf || S.rf.instVars;
    const ivars = obj.instanceVars.map((v) => {
      const cur = v.name in inst.vars ? inst.vars[v.name] : v.value;
      return h('div', { class: 'var' },
        renamingIvar === obj.name + '.' + v.name
          ? renameInput({ value: v.name, label: 'Variable name', notify: hooks.notify, taken: [...obj.instanceVars.map((x) => x.name), 'text', 'x', 'y', 'w', 'h', 'visible', ...(OBJECT_KINDS[obj.kind]?.exposes || []), ...(obj.behaviours || []).map((b) => BEHAVIOURS[b.id].name)],
            onDone: () => { renamingIvar = null; renderProps(); },
            onSave: (nv) => { renameInstVar(screen(), obj.name, v.name, nv, S.project); renamingIvar = null; hooks.commit(); } })
          : h('button', { class: 'vname link-name', type: 'button', title: 'Click to rename (events are updated too)', onclick: () => { renamingIvar = obj.name + '.' + v.name; renderProps(); } }, v.name),
        h('input', { class: 'ctl small', value: String(cur), 'data-ab': 'objvar:' + v.name, 'aria-label': `${v.name} for this copy`, onchange: (e) => { inst.vars[v.name] = parseValue(e.target.value); hooks.commit(); } }),
        h('button', { class: 'icon danger', title: `Remove ${v.name} from every ${obj.name}`, onclick: () => {
          obj.instanceVars = obj.instanceVars.filter((x) => x !== v);
          obj.instances.forEach((i) => delete i.vars[v.name]);
          hooks.commit();
        } }, '×'));
    });
    const addVar = (() => {
      const name = h('input', { class: 'ctl', placeholder: 'Variable name', 'aria-label': 'Variable name', 'data-ab': 'new-objvar-name' });
      const val = h('input', { class: 'ctl small', placeholder: 'start', value: '0', 'aria-label': 'Starting value', 'data-ab': 'new-objvar-value' });
      const go = () => {
        const nm = name.value.trim();
        if (!nm) return;
        if (!isIdentifier(nm) || ['text', 'x', 'y', 'w', 'h', 'visible'].includes(nm)) { hooks.notify('Pick a different name: letters, numbers and _ only, and not text, x, y, w, h or visible.'); return; }
        if (obj.instanceVars.some((v) => v.name === nm)) { hooks.notify(`${obj.name} already has ${nm}`); return; }
        obj.instanceVars.push({ name: nm, value: parseValue(val.value) });
        hooks.commit();
      };
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      val.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      return h('div', { class: 'add-row' }, name, val, h('button', { class: 'btn', onclick: go, title: 'Add', 'data-ab': 'new-objvar-add' }, '+'));
    })();

    // extra fields for components that have more than text and size
    const extra = [];
    if (obj.kind === 'button') {
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Label position'),
        h('select', { class: 'ctl', 'data-ab': 'prop:valign', 'aria-label': 'Label position',
          onchange: (e) => { if (e.target.value) inst.valign = e.target.value; else delete inst.valign; hooks.commit(); } },
          h('option', { value: '', selected: !inst.valign }, 'Middle'),
          h('option', { value: 'top', selected: inst.valign === 'top' }, 'Top'),
          h('option', { value: 'bottom', selected: inst.valign === 'bottom' }, 'Bottom'))));
    }
    if (obj.kind === 'text') {
      extra.push(h('label', { class: 'f' }, h('span', {}, 'Style'),
        h('select', { class: 'ctl', 'data-ab': 'prop:style', 'aria-label': 'Style', onchange: (e) => { if (e.target.value) inst.style = e.target.value; else delete inst.style; hooks.commit(); } },
          Object.entries(TEXT_STYLES).map(([id, label]) => h('option', { value: id, selected: (inst.style || '') === id }, label)))));
    }
    if (obj.kind === 'toggle') {
      extra.push(h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: !!inst.on, onchange: (e) => { inst.on = e.target.checked; hooks.commit(); } }), h('span', {}, inst.look === 'tick' ? 'Starts ticked' : 'Starts on')));
      const look = h('select', { class: 'ctl', 'data-ab': 'prop:look', 'aria-label': 'Look', onchange: (e) => { inst.look = e.target.value; hooks.commit(); } },
        h('option', { value: 'switch', selected: inst.look !== 'tick' }, 'Switch'), h('option', { value: 'tick', selected: inst.look === 'tick' }, 'Tick box'));
      extra.push(h('label', { class: 'f' }, h('span', {}, 'Look'), look),
        h('p', { class: 'muted small' }, 'Either look is on or off: .on is true or false, and "is on" and Set on work the same. A tick box suits lists of things to do; a switch suits settings.'));
    }
    if (obj.kind === 'image') {
      const choose = (name) => { inst.image = name; hooks.commit(); };
      extra.push(h('div', { class: 'f wide' }, h('span', {}, 'Picture'),
        h('div', { class: 'pic-grid' },
          ...imageNames(S.project).map((n) => h('button', { class: 'pic' + (inst.image === n ? ' on' : ''), 'data-ab': 'picture:' + n, type: 'button', title: n, 'aria-label': 'Use picture ' + n, 'aria-pressed': String(inst.image === n), onclick: () => choose(n) },
            h('img', { src: imageData(S.project, n), alt: '' }))),
          h('button', { class: 'pic add', 'data-ab': 'upload-picture', type: 'button', title: 'Upload a picture', onclick: () => pickPicture(async ({ fileName, data }) => {
            const name = assetName(S.project, fileName);
            S.project.assets.push({ name, ...await keep(data) });
            choose(name);
          }, hooks.notify) }, '+ Upload'))));
    }
    if (obj.kind === 'sound') {
      const names = soundNames(S.project);
      const sel = h('select', { class: 'ctl', 'aria-label': 'Sound', 'data-ab': 'prop:sound', onchange: (e) => { inst.sound = e.target.value; hooks.commit(); } },
        names.map((n) => { const i = soundInfo(S.project, n); return h('option', { value: n, selected: inst.sound === n }, `${i.title}${BUILTIN_SOUNDS[n]?.effect ? ' (effect)' : ''}`); }));
      let preview = null;
      const listen = h('button', { class: 'btn', type: 'button', 'data-ab': 'listen', title: 'Hear this sound', onclick: () => {
        if (preview && !preview.paused) { preview.pause(); listen.textContent = '▶ Listen'; return; }
        const info = soundInfo(S.project, inst.sound);
        if (!info) return;
        preview = new Audio(info.src);
        preview.onended = preview.onpause = () => { listen.textContent = '▶ Listen'; };
        preview.play().then(() => { listen.textContent = '■ Stop'; }).catch(() => hooks.notify('Could not play that sound here.'));
      } }, '▶ Listen');
      const info = soundInfo(S.project, inst.sound);
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Sound'), sel),
        h('div', { class: 'btn-row' }, listen,
          h('button', { class: 'btn', type: 'button', 'data-ab': 'upload-sound', title: 'Upload your own sound (under about 5 MB)', onclick: () => pickSound(async ({ fileName, data }) => {
            const name = soundAssetName(S.project, fileName);
            S.project.sounds.push({ name, ...await keep(data), title: fileName.replace(/\.[^.]*$/, '') });
            inst.sound = name; hooks.commit();
          }, hooks.notify) }, '+ Upload sound')),
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.player !== false, 'data-ab': 'prop:player',
          onchange: (e) => { inst.player = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Show a player (▶ and the title). Untick for background music or sound effects: it takes no space while the app runs and still plays from events, and its credit shows under the app.')),
        h('p', { class: 'muted small' }, info ? `${info.title}: ${info.credit}. ` : '', 'Leave Text empty to show the sound\u2019s title.'));
    }
    if (obj.kind === 'video') {
      const src = videoSource(inst.link, { allowYoutube: !!S.project.allowYoutube });
      const link = h('input', { class: 'ctl', type: 'url', value: inst.link || '', placeholder: 'https://commons.wikimedia.org/wiki/File:…', 'aria-label': 'Video link', 'data-ab': 'prop:link',
        onchange: (e) => { inst.link = e.target.value.trim(); hooks.commit(); } });
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Video link'), link),
        h('p', { class: 'muted small' }, src.kind === 'file' || src.kind === 'youtube' ? `Plays from ${src.from}. ` : src.why + '. ',
          'Find a video on ', h('a', { href: 'https://commons.wikimedia.org/wiki/Category:Videos', target: '_blank', rel: 'noopener' }, 'Wikimedia Commons'),
          ', open its page and paste that link here. Videos are linked, never uploaded.'),
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowYoutube, 'data-ab': 'allow-youtube',
          onchange: (e) => { S.project.allowYoutube = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Allow YouTube links in this app (off by default: YouTube is social media, so turn this on only if your school is happy with it)')));
    }
    if (obj.kind === 'embed') extra.push(...embedProps(inst));
    if (obj.kind === 'drawing') {
      const bg = h('select', { class: 'ctl', 'aria-label': 'Background picture', 'data-ab': 'prop:background', onchange: (e) => { inst.background = e.target.value; hooks.commit(); } },
        h('option', { value: '' }, 'None (white)'),
        imageNames(S.project).map((n) => h('option', { value: n, selected: inst.background === n }, n)));
      extra.push(
        h('label', { class: 'f' }, h('span', {}, 'Pen colour'), h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(inst.color || '') ? inst.color : '#222222', 'aria-label': 'Pen colour', 'data-ab': 'prop:color',
          onchange: (e) => { inst.color = e.target.value; hooks.commit(); } })),
        h('label', { class: 'f' }, h('span', {}, 'Pen size'), h('input', { class: 'ctl small', type: 'number', min: 1, max: 40, value: inst.pen ?? 4, 'aria-label': 'Pen size', 'data-ab': 'prop:pen',
          onchange: (e) => { inst.pen = Math.max(1, Math.min(40, Number(e.target.value) || 4)); hooks.commit(); } })),
        h('label', { class: 'f wide' }, h('span', {}, 'Draw on'), bg),
        h('p', { class: 'muted small' }, 'Users draw with a finger or the mouse. Add buttons with events to change the colour, undo or clear. Drawing.picture is the drawing, ready for an Image or a table.'));
    }
    if (obj.kind === 'recorder') {
      extra.push(
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowMic, 'data-ab': 'allow-mic',
          onchange: (e) => { S.project.allowMic = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Allow microphone in this app (off by default; the browser also asks the user, and some school devices block microphones)')),
        h('p', { class: 'muted small' }, 'Users tap ● to record and ■ to stop (up to 20 seconds), or Choose a sound file from their device (always there, so it works where microphones are blocked), then can trim the start and end. Recorder.sound is the recording, ready for a Sound (Set sound to the one named) or a table. Recordings stay in this browser.'));
    }
    if (obj.kind === 'photo') {
      extra.push(
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowCamera, 'data-ab': 'allow-camera',
          onchange: (e) => { S.project.allowCamera = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Allow camera in this app (off by default; the browser also asks the user, and some school devices block cameras)')),
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.shutter !== false, 'data-ab': 'prop:shutter',
          onchange: (e) => { inst.shutter = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Show a take-photo button (or hide it and take photos with your own button: Take a photo with)')),
        h('p', { class: 'muted small' }, 'The camera starts when the user taps the Photo. "A photo is taken with" runs when they tap its take-photo button, or choose a photo from the device with Choose a photo (always there, so it works where cameras are blocked). Photo.picture is the photo, ready for an Image or a table. Photos stay in this browser.'));
    }
    if (obj.kind === 'list') {
      const lists = S.project.variables.filter(isList).map((v) => v.name);
      const sel = h('select', { class: 'ctl', 'aria-label': 'Shows list', onchange: (e) => { inst.source = e.target.value; hooks.commit(); } },
        h('option', { value: '' }, lists.length ? '\u2014 choose \u2014' : 'Add a list on the left first'),
        lists.map((n) => h('option', { value: n, selected: inst.source === n }, n)));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows list'), sel));
    }
    if (obj.kind === 'table') {
      const tables = S.project.variables.filter(isTable);
      const sel = h('select', { class: 'ctl', 'aria-label': 'Lists rows from table', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; inst.columns = ''; if (inst.edits) inst.edits = ''; delete inst.money; if (offers()) startMoney(S.project, inst); delete inst.where; hooks.commit(); } },
        h('option', { value: '' }, tables.length ? '\u2014 choose \u2014' : 'Add a table on the left first'),
        tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Lists rows from table'), sel));
      const from = tables.find((v) => v.name === inst.source);
      if (from) extra.push(rowsFrom(from, { short: true })); // the same choice as under Tables on the left
      const all = tableFields(from);
      if (all.length) {
        const shown = new Set(tableColumns(S.project, inst));
        if (offers()) extra.push(...showRows(obj, inst, from));
        else extra.push(h('fieldset', { class: 'f wide cols' }, h('legend', {}, 'Columns to show'),
          all.map((f) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: shown.has(f), 'data-ab': 'column:' + f, onchange: (e) => {
            const next = all.filter((x) => (x === f ? e.target.checked : shown.has(x)));
            inst.columns = next.length === all.length ? '' : next.join(', ');
            if (!next.length) inst.columns = f; // keep at least one column
            if (inst.edits) inst.edits = namesOf(inst.edits).filter((x) => !inst.columns || next.includes(x)).join(', ');
            hooks.commit();
          } }), h('span', {}, f)))));
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Row colour field'),
          h('select', { class: 'ctl', 'aria-label': 'Row colour field', onchange: (e) => { inst.colourField = e.target.value; hooks.commit(); } },
            h('option', { value: '', selected: !inst.colourField }, 'None'),
            all.map((f) => h('option', { value: f, selected: inst.colourField === f }, f)))));
        if (!S.rf || S.rf.tables) extra.push(peopleCan(inst, from, all.filter((f) => shown.has(f))), ...filterProps(S.project, screen(), obj, inst, from, { commit: hooks.commit }));
      }
    }
    if (obj.kind === 'text' || obj.kind === 'button') { // '' is the app's own style; events can change it too
      const own = !inst.color;
      extra.push(h('label', { class: 'f' }, h('span', {}, obj.kind === 'text' ? 'Colour of the words' : 'Colour'),
        h('input', { type: 'color', 'data-ab': 'prop:color', value: /^#[0-9a-f]{6}$/i.test(inst.color || '') ? inst.color : (obj.kind === 'text' ? '#1c2333' : '#2f6fdd'), 'aria-label': 'Colour',
          oninput: (e) => { inst.color = e.target.value; sync(); }, onchange: () => hooks.commit() }),
        own ? h('span', { class: 'muted small' }, 'the usual') : h('button', { class: 'btn small', type: 'button', 'data-ab': 'prop:color-reset', onclick: () => { inst.color = ''; hooks.commit(); } }, 'Usual')));
    }
    if (obj.kind === 'shape') {
      extra.push(h('label', { class: 'f' }, h('span', {}, 'Colour'), h('input', { type: 'color', value: inst.color || '#2f6fdd', 'aria-label': 'Colour', oninput: (e) => { inst.color = e.target.value; sync(); }, onchange: () => hooks.commit() })));
    }
    if (obj.kind === 'codebox') {
      const tables = S.project.variables.filter(isTable), from = tables.find((v) => v.name === inst.source);
      const pick = (label, key, options) => h('label', { class: 'f wide' }, h('span', {}, label), h('select', { class: 'ctl', 'aria-label': label, 'data-ab': 'prop:' + key, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
        options.map(([id, said]) => h('option', { value: id, selected: inst[key] === id }, said))));
      extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'Starting code'), h('textarea', { class: 'ctl cbx-start', rows: '7', spellcheck: 'false', autocapitalize: 'off', wrap: 'off', 'data-ab': 'prop:text', 'aria-label': 'Starting code', oninput: (e) => { inst.text = e.target.value; sync(); }, onchange: () => hooks.commit() }, inst.text)),
        pick('Language', 'language', Object.entries(BOX_LANGS)),
        pick('Checks', 'source', [['', tables.length ? 'None' : 'Add a table on the left first'], ...tables.map((v) => [v.name, v.name])]),
        h('p', { class: 'muted small' }, from ? checksNote(tableFields(from), obj.name) : inst.language === 'html' ? 'To check people\u2019s pages, choose a table with two columns: try, such as text("h1"), and expect, such as "Hello". There\u2019s also count("li"), style("h1", "color") and click("#go").' : 'To check people\u2019s code, choose a table with two columns: try, such as double(4), and expect, such as 8.'),
        pick('Show', 'look', [['full', 'The code, Run and what happened'], ['plain', 'Only the code (use your own button and Run)']]));
    }
    if (obj.kind === 'chart') {
      const tables = S.project.variables.filter(isTable);
      const sel = h('select', { class: 'ctl', 'aria-label': 'Shows table', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; inst.xField = ''; inst.yField = ''; hooks.commit(); } },
        h('option', { value: '' }, tables.length ? '\u2014 choose \u2014' : 'Add a table on the left first'),
        tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      const kindSel = h('select', { class: 'ctl', 'aria-label': 'Chart type', 'data-ab': 'prop:chartType', onchange: (e) => { inst.chartType = e.target.value; hooks.commit(); } },
        h('option', { value: 'bar', selected: inst.chartType !== 'line' && inst.chartType !== 'pie' }, 'Bar chart'),
        h('option', { value: 'line', selected: inst.chartType === 'line' }, 'Line chart'),
        h('option', { value: 'pie', selected: inst.chartType === 'pie' }, 'Pie chart'));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows table'), sel), h('label', { class: 'f wide' }, h('span', {}, 'Chart type'), kindSel));
      const fields = tableFields(tables.find((v) => v.name === inst.source));
      if (fields.length) {
        const pick = (label, key) => h('label', { class: 'f' }, h('span', {}, label),
          h('select', { class: 'ctl', 'aria-label': label, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
            h('option', { value: '', selected: !inst[key] }, 'Auto'),
            fields.map((f) => h('option', { value: f, selected: inst[key] === f }, f))));
        extra.push(pick('Label field', 'xField'), pick('Value field', 'yField'));
      }
    }
    if (obj.kind === 'container') {
      const lay = inst.layout || 'column';
      // over the screen: always in the middle, so it has no place of its own and isn't inside anything
      if (!S.rf || S.rf.tables || inst.popup) extra.push(
        h('label', { class: 'f check' },
          h('input', { type: 'checkbox', checked: !!inst.popup, 'data-ab': 'prop:popup', onchange: (e) => { inst.popup = e.target.checked; if (inst.popup) { delete inst.parent; delete inst.tab; delete inst.fill; inst.visible = true; } hooks.commit(); } }),
          h('span', {}, 'Pop-up panel (opens over the screen)')),
        inst.popup ? h('label', { class: 'f wide' }, h('span', {}, 'Title along the top'), h('input', { class: 'ctl', value: inst.text || '', placeholder: 'e.g. Customer details', 'data-ab': 'prop:text', oninput: (e) => { inst.text = e.target.value; sync(); }, onchange: () => hooks.commit() })) : null,
        inst.popup ? h('p', { class: 'muted small' }, 'It shows here while it’s chosen. In the app it starts closed: open it with Show, or with Opens a form.') : null);
      extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'Layout'),
          h('select', { class: 'ctl', 'data-ab': 'prop:layout', 'aria-label': 'Layout', onchange: (e) => { inst.layout = e.target.value; hooks.commit(); } },
            h('option', { value: 'column', selected: lay === 'column' }, 'Column (top to bottom)'),
            h('option', { value: 'row', selected: lay === 'row' }, 'Row (left to right)'),
            h('option', { value: 'free', selected: lay === 'free' }, 'Free (place anywhere)'))),
      );
      if (lay !== 'free') {
        extra.push(
          h('div', { class: 'grid4' },
            numField('Gap', 'gap', inst, 0),
            numField('Padding', 'padding', inst, 0)),
          h('label', { class: 'f wide' }, h('span', {}, 'Align'),
            h('select', { class: 'ctl', 'data-ab': 'prop:align', 'aria-label': 'Align', onchange: (e) => { inst.align = e.target.value; hooks.commit(); } },
              h('option', { value: 'stretch', selected: (inst.align || 'stretch') === 'stretch' }, 'Stretch to fit'),
              h('option', { value: 'start', selected: inst.align === 'start' }, 'Start'),
              h('option', { value: 'center', selected: inst.align === 'center' }, 'Centre'),
              h('option', { value: 'end', selected: inst.align === 'end' }, 'End'))),
          h('label', { class: 'f wide' }, h('span', {}, 'Spread'),
            h('select', { class: 'ctl', 'data-ab': 'prop:justify', 'aria-label': 'Spread', onchange: (e) => { inst.justify = e.target.value; hooks.commit(); } },
              h('option', { value: 'start', selected: (inst.justify || 'start') === 'start' }, 'Start'),
              h('option', { value: 'center', selected: inst.justify === 'center' }, 'Centre'),
              h('option', { value: 'end', selected: inst.justify === 'end' }, 'End'),
              h('option', { value: 'between', selected: inst.justify === 'between' }, 'Space between'))),
        );
        if (lay === 'row') {
          extra.push(h('label', { class: 'f check' },
            h('input', { type: 'checkbox', checked: !!inst.wrap, 'data-ab': 'prop:wrap', onchange: (e) => { inst.wrap = e.target.checked; hooks.commit(); } }),
            h('span', {}, 'Wrap onto next line')));
        }
      } else {
        extra.push(h('div', { class: 'grid4' }, numField('Padding', 'padding', inst, 0)));
      }
      const ownBg = !inst.color;
      extra.push(
        h('label', { class: 'f check' },
          h('input', { type: 'checkbox', checked: !!inst.scroll, 'data-ab': 'prop:scroll', onchange: (e) => { inst.scroll = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Scroll when full')),
        h('label', { class: 'f check' },
          h('input', { type: 'checkbox', checked: inst.border !== false, 'data-ab': 'prop:border', onchange: (e) => { inst.border = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Show border')),
        h('label', { class: 'f wide' }, h('span', {}, 'Background colour'),
          h('input', { type: 'color', 'data-ab': 'prop:color', value: /^#[0-9a-f]{6}$/i.test(inst.color || '') ? inst.color : '#f8fafc', 'aria-label': 'Background colour',
            oninput: (e) => { inst.color = e.target.value; sync(); }, onchange: () => hooks.commit() }),
          ownBg ? h('span', { class: 'muted small' }, 'the usual') : h('button', { class: 'btn small', type: 'button', 'data-ab': 'prop:color-reset', onclick: () => { inst.color = ''; hooks.commit(); } }, 'Usual')),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn', type: 'button', 'data-ab': 'add-inside', onclick: () => addInsideContainer(screen(), inst) }, '+ Add object inside')),
      );
    }
    if (obj.kind === 'tabs') {
      const list = tabNames(inst.tabs);
      const activeTab = inst.value || list[0] || '';
      const lay = inst.layout || 'free';
      extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'Tab names (separated by commas)'),
          h('input', { class: 'ctl', 'data-ab': 'prop:tabs', value: inst.tabs || '', placeholder: 'Overview, Details, Settings', 'aria-label': 'Tab names',
            oninput: (e) => { inst.tabs = e.target.value; sync(); },
            onchange: (e) => {
              const nextList = tabNames(e.target.value);
              // If one tab was renamed in place, update attached children to follow it
              if (nextList.length === list.length) {
                const diffs = list.map((oldName, i) => [oldName, nextList[i]]).filter(([a, b]) => a !== b);
                if (diffs.length === 1) {
                  const [from, to] = diffs[0];
                  for (const { inst: ch } of childrenOf(screen(), inst.id)) if (ch.tab === from) ch.tab = to;
                  if (inst.value === from) inst.value = to;
                }
              }
              if (nextList.length && !nextList.includes(inst.value)) { inst.value = nextList[0]; inst.index = 0; }
              hooks.commit();
            } })),
        list.length ? h('label', { class: 'f wide' }, h('span', {}, 'Active / starting tab'),
          h('select', { class: 'ctl', 'data-ab': 'prop:value', 'aria-label': 'Starts on tab', onchange: (e) => { inst.value = e.target.value; inst.index = list.indexOf(e.target.value); hooks.commit(); } },
            list.map((t) => h('option', { value: t, selected: activeTab === t }, t)))) : null,
        h('label', { class: 'f wide' }, h('span', {}, 'Panel layout'),
          h('select', { class: 'ctl', 'data-ab': 'prop:layout', 'aria-label': 'Panel layout', onchange: (e) => { inst.layout = e.target.value; hooks.commit(); } },
            h('option', { value: 'free', selected: lay === 'free' }, 'Free (place anywhere)'),
            h('option', { value: 'column', selected: lay === 'column' }, 'Column (top to bottom)'),
            h('option', { value: 'row', selected: lay === 'row' }, 'Row (left to right)'))),
        lay !== 'free' ? h('div', { class: 'grid4' }, numField('Gap', 'gap', inst, 0), numField('Padding', 'padding', inst, 0)) : null,
        h('label', { class: 'f check' },
          h('input', { type: 'checkbox', checked: !!inst.scroll, 'data-ab': 'prop:scroll', onchange: (e) => { inst.scroll = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Scroll panel when full')),
        activeTab ? h('div', { class: 'btn-row' },
          h('button', { class: 'btn', type: 'button', 'data-ab': 'add-inside', onclick: () => addInsideContainer(screen(), inst, activeTab) }, `+ Add to "${activeTab}"`)) : null,
      );
    }
    if (obj.kind === 'grid') {
      const lists = S.project.variables.filter(isList);
      const sel = h('select', { class: 'ctl', 'aria-label': 'Shows 2D list', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; hooks.commit(); } },
        h('option', { value: '' }, lists.length ? '\u2014 choose \u2014' : 'Add a 2D list on the left first'),
        lists.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      const styleSel = h('select', { class: 'ctl', 'aria-label': 'Grid style', 'data-ab': 'prop:gridStyle', onchange: (e) => { inst.gridStyle = e.target.value; hooks.commit(); } },
        h('option', { value: 'text', selected: inst.gridStyle !== 'toggle' }, 'Text (board games, keypads)'),
        h('option', { value: 'toggle', selected: inst.gridStyle === 'toggle' }, 'Toggle pads (sequencers, lights)'));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows 2D list'), sel), h('label', { class: 'f wide' }, h('span', {}, 'Style'), styleSel));
      if (inst.gridStyle === 'toggle') {
        extra.push(h('label', { class: 'f' }, h('span', {}, 'Active colour'),
          h('input', { type: 'color', value: inst.color || '#8b6cff', 'aria-label': 'Active colour', onchange: (e) => { inst.color = e.target.value; hooks.commit(); } })));
      }
    }
    if (obj.kind === 'repeater') {
      const sources = S.project.variables.filter((v) => isTable(v) || isList(v));
      const sel = h('select', { class: 'ctl', 'aria-label': 'Lists rows from table or list', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; inst.titleField = ''; inst.bodyField = ''; inst.pictureField = ''; inst.colourField = ''; delete inst.where; hooks.commit(); } },
        h('option', { value: '' }, sources.length ? '\u2014 choose \u2014' : 'Add a table or list on the left first'),
        sources.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      const layoutSel = h('select', { class: 'ctl', 'aria-label': 'Layout', 'data-ab': 'prop:layout', onchange: (e) => { inst.layout = e.target.value; hooks.commit(); } },
        h('option', { value: 'grid', selected: inst.layout !== 'stack' }, 'Grid (cards side by side)'),
        h('option', { value: 'stack', selected: inst.layout === 'stack' }, 'Stack (one column)'));
      const tbl = sources.find((v) => v.name === inst.source && isTable(v)), full = !!tbl && tableFields(tbl).length > 0 && offers();
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Lists rows from table or list'), sel));
      if (full) extra.push(...showRows(obj, inst, tbl));
      if (!full || lookOf(screen(), obj, inst) === 'own') extra.push(h('label', { class: 'f' }, h('span', {}, 'Layout'), layoutSel));
      if (inst.layout !== 'stack') {
        extra.push(h('label', { class: 'f' }, h('span', {}, 'Columns'), h('input', { class: 'ctl small', type: 'number', min: 1, max: 4, value: inst.cols ?? 2, 'aria-label': 'Columns',
          onchange: (e) => { inst.cols = Math.max(1, Math.min(4, Number(e.target.value) || 2)); hooks.commit(); } })));
      }
      const fields = tableFields(tbl), parts = childrenOf(screen(), inst.id);
      if (parts.length) extra.push(h('p', { class: 'muted small wide' }, `You’ve designed this card. Select anything on the first one to change it; every ${tbl ? 'row' : 'item'} gets the same.`));
      else if (inst.source) extra.push(h('button', { class: 'btn', type: 'button', 'data-ab': 'design-card', onclick: () => designCard(screen(), inst, tbl) }, 'Design your own card'));
      if (parts.length) extra.push(h('button', { class: 'btn', type: 'button', 'data-ab': 'add-to-card', onclick: () => addInsideContainer(screen(), inst) }, '+ Add to the card'));
      if (fields.length) {
        const pickField = (label, key) => h('label', { class: 'f' }, h('span', {}, label),
          h('select', { class: 'ctl', 'aria-label': label, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
            h('option', { value: '', selected: !inst[key] }, 'Auto'),
            fields.map((f) => h('option', { value: f, selected: inst[key] === f }, f))));
        extra.push(...(parts.length || full ? [] : [pickField('Title field', 'titleField'), pickField('Details field', 'bodyField'), pickField('Picture field', 'pictureField')]), pickField('Colour field', 'colourField'));
      }
      if (tbl && (!S.rf || S.rf.tables)) extra.push(...filterProps(S.project, screen(), obj, inst, tbl, { commit: hooks.commit }));
    }
    if (['table', 'repeater', 'gallery', 'map', 'calendar', 'list', 'chart'].includes(obj.kind) && (!S.rf || S.rf.tables)) {
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Match filters'),
        h('select', { class: 'ctl', 'data-ab': 'prop:filterMode', 'aria-label': 'Match filters',
          onchange: (e) => { if (e.target.value === 'any') inst.filterMode = 'any'; else delete inst.filterMode; hooks.commit(); } },
          h('option', { value: 'all', selected: inst.filterMode !== 'any' }, 'All filters (AND)'),
          h('option', { value: 'any', selected: inst.filterMode === 'any' }, 'Any filter (OR)'))));
    }
    if (obj.kind === 'dropdown' || obj.kind === 'ticklist') {
      const sources = S.project.variables.filter((v) => isList(v) || isTable(v));
      const bound = sources.find((v) => v.name === inst.source);
      const fields = bound && isTable(bound) ? tableFields(bound) : [];
      const opts = dropdownOptions(inst, bound?.value, fields);
      const ticks = obj.kind === 'ticklist';
      // a Tick list that fits its options goes on fitting them
      const refit = (fn) => { const count = () => dropdownOptions(inst, bound?.value, fields).length, fitted = ticks && inst.h === ticksHeight(inst.label, count()); fn(); if (fitted) inst.h = ticksHeight(inst.label, count()); };
      if (!ticks) extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Label (shown above the box)'),
        h('input', { class: 'ctl', value: inst.label || '', placeholder: 'e.g. Your suburb', 'data-ab': 'prop:label', onchange: (e) => { changeLabel(inst, e.target.value); hooks.commit(); } })));
      if (ticks) extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'Label (shown above them)'),
          h('input', { class: 'ctl', value: inst.label || '', placeholder: 'e.g. Which clubs?', 'data-ab': 'prop:label', onchange: (e) => { refit(() => { inst.label = e.target.value.trim(); }); hooks.commit(); } })),
        h('label', { class: 'f wide' }, h('span', {}, 'Look'),
          h('select', { class: 'ctl', 'data-ab': 'prop:look', 'aria-label': 'Look', onchange: (e) => { inst.look = e.target.value; hooks.commit(); } },
            h('option', { value: 'ticks', selected: inst.look !== 'buttons' }, 'Tick boxes'),
            h('option', { value: 'buttons', selected: inst.look === 'buttons' }, 'Buttons'))));
      if (!inst.source) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Options (separated by commas)'),
          h('input', { class: 'ctl', 'data-ab': 'prop:options', value: inst.options || '', placeholder: 'Option 1, Option 2, Option 3', 'aria-label': 'Options',
            oninput: (e) => { refit(() => { inst.options = e.target.value; }); sync(); }, onchange: () => hooks.commit() })));
      }
      if (ticks && opts.length) {
        const on = new Set(tickedFrom(inst.chosen, opts));
        extra.push(h('fieldset', { class: 'f wide cols' }, h('legend', {}, 'Starts ticked'),
          [...new Set(opts)].map((o) => h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: on.has(o), 'data-ab': 'prop:chosen:' + o,
            onchange: (e) => { if (e.target.checked) on.add(o); else on.delete(o); inst.chosen = opts.filter((x) => on.has(x)); hooks.commit(); } }), h('span', {}, o)))));
      } else if (opts.length) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Starts at'),
          h('select', { class: 'ctl', 'data-ab': 'prop:value', 'aria-label': 'Starts at', onchange: (e) => { inst.value = e.target.value; hooks.commit(); } },
            [...(inst.search && !ticks ? [h('option', { value: '', selected: !opts.includes(inst.value) }, 'Nothing chosen yet')] : []), ...opts.map((o) => h('option', { value: o, selected: inst.value === o }, o))])));
      }
      if (!S.rf || S.rf.lists || S.rf.tables) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Or use a list or table'),
          h('select', { class: 'ctl', 'data-ab': 'prop:source', 'aria-label': 'Or use a list or table', onchange: (e) => { inst.source = e.target.value; inst.field = ''; if (inst.also) inst.also = ''; hooks.commit(); } },
            h('option', { value: '', selected: !inst.source }, 'Use the options above'),
            sources.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))));
      }
      if (fields.length) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Column to show'),
          h('select', { class: 'ctl', 'data-ab': 'prop:field', 'aria-label': 'Column to show', onchange: (e) => { inst.field = e.target.value; hooks.commit(); } },
            fields.map((f) => h('option', { value: f, selected: (inst.field || fields[0]) === f }, f)))));
      }
      if (!ticks && (!S.rf || S.rf.tables || inst.search)) {
        const also = namesOf(inst.also), more = fields.filter((f) => f !== (inst.field || fields[0]) && canType(bound.table.fields.find((x) => x.name === f) || {}));
        extra.push(h('fieldset', { class: 'f wide cols', 'data-ab': 'pick-by-typing' }, h('legend', {}, 'A long list'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!inst.search, 'data-ab': 'prop:search', onchange: (e) => { inst.search = e.target.checked; if (inst.search) inst.value = ''; else { inst.value = opts[0] || ''; if (inst.also) inst.also = ''; } hooks.commit(); } }), h('span', {}, 'People type to find one')),
          inst.search ? more.map((f) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: also.includes(f), 'data-ab': `also:${f}`, onchange: (e) => { inst.also = fields.filter((x) => (x === f ? e.target.checked : also.includes(x))).join(', '); hooks.commit(); } }), h('span', {}, `Show and search ${f} too`))) : null));
      }
    }
    if (obj.kind === 'input' && (!S.rf || S.rf.inputKinds || inst.label || inst.takes)) extra.push(...inputProps(inst));
    if (obj.kind === 'lineargraph') {
      const num = (label, key) => h('label', { class: 'f' }, h('span', {}, label),
        h('input', { class: 'ctl small', type: 'number', value: inst[key], 'aria-label': label, step: '0.1', onchange: (e) => {
          const n = Number(e.target.value);
          inst[key] = key === 'value' ? Math.max(-5, Math.min(5, n)) : n; hooks.commit();
        } }));
      extra.push(h('div', { class: 'grid4' }, num('Starting slope', 'value'), num('Y-intercept', 'intercept')));
    }
    if (obj.kind === 'calendar') {
      const tables = S.project.variables.filter(isTable), fields = tableFields(tables.find((v) => v.name === inst.source)), found = calendarFields(fields, { ...inst, dateField: '', titleField: '' });
      const choose = (label, key, options, wide) => h('label', { class: 'f' + (wide ? ' wide' : '') }, h('span', {}, label), h('select', { class: 'ctl', 'data-ab': 'prop:' + key, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
        options.map(([v, words]) => h('option', { value: v, selected: (inst[key] ?? '') === v }, words))));
      const pick = (label, key, none) => choose(label, key, [['', none], ...fields.map((f) => [f, f])]);
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows the rows of'),
        h('select', { class: 'ctl', 'data-ab': 'prop:source', onchange: (e) => { Object.assign(inst, { source: e.target.value, dateField: '', endField: '', timeField: '', titleField: '', colourField: '', rowField: '' }); hooks.commit(); } },
          h('option', { value: '' }, tables.length ? '— choose —' : 'Add a table on the left first'), tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))));
      if (fields.length) extra.push(pick('Day from', 'dateField', found.date || '— choose —'), pick('Words from', 'titleField', found.title || 'None'), pick('Time from', 'timeField', found.time || 'None'), pick('Last day from', 'endField', 'Only one day'), pick('Colour from', 'colourField', 'One colour'), pick('A row for each (in a week)', 'rowField', 'No rows'));
      if (inst.rowField) extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Rows always there (with commas between)'), h('input', { class: 'ctl', value: inst.rows || '', placeholder: 'e.g. Sam, Ada, Noor', 'data-ab': 'prop:rows', onchange: (e) => { inst.rows = e.target.value.trim(); hooks.commit(); } })));
      extra.push(choose('Opens as', 'view', [['month', 'A month'], ['week', 'A week'], ['list', 'A list']]), choose('A week starts on', 'weekStarts', ['Monday', 'Sunday', 'Saturday'].map((d) => [d, d])),
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.viewButtons !== false, 'data-ab': 'prop:viewButtons', onchange: (e) => { inst.viewButtons = e.target.checked; hooks.commit(); } }), h('span', {}, 'People can choose Month, Week or List')),
        h('p', { class: 'muted small' }, 'Days are written like 2027-02-13, as a Text input that takes a date gives them.'));
    }
    if (obj.kind === 'formatted') {
      const screens = S.project.screens.map((s) => s.name), lost = linksIn(inst.text).filter((to) => !placeFor(to, screens));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Words'), h('textarea', { class: 'ctl', rows: '9', 'data-ab': 'prop:text', oninput: (e) => { inst.text = e.target.value; sync(); }, onchange: () => hooks.commit() }, inst.text)),
        h('p', { class: 'muted small' }, '# Heading, **bold**, *italic*, - list, 1. list, > quote, | table |. A link is [words](https://…), or [words](Shop) for a screen called Shop.'),
        lost.length ? h('p', { class: 'small', role: 'status' }, `A link goes to “${lost[0]}”, which isn’t a web address or one of your screens.`) : null);
    }
    if (obj.kind === 'scanner') extra.push(
      h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowCamera, 'data-ab': 'allow-camera', onchange: (e) => { S.project.allowCamera = e.target.checked; hooks.commit(); } }),
        h('span', {}, 'Allow camera in this app (off by default; the browser also asks the person)')),
      h('p', { class: 'muted small' }, 'Reads QR codes and the barcodes on packets. People can also type a code, or choose a picture of one, so it works with no camera. A hand-held reader that plugs in types the code for them. The camera’s picture stays on the device.'));
    if (obj.kind === 'pdf') {
      const tables = S.project.variables.filter(isTable);
      const pdfs = pdfNames(S.project);
      const pdfInput = h('input', { type: 'file', accept: 'application/pdf,.pdf', hidden: true, onchange: async () => {
        const f = pdfInput.files?.[0];
        pdfInput.value = '';
        if (!f) return;
        const ref = await keepBlob(f);
        const name = pdfAssetName(S.project, f.name);
        (S.project.pdfs ||= []).push({ name, data: ref || '', size: f.size });
        inst.file = name;
        if (f.size > PDF_LARGE_BYTES) hooks.notify?.(`Added ${name} (${(f.size / (1024 * 1024)).toFixed(1)} MB — large PDFs increase export size).`);
        hooks.commit();
      } });
      extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'PDF file (uploaded name or https:// link)'),
          h('input', { class: 'ctl', value: inst.file || '', placeholder: 'Upload below, or paste an https:// PDF link', 'data-ab': 'prop:file', onchange: (e) => { inst.file = e.target.value.trim(); hooks.commit(); } })),
        pdfs.length ? h('label', { class: 'f wide' }, h('span', {}, 'Or pick an uploaded PDF'),
          h('select', { class: 'ctl', onchange: (e) => { if (e.target.value) { inst.file = e.target.value; hooks.commit(); } } },
            h('option', { value: '' }, '— uploaded PDFs —'), pdfs.map((n) => h('option', { value: n, selected: inst.file === n }, n)))) : null,
        h('div', { class: 'f wide' }, h('button', { type: 'button', class: 'btn', onclick: () => pdfInput.click() }, 'Upload PDF…'), pdfInput),
        h('label', { class: 'f wide' }, h('span', {}, 'Marks from table'),
          h('select', { class: 'ctl', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; delete inst.where; hooks.commit(); } },
            h('option', { value: '' }, tables.length ? '— choose —' : 'Add a table on the left first'),
            tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))),
        ...(!S.rf || S.rf.tables ? filterProps(S.project, screen(), obj, inst, tables.find((v) => v.name === inst.source), { commit: hooks.commit }) : []),
        h('label', { class: 'f wide' }, h('span', {}, 'Box fills columns (optional, comma-separated)'),
          h('input', { class: 'ctl', value: inst.fills || '', placeholder: 'e.g. number, date, total', 'data-ab': 'prop:fills', onchange: (e) => { inst.fills = e.target.value.trim(); hooks.commit(); } })),
        h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.allowOpen !== false, 'data-ab': 'prop:allowOpen', onchange: (e) => { inst.allowOpen = e.target.checked; hooks.commit(); } }),
          h('span', {}, 'Allow people to open a PDF from their device')),
        h('p', { class: 'muted small' }, 'Marks are kept in your table’s page (number) and mark columns so filtering, sorting, and Form for one row work cleanly.'));
    }
    if (SENSORS[obj.kind]) extra.push(
      obj.kind === 'microbit' ? h('div', { class: 'small wide' }, h('p', {}, 'First, put the program on your micro:bit V2 (once):'), h('ol', {}, h('li', {}, 'Plug it into the computer with a USB cable.'), h('li', {}, h('a', { href: programUrl(), download: 'app-builder-microbit.hex', 'data-ab': 'microbit-program' }, 'Get the program'), '.'), h('li', {}, 'Drag the file onto the MICROBIT drive. A dot shows when it’s ready.')), h('p', { class: 'muted' }, 'Then run the app and press Connect micro:bit. It needs Chrome, Edge or Firefox on a computer.'))
        : h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowMic, 'data-ab': 'allow-mic', onchange: (e) => { S.project.allowMic = e.target.checked; hooks.commit(); } }), h('span', {}, 'Allow microphone in this app, for how loud it is (off by default; the browser also asks the person)')),
      h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.pretend !== false, 'data-ab': 'prop:pretend', onchange: (e) => { inst.pretend = e.target.checked; hooks.commit(); } }), h('span', {}, 'Offer a pretend one, for trying the app. Turn it off when the readings have to be real')),
      h('p', { class: 'muted small' }, obj.kind === 'microbit' ? `Events can use ${obj.name}.temperature, light, sound, tiltX and tiltY. The temperature is the chip’s own, so it can read a few degrees above the room’s.` : `Events can use ${obj.name}.tiltX, tiltY, heading and sound. They work on phones and tablets, and most laptops have none.`));
    if (obj.kind === 'map') {
      const tables = S.project.variables.filter(isTable), fields = tableFields(tables.find((v) => v.name === inst.source)), found = placeFields(fields);
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'A pin for each row of'),
        h('select', { class: 'ctl', 'data-ab': 'prop:source', onchange: (e) => { Object.assign(inst, { source: e.target.value, latField: '', lonField: '', titleField: '' }); hooks.commit(); } },
          h('option', { value: '' }, tables.length ? '— choose —' : 'Add a table on the left first'), tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))));
      const pick = (label, key, none) => h('label', { class: 'f' }, h('span', {}, label), h('select', { class: 'ctl', 'data-ab': 'prop:' + key, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
        h('option', { value: '', selected: !inst[key] }, none), fields.map((f) => h('option', { value: f, selected: inst[key] === f }, f))));
      if (fields.length) extra.push(pick('Latitude from', 'latField', found.lat || '— choose —'), pick('Longitude from', 'lonField', found.lon || '— choose —'), pick('Words on each pin', 'titleField', 'None'));
      const num = (label, key, lo, hi) => h('label', { class: 'f' }, h('span', {}, label), h('input', { class: 'ctl small', type: 'number', step: key === 'zoom' ? 1 : 'any', min: lo, max: hi, value: inst[key] ?? 0, 'data-ab': 'prop:' + key,
        onchange: (e) => { inst[key] = Math.max(lo, Math.min(hi, Number(e.target.value) || 0)); hooks.commit(); } }));
      extra.push(h('div', { class: 'limits' }, num('Zoom (0: every pin)', 'zoom', 0, CLOSEST), inst.zoom ? num('Middle: latitude', 'lat', -90, 90) : null, inst.zoom ? num('Middle: longitude', 'lon', -180, 180) : null));
    }
    if (obj.kind === 'gallery') {
      const sources = S.project.variables.filter((v) => isTable(v) || isList(v)), from = sources.find((v) => v.name === inst.source), fields = from && isTable(from) ? tableFields(from) : [];
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows table or list'),
        h('select', { class: 'ctl', 'data-ab': 'prop:source', onchange: (e) => { Object.assign(inst, { source: e.target.value, pictureField: '', titleField: '' }); hooks.commit(); } },
          h('option', { value: '' }, sources.length ? '— choose —' : 'Add a table or list on the left first'),
          sources.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))),
      h('label', { class: 'f' }, h('span', {}, 'Columns'), h('input', { class: 'ctl small', type: 'number', min: 1, max: 6, value: inst.cols ?? 3, 'data-ab': 'prop:cols',
        onchange: (e) => { inst.cols = Math.max(1, Math.min(6, Math.round(Number(e.target.value)) || 3)); hooks.commit(); } })));
      const pick = (label, key, none) => h('label', { class: 'f' }, h('span', {}, label), h('select', { class: 'ctl', 'data-ab': 'prop:' + key, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
        h('option', { value: '', selected: !inst[key] }, none), fields.map((f) => h('option', { value: f, selected: inst[key] === f }, f))));
      if (fields.length) extra.push(pick('Pictures from', 'pictureField', 'The picture column'), pick('Words under each', 'titleField', 'None'));
      extra.push(h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.opens !== false, 'data-ab': 'prop:opens', onchange: (e) => { inst.opens = e.target.checked; hooks.commit(); } }), h('span', {}, 'A tap shows the photo big')));
    }
    if (obj.kind === 'progress') {
      const steps = tabNames(inst.steps), num = (label, key, least) => h('label', { class: 'f' }, h('span', {}, label), h('input', { class: 'ctl small', type: 'number', step: 'any', min: least, value: inst[key], 'data-ab': 'prop:' + key,
        onchange: (e) => { const n = Number(e.target.value); inst[key] = key === 'max' ? (n > 0 ? n : 100) : Math.max(0, Math.min(steps.length || inst.max, n || 0)); hooks.commit(); } }));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Steps (with commas between, or blank for a bar)'),
        h('input', { class: 'ctl', value: inst.steps || '', placeholder: 'e.g. Basket, Address, Pay', 'data-ab': 'prop:steps', onchange: (e) => { inst.steps = e.target.value.trim(); hooks.commit(); } })),
      h('div', { class: 'limits' }, num(steps.length ? 'Starts at (0 is the first step)' : 'Starts at', 'value', 0), steps.length ? null : num('Full at', 'max', 0)),
      steps.length ? null : h('label', { class: 'f wide' }, h('span', {}, 'Says'), h('select', { class: 'ctl', 'data-ab': 'prop:says', onchange: (e) => { inst.says = e.target.value; hooks.commit(); } },
        [['percent', '40%'], ['count', '4 of 10'], ['nothing', 'Nothing']].map(([v, l]) => h('option', { value: v, selected: inst.says === v }, l)))),
      h('label', { class: 'f' }, h('span', {}, 'Colour'), h('input', { type: 'color', value: inst.color || '#2f6fdd', 'data-ab': 'prop:color', onchange: (e) => { inst.color = e.target.value; hooks.commit(); } })));
    }
    if (obj.kind === 'menu') {
      const named = new Set(menuScreens(S.project, inst).map((s) => s.name));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Looks like'),
        h('select', { class: 'ctl', 'data-ab': 'prop:look', onchange: (e) => { inst.look = e.target.value; hooks.commit(); } },
          h('option', { value: 'bar', selected: inst.look !== 'button' }, 'A row of screens'),
          h('option', { value: 'button', selected: inst.look === 'button' }, 'One ☰ button that opens them'))),
      h('fieldset', { class: 'f wide cols' }, h('legend', {}, 'Goes to'), S.project.screens.map((s) => h('label', { class: 'f check' },
        h('input', { type: 'checkbox', checked: named.has(s.name), 'data-ab': 'prop:screens:' + s.name, onchange: (e) => {
          if (e.target.checked) named.add(s.name); else named.delete(s.name);
          const all = S.project.screens.map((x) => x.name);
          inst.screens = !named.size || all.every((n) => named.has(n)) ? '' : all.filter((n) => named.has(n)).join(', ');
          hooks.commit();
        } }), h('span', {}, s.name)))),
      h('p', { class: 'muted small' }, 'It goes to each screen by itself, with no events.'));
    }
    if (obj.kind === 'piano') {
      const tick = (label, key) => h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!inst[key], 'data-ab': 'prop:' + key, onchange: (e) => { inst[key] = e.target.checked; hooks.commit(); } }), h('span', {}, label));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Instrument'),
        h('select', { class: 'ctl', 'data-ab': 'prop:instrument', 'aria-label': 'Instrument', onchange: (e) => { inst.instrument = e.target.value; hooks.commit(); } },
          INSTRUMENT_NAMES.map((n) => h('option', { value: n, selected: inst.instrument === n }, n)))),
      tick('Show note names', 'noteNames'), tick('A plugged-in keyboard can play it', 'midiKeyboard'),
      inst.midiKeyboard ? h('p', { class: 'muted small' }, 'The browser asks for permission when the app runs. This works in Chrome and Edge.') : null);
    }
    if (obj.kind === 'slider') {
      const num = (label, key) => h('label', { class: 'f' }, h('span', {}, label),
        h('input', { class: 'ctl small', type: 'number', value: inst[key], 'aria-label': label, onchange: (e) => {
          inst[key] = Number(e.target.value) || 0;
          if (inst.max <= inst.min) inst.max = inst.min + 1;
          inst.value = Math.max(inst.min, Math.min(inst.max, inst.value));
          hooks.commit();
        } }));
      extra.push(h('div', { class: 'grid4' }, num('Smallest', 'min'), num('Largest', 'max'), num('Starts at', 'value')));
    }

    // the column a box fills in from and saves to, for Opens a form and Saves a form (core/form-row.js)
    if (BOX_KINDS.includes(obj.kind) && (inst.savesTo || ((!S.rf || S.rf.tables) && S.project.variables.some(isTable)))) {
      const tables = S.project.variables.filter(isTable), names = tables.flatMap((v) => v.table.fields.filter((f) => !f.computed).map((f) => `${v.name}.${f.name}`)), now = inst.savesTo || '';
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Saves to'),
        h('select', { class: 'ctl', 'data-ab': 'prop:savesTo', onchange: (e) => { if (e.target.value) inst.savesTo = e.target.value; else delete inst.savesTo; hooks.commit(); } },
          h('option', { value: '' }, 'Nothing'), h('option', { value: NOT_SAVED, selected: now === NOT_SAVED }, 'Don’t save this box'), names.map((n) => h('option', { value: n, selected: n === now }, n)), now && now !== NOT_SAVED && !names.includes(now) ? h('option', { value: now, selected: true }, `${now} (not there any more)`) : null)));
      if (offers()) extra.push(matchOffer(S.project, screen(), obj, inst, hooks.commit));
      if (columnOf(inst.savesTo) && !screen().objects.some((o) => behaviourOf(o, 'savesForm')?.table === columnOf(inst.savesTo)?.[0])) extra.push(h('p', { class: 'muted small' }, 'Give a button the behaviour Saves a form, and pressing it saves this box.'));
    }

    const sc = screen();
    const parentHit = inst.parent ? findInstance(sc, inst.parent) : null;
    // on a card: what comes from the row (core/cards.js)
    const cards = inst.parent ? cardsOf(sc, inst) : null;
    if (cards) {
      const from = S.project.variables.find((v) => v.name === cards.inst.source), cols = isTable(from) ? tableFields(from).map((f) => ['row.' + f, f]) : [['item', 'The item']];
      const LABEL = { picture: 'Picture from', colour: 'Colour from', on: 'On when', value: 'Value from', max: 'Full at', hidden: 'Hidden when' };
      const words = OBJECT_KINDS[obj.kind].props.text && cols.length ? [h('label', { class: 'f' }, h('span', {}, 'Add to the words'), h('select', { class: 'ctl', 'data-ab': 'row:text', onchange: (e) => { if (!e.target.value) return; inst.text = ['Text', 'Button', 'Toggle'].includes(inst.text) ? `{${e.target.value}}` : `${inst.text} {${e.target.value}}`.trim(); hooks.commit(); } },
        h('option', { value: '' }, '+ a column'), cols.map(([v, l]) => h('option', { value: v }, l))))] : [];
      extra.push(h('fieldset', { class: 'f wide cols' }, h('legend', {}, `From each ${isTable(from) ? 'row' : 'item'} of ${from?.name || 'the table'}`), words, rowProps(obj.kind).map((k) => {
        const now = inst.fromRow?.[k] || '';
        return h('label', { class: 'f' }, h('span', {}, LABEL[k]), h('select', { class: 'ctl', 'data-ab': 'row:' + k, onchange: (e) => {
          const next = { ...inst.fromRow }; if (e.target.value) next[k] = e.target.value; else delete next[k];
          if (Object.keys(next).length) inst.fromRow = next; else delete inst.fromRow;
          hooks.commit();
        } }, h('option', { value: '' }, '—'), cols.map(([v, l]) => h('option', { value: v, selected: v === now }, l)), now && !cols.some(([v]) => v === now) ? h('option', { value: now, selected: true }, now) : null));
      })));
    }
    const parentLayout = parentHit ? insideLayout(parentHit.obj.kind, parentHit.inst) : 'free';
    const inFlow = !!parentHit && parentLayout !== 'free';

    // "Inside" parent picker (shown when the screen has any valid Container/Tabs, or when already nested)
    const parentChoices = [];
    for (const o2 of sc.objects) {
      if (!isContainerKind(o2.kind)) continue;
      const i2 = o2.instances[0];
      if (!i2 || !canReparent(sc, inst.id, i2.id)) continue;
      if (o2.kind === 'tabs') {
        for (const t of tabNames(i2.tabs)) parentChoices.push({ value: `${i2.id}\0${t}`, label: `${o2.name} — ${t}` });
      } else {
        parentChoices.push({ value: i2.id, label: o2.name });
      }
    }
    const curParentVal = inst.parent ? (parentHit?.obj.kind === 'tabs' ? `${inst.parent}\0${inst.tab || tabNames(parentHit.inst.tabs)[0] || ''}` : inst.parent) : '';
    const parentPicker = (parentChoices.length || inst.parent) ? h('label', { class: 'f wide' }, h('span', {}, 'Inside'),
      h('select', { class: 'ctl', 'data-ab': 'prop:parent', 'aria-label': 'Inside container', onchange: (e) => {
        const val = e.target.value;
        if (!val) {
          reparentInstance(sc, inst.id, null);
        } else if (val.includes('\0')) {
          const [pid, tab] = val.split('\0');
          const tHit = findInstance(sc, pid);
          if (tHit && (Number(tHit.inst.h) || 0) <= 64) tHit.inst.h = 260;
          reparentInstance(sc, inst.id, pid, { tab });
          if (tHit) {
            tHit.inst.value = tab;
            tHit.inst.index = Math.max(0, tabNames(tHit.inst.tabs).indexOf(tab));
          }
        } else {
          reparentInstance(sc, inst.id, val, { side: turned.has(val) ? 'back' : null });
        }
        hooks.commit();
      } },
        h('option', { value: '', selected: !curParentVal }, 'Screen (top level)'),
        parentChoices.map((c) => h('option', { value: c.value, selected: curParentVal === c.value }, c.label)))) : null;

    // On every screen, and the ones that go without it (core/every-screen.js)
    const others = S.project.screens.filter((s) => s.id !== sc.id), can = !S.rf || S.rf.allScreens;
    const everywhere = !inst.parent && (can || obj.everyScreen) ? [
      h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!obj.everyScreen, 'data-ab': 'prop:everyScreen', onchange: (e) => { if (e.target.checked) obj.everyScreen = true; else { delete obj.everyScreen; delete obj.notOn; } hooks.commit(); } }), h('span', {}, 'On every screen')),
      ...(obj.everyScreen && others.length ? [
        h('fieldset', { class: 'f wide cols' }, h('legend', {}, 'Shows on'), others.map((s) => h('label', { class: 'f check' },
          h('input', { type: 'checkbox', checked: !obj.notOn?.includes(s.id), 'data-ab': 'prop:on:' + s.name, onchange: (e) => {
            const off = new Set(obj.notOn); if (e.target.checked) off.delete(s.id); else off.add(s.id);
            if (off.size) obj.notOn = [...off]; else delete obj.notOn;
            hooks.commit();
          } }), h('span', {}, s.name)))),
        obj.kind === 'menu' ? null : h('p', { class: 'muted small' }, `Put its events under All screens, so they run on every screen too.`)] : []),
    ] : [];

    // on a card that Flips, which side it's on
    const sidePicker = parentHit && hasSides(parentHit.obj) ? h('label', { class: 'f wide' }, h('span', {}, 'Shows on'),
      h('select', { class: 'ctl', 'data-ab': 'prop:side', onchange: (e) => { if (e.target.value === 'front') delete inst.side; else inst.side = e.target.value; showSide(sc, inst.id); hooks.commit(); } },
        SIDES.map(([v, words]) => h('option', { value: v, selected: (inst.side || 'front') === v }, words)))) : null;

    const flowControls = inFlow ? [
      h('div', { class: 'order-row' },
        h('span', { class: 'muted small' }, `In ${parentHit.obj.name}:`),
        h('button', { class: 'btn small', type: 'button', 'data-ab': 'move-earlier', title: 'Move earlier', onclick: () => { if (moveChildOrder(sc, inst.id, -1)) hooks.commit(); } }, parentLayout === 'row' ? '← Earlier' : '↑ Up'),
        h('button', { class: 'btn small', type: 'button', 'data-ab': 'move-later', title: 'Move later', onclick: () => { if (moveChildOrder(sc, inst.id, 1)) hooks.commit(); } }, parentLayout === 'row' ? 'Later →' : '↓ Down')),
      h('label', { class: 'f check' },
        h('input', { type: 'checkbox', checked: !!inst.fill, 'data-ab': 'prop:fill', onchange: (e) => { if (e.target.checked) inst.fill = true; else delete inst.fill; hooks.commit(); } }),
        h('span', {}, 'Fill available space')),
    ] : [];

    // replaceChildren writes a left-out part as the word "null", so the empty ones are dropped first.
    props.replaceChildren(...[
      h('h3', {}, obj.name, h('small', {}, ` ${kindLabel(obj, OBJECT_KINDS[obj.kind]?.label ?? obj.kind)}${obj.instances.length > 1 ? ` · copy ${n} of ${obj.instances.length}` : ''}`)),
      ...(['slider', 'shape', 'list', 'table', 'dropdown', 'ticklist', 'container', 'tabs', 'menu', 'repeater', 'gallery', 'map', 'progress', 'chart', 'lineargraph', 'piano', 'codebox', 'calendar', 'formatted', 'scanner', 'pdf', 'microbit', 'phonesensors'].includes(obj.kind) ? [] : [h('label', { class: 'f wide' }, h('span', {}, obj.kind === 'input' ? { number: 'Starting number', date: 'Starting date', time: 'Starting time' }[inst.takes] || 'Starting text' : obj.kind === 'toggle' ? 'Label' : obj.kind === 'image' || obj.kind === 'video' || obj.kind === 'embed' ? 'Description (read aloud by screen readers)' : obj.kind === 'sound' ? 'Title shown (leave empty for the sound\u2019s own)' : obj.kind === 'qrcode' ? 'What it says: a web address, or any words' : 'Text'), text)]),
      inFlow || (obj.kind === 'container' && inst.popup)
        ? h('div', { class: 'grid4' }, numField('Width', 'w', inst, 24), numField('Height', 'h', inst, 20))
        : h('div', { class: 'grid4' }, numField('X', 'x', inst), numField('Y', 'y', inst), numField('Width', 'w', inst, 24), numField('Height', 'h', inst, 20)),
      obj.kind === 'container' && inst.popup ? null : parentPicker,
      ...everywhere,
      sidePicker,
      ...flowControls,
      ...extra,
      obj.kind === 'container' && inst.popup ? null : h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: inst.visible !== false, onchange: (e) => { inst.visible = e.target.checked; hooks.commit(); } }), h('span', {}, 'Visible at start')),
      ...behaviourProps(obj, {
        inst, turned: { is: turned.has(inst.id), flip: () => { if (!turned.delete(inst.id)) turned.add(inst.id); hooks.refresh(); } },
        places: [...sc.objects.filter((o) => o !== obj).map((o) => [o.name, o.name, 'object', o.kind]), ...(S.project.groups || []).map((g) => [g.name, `${g.name} (group)`, 'group'])],
        project: S.project, screen: sc,
        can: !S.rf || S.rf.behaviours, tables: !S.rf || S.rf.tables,
        changed: () => hooks.commit(),
      }),
      ...(showCopies || ivars.length ? [
        h('h4', {}, 'Each copy remembers…'),
        ...(ivars.length ? ivars : [h('p', { class: 'muted' }, 'No variables of its own. Add one so each copy can have its own value (like done, or hearts).')]),
        showCopies ? addVar : null] : []),
      h('div', { class: 'btn-row' },
        showCopies || obj.instances.length > 1 ? h('button', { class: 'btn', 'data-ab': 'duplicate', onclick: () => { const c = duplicateInstance(obj, inst, sizeOf(S.project), screen()); S.selId = c.id; hooks.commit(); } }, 'Duplicate (new copy)') : null,
        h('button', { class: 'btn danger', 'data-ab': 'delete', onclick: () => confirmDeleteObject(screen(), obj, inst) }, 'Delete')),
    ].flat().filter(Boolean));
  }

  // An Embed: one of the app's web pages (paste HTML or upload a .html file) or a link to a website.
  function embedProps(inst) {
    const own = (S.project.pages || []).find((p) => p.name === inst.page);
    if (own && isReadyMade(own)) return readyMadeProps(inst, own);
    const pages = pageNames(S.project).filter((n) => { const p = S.project.pages.find((x) => x.name === n); return !isReadyMade(p) && p.kind !== 'model'; });
    const isLink = /^https?:\/\//i.test(inst.page || '');
    const use = (page) => { inst.page = page; hooks.commit(); };
    const addPage = async (fileName, html) => {
      if (!String(html).trim()) { hooks.notify('There is no HTML to use.'); return false; }
      const size = new Blob([html]).size, max = await pageCap();
      if (size > max) { hooks.notify(`That page is too big (keep it under about ${(max / 1e6).toFixed(1)} MB).`); return false; }
      const name = pageAssetName(S.project, fileName);
      (S.project.pages ||= []).push({ name, ...await keepPage(html) });
      use(name);
      return true;
    };
    const sel = h('select', { class: 'ctl', 'aria-label': 'Shows', 'data-ab': 'prop:page', onchange: (e) => use(e.target.value === '#link' ? 'https://' : e.target.value) },
      h('option', { value: '', selected: !inst.page }, pages.length ? '\u2014 choose \u2014' : 'Nothing yet: paste or upload a page'),
      pages.map((n) => h('option', { value: n, selected: inst.page === n }, `Web page: ${n}`)),
      h('option', { value: '#link', selected: isLink }, 'A website (link)'));
    const src = embedSource(S.project, inst.page, { allowAnyLink: !!S.project.allowAnyEmbed });
    // the names the page sends, or listens for: a comma-separated box (core/embed-bridge.js messageNames)
    const names = (key, label, eg, help) => {
      const bad = badNames(inst[key]);
      return h('label', { class: 'f wide' }, h('span', {}, label),
        h('input', { class: 'ctl', value: inst[key] || '', placeholder: 'e.g. ' + eg, 'data-ab': 'prop:' + key, 'aria-label': label, onchange: (e) => { inst[key] = e.target.value.trim(); hooks.commit(); } }),
        h('small', { class: 'muted' }, bad.length ? `Can't use: ${bad.join(', ')} (names start with a letter, then letters, numbers or _; not x, y, w, h, text, visible or page)` : help));
    };
    // a prompt to paste into an AI chat, asking for one HTML file that talks to the app by these names
    const promptBox = () => {
      const what = h('input', { class: 'ctl', placeholder: 'e.g. a pendulum where you can change the length', 'aria-label': 'What it should be', 'data-ab': 'embed-prompt-what' });
      const out = h('textarea', { class: 'ctl emb-paste', rows: 14, readonly: true, spellcheck: 'false', 'data-ab': 'embed-prompt-text', 'aria-label': 'Prompt' });
      const fill = () => { out.value = embedPrompt({ what: what.value, sends: inst.sends, listens: inst.listens }); };
      what.addEventListener('input', fill);
      fill();
      const { close } = modal('A prompt for an AI chat',
        h('div', {}, h('p', { class: 'muted small' }, 'Copy this into an AI chat you\u2019re allowed to use. Paste the HTML it gives back with + Paste HTML. It uses the names in Sends and Listens for, so fill those in first.'),
          h('label', { class: 'f wide' }, h('span', {}, 'What should it be?'), what), out),
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'embed-prompt-copy', onclick: async () => {
          try { await navigator.clipboard.writeText(out.value); hooks.notify('Prompt copied.'); close(); } catch { out.select(); hooks.notify('Select the prompt and copy it (Ctrl+C).'); }
        } }, 'Copy'));
      what.focus();
    };
    const editCode = async () => {
      const existing = src.kind === 'page' ? (S.project.pages || []).find((p) => p.name === inst.page) : null;
      let startHtml = '';
      if (existing) {
        const rec = await getFile(existing.data);
        if (rec?.blob) startHtml = await rec.blob.text();
        else if (src.src) { try { startHtml = await (await fetch(src.src)).text(); } catch { startHtml = ''; } }
      }
      if (!startHtml) startHtml = embedStarterHtml({ sends: inst.sends, listens: inst.listens, kind: 'bridge' });
      const host = h('div', { class: 'emb-ed-host', 'data-ab': 'embed-code-editor' });
      const nm = h('input', { class: 'ctl', value: existing?.name || 'module', 'aria-label': 'Name', 'data-ab': 'embed-code-name' });
      let ed = null;
      const starters = h('div', { class: 'et-palette' },
        h('span', { class: 'et-pal-lbl' }, 'Starter:'),
        ...[['Blank bridge', 'bridge'], ['Mini Web Audio synth', 'synth'], ['Canvas visualiser', 'canvas']].map(([lbl, kind]) =>
          h('button', { class: 'et-chip', type: 'button', 'data-ab': 'embed-starter:' + kind, onclick: () => ed?.setCode(embedStarterHtml({ sends: inst.sends, listens: inst.listens, kind })) }, lbl)));
      const body = h('div', {},
        h('p', { class: 'muted small' }, 'Write a small HTML/CSS/JS module for things App Builder doesn\u2019t build in (like Web Audio, Canvas or a custom control). Talk to the app with parent.postMessage({ name, value }, "*") and window.addEventListener("message", ...).'),
        starters, host,
        existing ? null : h('label', { class: 'f wide' }, h('span', {}, 'Module name'), nm));
      const saveBtn = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'embed-code-save' }, 'Save code');
      const { dlg, close } = modal(existing ? `Edit code: ${existing.name}` : 'Write an Embed module', body, saveBtn);
      ed = createEmbedCodeEditor(host, startHtml);
      dlg.addEventListener('close', () => ed?.destroy());
      saveBtn.addEventListener('click', async () => {
        const html = ed.getCode();
        if (!String(html).trim()) { hooks.notify('There is no HTML to save.'); return; }
        const size = new Blob([html]).size, max = await pageCap();
        if (size > max) { hooks.notify(`That page is too big (keep it under about ${(max / 1e6).toFixed(1)} MB).`); return; }
        const kept = await keepPage(html);
        if (existing) { Object.assign(existing, kept); hooks.commit(); }
        else {
          const name = pageAssetName(S.project, nm.value || 'module');
          (S.project.pages ||= []).push({ name, ...kept });
          use(name);
        }
        close();
      });
      ed.focus();
    };
    const paste = () => {
      const area = h('textarea', { class: 'ctl emb-paste', rows: 14, spellcheck: 'false', 'data-ab': 'embed-html', 'aria-label': 'HTML', placeholder: '<!DOCTYPE html>\n<html>\u2026</html>' });
      const nm = h('input', { class: 'ctl', value: 'page', 'aria-label': 'Name', 'data-ab': 'embed-name' });
      const { close } = modal('Paste a web page',
        h('div', {}, h('p', { class: 'muted small' }, 'Paste one whole HTML file, such as a simulation an AI chat made for you. It must be one file: scripts and styles inside it, libraries from a link. It runs in a safe box: it can\u2019t see the rest of the app, other apps or anything saved in this browser.'),
          area, h('label', { class: 'f wide' }, h('span', {}, 'Name'), nm)),
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'embed-use', onclick: async () => { if (await addPage(nm.value || 'page', area.value)) close(); } }, 'Use this page'));
      area.focus();
    };
    return [
      h('label', { class: 'f wide' }, h('span', {}, 'Shows'), sel),
      isLink ? h('label', { class: 'f wide' }, h('span', {}, 'Link'), h('input', { class: 'ctl', type: 'url', value: inst.page, 'aria-label': 'Website link', 'data-ab': 'prop:embed-link',
        placeholder: 'https://phet.colorado.edu/sims/html/\u2026', onchange: (e) => use(e.target.value.trim()) })) : null,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn primary', type: 'button', 'data-ab': 'embed-edit', onclick: editCode }, src.kind === 'page' ? 'Edit code' : 'Write code'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'embed-paste', onclick: paste }, '+ Paste HTML'),
        h('button', { class: 'btn', type: 'button', 'data-ab': 'embed-upload', title: 'Upload a .html file', onclick: () => pickPage(({ fileName, html }) => addPage(fileName, html), hooks.notify) }, '+ Upload .html')),
      h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.showBox !== false, 'data-ab': 'prop:showBox',
        onchange: (e) => { inst.showBox = e.target.checked; hooks.commit(); } }),
        h('span', {}, 'Show on screen (untick for a headless module like an audio synth: it takes no space while running and still hears Send … to it)')),
      h('p', { class: 'muted small' }, src.kind === 'page' ? 'Runs in a safe box: it can\u2019t see the rest of the app or anything saved in this browser. ' : src.kind === 'link' ? `Shows ${src.from}. Some sites won\u2019t show inside another page: then use the Open link in its corner. ` : src.why + '. ',
        'Try it in the Run tab.'),
      names('sends', 'Sends', 'period, angle', 'What the page tells the app. Each name gets an event (Sim sends period) and a value (Sim.period).'),
      names('listens', 'Listens for', 'gravity, reset', 'What the app can tell the page (Send … to Sim).'),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'embed-prompt', onclick: promptBox }, 'Copy a prompt for an AI chat'),
      isLink || S.project.allowAnyEmbed ? h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: !!S.project.allowAnyEmbed, 'data-ab': 'allow-any-embed',
        onchange: (e) => { S.project.allowAnyEmbed = e.target.checked; hooks.commit(); } }),
        h('span', {}, 'Allow any website in this app (off: only PhET, Desmos, GeoGebra and Wikimedia Commons; turn on only for sites your school is happy with)')) : null,
    ].filter(Boolean);
  }

  // arrows nudge, Delete removes. Returns true if it handled the key.
  function onKey(e) {
    const hit = S.selId && findInstance(screen(), S.selId);
    if (!hit) return false;
    const step = e.shiftKey ? 10 : 1;
    const move = { ArrowLeft: ['x', -step], ArrowRight: ['x', step], ArrowUp: ['y', -step], ArrowDown: ['y', step] }[e.key];
    // Alt + arrows resize: the keyboard way to do what dragging the corner handle does
    const grow = e.altKey && { ArrowLeft: ['w', -step], ArrowRight: ['w', step], ArrowUp: ['h', -step], ArrowDown: ['h', step] }[e.key];
    if (grow) { hit.inst[grow[0]] = Math.max(grow[0] === 'w' ? 24 : 20, hit.inst[grow[0]] + grow[1]); sync(); renderProps(true); hooks.commit(); return true; }
    if (move) { hit.inst[move[0]] = Math.max(0, hit.inst[move[0]] + move[1]); sync(); renderProps(true); hooks.commit(); return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { deleteInstance(screen(), S.selId); S.selId = null; hooks.commit(); return true; }
    return false;
  }

  return {
    render(source) { title.textContent = screen().name; stage.setSize(sizeOf(S.project, screen())); sync(); renderNotes(); if (source !== 'settings') renderProps(); root.classList.toggle('beside', viewNow() !== 'design'); asLines.render(); asText.render(); }, // 'settings': typed in that form, which keeps itself right
    select() { stage.setSelected(S.selId); drawGridLines(stage, screen(), S.selId); renderProps(); asLines.select(); asText.select(); },
    onKey,
    typing: asText.typing,
  };
}
