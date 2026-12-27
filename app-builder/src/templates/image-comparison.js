import {bytesToDataUrl} from '../core/media.js';
// Original fictional diagrams from waypoints-components 0.7.0.
const config={"title":"Kerrin catchment","description":"Compare the same made-up slope and lake before and after a storm. The diagrams show change, not actual amounts.","before":{"src":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIiB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCI+CiA8cmVjdCB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgZmlsbD0iI2U2ZjFmYSIvPgogPHBhdGggZD0iTTAgMTcwUTY1IDkwIDEyNSAxMjVMMzUwIDI0MCA2NDAgMjcwVjM2MEgwWiIgZmlsbD0iI2I4YTE3ZiIgc3Ryb2tlPSIjNzQ1ZjQzIiBzdHJva2Utd2lkdGg9IjMiLz4KIDxwYXRoIGQ9Ik0wIDE3MFE2NSA5MCAxMjUgMTI1TDM1MCAyNDAgNjQwIDI3MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjODM1ZTM4IiBzdHJva2Utd2lkdGg9IjkiLz4KIDxwYXRoIGQ9Ik0wIDIwN1E3MCAxNTAgMTI1IDE2NkwzNTAgMjU5IDY0MCAyOTMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2E0OGI2NCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtZGFzaGFycmF5PSI3IDciLz4KIDxwYXRoIGQ9Ik0xMjUgMTI2UTE5MCAxNjUgMzAwIDIyMkw0NjcgMjYxIiBmaWxsPSJub25lIiBzdHJva2U9IiM1OTllYzIiIHN0cm9rZS13aWR0aD0iMTAiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogPHBhdGggZD0iTTQzMiAyNjVRNTIwIDIzMiA2NDAgMjUzVjM2MEg0MzJaIiBmaWxsPSIjN2NjMWRmIiBzdHJva2U9IiMzNzdjYTAiIHN0cm9rZS13aWR0aD0iMyIvPgogPGcgZm9udC1mYW1pbHk9InN5c3RlbS11aSxzYW5zLXNlcmlmIiBmaWxsPSIjMWQzNTQ3IiBmb250LXNpemU9IjIxIiBmb250LXdlaWdodD0iNjAwIj48dGV4dCB4PSIyNCIgeT0iMzYiPkJlZm9yZSB0aGUgc3Rvcm08L3RleHQ+PHRleHQgeD0iMjQiIHk9Ijk1Ij5CYXJlIHNsb3BlPC90ZXh0Pjx0ZXh0IHg9IjQ3MCIgeT0iMjIyIj5MYWtlPC90ZXh0PjwvZz4KPC9zdmc+Cg==","alt":"The bare slope is smooth and the lake entrance has no sediment fan."},"after":{"src":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIiB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCI+CiA8cmVjdCB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgZmlsbD0iI2U2ZjFmYSIvPgogPHBhdGggZD0iTTAgMTcwUTY1IDkwIDEyNSAxMjVMMTk2IDE2MSAyMTEgMTk2IDIzMCAxNzkgMzUwIDI0MCA2NDAgMjcwVjM2MEgwWiIgZmlsbD0iI2I4YTE3ZiIgc3Ryb2tlPSIjNzQ1ZjQzIiBzdHJva2Utd2lkdGg9IjMiLz4KIDxwYXRoIGQ9Ik0wIDE3MFE2NSA5MCAxMjUgMTI1TDE5NiAxNjEgMjExIDE5NiAyMzAgMTc5IDM1MCAyNDAgNjQwIDI3MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjODM1ZTM4IiBzdHJva2Utd2lkdGg9IjkiLz4KIDxwYXRoIGQ9Ik0wIDIwN1E3MCAxNTAgMTI1IDE2NkwzNTAgMjU5IDY0MCAyOTMiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2E0OGI2NCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtZGFzaGFycmF5PSI3IDciLz4KIDxwYXRoIGQ9Ik0xMjUgMTI2UTE5MCAxNjUgMjExIDE5NlEyNjAgMjA4IDMwMCAyMjJMNDY3IDI2MSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNTk5ZWMyIiBzdHJva2Utd2lkdGg9IjEwIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KIDxwYXRoIGQ9Ik00MzIgMjY1UTUyMCAyMzIgNjQwIDI1M1YzNjBINDMyWiIgZmlsbD0iIzdjYzFkZiIgc3Ryb2tlPSIjMzc3Y2EwIiBzdHJva2Utd2lkdGg9IjMiLz4KIDxwYXRoIGQ9Ik00MzIgMjY1UTQ4MyAyNjUgNTE0IDMwM1E0NzMgMzI3IDQzMiAzMTBaIiBmaWxsPSIjYjY4ZjU2IiBzdHJva2U9IiM4NTVmMzEiIHN0cm9rZS13aWR0aD0iMiIvPgogPGcgZm9udC1mYW1pbHk9InN5c3RlbS11aSxzYW5zLXNlcmlmIiBmaWxsPSIjMWQzNTQ3IiBmb250LXNpemU9IjIxIiBmb250LXdlaWdodD0iNjAwIj48dGV4dCB4PSIyNCIgeT0iMzYiPkFmdGVyIHRoZSBzdG9ybTwvdGV4dD48dGV4dCB4PSIyNCIgeT0iOTUiPkJhcmUgc2xvcGU8L3RleHQ+PHRleHQgeD0iNDcwIiB5PSIyMjIiPkxha2U8L3RleHQ+PC9nPgo8L3N2Zz4K","alt":"A small gully cuts into the slope, and a brown sediment fan has formed at the lake entrance."},"position":50};
export function comparisonPage(html,content=config){
  if(!html.includes('__WP_COMPARE_CONFIG__'))throw new Error('Missing comparison configuration');
  return bytesToDataUrl(new TextEncoder().encode(html.replace('__WP_COMPARE_CONFIG__',()=>JSON.stringify(content).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
}
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
const set=value=>({type:'sendToEmbed',target:'Compare',message:'set_position',value:String(value)});
export default {
  id:'image-comparison',title:'Image Comparison (HAX)',tier:'advanced',blurb:'Compare before-and-after images, display a numeric position and control the slider with app events.',tags:['Embed','Geography','Component adapter'],
  pageUrl:'templates/compare-image.html',prepare(project,html){project.pages[0].data=comparisonPage(html);},
  make(){return {version:2,name:'Image Comparison',device:'wide',features:{level:4},variables:[],pages:[{name:'comparison',data:''}],screens:[{id:'main',name:'Compare',objects:[
    object('Title','text',24,12,1140,34,'Before and after a storm'),
    object('Compare','embed',24,56,790,640,'',{page:'comparison',sends:'position',listens:'set_position'}),
    object('Position','text',836,78,340,56,'After image: 50%'),
    object('BeforeButton','button',836,154,300,48,'Show before'),
    object('AfterButton','button',836,214,300,48,'Show after'),
    object('ResetButton','button',836,274,300,48,'Reset comparison'),
    object('Note','text',836,354,340,130,'Compare fictional diagrams of the same slope and lake. The percentage is the slider position, not the amount of erosion.'),
  ],events:[
    event('position',{type:'onEmbedSends',target:'Compare',message:'position'},[{type:'setText',target:'Position',value:'"After image: {Compare.position}%"'}]),
    event('before',{type:'onClicked',target:'BeforeButton'},[set(0)]),
    event('after',{type:'onClicked',target:'AfterButton'},[set(100)]),
    event('reset',{type:'onClicked',target:'ResetButton'},[set(50)]),
  ]}]};}
};
