// Properties for a ready-made component: a form made from its settings, and the event lines to use it with.
// (core/ready-made.js; the same description is checked by the component's own tests, so the words here are true.)
import { h } from './dom.js';
import { S, hooks } from '../state.js';
import { modelNames, partOf, separateSettings } from '../core/ready-made.js';
import { assetName, imageNames, pageAssetName } from '../core/assets.js';
import { pickModel, pickPicture } from './upload.js';
import { keep as keepFile } from '../media-store.js';
import { checkSettings } from '../core/component-contract.js';

export function readyMadeProps(inst, page) {
  const part = partOf(page);
  if (!part) return [h('p', { class: 'muted small' }, `This is ${page.component} ${page.version}. This App Builder doesn’t have it, so its settings can’t be changed here.`)];
  const { face } = part;
  const users = S.project.screens.flatMap((sc) => sc.objects.flatMap((o) => o.instances.filter((i) => i.page === page.name).map(() => o.name)));
  const name = S.project.screens.flatMap((sc) => sc.objects).find((o) => o.instances.includes(inst))?.name ?? face.objectName;

  // One change at a time: kept if every setting still works together, otherwise put back, with the reason
  const keep = (change) => {
    const next = structuredClone(page.settings);
    change(next);
    const { settings, problems } = checkSettings(face, next);
    if (problems.length) hooks.notify(`${problems[0].message}. It’s back as it was.`);
    else page.settings = settings;
  };
  // Typing: the form isn't drawn again, which would lose the next box or button they've already gone to
  const type = (box, change, now) => { keep(change); box.value = now() ?? ''; hooks.commit('settings'); };
  // Ticks, and rows added, moved or deleted: drawn again, with the keyboard left where it makes sense
  const save = (change, focus) => {
    keep(change);
    hooks.commit();
    if (focus) document.querySelector(`[data-ab="${focus}"]`)?.focus();
  };
  // A picture or 3D file is one of the app's own, by name
  const filePicker = (field, value, ab, label, set) => {
    const model = field.type === 'model', names = model ? modelNames(S.project) : imageNames(S.project);
    const choose = (name) => save((s) => set(s, name), ab);
    const upload = () => (model ? pickModel : pickPicture)(async ({ fileName, data }) => {
      const name = (model ? pageAssetName : assetName)(S.project, fileName), kept = { name, ...(model ? { kind: 'model' } : {}), ...await keepFile(data) };
      if (model) (S.project.pages ||= []).push(kept); else (S.project.assets ||= []).push(kept);
      choose(name);
    }, hooks.notify);
    return h('span', { class: 'rm-file' },
      h('select', { class: 'ctl', 'aria-label': label, 'data-ab': ab, onchange: (e) => choose(e.target.value) },
        h('option', { value: '', selected: !value }, model ? 'None' : 'The example'),
        [...names, ...(value && !names.includes(value) ? [value] : [])].map((n) => h('option', { value: n, selected: n === value }, names.includes(n) ? n : `${n} (not uploaded)`))),
      h('button', { class: 'btn', type: 'button', 'data-ab': ab + ':upload', onclick: upload }, 'Upload…'));
  };
  const control = (field, get, ab, label, set) => {
    const value = get();
    if (field.type === 'yesno') return h('input', { type: 'checkbox', checked: value === true, 'aria-label': label, 'data-ab': ab, onchange: (e) => save((s) => set(s, e.target.checked), ab) });
    if (field.type === 'picture' || field.type === 'model') return filePicker(field, value, ab, label, set);
    if (field.type === 'choice') return h('select', { class: 'ctl', 'aria-label': label, 'data-ab': ab, onchange: (e) => type(e.target, (s) => set(s, e.target.value), get) }, field.options.map((o) => h('option', { value: o, selected: o === value }, o)));
    if (field.type === 'colour') return h('input', { type: 'color', value, 'aria-label': label, 'data-ab': ab, onchange: (e) => type(e.target, (s) => set(s, e.target.value), get) });
    const attrs = { class: 'ctl', value: value ?? '', 'aria-label': label, 'data-ab': ab, ...(field.maxLength ? { maxlength: field.maxLength } : {}),
      onchange: (e) => type(e.target, (s) => set(s, field.type === 'number' ? (e.target.value.trim() === '' ? null : Number(e.target.value)) : e.target.value), get) };
    return field.long ? h('textarea', { ...attrs, rows: 2 }) : h('input', { ...attrs, type: field.type === 'number' ? 'number' : 'text', ...(field.type === 'number' ? { step: 'any' } : {}) });
  };
  const help = (s) => (s.help ? h('small', { class: 'muted' }, s.help) : null);
  const single = (s) => {
    const box = control(s, () => page.settings[s.name], 'set:' + s.name, s.label, (all, v) => { all[s.name] = v; });
    if (s.type === 'picture' || s.type === 'model') return h('div', { class: 'f wide' }, h('span', {}, s.label), box, help(s)); // a label can't hold two controls
    return s.type === 'yesno'
      ? h('div', { class: 'wide' }, h('label', { class: 'f check wide' }, box, h('span', {}, s.label)), help(s))
      : h('label', { class: 'f' + (s.type === 'number' ? '' : ' wide') }, h('span', {}, s.label), box, help(s));
  };
  const list = (s) => {
    const rows = page.settings[s.name] || [];
    const key = (i, what) => `set:${s.name}:${i}:${what}`;
    const button = (i, what, words, label, change, off, after) => h('button', { class: 'icon', type: 'button', disabled: off, title: label, 'aria-label': `${label}: ${s.itemLabel} ${i + 1}`, 'data-ab': key(i, what), onclick: () => save((all) => change(all[s.name]), after) }, words);
    const add = () => save((all) => {
      const row = Object.fromEntries(s.fields.map((f) => [f.name, f.default]));
      for (const f of s.fields.filter((f) => f.unique)) for (let n = 2; all[s.name].some((r) => r[f.name] === row[f.name]); n++) row[f.name] = `${f.default} ${n}`;
      all[s.name].push(row);
    }, key(rows.length, s.fields[0].name));
    return h('fieldset', { class: 'rm-list' }, h('legend', {}, s.label), help(s),
      rows.map((_, i) => h('div', { class: 'rm-row' + (s.fields.some((f) => f.long) || s.fields.length > 3 ? ' tall' : '') },
        s.fields.map((f) => h('label', { class: 'rm-' + (f.long ? 'long' : f.type) }, h('span', {}, f.label), control(f, () => page.settings[s.name][i][f.name], key(i, f.name), `${f.label}, ${s.itemLabel} ${i + 1}`, (all, v) => { all[s.name][i][f.name] = v; }))),
        h('span', { class: 'rm-tools' },
          button(i, 'up', '↑', 'Move up', (all) => all.splice(i - 1, 0, ...all.splice(i, 1)), i === 0, key(i - 1, 'up')),
          button(i, 'delete', '×', 'Delete', (all) => all.splice(i, 1), rows.length <= s.min, 'set:' + s.name + ':add')))),
      h('button', { class: 'btn', type: 'button', disabled: rows.length >= s.max, 'data-ab': 'set:' + s.name + ':add', onclick: add }, `+ Add ${/^[aeiou]/.test(s.itemLabel) ? 'an' : 'a'} ${s.itemLabel}`));
  };

  const word = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
  const plain = face.settings.filter((s) => s.type !== 'list');
  return [
    h('p', { class: 'muted small wide' }, `${part.title}. ${part.description} Try it in the Run tab.`),
    users.length > 1 ? h('div', { class: 'wide', 'data-ab': 'set:shared' }, h('p', { class: 'muted small' }, `${users.length} objects use these settings, so a change here changes them all.`),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'set:separate', onclick: () => { separateSettings(S.project, inst); hooks.commit(); } }, 'Give this one its own settings')) : null,
    h('div', { class: 'rm-plain' }, plain.filter((s) => s.type !== 'yesno').map(single)),
    ...face.settings.filter((s) => s.type === 'list').map(list),
    ...plain.filter((s) => s.type === 'yesno').map(single),
    h('div', { class: 'rm-events', 'data-ab': 'set:events' }, h('h4', {}, 'Use it in events'),
      h('dl', {},
        face.sends.flatMap((m) => [h('dt', {}, m.when), h('dd', {}, h('code', {}, `${name} sends param ${m.name}`), h('small', {}, m.help, ' It’s then in ', h('code', {}, `${name}.${m.name}`), '.'))]),
        face.actions.flatMap((m) => [h('dt', {}, m.does), h('dd', {}, h('code', {}, `Send to ${name}: param ${m.name} = ${word(m.example)}`), h('small', {}, m.help))]))),
  ].filter(Boolean);
}
