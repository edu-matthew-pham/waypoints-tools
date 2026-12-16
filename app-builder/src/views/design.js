// Design tab: drag-and-drop stage + properties panel.
import { kindLabel } from '../ui/component-ui.js';
import { h } from '../ui/dom.js';
import { Stage } from '../ui/stage.js';
import { OBJECT_KINDS } from '../core/catalog.js';
import { dropdownOptions } from '../core/components.js';
import { duplicateInstance, deleteInstance, findInstance, isIdentifier, parseValue, sizeOf, tableColumns, isList, isTable, tableFields, THEMES, DEVICES } from '../core/project.js';
import { S, screen, hooks } from '../state.js';
import { renameInput } from '../ui/rename-input.js';
import { keep, keepPage, getFile } from '../media-store.js';
import { pickPicture, pickSound, pickPage, pageCap } from '../ui/upload.js';
import { modal } from '../ui/sheet-dialogs.js';
import { badNames, embedPrompt, embedStarterHtml } from '../core/embed-bridge.js';
import { createEmbedCodeEditor } from '../ui/embed-code-editor.js';
import { imageNames, imageData, assetName, soundNames, soundInfo, soundAssetName, videoSource, BUILTIN_SOUNDS, pageNames, pageAssetName, embedSource } from '../core/assets.js';
import { renameInstVar } from '../core/rename.js';
import { screenItems } from '../ui/screen-items.js';

let renamingIvar = null;

export function initDesign(root) {
  const stageHost = h('div', { class: 'stage-host' });
  const title = h('div', { class: 'screen-title' });
  const props = h('div', { class: 'props' });
  const stageCol = h('div', { class: 'stage-col' }, title, stageHost);
  root.append(stageCol, props);

  const stage = new Stage(stageHost, {
    design: true,
    on: {
      select: (id) => hooks.select(id),
      move: (id, patch) => { Object.assign(findInstance(screen(), id).inst, patch); sync(); renderProps(true); },
      commit: () => hooks.commit(),
    },
  });

  stage.fitTo(stageCol, () => innerHeight - 170);
  const items = () => screenItems(S.project, screen());
  function sync() { stage.setTheme(S.project.theme); stage.sync(items()); stage.setSelected(S.selId); }

  function numField(label, key, inst, min = 0) {
    const input = h('input', { class: 'ctl small', type: 'number', value: inst[key], min, 'aria-label': label, 'data-k': key, 'data-ab': 'prop:' + key,
      oninput: () => { inst[key] = Math.max(min, Math.round(Number(input.value) || 0)); sync(); },
      onchange: () => hooks.commit() });
    return h('label', { class: 'f' }, h('span', {}, label), input);
  }

  function renderProps(light) {
    const hit = S.selId && findInstance(screen(), S.selId);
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
    const showCopies = !S.rf || S.rf.instVars;
    const ivars = obj.instanceVars.map((v) => {
      const cur = v.name in inst.vars ? inst.vars[v.name] : v.value;
      return h('div', { class: 'var' },
        renamingIvar === obj.name + '.' + v.name
          ? renameInput({ value: v.name, label: 'Variable name', notify: hooks.notify, taken: [...obj.instanceVars.map((x) => x.name), 'text', 'x', 'y', 'w', 'h', 'visible', ...(OBJECT_KINDS[obj.kind]?.exposes || [])],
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
      const sel = h('select', { class: 'ctl', 'aria-label': 'Shows table', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; inst.columns = ''; hooks.commit(); } },
        h('option', { value: '' }, tables.length ? '\u2014 choose \u2014' : 'Add a table on the left first'),
        tables.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows table'), sel));
      const all = tableFields(tables.find((v) => v.name === inst.source));
      if (all.length) {
        const shown = new Set(tableColumns(S.project, inst));
        extra.push(h('fieldset', { class: 'f wide cols' }, h('legend', {}, 'Columns to show'),
          all.map((f) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: shown.has(f), 'data-ab': 'column:' + f, onchange: (e) => {
            const next = all.filter((x) => (x === f ? e.target.checked : shown.has(x)));
            inst.columns = next.length === all.length ? '' : next.join(', ');
            if (!next.length) inst.columns = f; // keep at least one column
            hooks.commit();
          } }), h('span', {}, f)))));
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Row colour field'),
          h('select', { class: 'ctl', 'aria-label': 'Row colour field', onchange: (e) => { inst.colourField = e.target.value; hooks.commit(); } },
            h('option', { value: '', selected: !inst.colourField }, 'None'),
            all.map((f) => h('option', { value: f, selected: inst.colourField === f }, f)))));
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
    if (obj.kind === 'tabs') {
      const list = String(inst.tabs || '').split(',').map((s) => s.trim()).filter(Boolean);
      extra.push(
        h('label', { class: 'f wide' }, h('span', {}, 'Tab names (separated by commas)'),
          h('input', { class: 'ctl', 'data-ab': 'prop:tabs', value: inst.tabs || '', placeholder: 'Overview, Details, Settings', 'aria-label': 'Tab names',
            oninput: (e) => { inst.tabs = e.target.value; sync(); }, onchange: () => hooks.commit() })),
        list.length ? h('label', { class: 'f wide' }, h('span', {}, 'Starts on tab'),
          h('select', { class: 'ctl', 'data-ab': 'prop:value', 'aria-label': 'Starts on tab', onchange: (e) => { inst.value = e.target.value; inst.index = list.indexOf(e.target.value); hooks.commit(); } },
            list.map((t) => h('option', { value: t, selected: inst.value === t }, t)))) : null,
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
      const sel = h('select', { class: 'ctl', 'aria-label': 'Shows table or list', 'data-ab': 'prop:source', onchange: (e) => { inst.source = e.target.value; inst.titleField = ''; inst.bodyField = ''; inst.pictureField = ''; inst.colourField = ''; hooks.commit(); } },
        h('option', { value: '' }, sources.length ? '\u2014 choose \u2014' : 'Add a table or list on the left first'),
        sources.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)));
      const layoutSel = h('select', { class: 'ctl', 'aria-label': 'Layout', 'data-ab': 'prop:layout', onchange: (e) => { inst.layout = e.target.value; hooks.commit(); } },
        h('option', { value: 'grid', selected: inst.layout !== 'stack' }, 'Grid (cards side by side)'),
        h('option', { value: 'stack', selected: inst.layout === 'stack' }, 'Stack (one column)'));
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Shows table or list'), sel), h('label', { class: 'f' }, h('span', {}, 'Layout'), layoutSel));
      if (inst.layout !== 'stack') {
        extra.push(h('label', { class: 'f' }, h('span', {}, 'Columns'), h('input', { class: 'ctl small', type: 'number', min: 1, max: 4, value: inst.cols ?? 2, 'aria-label': 'Columns',
          onchange: (e) => { inst.cols = Math.max(1, Math.min(4, Number(e.target.value) || 2)); hooks.commit(); } })));
      }
      const tbl = sources.find((v) => v.name === inst.source && isTable(v));
      const fields = tableFields(tbl);
      if (fields.length) {
        const pickField = (label, key) => h('label', { class: 'f' }, h('span', {}, label),
          h('select', { class: 'ctl', 'aria-label': label, onchange: (e) => { inst[key] = e.target.value; hooks.commit(); } },
            h('option', { value: '', selected: !inst[key] }, 'Auto'),
            fields.map((f) => h('option', { value: f, selected: inst[key] === f }, f))));
        extra.push(pickField('Title field', 'titleField'), pickField('Details field', 'bodyField'), pickField('Picture field', 'pictureField'), pickField('Colour field', 'colourField'));
      }
    }
    if (['table', 'repeater', 'list', 'chart'].includes(obj.kind) && (!S.rf || S.rf.tables)) {
      extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Match filters'),
        h('select', { class: 'ctl', 'data-ab': 'prop:filterMode', 'aria-label': 'Match filters',
          onchange: (e) => { if (e.target.value === 'any') inst.filterMode = 'any'; else delete inst.filterMode; hooks.commit(); } },
          h('option', { value: 'all', selected: inst.filterMode !== 'any' }, 'All filters (AND)'),
          h('option', { value: 'any', selected: inst.filterMode === 'any' }, 'Any filter (OR)'))));
    }
    if (obj.kind === 'dropdown') {
      const sources = S.project.variables.filter((v) => isList(v) || isTable(v));
      const bound = sources.find((v) => v.name === inst.source);
      const fields = bound && isTable(bound) ? tableFields(bound) : [];
      const opts = dropdownOptions(inst, bound?.value, fields);
      if (!inst.source) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Options (separated by commas)'),
          h('input', { class: 'ctl', 'data-ab': 'prop:options', value: inst.options || '', placeholder: 'Option 1, Option 2, Option 3', 'aria-label': 'Options',
            oninput: (e) => { inst.options = e.target.value; sync(); }, onchange: () => hooks.commit() })));
      }
      if (opts.length) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Starts at'),
          h('select', { class: 'ctl', 'data-ab': 'prop:value', 'aria-label': 'Starts at', onchange: (e) => { inst.value = e.target.value; hooks.commit(); } },
            opts.map((o) => h('option', { value: o, selected: inst.value === o }, o)))));
      }
      if (!S.rf || S.rf.lists || S.rf.tables) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Or use a list or table'),
          h('select', { class: 'ctl', 'data-ab': 'prop:source', 'aria-label': 'Or use a list or table', onchange: (e) => { inst.source = e.target.value; inst.field = ''; hooks.commit(); } },
            h('option', { value: '', selected: !inst.source }, 'Use the options above'),
            sources.map((v) => h('option', { value: v.name, selected: inst.source === v.name }, v.name)))));
      }
      if (fields.length) {
        extra.push(h('label', { class: 'f wide' }, h('span', {}, 'Column to show'),
          h('select', { class: 'ctl', 'data-ab': 'prop:field', 'aria-label': 'Column to show', onchange: (e) => { inst.field = e.target.value; hooks.commit(); } },
            fields.map((f) => h('option', { value: f, selected: (inst.field || fields[0]) === f }, f)))));
      }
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

    props.replaceChildren(
      h('h3', {}, obj.name, h('small', {}, ` ${kindLabel(obj, OBJECT_KINDS[obj.kind]?.label ?? obj.kind)}${obj.instances.length > 1 ? ` · copy ${n} of ${obj.instances.length}` : ''}`)),
      ...(['slider', 'shape', 'list', 'table', 'dropdown', 'tabs', 'repeater', 'chart'].includes(obj.kind) ? [] : [h('label', { class: 'f wide' }, h('span', {}, obj.kind === 'input' ? 'Starting text' : obj.kind === 'toggle' ? 'Label' : obj.kind === 'image' || obj.kind === 'video' || obj.kind === 'embed' ? 'Description (read aloud by screen readers)' : obj.kind === 'sound' ? 'Title shown (leave empty for the sound\u2019s own)' : 'Text'), text)]),
      h('div', { class: 'grid4' }, numField('X', 'x', inst), numField('Y', 'y', inst), numField('Width', 'w', inst, 24), numField('Height', 'h', inst, 20)),
      ...extra,
      h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: inst.visible !== false, onchange: (e) => { inst.visible = e.target.checked; hooks.commit(); } }), h('span', {}, 'Visible at start')),
      ...(showCopies || ivars.length ? [
        h('h4', {}, 'Each copy remembers…'),
        ...(ivars.length ? ivars : [h('p', { class: 'muted' }, 'No variables of its own. Add one so each copy can have its own value (like done, or hearts).')]),
        showCopies ? addVar : null] : []),
      h('div', { class: 'btn-row' },
        showCopies || obj.instances.length > 1 ? h('button', { class: 'btn', 'data-ab': 'duplicate', onclick: () => { const c = duplicateInstance(obj, inst, sizeOf(S.project)); S.selId = c.id; hooks.commit(); } }, 'Duplicate (new copy)') : null,
        h('button', { class: 'btn danger', 'data-ab': 'delete', onclick: () => { deleteInstance(screen(), inst.id); S.selId = null; hooks.commit(); } }, 'Delete')),
    );
  }

  // An Embed: one of the app's web pages (paste HTML or upload a .html file) or a link to a website.
  function embedProps(inst) {
    const pages = pageNames(S.project);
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
    render() { title.textContent = screen().name; stage.setSize(sizeOf(S.project, screen())); sync(); renderProps(); },
    select() { stage.setSelected(S.selId); renderProps(); },
    onKey,
  };
}
