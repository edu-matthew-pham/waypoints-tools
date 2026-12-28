// A web page someone wrote in a Code box, as the document for a sealed frame (sandbox="allow-scripts", so it has no address,
// no storage and no way to the app). It can't use the internet: everything has to be in the page. Its line numbers stay its
// own. With checks, it also tries each one when the page has loaded, and tells the app what it found. No DOM in here.
import { guardPage, LOOP_CLOCK } from './loop-guard.js';

const SEAL = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:">`;
// a link inside the page scrolls to its place; any other would leave the page, so it does nothing
const LINKS = `addEventListener("click",(e)=>{const a=e.target.closest?.("a[href]");if(!a)return;const to=a.getAttribute("href");if(e.defaultPrevented)return;e.preventDefault();if(to[0]==="#")(to.length>1?document.getElementById(decodeURIComponent(to.slice(1))):document.documentElement)?.scrollIntoView()});`;
const script = (js) => `<script>${js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}</script>`;
// the page's own <!doctype> gives way to the one at the top, or the browser would draw it in its old-fashioned way
const body = (code) => guardPage(code).replace(/^(\s*)<!doctype[^>]*>/i, '$1');

export const pageDoc = (code) => `<!doctype html>${SEAL}${script(LINKS + LOOP_CLOCK)}${body(code)}`;

// What a check can use, beside anything in the page: text("h1"), count("li"), style("h1", "color"), click("#go"), printed
const TOOLS = `const find=(q)=>{const el=document.querySelector(q);if(!el)throw "Nothing on the page matches "+q;return el};
const tools=[(q)=>find(q).textContent.replace(/\\s+/g," ").trim(),(q)=>document.querySelectorAll(q).length,(q,name)=>getComputedStyle(find(q)).getPropertyValue(name),(q)=>{const was=slip;slip=null;find(q).click();const now=slip;slip=was;if(now)throw now.problem;return true}];`.replace(/\n/g, '');
const GIVEN = '(text,count,style,click,printed)';

// same: the runner's own check(list), as text (../code-runner.js). -> { html, before: lines above the page's first }
export function checkedPage({ id, code, checks, same, most }) {
  const first = `(()=>{const say=parent.postMessage.bind(parent),J=JSON.stringify,done=(o)=>say({done:${id},json:J(o)},"*");let left=${most},all="",quiet=false,slip=null,bad=null;
const show=(v)=>{if(typeof v==="string")return v;try{return J(v)??String(v)}catch{return String(v)}};
for(const k of ["log","info","warn","error","debug"])console[k]=(...a)=>{if(quiet||left<=0)return;const t=(a.map(show).join(" ")+"\\n").slice(0,left);left-=t.length;all+=t;say({out:t},"*")};
let top=0;const list=[];
addEventListener("error",(e)=>{if(e.target!==window)return;if(!top){bad??=e.message;return}const line=[e.lineno,...[...String(e.error&&e.error.stack).matchAll(/:(\\d+):\\d+/g)].map((m)=>+m[1])].find((n)=>n>top);slip??={problem:String(e.message).replace(/^(Uncaught )?(Error: )?/,""),line:line?line-top:null}});
${TOOLS}
const own={say:(o)=>say(o,"*"),${same.replace('check(list){', 'check(list){const say=own.say;')}};
Object.defineProperty(window,"__wp",{configurable:true,value:{c:(a,b,t)=>list.push([(p)=>a(...tools,p),()=>b(...tools),t]),go:(n)=>{delete window.__wp;top=n}}});
addEventListener("load",()=>setTimeout(()=>{if(bad)done({problem:"One of the checks can’t be read: "+bad.replace(/^Uncaught /,"")});else if(slip)done(slip);else own.check(list)}))})()`;
  const tries = checks.map((c) => script(`__wp.c(${GIVEN}=>(${c.try}\n),${GIVEN}=>(${c.expect.trim() || 'true'}\n),${JSON.stringify(c.expect)})`)).join('');
  const top = `<!doctype html>${SEAL}${script(LINKS + LOOP_CLOCK + ';' + first)}${tries}`, before = top.split('\n').length - 1;
  return `${top}${script(`__wp.go(${before})`)}${body(code)}`;
}
