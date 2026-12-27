import {bytesToDataUrl} from '../core/media.js';
const config={events:[
  {date:'300 BCE',heading:'Well built',detail:'A record describes the first public well.'},
  {date:'120 BCE',heading:'Market opened',detail:'Traders begin selling goods in the town square.'},
  {date:'80 CE',heading:'Bridge opened',detail:'A bridge connects the town to its neighbours.'},
  {date:'210 CE',heading:'Market repaired',detail:'A later record describes repairs to the market hall.'},
]};
export function timelinePage(html,content=config){
  if(!html.includes('__WP_TIMELINE_CONFIG__'))throw new Error('Missing timeline configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_TIMELINE_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
const select=index=>({type:'sendToEmbed',target:'Timeline',message:'set_index',value:String(index)});
export default {
  id:'chronological-explorer',title:'Chronological Explorer',tier:'advanced',blurb:'Explore a sequence of dated events. Receive the selected event and jump to any record from app events.',tags:['Embed','History','Component adapter'],
  pageUrl:'templates/timeline.html',prepare(project,html){project.pages[0].data=timelinePage(html);},
  make(){return {version:2,name:'Chronological Explorer',device:'wide',features:{level:4},variables:[],pages:[{name:'timeline',data:''}],screens:[{id:'main',name:'Explore',objects:[
    object('Title','text',24,12,1140,34,'Records from an imaginary town'),
    object('Timeline','embed',24,56,790,640,'',{page:'timeline',sends:'event_index, event_count',listens:'set_index'}),
    object('Selection','text',836,78,340,56,'Record 1 of 4'),
    object('FirstButton','button',836,154,300,48,'First record'),
    object('BridgeButton','button',836,214,300,48,'Find the bridge'),
    object('LastButton','button',836,274,300,48,'Last record'),
    object('Note','text',836,354,340,130,'These records are fictional. The events are in order, but their spacing is not a measure of elapsed time.'),
  ],events:[
    event('index',{type:'onEmbedSends',target:'Timeline',message:'event_index'},[{type:'setText',target:'Selection',value:'"Record {Timeline.event_index + 1} of {Timeline.event_count}"'}]),
    event('count',{type:'onEmbedSends',target:'Timeline',message:'event_count'},[{type:'setText',target:'Selection',value:'"Record {Timeline.event_index + 1} of {Timeline.event_count}"'}]),
    event('first',{type:'onClicked',target:'FirstButton'},[select(0)]),
    event('bridge',{type:'onClicked',target:'BridgeButton'},[select(2)]),
    event('last',{type:'onClicked',target:'LastButton'},[select(3)]),
  ]}]};}
};
