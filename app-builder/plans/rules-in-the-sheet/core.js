//CORE-START
const esc=(s)=>String(s??'').replace(/[&<>"']/g,(c)=>`&#${c.charCodeAt(0)};`),B=(s)=>`<b>${esc(s)}</b>`;
const low=(s)=>s.replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase(),cap=(s)=>s.replace(/^((?:<[^>]*>)*)([a-z])/,(m,a,c)=>a+c.toUpperCase());
const list=(a,w='and')=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} ${w} ${a.at(-1)}`;
// ---------- a formula, read into a tree ----------
function parse(src){
  const T=[],re=/\s*(?:("(?:[^"\\]|\\.)*")|(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(==|!=|<=|>=|[-+*/%<>()[\],.&]))/y;
  re.lastIndex=0;while(re.lastIndex<src.length){const at=re.lastIndex,m=re.exec(src);if(!m){if(!src.slice(at).trim())break;throw Error('?');}T.push(m[1]!=null?{s:JSON.parse(m[1])}:m[2]?{n:+m[2]}:m[3]?{w:m[3]}:{o:m[4]});}
  let i=0;const P={or:1,and:2,'==':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'&':4,'+':5,'-':5,'*':6,'/':6,'%':6};
  const is=(o)=>T[i]?.o===o,eat=(o)=>{if(!is(o))throw Error(o);i++;};
  const args=(end)=>{const a=[];while(!is(end)){a.push(ex(0));if(!is(end))eat(',');}i++;return a;};
  function atom(){
    const t=T[i++];if(!t)throw Error('end');let e;
    if('s'in t)e={k:'str',v:t.s};else if('n'in t)e={k:'num',v:t.n};
    else if(t.w)e=is('(')?(i++,{k:'call',f:t.w,a:args(')')}):{k:'name',v:t.w};
    else if(t.o==='('){e=ex(0);eat(')');}else if(t.o==='[')e={k:'list',a:args(']')};else if(t.o==='-')e={k:'neg',e:atom()};else throw Error(t.o);
    for(;;){if(is('[')){i++;const x=ex(0);eat(']');e={k:'at',e,i:x};}else if(is('.')){i++;const w=T[i++]?.w;if(!w)throw Error('.');e={k:'dot',e,p:w};}else return e;}
  }
  function ex(min){let l=atom();for(;;){const o=T[i]?.o??T[i]?.w,p=P[o];if(!p||p<=min)return l;i++;l={k:'bin',o,l,r:ex(p),p};}}
  const e=ex(0);if(i<T.length)throw Error('left');return e;
}
// ---------- the tree, in English ----------
const SAY={'+':'plus','-':'minus','*':'times','/':'divided by','&':'joined to','%':'left over after dividing by',and:'and',or:'or','==':'is','!=':'is not','<':'is less than','<=':'is at most','>':'is greater than','>=':'is at least'};
// what a name is, in words and with App Builder's own icon. KIND is the app's: it knows its variables and columns
let KIND=()=>'',marks='both',short=0;
const WORD={table:'table',column:'column',variables:'variable',function:'function',screen:'screen'};
const icon=(k)=>`<span class="ki" aria-hidden="true">${ICON[k]||''}</span>`;
const pre=(k)=>WORD[k]&&(marks==='words'||marks==='both'&&!short)?`the ${WORD[k]} `:'';
const nm=(k,w)=>`<span class="nm">${marks==='words'?'':icon(k)}${B(k==='column'||k==='variables'?low(w):w)}</span>`,N=(k,w)=>pre(k)+nm(k,w);
const word=(w)=>KIND(w)?N(KIND(w),w):B(/^[A-Z]/.test(w)?w:low(w)),blank0=(n)=>n.k==='str'&&n.v==='';
const FN={
  today:()=>'today',time:()=>'the time now',asDate:(a)=>`${a} as a date`,asMoney:(a)=>`${/ (plus|minus|times|divided) /.test(a)?`(${a})`:a} as money`,
  daysBetween:(a,b)=>`the days from ${a} to ${b}`,minutesBetween:(a,b)=>`the minutes from ${a} to ${b}`,daysAgo:(a)=>`${a} days ago`,
  count:(a)=>`how many are in ${a}`,length:(a)=>`the length of ${a}`,floor:(a)=>`${a} rounded down`,round:(a,b)=>b?`${a} rounded to ${b} decimal places`:`${a} rounded`,
  indexOf:(a,b)=>`the place in ${a} of ${b}`,contains:(a,b)=>`${a} contains ${b}`,join:(a,b)=>`${a} joined with ${b}`,min:(a,b)=>`the smaller of ${a} and ${b}`,if:(a,b,c)=>`${b} if ${a}, otherwise ${c}`};
const col=(n)=>n?.k==='str'?N('column',n.v):en(n);
function words(s){short++;const out=[];let i=0;for(const m of s.matchAll(/\{([^{}]*)\}/g)){out.push(esc(s.slice(i,m.index)));let x;try{x=en(parse(m[1]));}catch{x=esc(m[0]);}out.push(`[${x}]`);i=m.index+m[0].length;}short--;return`“${out.join('')}${esc(s.slice(i))}”`;}
function en(n){
  switch(n.k){
    case'num':return esc(n.v);case'str':return n.v===''?'nothing':words(n.v);case'neg':return`minus ${en(n.e)}`;
    case'list':return n.a.length?list(n.a.map(en)):'an empty list';
    case'name':return n.v==='true'||n.v==='false'?n.v:word(n.v);
    case'at':return`row ${en(n.i)} of ${en(n.e)}`;
    case'dot':{
      if(n.e.k==='name'){const o=n.e.v;if(o==='row'||o==='item')return N('column',n.p);if(/^[A-Z]/.test(o))return['text','value'].includes(n.p)?`what’s in ${B(o)}`:n.p==='clickedItem'?`the tapped row in ${B(o)}`:`${B(o)}’s ${low(n.p)}`;}
      return`the ${B(low(n.p))} of ${en(n.e)}`;}
    case'call':{
      const f=n.f,a=n.a;
      if(f==='max'&&a.length===2&&a[0].k==='num')return`${en(a[1])}, or ${en(a[0])} if that’s less`;
      if(f==='count'&&a[0]?.f==='filter')return`the number of rows of ${en(a[0].a[0])} where ${col(a[0].a[1])} is ${en(a[0].a[2])}`;
      if(f==='sum'&&a.length===2)return`${col(a[1])} added up for every row of ${en(a[0])}`;
      if(f==='find'&&a.length===3)return`the row of ${en(a[0])} where ${col(a[1])} is ${en(a[2])}`;
      if(FN[f])return FN[f](...a.map(en));
      return`the answer from ${N('function',f)}${a.length?`, using ${list(a.map(en))}`:''}`;}
    case'bin':{
      if(n.p===3&&(n.o==='=='||n.o==='!=')&&blank0(n.r))return`${en(n.l)} is ${n.o==='!='?'not ':''}empty`;
      const side=(x)=>x.k==='bin'&&x.p<n.p||n.p>4&&x.k==='call'&&x.a.length>1?`(${en(x)})`:en(x);return`${side(n.l)} ${SAY[n.o]} ${side(n.r)}`;}
  }
  throw Error(n.k);
}
// ---------- does it read awkwardly? ----------
const kids=(n)=>!n||typeof n!=='object'?[]:Array.isArray(n)?n:Object.values(n);
const holes=(s)=>[...s.matchAll(/\{([^{}]*)\}/g)].map((m)=>{try{return parse(m[1]);}catch{return null;}});
const any=(n,t)=>!!n&&typeof n==='object'&&(t(n)||(n.k==='str'?holes(n.v).some((x)=>any(x,t)):kids(n).some((x)=>any(x,t))));
const deep=(n)=>!n||typeof n!=='object'?0:Math.max(0,...(n.k==='str'?holes(n.v):kids(n)).map(deep))+(n.k==='call'&&n.a.length||n.k==='at'?1:0);
const own=(n)=>any(n,(x)=>x.k==='call'&&/^[A-Z]/.test(x.f));
const awkward=(src)=>{let n;try{n=parse(src);}catch{return'';}
  if(deep(n)>=3)return'It’s a formula inside a formula inside a formula. Splitting it into steps would help the English too.';
  if(own(n))return'It says which function the answer comes from, not how the answer is worked out.';
  if(any(n,(x)=>x.k==='at'))return'It’s correct, but “row … of …” is still code in disguise.';return'';};
// ---------- a behaviour ----------
const splitQ=(s)=>s.match(/(?:"(?:[^"\\]|\\.)*"|[^;"])+/g)?.map((x)=>x.trim()).filter(Boolean)||[];
function readB(line){
  const[head,...set]=splitQ(line.replace(/^\s*-?\s*behaviour\s+/i,'')),d=BEH.find((b)=>b.name.toLowerCase()===head?.toLowerCase());if(!d)return null;
  const b={id:d.id};for(const s of d.settings)b[s.name]=s.default;
  for(const p of set){const m=p.match(/^(\w+)\s*:\s*(.*)$/),s=m&&d.settings.find((x)=>x.name.toLowerCase()===m[1].toLowerCase());if(!s)return null;let v=m[2].replace(/^"(.*)"$/,'$1');b[s.name]=s.type==='yesno'?/^(yes|true)$/i.test(v):s.type==='number'?+v:s.empty&&Array.isArray(s.empty)&&v.toLowerCase()===s.empty[0]?'':v;}
  return b;
}
function textB(b){const d=BEH.find((x)=>x.id===b.id);
  return[`behaviour ${d.name}`,...d.settings.filter((s)=>!(s.needs&&!b[s.needs])&&!(s.type==='words'&&!b[s.name])).map((s)=>{const v=b[s.name];return`${s.name}: ${['target','table','screen'].includes(s.type)?v||s.empty[0]:s.type==='yesno'?(v?'yes':'no'):JSON.stringify(v)}`;})].join('; ');}
// One pattern for each behaviour. who: the objects' names. button: is it on a button? put(setting, words): a blank, filled in
const PAT={
  draggable:(b,v,p)=>`${v('can be dragged','can be dragged')} ${p('dropOn',b.dropOn?`onto ${b.dropOn}`:'anywhere')}${b.dropOn?`. ${v('If it misses, it','If one misses, it')} ${p('missed',b.missed==='back'?'goes back to where it was':'stays where it’s dropped')}`:''}`,
  countsDown:(b,v,p)=>`${v('counts','count')} down from ${p('from',b.from)} seconds, starting ${p('autoStart',b.autoStart?'when the screen opens':'when an event says')}`,
  oneChosen:(b,v,p)=>`${v('lets','let')} people choose one of ${p('among',b.among||'its copies')}${b.firstChosen?', starting with the first':''}`,
  movesWithKeys:(b,v,p)=>`${v('moves','move')} ${p('directions',{all:'every way',across:'left and right',upDown:'up and down'}[b.directions])} with ${p('keys',{both:'the arrow keys or W A S D',arrows:'the arrow keys',wasd:'W A S D'}[b.keys])}, at ${p('speed',b.speed)} pixels a second`,
  staysInside:(b,v,p)=>`can’t go past the edges of ${p('within',b.within||'the screen')}`,
  snapsToGrid:(b,v,p)=>`${v('lands','land')} on a grid over ${p('within',b.within||'the screen')}, in squares ${p('width',b.width)} wide and ${p('height',b.height)} high`,
  flips:(b,v,p)=>`${v('turns','turn')} over ${p('onTap',b.onTap?'when tapped':'when an event says')}`,
  reorders:(b,v)=>`${v('lets','let')} people drag its rows into a different order`,
  mustBeFilledIn:(b)=>`must be filled in${b.message?`. If not, it says ${esc('“'+b.message+'”')}`:''}`,
  checksForm:(b,v,p)=>`${v('checks','check')} the boxes ${p('within',b.within?`in ${b.within}`:'on the whole screen')}, and ${v('says','say')} what to fix`,
  opensForm:(b,v,p,btn)=>`${v('opens','open')} ${btn?'an empty form':'the tapped row in the form'} on ${p('screen',b.screen?`the screen ${b.screen}`:'this screen')}`,
  savesForm:(b,v,p)=>`${v('saves','save')} the form to ${p('table',b.table?`the table ${b.table}`:'choose a table',!b.table)}, then ${p('then',b.then==='new'?'stays here, ready for a new one':b.then?`goes to the screen ${b.then}`:'stays here and keeps it open')}. It ${p('adds',b.adds?'can add new rows':'can only change rows already there')}`,
  removesRow:(b,v,p)=>`${v('removes','remove')} the row that’s open from ${p('table',b.table?`the table ${b.table}`:'choose a table',!b.table)}, then ${p('then',b.then?`goes to the screen ${b.then}`:'stays here')}`
};
const plain=(k,w)=>B(w);
const sayB=(b,who,btn,put=plain)=>`${who.length?list(who.map(B)):'It'} ${PAT[b.id](b,(one,many)=>who.length>1?many:one,put,btn)}`;
// The same, starting with the moment it happens
const WHEN={
  opensForm:(b,who,p,btn)=>btn?`when ${list(who.map(B),'or')} is pressed, an empty form opens on ${p('screen',b.screen||'this screen')}`:`when a row in ${list(who.map(B),'or')} is tapped, it opens in the form on ${p('screen',b.screen||'this screen')}`};
const whenB=(b,who,btn,put=plain)=>WHEN[b.id]?WHEN[b.id](b,who,put,btn):`when ${list(who.map(B),'or')} is pressed, it ${PAT[b.id](b,(one)=>one,put,btn)}`;
// ---------- a line of events ----------
const val=(s)=>en(parse(s));
const COND=[
  [/^Screen starts$/,()=>'when the screen opens'],[/^Always$/,()=>'then, every time'],[/^Else$/,()=>'otherwise'],[/^Else if (.+)$/,(a)=>`otherwise, if ${val(a)}`],
  [/^(\w+)\.item clicked$/,(a)=>`when a row in ${B(a)} is tapped`],[/^(\w+)\.SavesForm saved$/,(a)=>`when ${B(a)} has saved its form`],[/^(\w+)(?:\.text)? (clicked|changed)$/,(a,w)=>`when ${B(a)} ${w==='clicked'?'is pressed':'changes'}`],
  [/^Dialog "(.+)" confirmed$/,(a)=>`when the question ${esc('“'+a+'”')} is answered`],[/^(not )?(\w+) contains (.+)$/,(n,a,v)=>`if ${B(a)} ${n?'doesn’t have':'has'} ${val(v)}`],
  [/^Every (\d+) seconds$/,(a)=>`every ${a} seconds`],[/^For each row in (\w+)(?: where (.+))?$/,(a,w)=>`for each row in ${N('table',a)}${w?` where ${val(w)}`:''}`],[/^(.+)$/,(a)=>`if ${val(a)}`]];
const ACT=[
  [/^Go to (.+)$/,(a)=>`go to ${N('screen',a)}`],[/^Toast (.+)$/,(a)=>`pop up the message ${val(a)}`],[/^Return (.+)$/,(a)=>`the answer is ${val(a)}`],[/^(Show|Hide) (\w+)$/,(a,b)=>`${a.toLowerCase()} ${B(b)}`],
  [/^Filter (\w+) by "(\w+)" (==|!=) (.+)$/,(a,c,o,v)=>`${B(a)} keeps only the rows where ${N('column',c)} ${SAY[o]} ${val(v)}`],
  [/^Add row to (\w+): (.+)$/,(t,v)=>`add a row to ${N('table',t)}, with ${list(v.split(/,\s*(?=\w+ = )/).map((x)=>{const m=x.match(/^(\w+) = (.+)$/);return`${N('column',m[1])} from ${val(m[2])}`;}))}`],
  [/^Remove rows from (\w+) where (.+)$/,(t,w)=>`remove the rows of ${N('table',t)} where ${val(w)}`],[/^Clear (\w+)$/,(a)=>`empty ${B(a)}`],[/^Add (.+) to (\w+)$/,(v,a)=>`add ${val(v)} to ${B(a)}`],
  [/^Sort (\w+)(?: by (\w+))?(: order = "down")?$/,(a,c,d)=>`sort ${B(a)}${c?` by ${B(low(c))}`:''}${d?', biggest first':''}`],[/^Prompt "(.+)": message = (.+)$/,(a,m)=>`ask for something to be typed: ${val(m)}`],
  [/^Remove (.+)$/,(a)=>`remove ${val(a)}`],[/^([A-Z]\w*)\(\)$/,(a)=>`run ${N('function',a)}`],
  [/^([A-Z]\w*)\.text = (.+)$/,(a,v)=>`${B(a)} displays ${val(v)}`],[/^(.+?) (=|\+=|-=) (.+)$/,(a,o,v)=>`${val(a)} ${{'=':'becomes','+=':'goes up by','-=':'goes down by'}[o]} ${val(v)}`]];
const first=(tab,s)=>{for(const[re,f]of tab){const m=s.match(re);if(m)return f(...m.slice(1));}throw Error('no pattern');};
function sayLine(raw){
  const s=raw.trim();if(!s)return'';
  try{
    if(/^-?\s*behaviour /i.test(s)){const b=readB(s);return b?sayB(b,[],/on a button/.test(raw)):null;}
    if(s.startsWith('//'))return esc(s.slice(2).trim());
    if(/^#+ /.test(s))return first(COND,s.replace(/^#+ /,''));
    const c=s.replace(/^-\s*/,'').match(/^computed (\w+) = (.+)$/);if(c)return`${B(low(c[1]))} is ${val(c[2])}`;
    return first(ACT,s.replace(/^-\s*/,''));
  }catch{return null;}
}
const steps=(text)=>text.split('\n').filter((l)=>l.trim()).map((l)=>[Math.max(0,(l.match(/^#+/)?.[0].length??0)-2),l]);
// Lines under a heading, one level in: English steps for reading
function sayEvents(text,from=2){let d=0;if(/- Return/.test(text))text=text.replace(/^(#+) Always$/gm,'$1 Else');return steps(text).map(([,l])=>{const h=l.match(/^#+/)?.[0].length;if(h)d=h-from;return{d:h?d:d+1,say:sayLine(l)};});}
