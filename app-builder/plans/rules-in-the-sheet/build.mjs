import fs from 'fs';
// Run from this folder: node build.mjs. Writes index.html from page.html and core.js, and checks it against the real App Builder code
const A=(await import('node:path')).resolve('../..')+'/src/core/',{BEHAVIOUR_LIST}=await import(A+'behaviours.js');
const beh=BEHAVIOUR_LIST.map(b=>({id:b.id,name:b.name,settings:b.settings.map(({name,label,type,default:d,empty,when})=>({name,label,type,default:d,...(empty&&{empty}),...(when&&{needs:'dropOn'})}))}));
const cu=fs.readFileSync(A+'../ui/component-ui.js','utf8'),ICON={};for(const k of ['button','text','input','table','repeater','screen','function','variables'])ICON[k]='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+cu.match(new RegExp(`^  ${k}: +svg\\('(.*?)'\\)`,'m'))[1]+'</svg>';
ICON.column=ICON.table.replace('</svg>','<path d="M6 9h14v30H6z" fill="currentColor"/></svg>');
const html=fs.readFileSync('page.html','utf8').replace('/*BEH*/[]',()=>JSON.stringify(beh)).replace('/*ICONS*/{}',()=>JSON.stringify(ICON)).replace('/*CORE*/',()=>fs.readFileSync('core.js','utf8'));fs.writeFileSync('index.html',html);
const js=html.slice(html.indexOf('<script>\n{')+10,html.indexOf('//APP-END'));
const m=new Function(js+';return{full,asEvents,sentence,good,start,ctlName,colComps,screens,get s(){return s}}')();
const {readEventText}=await import(A+'event-text-read.js'),{eventsFor}=await import(A+'behaviour-events.js');
const strip=h=>h.replace(/<[^>]*>/g,'').replace(/&#(\d+);/g,(x,n)=>String.fromCharCode(n));
const plain=()=>m.full().replace(/(shows|lists): hires where [^;\n]*/g,'shows: hires').replace(/; (filters: "[^"]*"|look: "buttons")/g,'');
const r=readEventText(plain());console.log('errors',JSON.stringify(r.errors),'notes',JSON.stringify(r.notes));
const got={};for(const sc of r.project.screens)for(const o of sc.objects)for(const b of o.behaviours||[])got[o.name+b.id]=eventsFor(r.project,sc,o,b)?.text;
for(const [id,k] of [['s1','SaveButtonsavesForm'],['r1','RemoveButtonremovesRow'],['o2','NewHireButtonopensForm']])console.log(id,got[k]===m.asEvents(m.s.rules.find(x=>x.id===id))[0]);
for(const x of m.s.rules){console.log(m.good(x)?' ':'BAD',strip(m.sentence(x).replace(/<svg.*?<\/svg>/g,'')));const e=m.asEvents(x)[0];let t=plain().replace('- variable countUpTo = ""','- variable countUpTo = ""\n- variable hiresOpen = -1');
 if(/^# Function/.test(e)){t=t.replace(/ \(computed\)/g,'').replace(/  - computed .*\n/g,'').replace(/# Computed hires[\s\S]*?(?=---\n)/,'').replace(/- computed (\w+) = .*/g,'- variable $1 = 0')+'\n\n'+e;}
 else{const at=t.indexOf('\n---',t.indexOf('# Screen '+m.screens(x)[0]+'\n'));t=t.slice(0,at)+'\n'+e+'\n'+t.slice(at);}
 const q=readEventText(t);if(q.errors.length)console.log('   EQUIV',JSON.stringify(q.errors).slice(0,250));}
