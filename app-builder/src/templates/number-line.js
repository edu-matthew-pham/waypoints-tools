import { bytesToDataUrl } from '../core/media.js';
const config = { min: -6, max: 4, step: 1, value: 1, label: 'P', points: [{label:'A',value:-4},{label:'B',value:-1}] };
export function numberLinePage(html, content = config) {
  if (!html.includes('__WP_NUMBER_LINE_CONFIG__')) throw new Error('Missing number-line configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_NUMBER_LINE_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object = (name, kind, x, y, w, h, text='', extra={}) => ({ name, kind, instanceVars: [], instances: [{id:name,x,y,w,h,text,visible:true,vars:{},...extra}] });
const event = (id, cond, actions) => ({id,else:false,conds:[cond],actions,children:[]});
export default {
  id: 'number-line', title: 'Number Line Explorer', tier: 'advanced',
  blurb: 'Move a point between negative integers and use Embed messages to update the app.', tags: ['Embed','Maths','Component adapter'],
  pageUrl:'templates/number-line.html',
  prepare(project,html){project.pages[0].data=numberLinePage(html);},
  make(){return {version:2,name:'Number Line Explorer',device:'phone',features:{level:4},variables:[],pages:[{name:'numberline',data:''}],screens:[{id:'main',name:'Explore',objects:[
    object('Title','text',16,20,358,40,'Explore the number line'),
    object('Prompt','text',16,72,358,65,'Move P to a whole number between A (−4) and B (−1).'),
    object('Line','embed',12,150,366,240,'',{page:'numberline',sends:'value',listens:'set_value'}),
    object('Result','text',16,402,358,52,'P = 1'),
    object('ResetButton','button',16,470,358,48,'Reset P to 1'),
  ],events:[
    event('value',{type:'onEmbedSends',target:'Line',message:'value'},[{type:'setText',target:'Result',value:'"P = {Line.value}"'}]),
    event('reset',{type:'onClicked',target:'ResetButton'},[{type:'sendToEmbed',target:'Line',message:'set_value',value:'1'}]),
  ]}]};},
};
