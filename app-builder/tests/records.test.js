// Whose records are whose (records.js): app by app in App Builder, link by link when shared
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYGROUND, newAppId, setAppId, recordsBase, withAppId, earlierLink, bringRecords, noteLink, exportBase } from '../src/records.js';
import { storeKeyFor } from '../src/carry.js';
import { checkProject, newProject } from '../src/core/project.js';

function storage(room = Infinity) {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), setItem: (k, v) => { if (!m.has(k) && m.size >= room) throw new Error('full'); m.set(k, String(v)); } };
}
const app = (id = newAppId()) => ({ name: 'Jobs', appId: id, variables: [{ name: 'jobs', remember: true }, { name: 'notes', remember: true }, { name: 'n' }] });

test('an app from before apps had their own records keeps the place it had, and so does a lesson', () => {
  assert.equal(PLAYGROUND, storeKeyFor('', 'https://tools.learningwaypoints.com/app-builder/'));
  assert.equal(recordsBase(PLAYGROUND, { name: 'Old' }), PLAYGROUND);
  assert.equal(recordsBase('appbuilder.store.x', app()), 'appbuilder.store.x');
  const a = app(), b = app();
  assert.notEqual(recordsBase(PLAYGROUND, a), recordsBase(PLAYGROUND, b));
  assert.equal(setAppId(app(), null).appId, undefined);
});

test('a name that isn’t one is dropped when a project opens', () => {
  assert.equal(checkProject({ ...newProject(), appId: '../../x' }).appId, undefined);
  const id = newAppId();
  assert.equal(checkProject({ ...newProject(), appId: id }).appId, id);
});

test('a link names an older app the same way each time, without changing the app', () => {
  const s = storage(), old = { name: 'Old', variables: [] };
  const one = withAppId(old, PLAYGROUND, s).appId;
  assert.match(one, /^[a-z0-9]{12,32}$/);
  assert.equal(withAppId(old, PLAYGROUND, s).appId, one);
  assert.equal(old.appId, undefined);
  const a = app();
  assert.equal(withAppId(a, PLAYGROUND, s), a);
});

test('a new link finds the records of the link before, and only that app’s', () => {
  const s = storage(), a = app();
  noteLink(s, a, 'one');
  assert.equal(earlierLink(s, a, 'two'), null, 'nothing kept yet');
  s.setItem('appbuilder.play.one.remember.jobs', '[{"name":"Sam"}]');
  assert.equal(earlierLink(s, app(), 'two'), null, 'another app');
  assert.equal(earlierLink(s, { ...a, appId: undefined }, 'two'), null, 'a link from before');
  assert.equal(earlierLink(s, a, 'one'), null, 'its own');
  assert.equal(earlierLink(s, a, 'two'), 'one');
  assert.equal(bringRecords(s, a, 'one', 'two'), true);
  noteLink(s, a, 'two');
  assert.equal(s.getItem('appbuilder.play.two.remember.jobs'), s.getItem('appbuilder.play.one.remember.jobs'));
  assert.equal(earlierLink(s, a, 'two'), null, 'it has its own now');
  assert.equal(earlierLink(s, a, 'three'), 'two', 'the newest link with records');
  noteLink(s, a, 'three', { no: true }); noteLink(s, a, 'three');
  assert.equal(earlierLink(s, a, 'three'), null, 'said no: not asked again');
});

test('with no room for all of it, nothing is copied', () => {
  const s = storage(4), a = app();
  noteLink(s, a, 'one');
  s.setItem('appbuilder.play.one.remember.jobs', '[1]'); s.setItem('appbuilder.play.one.remember.notes', '[2]');
  assert.equal(bringRecords(s, a, 'one', 'two'), false);
  assert.equal(s.getItem('appbuilder.play.two.remember.jobs'), null);
  assert.equal(s.getItem('appbuilder.play.one.remember.jobs'), '[1]');
});

test('a renamed export takes the records it had under the name before', () => {
  const s = storage(), a = app(), jobs = (n) => `appbuilder.standalone.${n}.remember.jobs`;
  assert.equal(exportBase(s, a, 'garden'), 'appbuilder.standalone.garden');
  s.setItem(jobs('garden'), '[1]');
  assert.equal(exportBase(s, a, 'garden-work'), 'appbuilder.standalone.garden-work');
  assert.equal(s.getItem(jobs('garden-work')), '[1]');
  s.setItem(jobs('garden-work'), '[2]');
  exportBase(s, a, 'garden-work');
  assert.equal(s.getItem(jobs('garden-work')), '[2]', 'its own from then on');
  exportBase(s, app(), 'paint');
  assert.equal(s.getItem(jobs('paint')), null, 'another app');
  assert.equal(exportBase(null, a, 'x'), 'appbuilder.standalone.x', 'storage blocked');
});
