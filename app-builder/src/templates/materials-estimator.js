import {bytesToDataUrl} from '../core/media.js';
const config={cols:4,rows:4,cells:{A1:'Item',B1:'Qty',C1:'Unit $',D1:'Cost $',A2:'Card',B2:'4',C2:'2.5',D2:'=B2*C2',A3:'Glue',B3:'3',C3:'2',D3:'=B3*C3',A4:'Total',D4:'=SUM(D2:D3)'},editable:['B2','B3','C2','C3','D2','D3'],inputs:{set_glue:'B3'},outputs:{total:'D4'}};
export function sheetPage(html,content=config){
  if(!html.includes('__WP_SHEET_CONFIG__'))throw new Error('Missing spreadsheet configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_SHEET_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
export default {
  id:'materials-estimator',title:'Materials Estimator',tier:'advanced',blurb:'Try different quantities and formulas in a small spreadsheet, then use the total in app events.',tags:['Embed','Data','Component adapter'],
  pageUrl:'templates/sheet-grid.html',prepare(project,html){project.pages[0].data=sheetPage(html);},
  make(){return {version:2,name:'Materials Estimator',device:'wide',features:{level:4},variables:[],pages:[{name:'sheet',data:''}],screens:[{id:'main',name:'Estimate',objects:[
    object('Title','text',24,12,1140,34,'Materials estimator'),
    object('Sheet','embed',24,56,790,570,'',{page:'sheet',sends:'total, total_valid, total_display, errors',listens:'set_glue, reset'}),
    object('TotalText','text',836,78,340,56,'Total: 16'),
    object('Errors','text',836,140,340,40,'Formula errors: 0'),
    object('SetGlueButton','button',836,198,300,48,'Set glue quantity to 6'),
    object('ResetButton','button',836,258,300,48,'Reset sheet'),
    object('Note','text',836,332,340,100,'Prices are fictional. Change values or formulas in the grid and see the app receive the calculated total.'),
  ],events:[
    event('total',{type:'onEmbedSends',target:'Sheet',message:'total_display'},[{type:'setText',target:'TotalText',value:'"Total: {Sheet.total_display}"'}]),
    event('errors',{type:'onEmbedSends',target:'Sheet',message:'errors'},[{type:'setText',target:'Errors',value:'"Formula errors: {Sheet.errors}"'}]),
    event('setglue',{type:'onClicked',target:'SetGlueButton'},[{type:'sendToEmbed',target:'Sheet',message:'set_glue',value:'6'}]),
    event('reset',{type:'onClicked',target:'ResetButton'},[{type:'sendToEmbed',target:'Sheet',message:'reset',value:'true'}]),
  ]}]};}
};
