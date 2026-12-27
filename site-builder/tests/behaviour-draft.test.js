import test from 'node:test';
import assert from 'node:assert/strict';
import {newProject,newNode,readProject,packed} from '../src/core/tree.js';
import {prepareEvent,classGroups} from '../src/core/behaviour-draft.js';
import {resolvePageEvents} from '../src/core/behaviour.js';
test('draft creates button, section id and event as a single immutable change',()=>{
  const p=newProject(), page=p.pages[0], section=newNode('section');
  section.children[0].props.text='Club links';page.children.push(section);
  const before=JSON.stringify(p);
  const result=prepareEvent(p,page.id,{button:'new',label:'Menu',actions:[{type:'disclosure',target:section.id,startOpen:false}]});
  assert.equal(JSON.stringify(p),before);
  assert.equal(result.page.children[0].props.text,'Menu');
  assert.equal(result.page.children[1].props.anchor,'club-links');
  assert.equal(result.page.children[0].props.anchor,'menu-button');
  p.pages[0]=result.page;
  const read=readProject(packed(p));
  assert.deepEqual(resolvePageEvents(read,read.pages[0])[0].errors,[]);
  assert.throws(()=>prepareEvent(p,page.id,{button:'new',label:'Other menu',actions:[{type:'disclosure',target:section.id,startOpen:false}]}),/Another event/);
});
test('class groups and missing matches, keep existing button while editing',()=>{
  const p=newProject(),page=p.pages[0],cards=newNode('cards');
  cards.children[0].props.classes=['beginner'];cards.children[1].props.classes=['beginner'];page.children.push(cards);
  assert.equal(classGroups(page).get('beginner').length,2);
  const action={type:'changeClass',target:{kind:'class',value:'beginner'},operation:'toggle',stateClass:'highlight'};
  const result=prepareEvent(p,page.id,{button:'new',label:'Highlight',actions:[action]});
  p.pages[0]=result.page;
  const edit=prepareEvent(p,page.id,{id:result.row.id,button:result.button,actions:[{...action,operation:'add'}]});
  assert.equal(edit.page.children.length,2);
  assert.equal(edit.row.id,result.row.id);
  assert.throws(()=>prepareEvent(p,page.id,{id:result.row.id,button:result.button,actions:[{...action,target:{kind:'class',value:'absent'}}]}),/no unambiguous matches/);
});
test('a button’s id says what it’s for, then button: once, never twice, and an id it has stays',()=>{
  const id=(label,anchor)=>{const p=newProject(),page=p.pages[0],part=newNode('section');page.children.push(part);
    if(anchor){const b=newNode('actionButton');b.props={...b.props,text:label,anchor};page.children.push(b);
      return prepareEvent(p,page.id,{button:b.id,actions:[{type:'disclosure',target:part.id,startOpen:false}]}).page.children.find(n=>n.id===b.id).props.anchor;}
    return prepareEvent(p,page.id,{button:'new',label,actions:[{type:'disclosure',target:part.id,startOpen:false}]}).page.children.find(n=>n.type==='actionButton').props.anchor;};
  assert.equal(id('What to bring?'),'what-to-bring-button');
  assert.equal(id('Big red button'),'big-red-button');
  assert.equal(id('42'),'button');
  assert.equal(id('Save','save'),'save');
});
