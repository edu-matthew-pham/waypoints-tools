// Browser adapter for the DOM-free cascade reader. Inspect the actual frame, not
// the builder's viewport. Only the requested property is tested, on disclosure.
import { traceProperty } from '../core/css-cascade.js';
import { siteCss, linesToText } from '../core/generate.js';
import { page, state, cssPaused, onChange } from '../state.js';
import { h } from './dom.js';
import { previewElement, previewId } from './preview.js';
import { expandCss } from './css-editor.js';
import { openCode } from './panels.js';

const properties = {
  color: 'Text colour', 'border-top-color': 'Border colour (top)', 'background-color': 'Background colour',
  'border-top-width': 'Border width (top)', 'border-top-style': 'Border style (top)',
  'font-size': 'Font size', 'font-weight': 'Font weight', 'text-align': 'Text alignment',
  'padding-top': 'Padding (top)', 'margin-top': 'Margin (top)', display: 'Display', opacity: 'Opacity',
};
const probes = { display: 'inline-block', opacity: '0.317', 'text-align': 'right', 'font-weight': '813', 'border-top-style': 'dotted' };
function snapshot(el, property) {
  const doc = el.ownerDocument, win = doc.defaultView, chain = [];
  for (let n = el; n; n = n.parentElement) chain.push(n);
  const [site, local] = doc.head.querySelectorAll('style');
  const generated = linesToText(siteCss({ ...state.project, customCss: '' }));
  const sources = [{ scope:'generated', text: generated, sheet:site, offset:0 }];
  const authored = site.textContent.slice(generated.length + 1, -1);
  if (authored) sources.push({ scope:'site', text:authored, sheet:site, offset:generated.length+1 });
  if (local.textContent) sources.push({ scope:'page', text:local.textContent.slice(1,-1), sheet:local, offset:1, pageId:page().id });
  chain.forEach((part,depth) => {
    if (part.getAttribute('style') && previewId(part)) sources.push({ scope:'inline', depth, part,
      text:part.getAttribute('style'), nodeId:previewId(part), pageId:page().id, offset:0 });
  });
  const read = () => win.getComputedStyle(el).getPropertyValue(property).trim();
  const computed = read();
  const scratch = doc.createElement('span').style;
  const incomplete = !!doc.body.querySelector('style') || chain.some(n => {
    const style = win.getComputedStyle(n);
    return style.animationName !== 'none' || style.transitionDuration.split(',').some(t => parseFloat(t));
  });
  return traceProperty({
    property, computed, sources, incomplete,
    matches: selector => chain.findIndex(n => n.matches(selector)),
    active: query => win.matchMedia(query).matches,
    expands(name,value,key) {
      scratch.cssText = '';
      scratch.setProperty(name,value);
      return [...scratch].includes(key);
    },
    verify(c) {
      // A matching colour isn't proof. Change just this declaration in the frame,
      // retaining its selector, position and priority. Require the computed value
      // to change and return, synchronously before paint. Never edit the project.
      const { sheet, part, offset } = c.source;
      const before = sheet ? sheet.textContent : part.getAttribute('style');
      const write = text => sheet ? sheet.textContent = text : part.setAttribute('style',text);
      const probe = property.startsWith('--') ? 'sb-probe' : property.endsWith('color') ?
        'rgb(13, 37, 91)' : probes[property] || '31px';
      // Keep the other longhands of a shorthand in place.
      const changed = before.slice(0, offset+c.end) + ';' + property + ': ' + probe +
        (c.important ? ' !important' : '') + before.slice(offset+c.end);
      let result;
      try { write(changed); result = read(); } finally { write(before); }
      const expected = property === 'opacity' ? String(Number(probe)) : probe;
      return result === expected && result !== computed && read() === computed;
    }
  });
}

function jump(c) {
  if (c.scope === 'generated') {
    openCode('css');
    document.querySelector('#code [data-line="'+(c.line-1)+'"]')?.scrollIntoView({block:'center'});
  } else expandCss(c, c.source);
}
function rows(result) {
  const { winner, candidates } = result;
  return candidates.map(c => {
    const name = { generated:'Generated CSS', site:'Whole site', page:page().name, inline:'Just this part' }[c.scope];
    const wins = c === winner;
    return h('div', { class:'css-origin', 'data-winner':wins },
      h('button', { type:'button', onclick:()=>jump(c) }, name+' · line '+c.line),
      h('code', {}, (c.inline ? '' : c.selector+' · ') + c.name+': '+c.value+(c.important?' !important':'')),
      wins && h('strong', {}, c.depth ? 'Inherited from '+c.selector+'.' : 'Applies now'),
      c.name === 'border' && h('span', {}, 'Border sets the width, style and colour together.'),
      c.reason && h('span', {}, c.reason));
  });
}
export function whyCss(id) {
  const select = h('select', { 'aria-label':'CSS property' },
    ...Object.entries(properties).map(([value,title])=>h('option',{ value },title)));
  const result = h('div', { class:'css-result', 'aria-live':'polite' });
  const details = h('details', { class:'field css-why' }, h('summary',{},'Why purple?'),select,result);
  function draw() {
    if (!details.open || !details.isConnected) return;
    const el = previewElement(id);
    if (!el) { result.textContent = 'Waiting for Preview.'; return; }
    const trace = snapshot(el,select.value);
    const variable = /var\(\s*(--[\w-]+)/.exec(trace.winner?.value);
    const dependency = variable && snapshot(ancestor(el, trace.winner.depth), variable[1]);
    result.replaceChildren(...[
      cssPaused() && h('p',{class:'hint'},'Your CSS is paused.'),
      h('div',{class:'css-computed'},select.value.endsWith('color') && h('i',{style:'background:'+trace.computed}),trace.computed),
      !trace.winner && h('p',{},'We can’t tell which rule set this.',trace.candidates.length?' Possible sources are below.':''),
      ...rows(trace),
      dependency && h('h3',{},variable[1]+' = '+(dependency.computed || 'unset')),
      dependency && !dependency.winner && h('p',{},el.ownerDocument.documentElement.style.getPropertyValue(variable[1]) ? 'A Behaviour event set it.' :
        !dependency.computed && /var\([^,]+,/.test(trace.winner.value) ? 'Nothing has set it, so the start value after the comma is used.' : 'We can’t tell which rule set this variable.'),
      ...(dependency ? rows(dependency) : [])
    ].filter(Boolean));
  }
  details.addEventListener('toggle',draw);
  select.addEventListener('change',draw);
  details.refresh = draw;
  return details;
}
function ancestor(el,depth) {
  while (depth--) el = el.parentElement;
  return el;
}
const refresh = () => document.querySelector('.css-why[open]')?.refresh();
onChange(what => { if (what === 'project') requestAnimationFrame(refresh); });
addEventListener('resize',refresh);
