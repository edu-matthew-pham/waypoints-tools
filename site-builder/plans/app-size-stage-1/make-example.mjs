// Builds the agreed example from its supplied project files, with stage 1 only.
import {readFileSync,writeFileSync} from 'node:fs';
import {readProject} from '../../src/core/tree.js';
import {siteFiles} from '../../src/core/generate.js';
import {messageFacts} from '../../src/core/apps.js';
const read=name=>JSON.parse(readFileSync(new URL('../app-size-mockup/src/'+name,import.meta.url),'utf8'));
const piano=read('piano.app.json'),site=read('learn-twinkle.site.json');
piano.webPage={sends:'chordChosen',listens:'showChord',choices:{chordChosen:['C','F','G'],showChord:['C','F','G']}};
piano.screens[0].events[0].actions.push({type:'sendToEmbed',target:'WebPage',message:'chordChosen',value:'ChordButtons.text'});
piano.screens[0].events.push({id:'efrompage',else:false,conds:[{type:'onEmbedSends',target:'WebPage',message:'showChord'}],actions:[{type:'callFunction',fn:'ChooseChord',args:{name:'WebPage.showChord'}}],children:[]});
const all=site.pages[0].children, app=all.find(n=>n.type==='app');
site.apps[0]={...site.apps[0],data:'data:application/json;base64,'+Buffer.from(JSON.stringify(piano)).toString('base64'),...messageFacts(piano)};
const cards=all.find(n=>n.type==='cards').children;
['c','f','g'].forEach((c,i)=>cards[i].props.classes.push('chord-'+c+'-use'));
all.splice(all.findIndex(n=>n.type==='actionButton'),1);
all.find(n=>n.type==='paragraph'&&n.props.text.startsWith('Change chords')).props.text='Press a letter to see and hear its chord on the piano. Start slowly.';
for(const row of all.filter(n=>n.type==='row'))for(const col of row.children){
 const p=col.children[0];
 col.children[0]={id:p.id,type:'actionButton',props:{text:p.props.text.replace(/\*/g,''),anchor:'',classes:['verse-chord']}};
}
const mark={type:'changeClass',operation:'match',stateClass:'chosen',choices:['C','F','G'].map(c=>[c,{kind:'class',value:'chord-'+c.toLowerCase()+'-use'}])};
site.pages[0].events=[
 {id:'eappsends',else:false,conds:[{type:'appSends',target:app.id,message:'chordChosen',name:'Piano chord finder'}],actions:[mark],children:[]},
 {id:'eletters1',else:false,conds:[{type:'pressedAny',target:'verse-chord'}],actions:[{type:'send',target:app.id,message:'showChord',name:'Piano chord finder'},structuredClone(mark)],children:[]}
];
site.customCss=site.customCss.replace(/\.highlight-g[^\n]*/,'.verse-chord { min-width: 2.75rem; padding: .35rem .7rem; border: 0; font: inherit; font-weight: 700; cursor: pointer; }\n.chosen { background: #ffedb0; outline: 2px solid #b17a11; border-radius: 6px; }');
const checked=readProject(site);
siteFiles(checked); // refuse an example with unresolved events
for(const [name,data] of [['learn-twinkle.site.json',checked],['piano.app.json',piano]])writeFileSync(new URL(name,import.meta.url),JSON.stringify(data,null,2)+'\n');
