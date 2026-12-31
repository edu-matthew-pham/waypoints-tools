import {readFileSync as r,writeFileSync as w} from 'node:fs';
const A='/home/user/waypoints-tools/app-builder/';
const {readEventText}=await import(A+'src/core/event-text-read.js');const {buildStandaloneHtml}=await import(A+'src/standalone-export.js');
const p=readEventText(r('app.md','utf8'));for(const e of p.errors)console.log('ERR',e.line,e.text,e.message);for(const n of p.notes)console.log('note',n.line,n.message);
p.project.pages=[{name:'pdf',data:'data:text/html;charset=utf-8;base64,'+r('part.html').toString('base64')}];
w('project.json',JSON.stringify(p.project));w('mock.html',buildStandaloneHtml(p.project,r(A+'player-shell.html','utf8')));
