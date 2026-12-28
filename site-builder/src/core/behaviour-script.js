// The exporter uses the original readable function, not the minified bundle.
// Node tests use the same function source; the build supplies it verbatim.
import { bindPageEvents } from '../behaviour-dom.js';
import { fillRows, isMatch } from './behaviour-messages.js';
import { resolvePageEvents } from './behaviour.js';
export const behaviourPath = page => 'js/' + page.file.replace(/\.html$/, '') + '.js';
export function behaviourDescription(project, page) {
  return [...resolvePageEvents(project, page).filter(r => !r.errors.length).map(r => ({
    id: r.row.id,
    ...(r.start ? r.start.app ? {app:r.start.app,message:r.start.message,choices:r.start.choices} : {buttonClass:r.start.buttonClass,count:r.start.count} : {buttonId:r.buttonId}),
    actions: r.actions.map(a => a.type==='siteValue' ? {type:a.type,name:a.name,op:a.op,value:a.value} : a.type==='resetSite' ? {type:a.type} : a.type==='classStyle' ? {type:a.type,className:a.target.value,property:a.property,variable:a.variable,...(a.choices?{choices:a.choices}:a.value===undefined?{}:{value:a.value})}
      : a.operation==='clear' ? {type:a.type,htmlId:a.htmlId,className:a.target.kind==='class'?a.target.value:'',count:a.keys.length,operation:a.operation,classes:a.classes}
      : a.type==='send' ? {type:'send',app:a.app,appName:a.appName,message:a.message,allowed:a.allowed,...(a.value===undefined?{}:{value:a.value})}
      : isMatch(a) ? {type:'match',stateClass:a.stateClass,choices:a.choices.map(c=>({value:c.value,htmlId:c.htmlId,className:c.target.kind==='class'?c.target.value:'',count:c.keys.length}))}
      : a.type === 'disclosure'
      ? { type: a.type, htmlId: a.htmlId, count: 1, startOpen: a.startOpen, label: a.name || a.htmlId }
      : { type: a.type, htmlId: a.htmlId, className: a.target.kind === 'class' ? a.target.value : '', count: a.keys.length, stateClass: a.stateClass, operation: a.operation, starting: a.starting }),
  })), ...fillRows(project, page).map((f, i) => ({ id: 'fill-' + (i + 1), app: f.app, message: f.message, choices: f.choices, actions: [{ type: 'fill', from: f.from, appName: f.name, count: f.count }] }))];
}
export function behaviourScript(project, page) {
  const rows = behaviourDescription(project, page);
  const source = typeof __PAGE_BEHAVIOUR_SOURCE__ === 'string' ? __PAGE_BEHAVIOUR_SOURCE__ : bindPageEvents.toString();
  return '// Page events. Each button runs its actions in order.\n' + source + '\n\n' +
    'const events = ' + JSON.stringify(rows, null, 2) + ';\n\nbindPageEvents(document, events);\n';
}
