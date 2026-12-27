// The exact changes messages would make in the real files, in the same form as build.mjs's own list.
const WHOLE_FILE = null; // take the place of the whole file
export const messageJoins = (mine) => ({
  // ---- App Builder ----
  'app-builder/src/core/runtime.js': [
    ['export class Runtime extends EventRuntime {', `import { projectWithWebPage } from ${mine('web-page.js')};\nexport class Runtime extends EventRuntime {`],
    ['super(project, { ...opts, catalog: CATALOG });', 'super(projectWithWebPage(project), { ...opts, catalog: CATALOG });'],
  ],
  'app-builder/src/core/project.js': [
    ['export function scopeFor(project, screen) {', `import { withWebPage } from ${mine('web-page.js')};\nexport function scopeFor(project, screen) {\n  screen = withWebPage(project, screen);`],
    ['export function exprScopeFor(project, screen, fn) {', 'export function exprScopeFor(project, screen, fn) {\n  screen = withWebPage(project, screen);'],
  ],
  'app-builder/src/player.js': [
    ['sendToEmbed: (id, name, value) => this.stage.sendToEmbed(id, name, value),', "sendToEmbed: (id, name, value) => (id === 'web-page' ? this.toPage?.(name, value) : this.stage.sendToEmbed(id, name, value)),"],
    ['this.stage.sync(rt.allInstances.map(', "this.stage.sync(rt.allInstances.filter((i) => i.id !== 'web-page').map("],
    ['  focus() { this.stage.el.focus(', "  fromPage(name, value) { this.rt?.embedMessage('web-page', name, value); }\n\n  focus() { this.stage.el.focus("],
  ],
  'app-builder/src/app-player.js': [
    ["import { checkProject } from './core/project.js';", `import { checkProject } from './core/project.js';\nimport { connectToPage } from ${mine('web-page.js')};`],
    ['  return { player, project, restart };', '  connectToPage(player, project);\n  return { player, project, restart };'],
  ],
  'app-builder/src/views/run.js': [
    ["import { Runner } from '../run-engine.js';", `import { Runner } from '../run-engine.js';\nimport { pageTester } from ${mine('web-page-part.js')};`],
    ['  const start = () => { runner.start(', "  const start = () => { pageTester(root.querySelector('.stage-col'), runner); runner.start("],
  ],
  'app-builder/src/views/design.js': [
    ["import { createEmbedCodeEditor }", `import { webPageSettings } from ${mine('web-page-part.js')};\nimport { createEmbedCodeEditor }`],
    ['pageH), fitSettings(),', 'pageH), fitSettings(), webPageSettings(),'],
  ],
  'app-builder/src/ui/event-sheet.js': [
    ["import { h } from './dom.js';", `import { h } from './dom.js';\nimport { blockLabel } from ${mine('web-page-part.js')};`],
    ['of entry.label.split(', 'of blockLabel(entry, item).split('],
  ],
  'app-builder/src/ui/sheet-dialogs.js': [
    ["import { h } from './dom.js';", `import { h } from './dom.js';\nimport { blockLabel, nameChips } from ${mine('web-page-part.js')};`],
    ['of entry.label.split(', 'of blockLabel(entry, draft).split('],
    ["          ...names.map((n) => h('button', { class: 'chip', type: 'button', 'data-ab': 'name:' + n, title: `Insert ${n}`, onclick: () => insert(n) }, n)));", "          ...nameChips(sc, [...(sheet._exprScope.params || []), ...sc.variables], (n, why) => h('button', { class: 'chip', type: 'button', 'data-ab': 'name:' + n, title: why || `Insert ${n}`, onclick: () => insert(n) }, n)));"],
    ['plain(x[1].label.replace(', 'plain(blockLabel(x[1], { type: x[0], target: o.name }).replace('],
    ["o.kind === 'group' ? `Group (${o.members.length})`", "o.name === 'WebPage' ? 'The page it’s in' : o.kind === 'group' ? `Group (${o.members.length})`"],
  ],
  // ---- Site Builder ----
  'site-builder/src/behaviour-dom.js': WHOLE_FILE,
  'site-builder/src/behaviour-runtime.js': [
    ['page, onChange) {', 'page, onChange, options) {'],
    ['runtime.click(id); }, onChange);', 'runtime.click(id); }, onChange, options);'],
  ],
  'site-builder/src/core/behaviour.js': [
    ["export const SITE_CATALOG = {\n  conditions: {", `import { actionParts, condOK, newActionOK, readNewAction, readTrigger } from ${mine('behaviour-part.js')};
export const SITE_CATALOG = {
  conditions: {
    pressedAny: { label: 'Any button with a class is pressed', text: 'Any .{target} button pressed', trigger: 'clicked', params: [{ name: 'target', type: 'class' }] },
    appSends: { label: 'An app sends something', text: '{target} sends {message}', trigger: 'clicked', object: 'target', params: [{ name: 'target', type: 'object' }, { name: 'message', type: 'message' }] },`],
    ['  actions: {\n    disclosure:', `  actions: {
    send: { label: 'Send to an app', text: 'Send {message} = {value} to {target}', params: [], run: (rt, ctx, item) => rt.applyAction(item) },
    classStyle: { label: 'Set class style', text: 'Set class style', params: [], run: (rt, ctx, item) => rt.applyAction(item) },
    match: { label: 'Match class', text: 'Match class', params: [], run: (rt, ctx, item) => rt.applyAction(item) },
    disclosure:`],
    ["const actionOK = a => a?.type === 'disclosure'", "const actionOK = a => newActionOK(a) ?? (a?.type === 'disclosure'"],
    ["token(a.stateClass) && (a.name === undefined || key(a.name));", "token(a.stateClass) && (a.name === undefined || key(a.name)));"],
    ["row.conds.length !== 1 || !only(c, ['type','target','name']) ||\n        c.type !== 'pressed' || !key(c.target) || (c.name !== undefined && !key(c.name)) ||", 'row.conds.length !== 1 || !condOK(c) ||'],
    ["return [row.conds[0].target, ...row.actions.flatMap(a => a.type", "return [...(row.conds[0].type === 'pressedAny' ? [] : [row.conds[0].target]), ...row.actions.flatMap(a => actionParts(a) ? actionParts(a) : a.type"],
    ['    next.conds[0].target = remap(next.conds[0].target);\n    for (const a of next.actions) {', `    if (next.conds[0].type !== 'pressedAny') next.conds[0].target = remap(next.conds[0].target);
    for (const a of next.actions) {
      if (a.type === 'send') { a.target = remap(a.target); continue; }
      if (a.type === 'match') { for (const [, t] of a.choices) if (t.kind === 'part') t.value = remap(t.value); continue; }`],
    ["    const button = byKey.get(row.conds[0].target), buttonId", "    const c = row.conds[0], start = c.type === 'pressed' ? null : readTrigger(project, page, c, eligible, fail);\n    const button = start ? null : byKey.get(c.target), buttonId"],
    ["    if (button?.node.type !== 'actionButton'", "    if (!start && (button?.node.type !== 'actionButton'"],
    ['!button.node.props.text.trim()) fail(', '!button.node.props.text.trim())) fail('],
    ["    const actions = row.actions.map(a => {\n", `    const reserved = name => RESERVED_CLASSES.has(name) || project.components?.some(x => x.className === name);
    const actions = row.actions.map(a => {
      if (['send', 'match', 'classStyle'].includes(a.type)) return readNewAction(project, page, a, c, targetsFor, reserved, fail);
      if (a.type === 'disclosure' && start) fail('Show or hide needs one Action button to start it.');\n`],
    ['    return { row, buttonId, actions, errors };', '    return { row, buttonId, start, actions, errors };'],
    ['    add(buttons,r.row.conds[0].target);', '    for (const k of r.start?.keys || [r.row.conds[0].target]) add(buttons, k);'],
    ["for (const group of map.values()) if (group.size > 1)", "for (const group of map.values()) if (group.size > 1 && !(map === writers && new Set([...group].map(r => JSON.stringify(r.actions.filter(a => a.type === 'match').map(a => [a.stateClass, a.choices])))).size === 1 && [...group].every(r => r.actions.every(a => ['match', 'send', 'classStyle'].includes(a.type)))))"],
  ],
  'site-builder/src/core/behaviour-script.js': [
    ['    buttonId: r.buttonId,\n', `    ...(!r.start ? { buttonId: r.buttonId } : r.start.app ? { app: r.start.app, message: r.start.message } : { buttonClass: r.start.buttonClass, count: r.start.count }),\n`],
    ["r.actions.map(a => a.type === 'disclosure'", `r.actions.map(a => a.type === 'send' ? { type: a.type, app: a.app, appName: a.appName, message: a.message, ...(a.value === undefined ? {} : { value: a.value }) }
      : a.type === 'classStyle' ? { type: a.type, className: a.target.value, property: a.property, variable: a.variable, check: a.check, ...(a.choices ? { choices: Object.fromEntries(a.choices) } : a.value === undefined ? {} : { value: a.value }) }
      : a.type === 'match' ? { type: a.type, stateClass: a.stateClass, choices: a.choices.map(x => ({ value: x.value, ...(x.target.kind === 'class' ? { className: x.target.value } : { htmlId: project.pages.flatMap(p => eligibleParts(p)).find(p => p.node.id === x.target.value)?.node.props.anchor }), count: x.keys.length })) }
      : a.type === 'disclosure'`],
    ["import { resolvePageEvents }", 'import { eligibleParts, resolvePageEvents }'],
    ['Each button runs its actions in order.', 'Each event runs its actions in order.'],
  ],
  'site-builder/src/core/behaviour-draft.js': [
    ["import { TYPES, titleOf } from './types.js';", `import { TYPES, titleOf } from './types.js';\nimport { STYLES, plainCss } from ${mine('behaviour-part.js')};`],
    ['  let button = node(draft.button);', "  const byButton = !draft.when || draft.when === 'button';\n  let button = byButton ? node(draft.button) : null;"],
    ["  if (draft.button === 'new') {", "  if (byButton && draft.button === 'new') {"],
    ["target = first.type === 'disclosure' ? node(first.target) :", "target = ['send', 'match', 'classStyle'].includes(first.type) ? page.children.find(n => n.id === first.target) : first.type === 'disclosure' ? node(first.target) :"],
    ["  if (!button || button.type !== 'actionButton') throw new Error('Pick an Action button.');\n  anchor(button);", "  if (byButton && button?.type !== 'actionButton') throw new Error('Pick an Action button.');\n  if (button) anchor(button);\n  if (draft.when === 'any' && !draft.any) throw new Error('Pick the class your buttons have.');"],
    ["  const actions = draft.actions.map(a => {\n", `  const actions = draft.actions.map(a => {
      if (a.type === 'send') { if (!a.target || !a.message) throw new Error('Pick the app and the param to send.'); return a; }
      if (a.type === 'classStyle') {
        if (!a.target.value) throw new Error('Type the class to change.');
        const choices = a.choices?.filter(([, css]) => css);
        for (const css of choices ? choices.map((c) => c[1]) : a.value === undefined ? [] : [a.value]) if (!plainCss(css) || !CSS.supports(STYLES[a.property], css)) throw new Error((css || 'An empty value') + ' isn’t right for ' + a.property + '.');
        return { ...a, ...(choices ? { choices } : {}) };
      }
      if (a.type === 'match') {
        if (!a.stateClass) throw new Error('Give the class to add to the one that matches.');
        const choices = a.choices.filter(([v, t]) => v && t.value);
        if (!choices.length) throw new Error('Pick the part to mark for at least one choice.');
        for (const [, t] of choices) if (t.kind === 'part') anchor(node(t.value));
        return { ...a, choices };
      }\n`],
    ['  const row = newPageEvent(button.id,actions,partName(button).slice(0,200));', "  const row = newPageEvent(button?.id || 'x',actions,partName(button).slice(0,200));\n  if (draft.when === 'any') row.conds = [{ type: 'pressedAny', target: draft.any }];\n  if (draft.when === 'app') row.conds = [{ type: 'appSends', target: draft.app, message: draft.message, name: draft.appName }];"],
    ['button:button.id,insertion', 'button:button?.id,insertion'],
  ],
  'site-builder/src/ui/behaviour.js': [
    ["import { shows } from '../core/levels.js';", `import { shows } from '../core/levels.js';\nimport { OPERATIONS, actionFull, actionSays, matchFields, sendFields, showAction, showTrigger, startAction, styleFields, triggerSays, valuesFor, whenOptions } from ${mine('behaviour-editor-part.js')};\nimport { classArea, clearOutlines, drawClasses, pointing } from ${mine('class-view.js')};\nimport { checkLook, drawLook, lookChanged, savedCss, withCss } from ${mine('look-table.js')};`],
    ["const actionWords = a => a.type === 'disclosure'", "const actionWords = a => actionSays(a, name) || (a.type === 'disclosure'"],
    ["cssHints=h('div',{class:'hint'})", "cssHints=h('div',{class:'hint'}), look=h('div',{class:'look'})"],
    ["    const related=a.stateClass?[", "    drawLook(look,draft,a.stateClass);\n    const related=a.stateClass?["],
    ["inputField('State class',a.stateClass,v=>a.stateClass=v),", "inputField('State class',a.stateClass,v=>a.stateClass=v),look,h('h4',{},'2. Set the class on its target'),"],
    ["finish(true); selected=prepared.row.id;", "checkLook(draft); const css=savedCss(draft); finish(true); selected=prepared.row.id;"],
    ["page().events=prepared.page.events;}", "page().events=prepared.page.events;if(lookChanged(draft))state.project.customCss=css;}"],
    ["const prepared=prepareEvent(state.project,origin,draft);\n      checkLook", "const prepared=prepareEvent(withCss(state.project,draft),origin,draft);\n      checkLook"],
    ["const prepared=prepareEvent(state.project,origin,draft);\n      note", "const prepared=prepareEvent(withCss(state.project,draft),origin,draft);\n      note"],
    ["chooseField('Action',a.type,", "chooseField('Action',a.type==='changeClass'?a.operation:a.type,"],
    ["...options.map(([v,t])=>h('option',{value:v},t)));\n    select", "...options.map(([v,t])=>Array.isArray(t)?h('optgroup',{label:v},...t.map(([v,t])=>h('option',{value:v},t))):h('option',{value:v},t)));\n    select"],
    ["chooseField('Operation',a.operation,[['add','Add'],['remove','Remove'],['toggle','Toggle']],v=>{a.operation=v;refreshNote();})", "null"],
    ["const changeType=type=>{draft.actions[active]=initialAction(type); draw();};", "const changeType=v=>{const now=draft.actions[active],keep=now.stateClass?{stateClass:now.stateClass}:{};if(!OPERATIONS.some(([o])=>o===v))draft.actions[active]=initialAction(v);else if(v==='match')draft.actions[active]={...initialAction(v),...keep};else draft.actions[active]={...(now.type==='changeClass'?now:{...initialAction('changeClass'),...keep}),operation:v};draw();};"],
    [",rowsArea,sheetStatus);", ",classArea(),rowsArea,sheetStatus);"],
    ["if(!area || state.view!=='behaviour')return;\n  const rows", "if(!area || state.view!=='behaviour'){clearOutlines();return;}\n  const rows"],
    ["  sheetStatus.textContent=result?", "  drawClasses(rowsArea);\n  sheetStatus.textContent=result?"],
    ["{class:'behaviour-action',", "{class:'behaviour-action',...pointing(a),"],
    // Today's own events say .name, so they change with the new ones
    ["' .'+a.stateClass+' on '+(a.target.kind==='class' ? '.'+a.target.value", "' class '+a.stateClass+' on '+(a.target.kind==='class' ? 'class '+a.target.value"],
    ["[c,'.'+c+' ('+ns.length+' parts)']", "[c,c+' ('+ns.length+' parts)']"],
    ["[a.target.value,'.'+a.target.value+' (no matches)']", "[a.target.value,a.target.value+' (no matches)']"],
    ["name(a.target.value)||a.name||'missing part');", "name(a.target.value)||a.name||'missing part'));"],
    ["button(rowName(row)+' pressed',", "button(showTrigger(row) || rowName(row)+' pressed',"],
    ["When an Action button is pressed, do something on this page.", "When an Action button is pressed, or an app sends something, do something on this page."],
    ["const initialAction = type => type==='disclosure'", "const initialAction = type => startAction(type) || (type==='disclosure'"],
    ["operation:'toggle',stateClass:''};", "operation:'toggle',stateClass:''});"],
    ["label:'',actions:structuredClone(row?.actions||[])};", "label:'',actions:structuredClone(row?.actions||[]), ...(row?.conds[0].type==='pressedAny' ? {when:'any',any:row.conds[0].target,button:'new'} : row?.conds[0].type==='appSends' ? {when:'app',app:row.conds[0].target,message:row.conds[0].message,button:'new'} : {when:'button'})};"],
    ["draft.actions.push(initialAction('disclosure'));\n  let active", "draft.actions.push(initialAction(draft.when==='button'?'disclosure':'match'));\n  let active"],
    ["r.id!==draft.id&&r.conds[0].target===n.id)", "r.id!==draft.id&&(r.conds[0].target===n.id||r.conds[0].type==='pressedAny'&&(n.props.classes||[]).includes(r.conds[0].target)))"],
    ["focusActionButton(prepared.button);", "if(prepared.button)focusActionButton(prepared.button);"],
    ["    form.replaceChildren(...[\n      buttons.length ?", `    const groupsHere=[...classGroups(page())];
    form.replaceChildren(...[
      chooseField('When',draft.when==='app'?'app '+draft.app+' '+draft.message:draft.when,whenOptions(),v=>{const [when,app,message]=v.split(' ');draft.when=when;draft.app=app;draft.message=message;if(when!=='button'&&draft.actions.length===1&&!draft.actions[0].target&&draft.actions[0].type==='disclosure')draft.actions[0]=initialAction('match');draw();}),
      draft.when==='any'?chooseField('Buttons with the class',draft.any||'',[['','Choose a class'],...groupsHere.filter(([,ns])=>ns.every(n=>n.type==='actionButton')).map(([c,ns])=>[c,c+' ('+ns.length+' buttons)'])],v=>{draft.any=v;draw();}):null,
      draft.when!=='button' ? null : buttons.length ?`],
    ["chooseField('When Action button',", "chooseField('Which Action button',"],
    ["      draft.button==='new'?inputField", "      draft.when==='button'&&draft.button==='new'?inputField"],
    ["[['disclosure','Show or hide a section'],['changeClass','Change a class']]", "[...(draft.when==='button'?[['disclosure','Show or hide a section']]:[]),['Classes',[...OPERATIONS,['classStyle','Set class style']]],...(whenOptions().sendable?[['send','Send to an app']]:[])]"],
    ["        a.type==='disclosure'?h('div',{},targetField()", "        a.type==='classStyle'?styleFields(a,draft,valuesFor(draft,groupsHere),chooseField,inputField,draw,look):a.type==='send'?sendFields(a,draft,chooseField,inputField,draw):a.type==='match'?matchFields(a,valuesFor(draft,groupsHere),groupsHere,targetChoices('changeClass'),chooseField,inputField,draw,look):a.type==='disclosure'?h('div',{},targetField()"],
    ["button(actionWords(a),()=>edit(j)", "button(showAction(a),()=>edit(j)"],
    ["': '+actionWords(a)}", "': '+(actionFull(a)||actionWords(a))}"],
    ["if(a?.type!=='changeClass')return;", "if(a?.type==='classStyle')drawLook(look,draft,a.target.value);\n    if(!['changeClass','match'].includes(a?.type))return;"],
    ["button('+ Action',()=>{draft.actions.push(initialAction('disclosure'))", "button('+ Action',()=>{draft.actions.push(initialAction(draft.when==='button'?'disclosure':'match'))"],
  ],
  'site-builder/src/ui/preview.js': [
    ["export const focusActionButton", "export const previewFrame = () => frame;\nexport const focusActionButton"],
    ['page(), result => { fit(); behaviourListener(result); });', 'page(), result => { fit(); behaviourListener(result); }, { host: window, windowOf: (el) => mountedApps.find((m) => m.el === el)?.player?.contentWindow });'],
    ['ph.dataset.appSlug = slug;', 'ph.dataset.appSlug = slug; if (el.id) ph.id = el.id;'],
    ['if (el) el.hidden = false;', 'if (el) { el.hidden = false; el.disabled = false; }'],
    ["'Press an Action button to try it.'", "'Press an Action button, or use an app, to try it.'"],
  ],
  'site-builder/src/ui/outline.js': [['node.id===r.conds[0].target)', "node.id===r.conds[0].target||r.actions.some(a=>a.type==='send'&&a.target===node.id))"]],
  'site-builder/src/core/generate.js': [
    ["import { blockedBehaviour } from './behaviour.js';", `import { blockedBehaviour } from './behaviour.js';\nimport { appHtmlId, keepsWords, usesApp } from ${mine('behaviour-part.js')};`],
    ['    const [tag, text, close] = TAGS[n.type](n, project);', "    let [tag, text, close] = TAGS[n.type](n, project);\n    if (keepsWords(page, n)) tag = tag.replace(' hidden>', ' disabled>');\n    if (n.type === 'app' && usesApp(page, n)) tag = tag.replace('<iframe', `<iframe id=\"${escapeAttr(appHtmlId(page, n))}\"`);"],
  ],
  'site-builder/src/core/tree.js': [
    ['...(a.spare > 0 ? { spare: a.spare } : {})', '...(a.spare > 0 ? { spare: a.spare } : {}), ...(a.messages ? { messages: structuredClone(a.messages) } : {})'],
  ],
  'site-builder/src/core/apps.js': [
    ['delete entry.fit; delete entry.spare;', 'delete entry.fit; delete entry.spare; delete entry.messages;'],
  ],
});
