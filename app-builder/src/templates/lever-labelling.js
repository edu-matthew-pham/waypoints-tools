import { bytesToDataUrl } from '../core/media.js';
// Original example from waypoints-components 0.4.0; host owns the activity settings.
const config = {"title": "A lever", "question": "Label the effort, pivot and load on this lever.", "alt": "A straight horizontal bar supported by a triangle near the middle. A downward arrow is on the left and a block on the right.", "labels": [{"label": "Effort", "zone": "Left arrow", "x": 3, "y": 5, "width": 31, "height": 37}, {"label": "Pivot", "zone": "Triangle support", "x": 33, "y": 56, "width": 34, "height": 39}, {"label": "Load", "zone": "Right block", "x": 66, "y": 5, "width": 31, "height": 37}, {"label": "Wheel"}], "src": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgMzAwIj48cmVjdCB3aWR0aD0iNjAwIiBoZWlnaHQ9IjMwMCIgcng9IjgiIGZpbGw9IiNmNWY3ZmEiLz48cmVjdCB4PSIzNiIgeT0iMTQwIiB3aWR0aD0iNTI4IiBoZWlnaHQ9IjE4IiByeD0iMyIgZmlsbD0iIzMzNDE1NSIvPjxwYXRoIGQ9Ik0zMDAgMTU4IEwyNDUgMjYwIEgzNTUgWiIgZmlsbD0iI2I1YzNkMiIgc3Ryb2tlPSIjMzM0MTU1IiBzdHJva2Utd2lkdGg9IjQiLz48cmVjdCB4PSI0NDEiIHk9IjcyIiB3aWR0aD0iODYiIGhlaWdodD0iNjgiIHJ4PSI0IiBmaWxsPSIjZDRhNTc0IiBzdHJva2U9IiM3OTRmMmQiIHN0cm9rZS13aWR0aD0iNCIvPjxwYXRoIGQ9Ik0xMTAgMzggVjEyMCIgc3Ryb2tlPSIjMjU2M2ViIiBzdHJva2Utd2lkdGg9IjkiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik05MiAxMDMgTDExMCAxMjggTDEyOCAxMDMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzI1NjNlYiIgc3Ryb2tlLXdpZHRoPSI5IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48cGF0aCBkPSJNMjA1IDI2MCBIMzk1IiBzdHJva2U9IiM2NDc0OGIiIHN0cm9rZS13aWR0aD0iNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+Cg=="};
export function imageLabellingPage(html, content=config) {
  if (!html.includes('__WP_IMAGE_DROPZONE_CONFIG__')) throw new Error('Missing image labelling configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_IMAGE_DROPZONE_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
export default {
  id:'lever-labelling',title:'Lever Labelling (HAX)',tier:'advanced',blurb:'Label a lever diagram and use result and retry messages in events.',tags:['Embed','Engineering','Component adapter'],
  pageUrl:'templates/image-dropzone.html',prepare(project,html){project.pages[0].data=imageLabellingPage(html);},
  make(){return {version:2,name:'Lever Labelling',device:'wide',features:{level:4},variables:[],pages:[{name:'lever',data:''}],screens:[{id:'main',name:'Label',objects:[
    object('Title','text',24,12,1140,34,'Label the parts of a lever'),
    object('Lever','embed',24,56,790,640,'',{page:'lever',sends:'result, correct, attempts',listens:'retry'}),
    object('Feedback','text',836,78,340,65,'Select the labels and check your answers.'),
    object('Attempts','text',836,154,340,42,'Attempts: 0'),
    object('RetryButton','button',836,220,300,48,'Retry'),
    object('Note','text',836,292,340,100,'The widget reports only a result and attempt count.'),
  ],events:[
    event('result',{type:'onEmbedSends',target:'Lever',message:'result'},[{type:'setText',target:'Feedback',value:'Lever.result'}]),
    event('attempts',{type:'onEmbedSends',target:'Lever',message:'attempts'},[{type:'setText',target:'Attempts',value:'"Attempts: {Lever.attempts}"'}]),
    event('retry',{type:'onClicked',target:'RetryButton'},[{type:'sendToEmbed',target:'Lever',message:'retry',value:'true'},{type:'setText',target:'Feedback',value:'"Select the labels and check your answers."'}])
  ]}]};}
};
