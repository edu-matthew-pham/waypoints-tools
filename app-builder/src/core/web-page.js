import { messageFacts, hasWebPageConflict, readPageMessage, rateLimit } from '../../../shared/app-messages.js';
export { messageFacts, hasWebPageConflict, readPageMessage };
export const WEB_PAGE = 'WebPage';
export const WEB_ID = 'web-page';
export function pageId(project) {
  const ids = new Set(project.screens.flatMap(s => (s.objects || []).flatMap(o => (o.instances || []).map(i => i.id))));
  let id = WEB_ID; while (ids.has(id)) id += '-';
  return id;
}
export function withWebPage(project,screen) {
  const {messages:m} = messageFacts(project);
  if (!m || !screen || hasWebPageConflict(project)) return screen;
  const object = { name: WEB_PAGE, virtualPage:true, kind:'embed', instanceVars:[], instances:[{
    id:pageId(project), text:'', page:'', x:0,y:0,w:0,h:0,visible:true,vars:{}, sends:m.listens.join(', '), listens:m.sends.join(', ')
  }] };
  return {...screen,objects:[...(screen.objects || []),object]};
}
export function projectWithWebPage(project) {
  return messageFacts(project).messages ? {...project,screens:project.screens.map(s => withWebPage(project,s))} : project;
}
// The values listed for a param. A name such as "constructor" isn't one the object already has
export const choicesOf = (w,name) => { const list = w?.choices && Object.hasOwn(w.choices,name) ? w.choices[name] : null; return Array.isArray(list) ? list : []; };
export const cleanChoices = text => [...new Set(String(text ?? '').split(',').map(t=>t.trim()).filter(t=>t && t.length<=1000))].slice(0,30);
export function connectToPage(player,project) {
  const {messages:m} = messageFacts(project);
  if (!m || parent === window) return;
  let port = null, lastDrop = -Infinity;
  const incoming = rateLimit(), outgoing = rateLimit();
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.type !== 'app-player:connect' || e.data.version !== 1 || !e.ports[0]) return;
    port?.close(); port=e.ports[0];
    port.onmessage = ({data}) => {
      const ok=readPageMessage(data,m.listens,m.choices);
      if (ok && incoming()) player.fromPage(ok.name,ok.value);
    };
    port.postMessage({type:'ready',version:1});
  });
  player.toPage=(name,value)=>{
    const ok=readPageMessage({name,value},m.sends,m.choices);
    if (!ok || !port) return;
    if (outgoing()) port.postMessage(ok);
    else if (Date.now()-lastDrop>=1000) {lastDrop=Date.now();port.postMessage({type:"rate-limit"});}
  };
  addEventListener('pagehide',()=>port?.close(),{once:true});
  parent.postMessage('app-player:ready','*');
}
