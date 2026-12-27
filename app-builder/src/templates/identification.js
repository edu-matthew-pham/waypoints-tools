import {bytesToDataUrl} from '../core/media.js';
// The two activities share the host contract, not the component implementation.
const imageConfig={"title":"Switch symbols","question":"Find both open switches. Look for a gap between the contacts.","alt":"Four switch symbols arranged in a grid. A, top left, has a raised arm; B, top right, has a straight joined arm; C, bottom left, has a straight joined arm; D, bottom right, has a raised arm.","maxMisses":2,"regions":[{"label":"Switch A","correct":true,"x":4,"y":6,"width":44,"height":40},{"label":"Switch B","correct":false,"x":52,"y":6,"width":44,"height":40},{"label":"Switch C","correct":false,"x":4,"y":53,"width":44,"height":40},{"label":"Switch D","correct":true,"x":52,"y":53,"width":44,"height":40}],"src":"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgMzYwIiB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM2MCI+CiAgPHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSIzNjAiIGZpbGw9IiNmNmY4ZmEiLz4KICA8ZyBmaWxsPSIjZmZmIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiI+CiAgICA8cmVjdCB4PSIyMCIgeT0iMjAiIHdpZHRoPSIyNzAiIGhlaWdodD0iMTUwIiByeD0iMTAiLz48cmVjdCB4PSIzMTAiIHk9IjIwIiB3aWR0aD0iMjcwIiBoZWlnaHQ9IjE1MCIgcng9IjEwIi8+CiAgICA8cmVjdCB4PSIyMCIgeT0iMTkwIiB3aWR0aD0iMjcwIiBoZWlnaHQ9IjE1MCIgcng9IjEwIi8+PHJlY3QgeD0iMzEwIiB5PSIxOTAiIHdpZHRoPSIyNzAiIGhlaWdodD0iMTUwIiByeD0iMTAiLz4KICA8L2c+CiAgPGcgZm9udC1mYW1pbHk9InN5c3RlbS11aSxzYW5zLXNlcmlmIiBmaWxsPSIjMTcyMDMzIiBmb250LXNpemU9IjIzIiBmb250LXdlaWdodD0iNjAwIj4KICAgIDx0ZXh0IHg9IjQwIiB5PSI1NSI+QTwvdGV4dD48dGV4dCB4PSIzMzAiIHk9IjU1Ij5CPC90ZXh0Pjx0ZXh0IHg9IjQwIiB5PSIyMjUiPkM8L3RleHQ+PHRleHQgeD0iMzMwIiB5PSIyMjUiPkQ8L3RleHQ+CiAgPC9nPgogIDxnIGZpbGw9IndoaXRlIiBzdHJva2U9IiMyNjM2NGIiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj4KICAgIDxwYXRoIGQ9Ik02NSAxMTBIMTEwIE0yMDAgMTEwSDI0NSBNMTEwIDExMEwxODMgNzUiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSIxMTAiIGN5PSIxMTAiIHI9IjciLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMTAiIHI9IjciLz4KICAgIDxwYXRoIGQ9Ik0zNTUgMTEwSDQwMCBNNDAwIDExMEg0OTAgTTQ5MCAxMTBINTM1IiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iNDAwIiBjeT0iMTEwIiByPSI3Ii8+PGNpcmNsZSBjeD0iNDkwIiBjeT0iMTEwIiByPSI3Ii8+CiAgICA8cGF0aCBkPSJNNjUgMjgwSDExMCBNMTEwIDI4MEgyMDAgTTIwMCAyODBIMjQ1IiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iMTEwIiBjeT0iMjgwIiByPSI3Ii8+PGNpcmNsZSBjeD0iMjAwIiBjeT0iMjgwIiByPSI3Ii8+CiAgICA8cGF0aCBkPSJNMzU1IDI4MEg0MDAgTTQ5MCAyODBINTM1IE00MDAgMjgwTDQ3MyAyNDUiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSI0MDAiIGN5PSIyODAiIHI9IjciLz48Y2lyY2xlIGN4PSI0OTAiIGN5PSIyODAiIHI9IjciLz4KICA8L2c+Cjwvc3ZnPgo="};
const textConfig={"question":"Select every occurrence of a variable name in this Python code.","style":"code","parts":[{"text":"score","selectable":true,"correct":true},{"text":" = "},{"text":"0","selectable":true},{"text":"\n"},{"text":"score","selectable":true,"correct":true},{"text":" = "},{"text":"score","selectable":true,"correct":true},{"text":" + "},{"text":"1","selectable":true},{"text":"\n"},{"text":"print","selectable":true},{"text":"("},{"text":"score","selectable":true,"correct":true},{"text":")"}],"hint":"Look for the names that hold values, rather than the function name or literal numbers.","explain":"Correct. score is the variable, 0 and 1 are literal numbers, and print is a built-in function."};
const object=(name,kind,x,y,w,h,text='',extra={})=>({name,kind,instanceVars:[],instances:[{id:name,x,y,w,h,text,visible:true,vars:{},...extra}]});
const event=(id,cond,actions)=>({id,else:false,conds:[cond],actions,children:[]});
function activityTemplate({id,title,heading,blurb,tags,pageUrl,marker,config,instruction,note}){
  return {
    id,title,tier:'advanced',blurb,tags:['Embed',...tags,'Component adapter'],pageUrl,
    prepare(project,html){
      if(!html.includes(marker))throw new Error('Missing identification configuration');
      project.pages[0].data=bytesToDataUrl(new TextEncoder().encode(html.replace(marker,()=>JSON.stringify(config).replace(/</g,'\\u003c'))),'text/html;charset=utf-8');
    },
    make(){return {version:2,name:title,device:'wide',features:{level:4},variables:[],pages:[{name:'activity',data:''}],screens:[{id:'main',name:'Identify',objects:[
      object('Title','text',24,12,1140,34,heading),
      object('Activity','embed',24,56,790,640,'',{page:'activity',sends:'result, correct, attempts',listens:'retry'}),
      object('Feedback','text',836,78,340,65,instruction),
      object('Attempts','text',836,154,340,42,'Attempts: 0'),
      object('RetryButton','button',836,220,300,48,'Retry'),
      object('Note','text',836,292,340,130,note),
    ],events:[
      event('result',{type:'onEmbedSends',target:'Activity',message:'result'},[{type:'setText',target:'Feedback',value:'Activity.result'}]),
      event('attempts',{type:'onEmbedSends',target:'Activity',message:'attempts'},[{type:'setText',target:'Attempts',value:'"Attempts: {Activity.attempts}"'}]),
      event('retry',{type:'onClicked',target:'RetryButton'},[{type:'sendToEmbed',target:'Activity',message:'retry',value:'true'},{type:'setText',target:'Feedback',value:JSON.stringify(instruction)}]),
    ]}]};}
  };
}
export const imageHotspots=activityTemplate({
  id:'image-hotspots',title:'Image Hotspots (HAX)',heading:'Find the open switches',blurb:'Identify regions in an image and use result and retry messages in events.',tags:['Engineering'],
  pageUrl:'templates/identify-hotspots.html',marker:'__WP_IDENTIFY_HOTSPOTS_CONFIG__',config:imageConfig,
  instruction:'Find both open switches.',note:'The activity reports a result and attempt count, not the learner’s click locations.',
});
export const textIdentification=activityTemplate({
  id:'text-identification',title:'Text Identification',heading:'Find the variable names',blurb:'Build a selectable text or code activity, with exact checks and programmable feedback.',tags:['Coding','Maths'],
  pageUrl:'templates/text-identification.html',marker:'__WP_TEXT_IDENTIFICATION_CONFIG__',config:textConfig,
  instruction:'Select all variable names and check.',note:'Use the same component with words, code tokens or lines in a worked solution.',
});
