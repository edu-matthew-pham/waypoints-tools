import {readFileSync as r,writeFileSync as w} from 'node:fs';
const L='/tmp/pj/x-pdfjs-dist-6.5.438/package/legacy/build/';
const esc=s=>s.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const b64=f=>r(f).toString('base64');
const docs={plan:['Plan for 12 Wattle Lane.pdf',b64('plan.pdf')],inv1:['BM-2041.pdf',b64('inv1.pdf')],inv2:['BM-2057.pdf',b64('inv2.pdf')],inv3:['BM-2063.pdf',b64('inv3.pdf')]};
const html=`<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;height:100vh;display:flex;flex-direction:column;font:15px system-ui,sans-serif;color:#1c2333;background:#e9edf3}
#bar{display:flex;gap:8px;align-items:center;background:#fff;border-bottom:1px solid #cdd5e1;padding:7px 10px;flex-wrap:wrap}
button{font:inherit;min-height:36px;padding:4px 12px;border:1px solid #b9c3d3;border-radius:8px;background:#fff;color:inherit;cursor:pointer}
button[aria-pressed=true]{background:#2f6fdd;border-color:#2f6fdd;color:#fff}button:disabled{opacity:.4}
#name{font-weight:600;margin-right:auto}#sheet{flex:1;min-height:0;display:grid;place-items:center;padding:10px;overflow:auto}
#paper{position:relative;box-shadow:0 2px 10px #0003;background:#fff}#paper canvas{display:block}
svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none}svg.on{cursor:crosshair}
</style></head><body><div id="bar"><span id="name"></span><button id="pin" aria-pressed="false">Pin</button><button id="box" aria-pressed="false">Box</button><button id="pen" aria-pressed="false">Pen</button><button id="prev" aria-label="Page before">‹</button><span id="pg"></span><button id="next" aria-label="Next page">›</button></div>
<div id="sheet"><div id="paper"><canvas id="c"></canvas><svg id="o"></svg></div></div>
<script type="module">${esc(r(L+'pdf.worker.min.mjs','utf8'))}</script>
<script type="module">${esc(r(L+'pdf.min.mjs','utf8'))}
;globalThis.PJ=globalThis.pdfjsLib;</script>
<script type="module">
const DOCS=${JSON.stringify(docs)},$=i=>document.getElementById(i),J=globalThis.pdfjsLib,open={},marks={};
let cur='',page=1,tool='',label='',sel=0,view,start,busy=Promise.resolve();
const send=(name,value)=>parent.postMessage({name,value},'*');
const say=e=>{$('name').textContent='Problem: '+e.message;console.error(e)};
const load=async d=>open[d]||=await J.getDocument({data:Uint8Array.from(atob(DOCS[d][1]),c=>c.charCodeAt(0)),isEvalSupported:false}).promise;
// every word on a page, as fractions of the page, from its top left
async function words(d,n){const p=await(await load(d)).getPage(n),v=p.getViewport({scale:1}),t=await p.getTextContent();
 return t.items.filter(i=>i.str.trim()).map(i=>{const [x,y]=v.convertToViewportPoint(i.transform[4],i.transform[5]),h=Math.hypot(i.transform[2],i.transform[3]);return{s:i.str.trim(),x:x/v.width,y:(y-h)/v.height,w:i.width/v.width,h:h/v.height}})}
const inside=(ws,b)=>ws.filter(i=>{const x=i.x+i.w/2,y=i.y+i.h/2;return x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h}).map(i=>i.s).join(' ');
// the printed words just left of a box say what it is: they're looked for on the next copy, so a total that moves is still found
const beside=(ws,b)=>ws.filter(i=>{const y=i.y+i.h/2;return i.x+i.w/2<b.x&&y>b.y&&y<b.y+b.h}).sort((a,c)=>c.x-a.x)[0];
async function readAll(){for(const d of['inv1','inv2','inv3']){const ws=await words(d,1);
 for(const m of marks.inv1||[]){if(m.kind!=='box')continue;let b=m;if(m.by){const f=ws.filter(i=>i.s===m.by.s);if(f.length===1)b={...m,x:m.x+f[0].x-m.by.x,y:m.y+f[0].y-m.by.y}}
  if(d!=='inv1')(marks[d]||=[]).push({...b,id:Math.random()});send('field',m.label);send('words',inside(ws,b));send('file',DOCS[d][0]);send('found',1)}}send('allRead',1)}
async function draw(){if(!cur)return;const doc=await load(cur),p=await doc.getPage(page),one=p.getViewport({scale:1}),r=$('sheet').getBoundingClientRect(),s=Math.max(.2,Math.min((r.width-20)/one.width,(r.height-20)/one.height)),k=Math.max(2,devicePixelRatio||1);
 view=p.getViewport({scale:s});const c=$('c'),v=p.getViewport({scale:s*k});c.width=v.width;c.height=v.height;c.style.width=view.width+'px';c.style.height=view.height+'px';
 await p.render({canvas:c,viewport:v}).promise;$('name').textContent=DOCS[cur][0];$('pg').textContent=page+' of '+doc.numPages;$('prev').disabled=page<2;$('next').disabled=page>=doc.numPages;show()}
function show(ghost){const W=view.width,H=view.height,o=$('o');o.setAttribute('viewBox','0 0 '+W+' '+H);o.setAttribute('class',tool?'on':'');o.replaceChildren();
 const el=(n,a,t)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',n);for(const k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;o.append(e);return e};
 for(const m of[...(marks[cur]||[]),...(ghost?[ghost]:[])]){if(m.page!==page)continue;if(m.kind==='pen'){el('polyline',{points:m.pts.map(p=>p.x*W+','+p.y*H).join(' '),fill:'none',stroke:'#d0342c','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});continue}const x=m.x*W,y=m.y*H,on=m.id===sel;
  if(m.kind==='pin'){const g=el('path',{d:'M'+x+' '+y+'c-5-9-14-14-14-24a14 14 0 0 1 28 0c0 10-9 15-14 24z',fill:m.done?'#2a8a57':on?'#1c2333':'#d0342c',stroke:'#fff','stroke-width':2,style:'cursor:pointer'});g.onpointerdown=e=>{e.stopPropagation();sel=m.id;show();send('chosen',m.id)};el('text',{x,y:y-19,'text-anchor':'middle',fill:'#fff','font-size':14,'font-weight':700,'pointer-events':'none'},m.id)}
  else{el('rect',{x,y,width:m.w*W,height:m.h*H,fill:'#2f6fdd22',stroke:'#2f6fdd','stroke-width':2,rx:3});if(m.label){const w=m.label.length*7.4+12;const out=x+m.w*W+w+4>W,lx=out?x+m.w*W-w:x+m.w*W+4,ly=out?y+m.h*H+3:y+m.h*H/2-9;el('rect',{x:lx,y:ly,width:w,height:18,rx:4,fill:'#2f6fdd'});el('text',{x:lx+6,y:ly+13,fill:'#fff','font-size':12.5,'font-weight':600},m.label)}}}}
const at=e=>{const r=$('o').getBoundingClientRect();return{x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}};
const rect=(a,b)=>({kind:'box',page,label,x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});
const pick=t=>{tool=tool===t?'':t;$('pin').ariaPressed=tool==='pin';$('box').ariaPressed=tool==='box';$('pen').ariaPressed=tool==='pen';if(view)show()};
$('o').onpointerdown=e=>{if(!tool)return;const p=at(e);if(tool==='pin'){const id=(marks[cur]||[]).filter(m=>m.kind==='pin').length+1;(marks[cur]||=[]).push({kind:'pin',page,id,...p});sel=id;show();send('number',id);send('onPage',page);send('pinned',id)}else{start=tool==='pen'?{kind:'pen',page,pts:[p]}:p;$('o').setPointerCapture(e.pointerId)}};
$('o').onpointermove=e=>{if(start?.pts){start.pts.push(at(e));show(start)}else if(start)show(rect(start,at(e)))};
$('o').onpointerup=async e=>{if(!start)return;if(start.pts){(marks[cur]||=[]).push(start);start=null;return show()}const m=rect(start,at(e));start=null;if(m.w<.01||m.h<.005||!label)return show();const ws=await words(cur,page);m.by=beside(ws,m);m.id=Math.random();marks[cur]=(marks[cur]||[]).filter(x=>x.label!==label);marks[cur].push(m);show();send('field',label);send('words',inside(ws,m));send('boxed',1)};
$('pin').onclick=()=>pick('pin');$('box').onclick=()=>pick('box');$('pen').onclick=()=>pick('pen');$('prev').onclick=()=>{page--;draw().catch(say)};$('next').onclick=()=>{page++;draw().catch(say)};
addEventListener('message',e=>{const{name,value}=e.data||{};busy=busy.then(async()=>{
 if(name==='open'){cur=value;page=1;const plan=cur==='plan';$('pin').hidden=!plan;$('box').hidden=plan;tool='';if(plan&&!marks.plan)marks.plan=[{kind:'pin',page:1,id:1,x:.345,y:.27},{kind:'pin',page:1,id:2,x:.72,y:.2}];pick(plan?'pin':'box');await draw()}
 if(name==='label'){label=value;if(cur&&tool!=='box'&&cur!=='plan')pick('box')}
 if(name==='goto'){sel=value;const m=(marks.plan||[]).find(m=>m.id===value);if(m){page=m.page;await draw()}}
 if(name==='done'){const m=(marks.plan||[]).find(m=>m.id===value);if(m){m.done=true;show()}}
 if(name==='readAll')await readAll();
}).catch(say)});
addEventListener('resize',()=>draw().catch(say));send('ready',1);
</script></body></html>`;
w('part.html',html);console.log(html.length);
