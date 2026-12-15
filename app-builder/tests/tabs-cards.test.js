import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, newEvent, checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

test('Tabs: switching tabs fires onTabChanged, updates value and index, and setTab switches programmatically', () => {
  const p = checkProject(newProject('Tabbed'));
  const s = p.screens[0];
  const tabs = addObject(s, 'tabs').obj; tabs.name = 'Pages';
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';
  const btn = addObject(s, 'button').obj; btn.name = 'GoSet';
  s.events.push(
    newEvent({ conds: [{ type: 'onTabChanged', target: 'Pages' }], actions: [{ type: 'setText', target: 'Msg', value: '"{Pages.value} ({Pages.index})"' }] }),
    newEvent({ conds: [{ type: 'onClicked', target: 'GoSet' }], actions: [{ type: 'setTab', target: 'Pages', value: '"Settings"' }] }),
  );
  const rt = new Runtime(p, {});
  rt.start();
  const tInst = rt.instancesOf('Pages')[0];
  const mInst = rt.instancesOf('Msg')[0];
  const bInst = rt.instancesOf('GoSet')[0];
  rt.userChange(tInst.id, 'Details');
  assert.equal(tInst.props.value, 'Details');
  assert.equal(tInst.props.index, 1);
  assert.equal(mInst.props.text, 'Details (1)');
  rt.click(bInst.id);
  assert.equal(tInst.props.value, 'Settings');
  assert.equal(tInst.props.index, 2);
  assert.deepEqual(rt.errors, []);
});

test('Cards (repeater): clicking a card fires onItemClicked with clickedItem and clickedIndex, and round-trips in event text', () => {
  const p = checkProject(newProject('Catalog'));
  p.variables.push({ name: 'Songs', table: { fields: [{ name: 'title', type: 'text' }, { name: 'artist', type: 'text' }] }, value: [{ title: 'Morning', artist: 'Ada' }, { title: 'Rain', artist: 'Ben' }] });
  const s = p.screens[0];
  const cards = addObject(s, 'repeater').obj; cards.name = 'Deck';
  cards.instances[0].source = 'Songs';
  cards.instances[0].layout = 'stack';
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';
  s.events.push(
    newEvent({ conds: [{ type: 'onItemClicked', target: 'Deck' }], actions: [{ type: 'setText', target: 'Msg', value: '"{Deck.clickedItem.title} by {Deck.clickedItem.artist}"' }] }),
  );
  const rt = new Runtime(p, {});
  rt.start();
  rt.itemClick(rt.instancesOf('Deck')[0].id, 1);
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Rain by Ben');

  const txt = eventText(p);
  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(eventText(back.project), txt);
});
