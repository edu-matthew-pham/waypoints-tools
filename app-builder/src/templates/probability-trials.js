import { bytesToDataUrl } from '../core/media.js';
const config={outcomes:['1','2','3','4','5','6'],target:['6']};
export function probabilityTrialsPage(html,content=config){
  if(!html.includes('__WP_PROBABILITY_CONFIG__'))throw new Error('Missing probability configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_PROBABILITY_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
export default {
  id:'probability-trials',title:'Probability Trials',tier:'advanced',blurb:'Compare theoretical probability with experimental frequency. Run trials and reset from app events.',tags:['Embed','Maths','Component adapter'],
  pageUrl:'templates/probability-trials.html',prepare(project,html){project.pages[0].data=probabilityTrialsPage(html);},
  make(){return {version:2,name:'Probability Trials',device:'wide',features:{level:4},variables:[],pages:[{name:'trials',data:''}],screens:[{id:'main',name:'Experiment',objects:[
    object('Title','text',24,12,1140,34,'Explore probability'),
    object('Experiment','embed',24,56,790,640,'',{page:'trials',sends:'trials, successes, probability, frequency',listens:'run, reset'}),
    object('TrialCount','text',836,78,340,40,'Trials: 0'),
    object('SuccessCount','text',836,132,340,40,'Event A occurred: 0'),
    object('RunMoreButton','button',836,198,300,48,'Run 100 more'),
    object('ResetButton','button',836,258,300,48,'Reset experiment'),
    object('Note','text',836,332,340,120,'Change which outcomes belong to event A. Compare the theoretical probability and relative frequency.'),
  ],events:[
    event('trials',{type:'onEmbedSends',target:'Experiment',message:'trials'},[{type:'setText',target:'TrialCount',value:'"Trials: {Experiment.trials}"'}]),
    event('successes',{type:'onEmbedSends',target:'Experiment',message:'successes'},[{type:'setText',target:'SuccessCount',value:'"Event A occurred: {Experiment.successes}"'}]),
    event('run',{type:'onClicked',target:'RunMoreButton'},[{type:'sendToEmbed',target:'Experiment',message:'run',value:'100'}]),
    event('reset',{type:'onClicked',target:'ResetButton'},[{type:'sendToEmbed',target:'Experiment',message:'reset',value:'true'}]),
  ]}]};}
};
