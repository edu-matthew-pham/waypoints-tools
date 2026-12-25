import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { scopeFor } from '../src/core/project.js';
import { readPageMessage, rateLimit } from '../../shared/app-messages.js';
const text = `# App Example
- sends to the page: param picked (C, F, G)
- gets from the page: param choose (C, F, G)

# Screen Home
- Label: text

## WebPage sends choose
- Set Label text to WebPage.choose
- Send picked = WebPage.choose to WebPage
`;
test('page messages read, write and run without adding a saved object',()=>{
 const result=readEventText(text); assert.deepEqual(result.errors,[]);
 const p=result.project;
 assert.deepEqual(readEventText(eventText(p)).project.webPage,p.webPage);
 assert.equal(p.screens[0].objects.some(o=>o.name==='WebPage'),false);
 let sent;
 const rt=new Runtime(p,{hooks:{sendToEmbed:(_,n,v)=>sent=[n,v]}});
 rt.start();rt.embedMessage('web-page','choose','G');
 assert.deepEqual(sent,['picked','G']);
 assert.equal(p.screens[0].objects.some(o=>o.name==='WebPage'),false);
 p.groups=[{name:'WebPage',members:['Label']}];
 assert.equal(scopeFor(p,p.screens[0]).objects.find(o=>o.name==='WebPage').kind,'group');
});
test('validation and sliding rate limit',()=>{
 const choices={x:['G']};
 for(const value of [null,{},[],Infinity,'C','x'.repeat(1001)]) assert.equal(readPageMessage({name:'x',value},['x'],choices),null);
 assert.deepEqual(readPageMessage({name:'x',value:'G'},['x'],choices),{name:'x',value:'G'});
 let now=0;const allow=rateLimit(20,()=>now);
 for(let i=0;i<20;i++)assert.equal(allow(),true);
 assert.equal(allow(),false);now=1000;assert.equal(allow(),true);
});

test('the Tests tab can send a value as the page would',async()=>{
 const {runTests,parseTests}=await import('../src/edu/behaviour-tests.js');
 const {project}=readEventText(text);
 const {tests,errors}=parseTests('Test: The page picks G\n- WebPage sends choose G\nExpect:\n- Label.text == "G"');
 assert.deepEqual(errors,[]);
 const [r]=runTests(project,tests);
 assert.equal(r.pass,true,JSON.stringify(r));
});

test('a param named like something every object has is only a name',()=>{
 const {project,errors}=readEventText('# App X\n- sends to the page: param constructor\n# Screen Home\n- Label: text\n');
 assert.deepEqual(errors,[]);
 assert.match(eventText(project),/param constructor\n/);
});
