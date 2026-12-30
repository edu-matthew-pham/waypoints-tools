// Made by tools/build.mjs from components/. Don't edit it here.
// id -> version -> { title, description, face (its settings, values and actions), html, or file for a big one }
// An exported app (player-shell.html) is kept small: it carries only the components it uses (standalone-export.js).
export const READY_MADE_FILES = typeof __AB_OWN_PARTS__ !== 'undefined' && __AB_OWN_PARTS__ ? globalThis.__AB_READY_MADE__ || {} : {
 "number-line": {
  "0.10.0": {
   "title": "Number line",
   "description": "Move a point along a line you set up.",
   "face": {
    "version": "0.10.0",
    "label": "Number line",
    "hint": "Move a point along a line you set up.",
    "file": "dist/number-line.html",
    "marker": "__WP_NUMBER_LINE_CONFIG__",
    "objectName": "Line",
    "size": {
     "width": 366,
     "height": 240
    },
    "settings": [
     {
      "name": "min",
      "label": "Smallest number",
      "type": "number",
      "default": -10,
      "min": -1000000,
      "max": 1000000
     },
     {
      "name": "max",
      "label": "Largest number",
      "type": "number",
      "default": 10,
      "min": -1000000,
      "max": 1000000,
      "moreThan": "min"
     },
     {
      "name": "step",
      "label": "Step",
      "type": "number",
      "default": 1,
      "above": 0,
      "max": 1000000
     },
     {
      "name": "value",
      "label": "Starts at",
      "type": "number",
      "default": 0,
      "min": -1000000,
      "max": 1000000
     },
     {
      "name": "label",
      "label": "Name of the moving point",
      "type": "text",
      "maxLength": 80,
      "default": "P"
     },
     {
      "name": "points",
      "label": "Fixed points",
      "type": "list",
      "itemLabel": "point",
      "min": 0,
      "max": 8,
      "default": [],
      "fields": [
       {
        "name": "label",
        "label": "Name",
        "type": "text",
        "maxLength": 80,
        "default": "A"
       },
       {
        "name": "value",
        "label": "At",
        "type": "number",
        "default": 0,
        "min": -1000000,
        "max": 1000000
       }
      ]
     }
    ],
    "sends": [
     {
      "name": "value",
      "type": "number",
      "atStart": true,
      "when": "The point moves",
      "help": "Where the moving point is."
     }
    ],
    "actions": [
     {
      "name": "set_value",
      "type": "number",
      "example": 1,
      "does": "Move the point",
      "help": "Goes to the nearest step on the line."
     }
    ],
    "example": {
     "min": -6,
     "max": 4,
     "step": 1,
     "value": 1,
     "label": "P",
     "points": [
      {
       "label": "A",
       "value": -4
      },
      {
       "label": "B",
       "value": -1
      }
     ]
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Number line</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"number-line-config\">__WP_NUMBER_LINE_CONFIG__</script><script>(()=>{function y(){if(customElements.get(\"wp-number-line\"))return;let t=(a,e)=>a==null||a===\"\"||!Number.isFinite(Number(a))?e:Number(a),o=a=>Number(a.toPrecision(12));class u extends HTMLElement{static observedAttributes=[\"min\",\"max\",\"step\",\"value\",\"label\"];#n=[];#e;#t;#i;#a;#o;constructor(){super();let e=this.attachShadow({mode:\"open\"});e.innerHTML=`<style>\r\n        :host{display:block;color:#172235;font:16px system-ui;min-width:0}\r\n        .panel{box-sizing:border-box;background:#fff;border:1px solid #cad2df;border-radius:8px;padding:12px 18px}\r\n        .axis{position:relative;height:84px;margin:10px 8px 0}\r\n        .line{position:absolute;top:37px;height:2px;background:#64748b;left:0;right:0}\r\n        .tick{position:absolute;top:32px;width:1px;height:12px;background:#64748b}\r\n        .tick span{position:absolute;top:15px;transform:translateX(-50%);font-size:12px;font-variant-numeric:tabular-nums}\r\n        .point{position:absolute;top:30px;transform:translateX(-50%);width:14px;height:14px;border-radius:50%;background:#475569;border:2px solid white;box-sizing:border-box}\r\n        .point span{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);font-size:11px;white-space:nowrap;color:#475569}\r\n        .moving{position:absolute;top:24px;transform:translateX(-50%);width:13px;height:13px;border:2px solid #fff;outline:1px solid #2563eb;background:#2563eb;box-sizing:border-box;rotate:45deg}\r\n        .control{display:grid;gap:6px}.control label{font-size:14px;font-weight:600}.control input{width:100%;margin:0;accent-color:#2563eb;min-height:30px}\r\n        output{font-size:14px;font-variant-numeric:tabular-nums}.fixed{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;margin:8px 0 0}.fixed span{overflow-wrap:anywhere}\r\n      </style><div class=\"panel\"><div class=\"axis\" aria-hidden=\"true\"></div><div class=\"control\"><label for=\"value\"></label><input id=\"value\" type=\"range\"><output for=\"value\"></output></div><div class=\"fixed\" aria-label=\"Fixed points\"></div></div>`,this.#t=e.querySelector(\".axis\"),this.#i=e.querySelector(\".fixed\"),this.#e=e.querySelector(\"input\"),this.#a=e.querySelector(\"output\"),this.#o=e.querySelector(\"label\"),this.#e.addEventListener(\"input\",()=>{let n=this.snap(Number(this.#e.value));this.value=n,this.dispatchEvent(new CustomEvent(\"value-change\",{detail:{value:n},bubbles:!0,composed:!0}))})}get min(){return t(this.getAttribute(\"min\"),-10)}set min(e){this.setAttribute(\"min\",String(e))}get max(){let e=t(this.getAttribute(\"max\"),10);return e>this.min?e:this.min+20}set max(e){this.setAttribute(\"max\",String(e))}get step(){let e=t(this.getAttribute(\"step\"),1);return e>0&&e<=this.max-this.min?e:Math.min(1,this.max-this.min)}set step(e){this.setAttribute(\"step\",String(e))}snap(e){let n=Math.floor((this.max-this.min)/this.step+1e-9);return o(this.min+Math.max(0,Math.min(n,Math.round((t(e,0)-this.min)/this.step)))*this.step)}get value(){return this.snap(t(this.getAttribute(\"value\"),0))}set value(e){this.setAttribute(\"value\",String(this.snap(e)))}get points(){return this.#n.map(e=>({...e}))}set points(e){this.#n=Array.isArray(e)?e.filter(n=>n&&typeof n.label==\"string\"&&typeof n.value==\"number\"&&Number.isFinite(n.value)).slice(0,8).map(n=>({label:n.label.slice(0,80),value:n.value})):[],this.render()}connectedCallback(){this.render()}attributeChangedCallback(){this.render()}render(){let e=this.min,n=this.max,s=this.step,c=this.value,r=this.getAttribute(\"label\")||\"Movable point\";this.#o.textContent=r,this.#e.min=e,this.#e.max=n,this.#e.step=s,this.#e.value=c,this.#a.textContent=`${r}: ${c}`;let b=i=>`${100*(i-e)/(n-e)}%`,p=(i,l,f)=>{let d=document.createElement(\"div\");if(d.className=i,l!=null&&(d.style.left=b(l)),f!=null){let w=document.createElement(\"span\");w.textContent=f,d.append(w)}return d};this.#t.replaceChildren(p(\"line\"));let m=Math.floor((n-e)/s+1e-9),A=Math.max(1,Math.ceil(m/4));for(let i=0;i<m;i+=A){let l=o(e+i*s);i&&(n-l)/(n-e)<.15||this.#t.append(p(\"tick\",l,l))}this.#t.append(p(\"tick\",n,n)),this.#i.replaceChildren();let v=this.#n.filter(i=>i.value>=e&&i.value<=n);for(let i of v){let l=i.label.length<=4&&v.every(d=>d===i||Math.abs(d.value-i.value)/(n-e)>.12);this.#t.append(p(\"point\",i.value,l?i.label:null));let f=document.createElement(\"span\");f.textContent=`${i.label}: ${i.value}`,this.#i.append(f)}this.#t.append(p(\"moving\",c))}}customElements.define(\"wp-number-line\",u)}function g(t){if(typeof t==\"number\")return Number.isFinite(t)?t:void 0;if(typeof t==\"boolean\")return t;if(typeof t==\"string\")return t.length<=1e3?t:void 0}function M(t,{properties:o={},actions:u={},events:a={}},e){let n=new AbortController;for(let[s,c]of Object.entries(a))t.addEventListener(s,r=>{for(let[b,p]of Object.entries(c(r.detail)||{})){let m=g(p);m!==void 0&&e(b,m)}},{signal:n.signal});return{receive(s,c){let r=g(c);r!==void 0&&(Object.hasOwn(o,s)&&o[s](t,r),Object.hasOwn(u,s)&&u[s](t,r))},disconnect(){n.abort()}}}function E(t,o){let u=M(t,o,(e,n)=>{parent!==window&&parent.postMessage({name:e,value:n},\"*\")}),a=e=>{e.source===parent&&parent!==window&&e.data&&typeof e.data==\"object\"&&u.receive(e.data.name,e.data.value)};return window.addEventListener(\"message\",a),()=>{u.disconnect(),window.removeEventListener(\"message\",a)}}y();var x=JSON.parse(document.getElementById(\"number-line-config\").textContent),h=document.createElement(\"wp-number-line\");for(let t of[\"min\",\"max\",\"step\",\"value\",\"label\"])x[t]!=null&&h.setAttribute(t,String(x[t]));h.points=x.points;E(h,{actions:{set_value(t,o){typeof o==\"number\"&&(t.value=o,t.dispatchEvent(new CustomEvent(\"value-reported\",{detail:{value:t.value}})))}},events:{\"value-change\":t=>({value:t.value}),\"value-reported\":t=>({value:t.value})}});document.querySelector(\"main\").append(h);h.dispatchEvent(new CustomEvent(\"value-reported\",{detail:{value:h.value}}));})();\r\n</script></body></html>"
  }
 },
 "probability-trials": {
  "0.10.0": {
   "title": "Probability trials",
   "description": "Run many trials and compare the results.",
   "face": {
    "version": "0.10.0",
    "label": "Probability trials",
    "hint": "Run many trials and compare the results.",
    "file": "dist/probability-trials.html",
    "marker": "__WP_PROBABILITY_CONFIG__",
    "objectName": "Trials",
    "size": {
     "width": 480,
     "height": 650
    },
    "settings": [
     {
      "name": "outcomes",
      "label": "Outcomes",
      "type": "list",
      "itemLabel": "outcome",
      "min": 2,
      "max": 12,
      "default": [
       {
        "label": "Heads",
        "counts": true
       },
       {
        "label": "Tails",
        "counts": false
       }
      ],
      "help": "All equally likely. Tick the ones that count as event A.",
      "fields": [
       {
        "name": "label",
        "label": "Outcome",
        "type": "text",
        "maxLength": 40,
        "unique": true,
        "default": "New"
       },
       {
        "name": "counts",
        "label": "In event A",
        "type": "yesno",
        "default": false
       }
      ]
     },
     {
      "name": "locked",
      "label": "Keep event A fixed",
      "type": "yesno",
      "default": false,
      "help": "People can run trials but not change which outcomes count."
     }
    ],
    "sends": [
     {
      "name": "trials",
      "type": "number",
      "atStart": true,
      "when": "Trials run or reset",
      "help": "How many trials so far."
     },
     {
      "name": "successes",
      "type": "number",
      "atStart": true,
      "when": "Trials run or reset",
      "help": "How many times event A happened."
     },
     {
      "name": "probability",
      "type": "number",
      "atStart": true,
      "when": "Trials run or reset",
      "help": "The theoretical probability of event A, from 0 to 1."
     },
     {
      "name": "frequency",
      "type": "number",
      "atStart": true,
      "when": "Trials run or reset, after the other three",
      "help": "The relative frequency so far, from 0 to 1. It is -1 before any trials."
     }
    ],
    "actions": [
     {
      "name": "run",
      "type": "number",
      "whole": true,
      "min": 1,
      "max": 1000,
      "example": 10,
      "does": "Run some trials",
      "help": "From 1 to 1,000 at a time."
     },
     {
      "name": "reset",
      "type": "true",
      "example": true,
      "does": "Start again",
      "help": "Send true."
     }
    ],
    "example": {
     "outcomes": [
      {
       "label": "1",
       "counts": false
      },
      {
       "label": "2",
       "counts": true
      },
      {
       "label": "3",
       "counts": false
      },
      {
       "label": "4",
       "counts": true
      },
      {
       "label": "5",
       "counts": false
      },
      {
       "label": "6",
       "counts": true
      }
     ],
     "locked": false
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Probability trials</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"probability-config\">__WP_PROBABILITY_CONFIG__</script><script>(()=>{function w(e){return function(){e|=0,e=e+1831565813|0;let s=Math.imul(e^e>>>15,1|e);return s=s+Math.imul(s^s>>>7,61|s)^s,((s^s>>>14)>>>0)/4294967296}}function g({outcomes:e=[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\"],target:s=[\"6\"],seed:r=null}={}){if(!Array.isArray(e)||e.length<2||e.length>12||e.some(n=>typeof n!=\"string\"||!n.trim()||n.length>40)||new Set(e).size!==e.length)throw new Error(\"Use 2\\u201312 distinct outcome labels.\");if(!Array.isArray(s)||s.some(n=>!e.includes(n)))throw new Error(\"Choose target outcomes from the sample space.\");if(r!==null&&!Number.isSafeInteger(r))throw new Error(\"Seed must be an integer.\");let t=e.slice(),i=new Set(s),o,c,a,l;function d(){o=Array(t.length).fill(0),c=r===null?Math.random:w(r),a=0,l=0}function p(){return{outcomes:t.slice(),target:t.filter(n=>i.has(n)),counts:o.slice(),trials:a,successes:l,probability:i.size/t.length,relativeFrequency:a?l/a:null}}return d(),{state:p,reset:d,setTarget(n){if(!Array.isArray(n)||n.some(h=>!t.includes(h)))throw new Error(\"Unknown outcome.\");let u=new Set(n);u.size===i.size&&[...u].every(h=>i.has(h))||(i=u,d())},run(n){if(!Number.isSafeInteger(n)||n<1||n>1e3||a+n>1e6)throw new Error(\"Run 1\\u20131000 trials at a time; reset after one million.\");for(let u=0;u<n;u++){let h=Math.floor(c()*t.length);o[h]++,i.has(t[h])&&l++}return a+=n,p()}}}function x(){if(customElements.get(\"wp-probability-trials\"))return;class e extends HTMLElement{#t=g();#e;#n;#i;#o;#s;#l=!1;constructor(){super(),this.#e=this.attachShadow({mode:\"open\"}),this.#e.innerHTML=`<style>\r\n      :host{display:block;min-width:0;color:#172235;font:15px system-ui}.panel{box-sizing:border-box;background:#fff;border:1px solid #cad2df;border-radius:10px;padding:16px;display:grid;gap:14px}fieldset{border:0;margin:0;padding:0}legend{font-weight:600;margin-bottom:8px} .choices,.buttons{display:flex;flex-wrap:wrap;gap:8px}.choices label{display:flex;gap:6px;align-items:center;padding:7px 12px;border:1px solid #cbd5e1;border-radius:7px;min-height:24px;cursor:pointer}.choices input{accent-color:#2563eb;width:17px;height:17px}button{font:inherit;padding:9px 13px;min-height:40px;border:1px solid #94a3b8;border-radius:7px;background:#f8fafc;color:#172235;cursor:pointer}button:hover{background:#e2e8f0}button:focus-visible,input:focus-visible{outline:3px solid #2563eb;outline-offset:2px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0}dl div{background:#f1f5f9;padding:10px;border-radius:6px}dt{font-size:13px;color:#475569}dd{margin:3px 0 0;font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}table{border-collapse:collapse;width:100%;font-size:13px;text-align:left}th,td{padding:5px;border-bottom:1px solid #e2e8f0}td:last-child,th:last-child{text-align:right;font-variant-numeric:tabular-nums}.meter{width:100%;height:10px;border-radius:3px;background:#e2e8f0;overflow:hidden}.bar{height:100%;background:#64748b}.selected .bar{background:#2563eb}.status{font-size:12px;color:#475569;margin:0}\r\n      </style><div class=\"panel\"><fieldset><legend>Choose outcomes for event A</legend><div class=\"choices\"></div></fieldset><dl></dl><div class=\"buttons\"><button data-run=\"1\">Run 1</button><button data-run=\"10\">Run 10</button><button data-run=\"100\">Run 100</button><button data-run=\"1000\">Run 1,000</button><button data-reset>Reset trials</button></div><p class=\"status\" role=\"status\">Trials start at zero.</p><table><thead><tr><th>Outcome</th><th>Observed frequency</th><th>Count</th></tr></thead><tbody></tbody></table></div>`,this.#n=this.#e.querySelector(\".choices\"),this.#i=this.#e.querySelector(\"dl\"),this.#o=this.#e.querySelector(\"tbody\"),this.#s=this.#e.querySelector(\".status\"),this.#e.querySelector(\".buttons\").addEventListener(\"click\",r=>{let t=r.target.closest(\"button\");t&&(t.hasAttribute(\"data-reset\")?this.reset():this.runTrials(Number(t.dataset.run)))}),this.#n.addEventListener(\"change\",()=>{this.#t.setTarget([...this.#n.querySelectorAll(\"input:checked\")].map(r=>r.value)),this.#r(\"Event changed. Trials reset.\"),this.#a()})}connectedCallback(){this.#c(),this.#r(\"Trials start at zero.\")}configure({outcomes:r,target:t,seed:i=null,locked:o=!1}){this.#t=g({outcomes:r,target:t,seed:i}),this.#l=!!o,this.#c(),this.#r(\"Trials start at zero.\")}get state(){return this.#t.state()}runTrials(r){try{this.#t.run(r)}catch(t){return this.#s.textContent=t.message,!1}return this.#r(\"Added \"+r+\" trials.\"),this.#a(),!0}reset(){this.#t.reset(),this.#r(\"Trials reset.\"),this.#a()}#a(){this.dispatchEvent(new CustomEvent(\"trial-change\",{bubbles:!0,composed:!0,detail:this.state}))}#c(){this.#n.replaceChildren();let r=this.state;for(let t of r.outcomes){let i=document.createElement(\"label\"),o=document.createElement(\"input\");o.type=\"checkbox\",o.value=t,o.checked=r.target.includes(t),o.disabled=this.#l,i.append(o,document.createTextNode(t)),this.#n.append(i)}}#r(r){let t=this.state;this.#s.textContent=r,this.#i.replaceChildren();let i=o=>`${(o*100).toFixed(1)}%`;for(let[o,c]of[[\"Theoretical P(A)\",`${t.target.length}/${t.outcomes.length} (${i(t.probability)})`],[\"Trials\",t.trials.toLocaleString(\"en\")],[\"Event A occurred\",t.successes.toLocaleString(\"en\")],[\"Relative frequency\",t.relativeFrequency===null?\"Not yet measured\":i(t.relativeFrequency)]]){let a=document.createElement(\"div\"),l=document.createElement(\"dt\"),d=document.createElement(\"dd\");l.textContent=o,d.textContent=c,a.append(l,d),this.#i.append(a)}this.#o.replaceChildren(),t.outcomes.forEach((o,c)=>{let a=document.createElement(\"tr\"),l=document.createElement(\"th\"),d=document.createElement(\"td\"),p=document.createElement(\"td\"),n=document.createElement(\"div\"),u=document.createElement(\"div\");l.scope=\"row\",l.textContent=o+(t.target.includes(o)?\" (A)\":\"\"),p.textContent=t.counts[c],n.className=\"meter\",n.setAttribute(\"aria-hidden\",\"true\"),u.className=\"bar\",u.style.width=(t.trials?t.counts[c]/t.trials*100:0)+\"%\",n.append(u),d.append(n),t.target.includes(o)&&(a.className=\"selected\"),a.append(l,d,p),this.#o.append(a)})}}customElements.define(\"wp-probability-trials\",e)}function b(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function v(e,{properties:s={},actions:r={},events:t={}},i){let o=new AbortController;for(let[c,a]of Object.entries(t))e.addEventListener(c,l=>{for(let[d,p]of Object.entries(a(l.detail)||{})){let n=b(p);n!==void 0&&i(d,n)}},{signal:o.signal});return{receive(c,a){let l=b(a);l!==void 0&&(Object.hasOwn(s,c)&&s[c](e,l),Object.hasOwn(r,c)&&r[c](e,l))},disconnect(){o.abort()}}}function y(e,s){let r=v(e,s,(i,o)=>{parent!==window&&parent.postMessage({name:i,value:o},\"*\")}),t=i=>{i.source===parent&&parent!==window&&i.data&&typeof i.data==\"object\"&&r.receive(i.data.name,i.data.value)};return window.addEventListener(\"message\",t),()=>{r.disconnect(),window.removeEventListener(\"message\",t)}}x();var m=JSON.parse(document.getElementById(\"probability-config\").textContent),f=document.createElement(\"wp-probability-trials\"),E=Array.isArray(m.outcomes)&&m.outcomes.every(e=>e&&typeof e==\"object\");f.configure(E?{...m,outcomes:m.outcomes.map(e=>e.label),target:m.outcomes.filter(e=>e.counts===!0).map(e=>e.label)}:m);y(f,{actions:{reset(e,s){s===!0&&e.reset()},run(e,s){typeof s==\"number\"&&e.runTrials(s)}},events:{\"trial-change\":e=>({trials:e.trials,successes:e.successes,probability:e.probability,frequency:e.relativeFrequency??-1})}});document.querySelector(\"main\").append(f);f.dispatchEvent(new CustomEvent(\"trial-change\",{detail:f.state}));})();\r\n</script></body></html>"
  }
 },
 "timeline": {
  "0.10.0": {
   "title": "Timeline",
   "description": "Step through events in date order.",
   "face": {
    "version": "0.10.0",
    "label": "Timeline",
    "hint": "Step through events in date order.",
    "file": "dist/timeline.html",
    "marker": "__WP_TIMELINE_CONFIG__",
    "objectName": "Timeline",
    "size": {
     "width": 480,
     "height": 440
    },
    "settings": [
     {
      "name": "events",
      "label": "Events",
      "type": "list",
      "itemLabel": "event",
      "min": 2,
      "max": 12,
      "default": [
       {
        "date": "First date",
        "heading": "First event",
        "detail": "What happened."
       },
       {
        "date": "Second date",
        "heading": "Second event",
        "detail": "What happened next."
       }
      ],
      "help": "Put them in date order. The dates are words, so 300 BCE works.",
      "fields": [
       {
        "name": "date",
        "label": "Date",
        "type": "text",
        "maxLength": 60,
        "default": "Date"
       },
       {
        "name": "heading",
        "label": "Heading",
        "type": "text",
        "maxLength": 120,
        "default": "New event"
       },
       {
        "name": "detail",
        "label": "Detail",
        "type": "text",
        "maxLength": 1200,
        "long": true,
        "default": "What happened."
       }
      ]
     }
    ],
    "sends": [
     {
      "name": "event_index",
      "type": "number",
      "atStart": true,
      "when": "An event is chosen",
      "help": "Which event is showing, counting from 0."
     },
     {
      "name": "event_count",
      "type": "number",
      "atStart": true,
      "when": "An event is chosen, just after event_index",
      "help": "How many events there are."
     }
    ],
    "actions": [
     {
      "name": "set_index",
      "type": "number",
      "whole": true,
      "example": 0,
      "does": "Show an event",
      "help": "Counts from 0. A number with no event is ignored."
     }
    ],
    "example": {
     "events": [
      {
       "date": "300 BCE",
       "heading": "Well built",
       "detail": "A record describes the first public well."
      },
      {
       "date": "120 BCE",
       "heading": "Market opened",
       "detail": "Traders begin selling goods in the town square."
      },
      {
       "date": "80 CE",
       "heading": "Bridge opened",
       "detail": "A bridge connects the town to its neighbours."
      }
     ]
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Timeline</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"timeline-config\">__WP_TIMELINE_CONFIG__</script><script>(()=>{function g(e={}){if(!Array.isArray(e.events)||e.events.length<2||e.events.length>12)throw new RangeError(\"Supply 2\\u201312 ordered events\");let o=(t,a)=>{if(typeof t!=\"string\"||!t.trim()||t.length>a)throw new TypeError(\"Invalid timeline text\");return t.trim()},i=e.events.map(t=>({date:o(t?.date,60),heading:o(t?.heading,120),detail:o(t?.detail,1200)})),r=0,n=t=>!Number.isInteger(t)||t<0||t>=i.length?!1:(r=t,!0);if(e.index!==void 0&&!n(e.index))throw new RangeError(\"Invalid initial index\");return{select:n,get state(){return{index:r,count:i.length,events:i.map(t=>({...t}))}}}}function p(){customElements.get(\"wp-timeline\")||customElements.define(\"wp-timeline\",class extends HTMLElement{#e;#t=[];constructor(){super(),this.attachShadow({mode:\"open\"}),this.shadowRoot.innerHTML=`<style>\r\n        :host{display:block;color:#182334;font:inherit;box-sizing:border-box;min-width:0}\r\n        *{box-sizing:border-box} .wrap{border:1px solid #c7d0da;border-radius:12px;padding:14px;background:#fff}\r\n        p{margin:.5em 0;line-height:1.5;overflow-wrap:anywhere}\r\n        .note{font-size:.875em;color:#4b5563;margin-top:0}\r\n        ol{list-style:none;padding:0;margin:12px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:6px}\r\n        button{font:inherit;cursor:pointer;color:inherit;background:#fff;border:1px solid #9baabd;border-radius:7px;min-height:44px;padding:8px;overflow-wrap:anywhere}\r\n        button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}\r\n        li button{width:100%;height:100%;text-align:left} li button span{display:block;font-size:.85em}\r\n        button[aria-current=step]{background:#eaf2ff;color:#153e79;border:2px solid #2563eb}\r\n        button:disabled{cursor:default;opacity:.5}\r\n        section{padding:12px;background:#f4f7fa;border-radius:8px;min-height:100px}\r\n        h3{margin:4px 0;font-size:1.15em;overflow-wrap:anywhere}\r\n        .controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:12px}\r\n        .controls span{font-size:.85em}\r\n      </style><div class=\"wrap\"><p class=\"note\">Events in chronological order, not to scale.</p><ol aria-label=\"Timeline events\"></ol><section aria-live=\"polite\" aria-atomic=\"true\"><p id=\"date\"></p><h3></h3><p id=\"detail\"></p></section><div class=\"controls\"><button type=\"button\" id=\"previous\">Previous</button><span id=\"position\"></span><button type=\"button\" id=\"next\">Next</button></div></div>`,this.shadowRoot.querySelector(\"#previous\").addEventListener(\"click\",()=>this.select(this.state.index-1)),this.shadowRoot.querySelector(\"#next\").addEventListener(\"click\",()=>this.select(this.state.index+1))}configure(e){this.#e=g(e);let o=this.shadowRoot.querySelector(\"ol\");this.#t=this.state.events.map((i,r)=>{let n=document.createElement(\"li\"),t=document.createElement(\"button\"),a=document.createElement(\"span\");return t.type=\"button\",a.textContent=i.date,t.append(a,document.createTextNode(i.heading)),t.addEventListener(\"click\",()=>this.select(r)),n.append(t),t}),o.replaceChildren(...this.#t.map(i=>i.parentElement)),this.#n()}get state(){return this.#e?.state}select(e){return this.#e?.select(e)?(this.#n(),this.dispatchEvent(new CustomEvent(\"timeline-change\",{detail:this.state,bubbles:!0,composed:!0})),!0):!1}#n(){let{index:e,count:o,events:i}=this.state,r=i[e],n=this.shadowRoot;this.#t.forEach((t,a)=>a===e?t.setAttribute(\"aria-current\",\"step\"):t.removeAttribute(\"aria-current\")),n.querySelector(\"#date\").textContent=r.date,n.querySelector(\"h3\").textContent=r.heading,n.querySelector(\"#detail\").textContent=r.detail,n.querySelector(\"#position\").textContent=`Event ${e+1} of ${o}`,n.querySelector(\"#previous\").disabled=e===0,n.querySelector(\"#next\").disabled=e===o-1}})}function c(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function x(e,{properties:o={},actions:i={},events:r={}},n){let t=new AbortController;for(let[a,l]of Object.entries(r))e.addEventListener(a,s=>{for(let[h,f]of Object.entries(l(s.detail)||{})){let u=c(f);u!==void 0&&n(h,u)}},{signal:t.signal});return{receive(a,l){let s=c(l);s!==void 0&&(Object.hasOwn(o,a)&&o[a](e,s),Object.hasOwn(i,a)&&i[a](e,s))},disconnect(){t.abort()}}}function m(e,o){let i=x(e,o,(n,t)=>{parent!==window&&parent.postMessage({name:n,value:t},\"*\")}),r=n=>{n.source===parent&&parent!==window&&n.data&&typeof n.data==\"object\"&&i.receive(n.data.name,n.data.value)};return window.addEventListener(\"message\",r),()=>{i.disconnect(),window.removeEventListener(\"message\",r)}}p();var d=document.createElement(\"wp-timeline\");d.configure(JSON.parse(document.getElementById(\"timeline-config\").textContent));m(d,{actions:{set_index(e,o){e.select(o)}},events:{\"timeline-change\":e=>({event_index:e.index,event_count:e.count})}});document.querySelector(\"main\").append(d);d.select(d.state.index);})();\r\n</script></body></html>"
  }
 },
 "linear-graph": {
  "0.11.0": {
   "title": "Slope explorer",
   "description": "Change the slope of a straight line, y = mx + c.",
   "face": {
    "version": "0.11.0",
    "label": "Slope explorer",
    "hint": "Change the slope of a straight line, y = mx + c.",
    "file": "dist/linear-graph.html",
    "marker": "__WP_LINEAR_GRAPH_CONFIG__",
    "objectName": "Slope",
    "size": {
     "width": 366,
     "height": 340
    },
    "settings": [
     {
      "name": "slope",
      "label": "Slope",
      "type": "number",
      "default": 1,
      "min": -5,
      "max": 5
     },
     {
      "name": "intercept",
      "label": "Crosses the y-axis at",
      "type": "number",
      "default": 1,
      "min": -1000,
      "max": 1000
     }
    ],
    "sends": [
     {
      "name": "slope",
      "type": "number",
      "atStart": true,
      "when": "The line changes",
      "help": "The slope, m."
     },
     {
      "name": "intercept",
      "type": "number",
      "atStart": true,
      "when": "The line changes, just after slope",
      "help": "Where the line crosses the y-axis, c."
     }
    ],
    "actions": [
     {
      "name": "set_slope",
      "type": "number",
      "example": 2,
      "does": "Change the slope",
      "help": "From -5 to 5.",
      "min": -5,
      "max": 5
     },
     {
      "name": "set_intercept",
      "type": "number",
      "example": -2,
      "does": "Move the line up or down",
      "help": "Where it crosses the y-axis."
     }
    ],
    "example": {
     "slope": 1,
     "intercept": -2
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Slope explorer</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{height:calc(100vh - 16px);min-height:200px}wp-linear-graph{height:100%}</style></head><body><main></main><script type=\"application/json\" id=\"linear-graph-config\">__WP_LINEAR_GRAPH_CONFIG__</script><script>(()=>{function y(t){if(customElements.get(\"wp-linear-graph\"))return;let o=(i,n)=>i==null||!Number.isFinite(Number(i))?n:Number(i),s=i=>Math.max(-5,Math.min(5,o(i,1)));class a extends HTMLElement{static observedAttributes=[\"slope\",\"intercept\"];get slope(){return s(this.getAttribute(\"slope\"))}set slope(n){this.setAttribute(\"slope\",String(s(n)))}get intercept(){return o(this.getAttribute(\"intercept\"),1)}set intercept(n){this.setAttribute(\"intercept\",String(o(n,1)))}evaluate(n){return this.slope*n+this.intercept}connectedCallback(){if(this.observer)return;Object.assign(this.style,{display:\"flex\",flexDirection:\"column\",boxSizing:\"border-box\",padding:\"6px\",gap:\"4px\",background:\"white\",color:\"#172235\",border:\"1px solid #cad2df\",borderRadius:\"8px\",overflow:\"hidden\",font:\"13px system-ui\"});let n=document.createElement(\"div\");n.style.cssText=\"position:relative;overflow:hidden;flex:1;min-height:0;width:100%;touch-action:auto\",n.setAttribute(\"role\",\"img\");let r=document.createElement(\"label\");r.style.cssText=\"display:flex;align-items:center;gap:8px;min-height:24px;flex-shrink:0\";let l=document.createElement(\"input\");l.type=\"range\",l.min=\"-5\",l.max=\"5\",l.step=\"any\",l.setAttribute(\"aria-label\",\"Slope\"),l.style.cssText=\"flex:1;min-width:0;accent-color:#2563eb\";let c=document.createElement(\"output\");c.style.cssText=\"white-space:nowrap;font-variant-numeric:tabular-nums\",r.append(\"Slope\",l,c),this.replaceChildren(n,r),this.plot=n,this.range=l,this.equation=c,l.addEventListener(\"input\",d=>{d.stopPropagation(),this.slope=Number(l.value),this.dispatchEvent(new CustomEvent(\"slope-change\",{detail:{slope:this.slope},bubbles:!0,composed:!0}))}),this.observer=new ResizeObserver(()=>{let d=n.clientWidth,e=n.clientHeight;!d||!e||(this.board?(d!==this.lastWidth||e!==this.lastHeight)&&this.board.resizeContainer(d,e,!0):(this.board=t.JSXGraph.initBoard(n,{boundingbox:[-5,5,5,-5],axis:!0,keepaspectratio:!0,showCopyright:!1,showNavigation:!1,pan:{enabled:!1},zoom:{enabled:!1},resize:{enabled:!1},keyboard:{enabled:!1}}),this.board.create(\"functiongraph\",[u=>this.evaluate(u)],{strokeColor:\"#2563eb\",strokeWidth:2.5,highlight:!1})),this.lastWidth=d,this.lastHeight=e)}),this.observer.observe(n),this.attributeChangedCallback()}attributeChangedCallback(){if(!this.range)return;this.range.value=this.slope;let n=this.intercept,r=\"y = \"+this.slope+\"x\"+(n<0?\" \\u2212 \":\" + \")+Math.abs(n);this.equation.textContent=r,this.plot.setAttribute(\"aria-label\",\"Line graph: \"+r),this.board?.update()}disconnectedCallback(){this.observer?.disconnect(),this.observer=null,this.board&&t.JSXGraph.freeBoard(this.board),this.board=null,this.range=null,this.plot=null,this.equation=null,this.replaceChildren()}}customElements.define(\"wp-linear-graph\",a)}var k=\"http://www.w3.org/2000/svg\",b=(t,o)=>{let s=document.createElementNS(k,t);for(let[a,i]of Object.entries(o))s.setAttribute(a,i);return s},x=class{constructor(o,{boundingbox:[s,a,i,n]}){Object.assign(this,{host:o,left:s,top:a,right:i,bottom:n,lines:[]}),this.svg=b(\"svg\",{width:\"100%\",height:\"100%\",\"aria-hidden\":\"true\",style:\"display:block\"}),o.append(this.svg),this.draw()}create(o,[s],{strokeColor:a=\"#2563eb\",strokeWidth:i=2}={}){if(o!==\"functiongraph\")throw new Error(\"Only function graphs can be drawn\");this.lines.push({fn:s,strokeColor:a,strokeWidth:i}),this.draw()}update(){this.draw()}resizeContainer(){this.draw()}draw(){let o=this.host.clientWidth,s=this.host.clientHeight;if(!o||!s)return;let a=Math.min(o/(this.right-this.left),s/(this.top-this.bottom)),i=e=>o/2+e*a,n=e=>s/2-e*a,r=o/2/a,l=s/2/a;this.svg.setAttribute(\"viewBox\",`0 0 ${o} ${s}`),this.svg.replaceChildren();let c=(e,u,g,f,h,m)=>this.svg.append(b(\"line\",{x1:e,y1:u,x2:g,y2:f,stroke:h,\"stroke-width\":m})),d=(e,u,g,f)=>{let h=b(\"text\",{x:u,y:g,\"text-anchor\":f,\"font-size\":12,fill:\"#475569\"});h.textContent=e,this.svg.append(h)};for(let e=-Math.floor(r);e<=r;e++)c(i(e),0,i(e),s,e?\"#e2e8f0\":\"#64748b\",e?1:1.5),e&&e%2===0&&d(String(e).replace(\"-\",\"\\u2212\"),i(e),n(0)+14,\"middle\");for(let e=-Math.floor(l);e<=l;e++)c(0,n(e),o,n(e),e?\"#e2e8f0\":\"#64748b\",e?1:1.5),e&&e%2===0&&d(String(e).replace(\"-\",\"\\u2212\"),i(0)-6,n(e)+4,\"end\");for(let{fn:e,strokeColor:u,strokeWidth:g}of this.lines){let f=[];for(let h=0;h<=60;h++){let m=-r+h/60*r*2;f.push(`${i(m).toFixed(1)},${n(e(m)).toFixed(1)}`)}this.svg.append(b(\"polyline\",{points:f.join(\" \"),fill:\"none\",stroke:u,\"stroke-width\":g}))}}},E={JSXGraph:{initBoard:(t,o)=>new x(t,o),freeBoard:t=>t.svg.remove()}};function w(t){if(typeof t==\"number\")return Number.isFinite(t)?t:void 0;if(typeof t==\"boolean\")return t;if(typeof t==\"string\")return t.length<=1e3?t:void 0}function M(t,{properties:o={},actions:s={},events:a={}},i){let n=new AbortController;for(let[r,l]of Object.entries(a))t.addEventListener(r,c=>{for(let[d,e]of Object.entries(l(c.detail)||{})){let u=w(e);u!==void 0&&i(d,u)}},{signal:n.signal});return{receive(r,l){let c=w(l);c!==void 0&&(Object.hasOwn(o,r)&&o[r](t,c),Object.hasOwn(s,r)&&s[r](t,c))},disconnect(){n.abort()}}}function C(t,o){let s=M(t,o,(i,n)=>{parent!==window&&parent.postMessage({name:i,value:n},\"*\")}),a=i=>{i.source===parent&&parent!==window&&i.data&&typeof i.data==\"object\"&&s.receive(i.data.name,i.data.value)};return window.addEventListener(\"message\",a),()=>{s.disconnect(),window.removeEventListener(\"message\",a)}}y(E);var S=JSON.parse(document.getElementById(\"linear-graph-config\").textContent),p=document.createElement(\"wp-linear-graph\");p.slope=S.slope;p.intercept=S.intercept;var v=()=>p.dispatchEvent(new CustomEvent(\"line-change\",{detail:{slope:p.slope,intercept:p.intercept}})),A=t=>(o,s)=>{typeof s==\"number\"&&Number.isFinite(s)&&(t(s),v())};C(p,{actions:{set_slope:A(t=>{p.slope=t}),set_intercept:A(t=>{p.intercept=Math.max(-1e3,Math.min(1e3,t))})},events:{\"line-change\":t=>t}});p.addEventListener(\"slope-change\",v);document.querySelector(\"main\").append(p);p.querySelector(\"input\").step=\"0.1\";v();})();\r\n</script></body></html>"
  }
 },
 "sheet-grid": {
  "0.11.0": {
   "title": "Spreadsheet",
   "description": "A small sheet with formulas people can change.",
   "face": {
    "version": "0.11.0",
    "label": "Spreadsheet",
    "hint": "A small sheet with formulas people can change.",
    "file": "dist/sheet-grid.html",
    "marker": "__WP_SHEET_CONFIG__",
    "objectName": "Sheet",
    "size": {
     "width": 480,
     "height": 400
    },
    "settings": [
     {
      "name": "lines",
      "label": "Rows",
      "type": "list",
      "itemLabel": "row",
      "min": 1,
      "max": 30,
      "default": [
       {
        "cells": "Item | Number | Cost each | Total"
       },
       {
        "cells": "Paint | 3 | 24 | =B2*C2"
       },
       {
        "cells": "Brushes | 4 | 6.5 | =B3*C3"
       },
       {
        "cells": "Total | | | =SUM(D2:D3)"
       }
      ],
      "help": "Put | between cells, or paste cells from a spreadsheet. A formula starts with =.",
      "fields": [
       {
        "name": "cells",
        "label": "Cells",
        "type": "text",
        "maxLength": 1500,
        "default": "New | 1"
       }
      ]
     },
     {
      "name": "change",
      "label": "Cells people can change",
      "type": "text",
      "maxLength": 200,
      "default": "B2:C3",
      "optional": true,
      "help": "Such as B2, or B2:C3. Leave it empty to lock them all."
     },
     {
      "name": "answer",
      "label": "Answer cell",
      "type": "text",
      "maxLength": 3,
      "default": "D4",
      "help": "The cell your app gets as answer."
     }
    ],
    "sends": [
     {
      "name": "answer",
      "type": "number",
      "atStart": true,
      "when": "A cell changes",
      "help": "The answer cell as a number. It is 0 if that cell has words, an error or nothing."
     },
     {
      "name": "answer_text",
      "type": "string",
      "atStart": true,
      "when": "A cell changes, just after answer",
      "help": "The answer cell as it looks on the sheet."
     },
     {
      "name": "errors",
      "type": "number",
      "atStart": true,
      "when": "A cell changes, after the other two",
      "help": "How many cells have a formula that does not work."
     }
    ],
    "actions": [
     {
      "name": "set_cell",
      "type": "string",
      "example": "B2 = 6",
      "does": "Change a cell",
      "help": "Only cells people can change. Write the cell, = and what to put in it."
     },
     {
      "name": "reset",
      "type": "true",
      "example": true,
      "does": "Put the sheet back as it was",
      "help": "Send true."
     }
    ],
    "example": {
     "lines": [
      {
       "cells": "Item | Number | Cost each | Total"
      },
      {
       "cells": "Paint | 3 | 24 | =B2*C2"
      },
      {
       "cells": "Brushes | 4 | 6.5 | =B3*C3"
      },
      {
       "cells": "Total | | | =SUM(D2:D3)"
      }
     ],
     "change": "B2:C3",
     "answer": "D4"
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Spreadsheet grid</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"sheet-config\">__WP_SHEET_CONFIG__</script><script>(()=>{var k=Object.freeze({\"#DIV/0!\":\"A formula divides by zero (or by an empty cell).\",\"#NAME?\":\"A word in a formula is not recognised. Check the spelling of the function or cell name.\",\"#REF!\":\"A formula refers to a cell that is not on this sheet.\",\"#VALUE!\":\"A formula uses a value it cannot calculate, such as text in a sum or a number too large.\",\"#CIRC!\":\"A formula refers to itself, directly or through other cells.\",\"#ERROR!\":\"A formula is not written correctly. Check the brackets and commas.\"});function O(e){return String.fromCharCode(65+e)}function g(e){var r=new Error(e);return r.code=e,r}function j(e){for(var r=[],o=String(e),i=0,a;i<o.length;){var u=o.slice(i);if(a=/^\\s+/.exec(u)){i+=a[0].length;continue}if(a=/^(\\d+(?:\\.\\d*)?|\\.\\d+)(%?)/.exec(u)){r.push({t:\"num\",v:Number(a[1])/(a[2]?100:1)}),i+=a[0].length;continue}if(a=/^\"([^\"]*)\"/.exec(u)){r.push({t:\"str\",v:a[1]}),i+=a[0].length;continue}if(a=/^(TRUE|FALSE)\\b(?!\\()/i.exec(u)){r.push({t:\"bool\",v:/^t/i.test(a[1])}),i+=a[0].length;continue}if(a=/^([A-Za-z][A-Za-z0-9.]*)\\s*(?=\\()/.exec(u)){r.push({t:\"fn\",v:a[1].toUpperCase()}),i+=a[0].length;continue}if(a=/^\\$?([A-Za-z])\\$?(\\d+)(?::\\$?([A-Za-z])\\$?(\\d+))?(?![A-Za-z0-9_])/.exec(u)){var d=a[1].toUpperCase().charCodeAt(0)-65,s=Number(a[2]);a[3]?r.push({t:\"range\",c1:d,r1:s,c2:a[3].toUpperCase().charCodeAt(0)-65,r2:Number(a[4])}):r.push({t:\"ref\",c:d,r:s}),i+=a[0].length;continue}if(a=/^(<>|<=|>=|[-+*\\/^&=<>(),])/.exec(u)){r.push({t:\"op\",v:a[1]}),i+=a[0].length;continue}throw/^[A-Za-z_]/.test(u)?g(\"#NAME?\"):g(\"#ERROR!\")}return r}function z(e){var r=j(e),o=0,i=function(t){var c=r[o];return c&&c.t===\"op\"&&c.v===t},a=function(t){if(!i(t))throw g(\"#ERROR!\");o++};function u(){for(var t=d();r[o]&&r[o].t===\"op\"&&/^(=|<>|<=|>=|<|>)$/.test(r[o].v);){var c=r[o++].v;t={n:\"bin\",op:c,l:t,r:d()}}return t}function d(){for(var t=s();i(\"&\");)o++,t={n:\"bin\",op:\"&\",l:t,r:s()};return t}function s(){for(var t=l();i(\"+\")||i(\"-\");){var c=r[o++].v;t={n:\"bin\",op:c,l:t,r:l()}}return t}function l(){for(var t=f();i(\"*\")||i(\"/\");){var c=r[o++].v;t={n:\"bin\",op:c,l:t,r:f()}}return t}function f(){for(var t=p();i(\"^\");)o++,t={n:\"bin\",op:\"^\",l:t,r:p()};return t}function p(){return i(\"-\")?(o++,{n:\"neg\",e:p()}):i(\"+\")?(o++,p()):m()}function m(){var t=r[o++];if(!t)throw g(\"#ERROR!\");if(t.t===\"num\"||t.t===\"str\"||t.t===\"bool\")return{n:\"lit\",v:t.v};if(t.t===\"ref\")return{n:\"ref\",c:t.c,r:t.r};if(t.t===\"range\")return{n:\"range\",c1:t.c1,r1:t.r1,c2:t.c2,r2:t.r2};if(t.t===\"fn\"){a(\"(\");var c=[];if(!i(\")\"))for(c.push(u());i(\",\");)o++,c.push(u());return a(\")\"),{n:\"fn\",name:t.v,args:c}}if(t.t===\"op\"&&t.v===\"(\"){var h=u();return a(\")\"),h}throw g(\"#ERROR!\")}var n=u();if(o<r.length)throw g(\"#ERROR!\");return n}var C=/^\\s*-?(\\d+(\\.\\d*)?|\\.\\d+)\\s*$/;function v(e){if(e==null)return 0;if(typeof e==\"number\")return e;if(typeof e==\"boolean\")return e?1:0;if(C.test(e))return Number(e);throw g(\"#VALUE!\")}function E(e){return e==null?\"\":typeof e==\"boolean\"?e?\"TRUE\":\"FALSE\":String(typeof e==\"number\"&&Math.abs(e)<1e15?Math.round(e*1e10)/1e10:e)}function M(e,r){e===null&&(e=typeof r==\"string\"?\"\":0),r===null&&(r=typeof e==\"string\"?\"\":0);var o=typeof e,i=typeof r;return o===\"boolean\"&&(e=e?1:0,o=\"number\"),i===\"boolean\"&&(r=r?1:0,i=\"number\"),o===\"number\"&&i===\"number\"?e<r?-1:e>r?1:0:o!==i?o===\"number\"?-1:1:(e=e.toLowerCase(),r=r.toLowerCase(),e<r?-1:e>r?1:0)}function q(e){if(typeof e==\"boolean\")return e;if(e===null)return!1;if(typeof e==\"number\")return e!==0;throw g(\"#VALUE!\")}function V(e,r){var o={},i={},a={};function u(n){return n===void 0||n===\"\"?null:C.test(n)?Number(n):n}function d(n,t){if(n<0||n>=r.c||t<1||t>r.r)throw g(\"#REF!\");var c=O(n)+t;if(o[c]){if(o[c].err)throw g(o[c].err);return o[c].v}if(i[c])throw g(\"#CIRC!\");i[c]=!0;try{var h=e[c],b;if(typeof h==\"string\"&&h.charAt(0)===\"=\"?(a[c]||(a[c]=z(h.slice(1))),b=m(a[c])):b=u(h),typeof b==\"number\"&&!Number.isFinite(b)||typeof b==\"string\"&&b.length>1024)throw g(\"#VALUE!\");return o[c]={v:b},b}catch(x){throw x.code&&(o[c]={err:x.code}),x}finally{delete i[c]}}function s(n){for(var t=[],c=Math.min(n.c1,n.c2),h=Math.max(n.c1,n.c2),b=Math.min(n.r1,n.r2),x=Math.max(n.r1,n.r2),y=b;y<=x;y++)for(var w=c;w<=h;w++)t.push(d(w,y));return t}function l(n){var t=[];return n.forEach(function(c){if(c.n===\"range\")s(c).forEach(function(b){typeof b==\"number\"&&t.push(b)});else{var h=m(c);h!==null&&t.push(v(h))}}),t}function f(n,t){var c=/^(<>|<=|>=|<|>|=)?(.*)$/.exec(typeof t==\"string\"?t:String(t)),h=c[1]||\"=\",b=c[2],x=C.test(b)?Number(b):b;if(typeof t==\"number\"&&(h=\"=\",x=t),n===null)return h===\"=\"&&x===\"\";var y=M(n,x);return h===\"=\"?y===0:h===\"<>\"?y!==0:h===\"<\"?y<0:h===\">\"?y>0:h===\"<=\"?y<=0:y>=0}var p={SUM:function(n){return l(n).reduce(function(t,c){return t+c},0)},AVERAGE:function(n){var t=l(n);if(!t.length)throw g(\"#DIV/0!\");return t.reduce(function(c,h){return c+h},0)/t.length},MIN:function(n){var t=l(n);return t.length?Math.min.apply(null,t):0},MAX:function(n){var t=l(n);return t.length?Math.max.apply(null,t):0},COUNT:function(n){return l(n).length},ROUND:function(n){if(n.length<1||n.length>2)throw g(\"#ERROR!\");var t=n.length===2?v(m(n[1])):0,c=Math.pow(10,t),h=v(m(n[0]));return Math.round(h*c+(h<0?-1e-9:1e-9))/c},ABS:function(n){if(n.length!==1)throw g(\"#ERROR!\");return Math.abs(v(m(n[0])))},IF:function(n){if(n.length<2||n.length>3)throw g(\"#ERROR!\");return q(m(n[0]))?m(n[1]):n.length===3?m(n[2]):!1},COUNTIF:function(n){if(n.length!==2||n[0].n!==\"range\")throw g(\"#ERROR!\");var t=m(n[1]),c=0;return s(n[0]).forEach(function(h){f(h,t)&&c++}),c}};function m(n){if(n.n===\"lit\")return n.v;if(n.n===\"ref\")return d(n.c,n.r);if(n.n===\"range\")throw g(\"#VALUE!\");if(n.n===\"neg\")return-v(m(n.e));if(n.n===\"fn\"){if(!Object.hasOwn(p,n.name))throw g(\"#NAME?\");return p[n.name](n.args)}var t=m(n.l),c=m(n.r),h=n.op;if(h===\"&\"){var b=E(t)+E(c);if(b.length>1024)throw g(\"#VALUE!\");return b}if(h===\"=\"||h===\"<>\"||h===\"<\"||h===\">\"||h===\"<=\"||h===\">=\"){var x=M(t,c);return h===\"=\"?x===0:h===\"<>\"?x!==0:h===\"<\"?x<0:h===\">\"?x>0:h===\"<=\"?x<=0:x>=0}var y=v(t),w=v(c);if(h===\"+\")return y+w;if(h===\"-\")return y-w;if(h===\"*\")return y*w;if(h===\"/\"){if(w===0)throw g(\"#DIV/0!\");return y/w}var R=Math.pow(y,w);if(!isFinite(R))throw g(\"#VALUE!\");return R}return{get:d}}function A(e,r){if(!r||!Number.isInteger(r.c)||r.c<1||r.c>12||!Number.isInteger(r.r)||r.r<1||r.r>30)throw new Error(\"Sheet dimensions must be within 12 columns and 30 rows.\");if(!e||typeof e!=\"object\"||Array.isArray(e))throw new Error(\"Cells must be an object.\");for(let[s,l]of Object.entries(e))if(!/^[A-L](?:[1-9]|[12][0-9]|30)$/.test(s)||s.charCodeAt(0)-65>=r.c||Number(s.slice(1))>r.r||typeof l!=\"string\"||l.length>256)throw new Error(\"Invalid cell or contents: \"+s);for(var o=V(e,r),i={},a=1;a<=r.r;a++)for(var u=0;u<r.c;u++){var d=O(u)+a;try{i[d]={v:o.get(u,a)}}catch(s){if(!s.code)throw s;i[d]={err:s.code}}}return i}function N({cols:e=4,rows:r=4,cells:o={},editable:i=null}={}){let a={c:e,r},u=A(o,a),d=Object.keys(u);if(i!==null&&(!Array.isArray(i)||i.some(n=>!d.includes(n))))throw new Error(\"Invalid editable cell list.\");let s=new Set(i===null?d:i),l={...o},f={...l},p=u;function m(){return{cols:e,rows:r,cells:{...f},values:Object.fromEntries(Object.entries(p).map(([n,t])=>[n,{...t}])),editable:[...s]}}return{get state(){return m()},setCell(n,t){if(!s.has(n)||typeof t!=\"string\"||t.length>256)return!1;let c={...f,[n]:t};return p=A(c,a),f=c,!0},reset(){f={...l},p=A(f,a)}}}function L(){if(customElements.get(\"wp-sheet-grid\"))return;class e extends HTMLElement{#s=N();#t;#n;#l;#e;#c;#a;#u;#r=\"A1\";#o=new Map;constructor(){super(),this.#t=this.attachShadow({mode:\"open\"}),this.#t.innerHTML=`<style>\r\n        :host{display:block;min-width:0;font:15px system-ui;color:#172235}\r\n        .panel{box-sizing:border-box;background:#fff;border:1px solid #cad2df;border-radius:10px;padding:12px;display:grid;gap:10px}\r\n        .editor{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0}label{font-weight:600;min-width:72px}\r\n        input,button{font:inherit;color:inherit;box-sizing:border-box;min-height:40px;border:1px solid #94a3b8;border-radius:5px;background:#fff}\r\n        input{padding:7px 9px;flex:1;min-width:80px;width:1px}input:read-only{background:#f1f5f9}\r\n        button{cursor:pointer;padding:6px 10px}button:disabled{cursor:default;opacity:.65}\r\n        button:focus-visible,input:focus-visible{outline:3px solid #2563eb;outline-offset:-2px}\r\n        .grid{overflow-x:auto;max-width:100%;border:1px solid #cbd5e1;border-radius:6px}\r\n        table{border-collapse:collapse;width:100%;table-layout:fixed;min-width:var(--grid-width,240px)}\r\n        th{background:#edf2f7;font-size:13px;padding:6px;color:#475569}th:first-child{width:25px}\r\n        td{padding:0;border:1px solid #dce3eb;height:44px}td button{border:0;border-radius:0;width:100%;height:100%;text-align:left;padding:5px 8px;overflow-wrap:anywhere;background:#f8fafc}\r\n        td button.editable{background:#fff}td button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #2563eb;background:#eff6ff}\r\n        td button.error{color:#a82424} .status{min-height:20px;margin:0;font-size:13px;color:#475569}\r\n      </style><section class=\"panel\" aria-label=\"Spreadsheet\"><div class=\"editor\"><label for=\"cell-input\">Cell A1</label><input id=\"cell-input\" maxlength=\"256\" autocomplete=\"off\" spellcheck=\"false\"><button type=\"button\">Apply</button></div><div class=\"grid\"><table aria-label=\"Sheet cells\"></table></div><p class=\"status\" role=\"status\"></p><div><button type=\"button\" data-reset>Reset sheet</button></div></section>`,this.#n=this.#t.querySelector(\"table\"),this.#l=this.#t.querySelector(\".editor\"),this.#e=this.#t.querySelector(\"input\"),this.#c=this.#t.querySelector(\"label\"),this.#a=this.#l.querySelector(\"button\"),this.#u=this.#t.querySelector(\".status\");let o=()=>{this.#e.readOnly||this.setCell(this.#r,this.#e.value)};this.#a.addEventListener(\"click\",o),this.#e.addEventListener(\"keydown\",i=>{i.key===\"Enter\"&&(i.preventDefault(),o())}),this.#t.querySelector(\"[data-reset]\").addEventListener(\"click\",()=>this.reset()),this.#n.addEventListener(\"keydown\",i=>{let a=i.target.closest(\"button[data-cell]\");if(!a)return;let u={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(i.key===\"F2\"){i.preventDefault(),this.#e.focus();return}if(!Object.hasOwn(u,i.key))return;i.preventDefault();let[d,s]=u[i.key],l=a.dataset.cell,f=String.fromCharCode(l.charCodeAt(0)+d)+(Number(l.slice(1))+s);this.#o.has(f)&&(this.#d(f),this.#o.get(f).focus())})}connectedCallback(){this.#h(),this.#i()}configure(o){this.#s=N(o),this.#r=\"A1\",this.#h(),this.#i()}get state(){return this.#s.state}setCell(o,i){return this.#s.setCell(o,i)?(this.#i(),this.#f(\"edit\",o),!0):!1}reset(){this.#s.reset(),this.#i(),this.#f(\"reset\",null)}#f(o,i){this.dispatchEvent(new CustomEvent(\"sheet-change\",{bubbles:!0,composed:!0,detail:{action:o,cell:i,...this.state}}))}#h(){let o=this.state;this.#o.clear(),this.#n.replaceChildren(),this.#n.style.setProperty(\"--grid-width\",o.cols*64+25+\"px\");let i=this.#n.createTHead().insertRow();i.append(document.createElement(\"th\"));for(let u=0;u<o.cols;u++){let d=document.createElement(\"th\");d.scope=\"col\",d.textContent=String.fromCharCode(65+u),i.append(d)}let a=this.#n.createTBody();for(let u=1;u<=o.rows;u++){let d=a.insertRow(),s=document.createElement(\"th\");s.scope=\"row\",s.textContent=u,d.append(s);for(let l=0;l<o.cols;l++){let f=String.fromCharCode(65+l)+u,p=d.insertCell(),m=document.createElement(\"button\");m.type=\"button\",m.dataset.cell=f,m.addEventListener(\"click\",()=>{this.#d(f),this.#e.readOnly||(this.#e.focus(),this.#e.select())}),p.append(m),this.#o.set(f,m)}}}#d(o){this.#r=o,this.#i()}#i(){let o=this.state,i=new Set(o.editable);for(let[s,l]of this.#o){let f=o.values[s],p=f.err||E(f.v);l.textContent=p,l.classList.toggle(\"editable\",i.has(s)),l.classList.toggle(\"error\",!!f.err),l.setAttribute(\"aria-pressed\",String(s===this.#r)),l.setAttribute(\"aria-label\",s+(p?\": \"+p:\", blank\")+(i.has(s)?\", editable\":\", read only\"))}let a=this.#r,u=o.values[a],d=!i.has(a);this.#c.textContent=\"Cell \"+a,this.#e.value=o.cells[a]||\"\",this.#e.readOnly=d,this.#a.disabled=d,this.#u.textContent=u.err?k[u.err]:d?\"Read-only cell. Select an editable cell to change it.\":\"Edit a value or formula, then press Enter or Apply.\"}}customElements.define(\"wp-sheet-grid\",e)}function S(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function F(e,{properties:r={},actions:o={},events:i={}},a){let u=new AbortController;for(let[d,s]of Object.entries(i))e.addEventListener(d,l=>{for(let[f,p]of Object.entries(s(l.detail)||{})){let m=S(p);m!==void 0&&a(f,m)}},{signal:u.signal});return{receive(d,s){let l=S(s);l!==void 0&&(Object.hasOwn(r,d)&&r[d](e,l),Object.hasOwn(o,d)&&o[d](e,l))},disconnect(){u.abort()}}}function $(e,r){let o=F(e,r,(a,u)=>{parent!==window&&parent.postMessage({name:a,value:u},\"*\")}),i=a=>{a.source===parent&&parent!==window&&a.data&&typeof a.data==\"object\"&&o.receive(a.data.name,a.data.value)};return window.addEventListener(\"message\",i),()=>{o.disconnect(),window.removeEventListener(\"message\",i)}}function I(e){if(!Array.isArray(e.lines))return e;let r=e.lines.map(({cells:s})=>s.split(s.includes(\"\t\")?\"\t\":\"|\").map(l=>l.trim())),o=Math.max(...r.map(s=>s.length));if(o>12)throw new Error(\"A row can\\u2019t have more than 12 cells.\");let i={};r.forEach((s,l)=>s.forEach((f,p)=>{f&&(i[String.fromCharCode(65+p)+(l+1)]=f)}));let a=s=>{let l=/^([A-L])([1-9]\\d?)$/.exec(s);return l&&l[1].charCodeAt(0)-65<o&&Number(l[2])<=r.length},u=s=>{if(!a(s))throw new Error(`There\\u2019s no cell ${s} on this sheet.`);return s},d=[];for(let s of e.change.toUpperCase().split(/[\\s,;]+/).filter(Boolean)){let[l,f=l]=s.split(\":\").map(u),p=[l.charCodeAt(0),f.charCodeAt(0)].sort((n,t)=>n-t),m=[Number(l.slice(1)),Number(f.slice(1))].sort((n,t)=>n-t);for(let n=p[0];n<=p[1];n++)for(let t=m[0];t<=m[1];t++)d.push(String.fromCharCode(n)+t)}return{cols:o,rows:r.length,cells:i,editable:[...new Set(d)],answer:u(e.answer.trim().toUpperCase())}}function T(e){let r=/^\\s*([A-L][1-9]\\d?)\\s*=\\s?([\\s\\S]*)$/i.exec(String(e));return r?[r[1].toUpperCase(),r[2].trim()]:null}function U(e){try{return e()}catch(r){let o=document.createElement(\"p\");return o.setAttribute(\"role\",\"alert\"),o.textContent=r.message,document.querySelector(\"main\").replaceChildren(o),null}}L();U(()=>{let e=I(JSON.parse(document.getElementById(\"sheet-config\").textContent)),r=document.createElement(\"wp-sheet-grid\");r.configure(e);let o=r.state,i={reset(s,l){l===!0&&s.reset()}},a=new Set([\"errors\"]),u=s=>/^[a-z][a-z0-9_]{0,31}$/.test(s);for(let[s,l]of Object.entries(e.inputs||{})){if(!u(s)||Object.hasOwn(i,s)||!o.editable.includes(l))throw new Error(\"Invalid numeric input mapping.\");i[s]=(f,p)=>{typeof p==\"number\"&&Number.isFinite(p)&&Math.abs(p)<=1e12&&f.setCell(l,p.toLocaleString(\"en-US\",{useGrouping:!1,maximumSignificantDigits:17}))}}e.answer&&(i.set_cell=(s,l)=>{let f=T(l);f&&s.setCell(...f)});let d=Object.entries(e.outputs||{});for(let[s,l]of d){if(!u(s)||!Object.hasOwn(o.values,l))throw new Error(\"Invalid numeric output mapping.\");for(let f of[s,s+\"_valid\",s+\"_display\"]){if(a.has(f))throw new Error(\"Duplicate output message.\");a.add(f)}}$(r,{actions:i,events:{\"sheet-change\":s=>{let l={};if(e.answer){let{v:f,err:p}=s.values[e.answer];l.answer=typeof f==\"number\"?f:0,l.answer_text=p||E(f)}l.errors=Object.values(s.values).filter(f=>f.err).length;for(let[f,p]of d){let m=s.values[p].v,n=typeof m==\"number\"&&Number.isFinite(m);l[f]=n?m:0,l[f+\"_valid\"]=n,l[f+\"_display\"]=n?String(Number(m.toPrecision(12))):\"Not available\"}return l}}}),document.querySelector(\"main\").append(r),e.answer&&r.dispatchEvent(new CustomEvent(\"sheet-change\",{detail:r.state}))});})();\r\n</script></body></html>"
  }
 },
 "reading-analysis": {
  "0.11.0": {
   "title": "Reading evidence",
   "description": "Choose the sentence that best supports a claim.",
   "face": {
    "version": "0.11.0",
    "label": "Reading evidence",
    "hint": "Choose the sentence that best supports a claim.",
    "file": "dist/reading-analysis.html",
    "marker": "__WP_READING_CONFIG__",
    "objectName": "Reading",
    "size": {
     "width": 560,
     "height": 480
    },
    "settings": [
     {
      "name": "question",
      "label": "Question",
      "type": "text",
      "maxLength": 400,
      "default": "Which sentence best supports the claim that the garden saves water?",
      "long": true
     },
     {
      "name": "sentences",
      "label": "Sentences",
      "type": "list",
      "itemLabel": "sentence",
      "min": 2,
      "max": 30,
      "default": [
       {
        "text": "The garden has twelve planter boxes.",
        "right": false
       },
       {
        "text": "A drip system delivers water directly to the roots.",
        "right": true
       },
       {
        "text": "The path is made of gravel.",
        "right": false
       }
      ],
      "help": "One sentence in each row. Tick the one that is the best evidence.",
      "fields": [
       {
        "name": "text",
        "label": "Sentence",
        "type": "text",
        "maxLength": 600,
        "default": "A new sentence.",
        "long": true,
        "unique": true
       },
       {
        "name": "right",
        "label": "Best evidence",
        "type": "yesno",
        "default": false,
        "ticks": [
         1,
         1
        ]
       }
      ]
     }
    ],
    "sends": [
     {
      "name": "attempts",
      "type": "number",
      "atStart": false,
      "when": "An answer is checked",
      "help": "How many answers have been checked."
     },
     {
      "name": "correct",
      "type": "boolean",
      "atStart": false,
      "when": "An answer is checked, after attempts",
      "help": "True when it was right."
     },
     {
      "name": "result",
      "type": "string",
      "atStart": false,
      "when": "An answer is checked, after the other two",
      "help": "\"Correct\" or \"Try again\"."
     }
    ],
    "actions": [
     {
      "name": "retry",
      "type": "true",
      "example": true,
      "does": "Clear the answer to try again",
      "help": "Send true. The number of attempts stays."
     },
     {
      "name": "question",
      "type": "string",
      "example": "Which sentence is about water?",
      "does": "Change the question",
      "help": "The sentences and the answer stay the same."
     }
    ],
    "example": {
     "question": "Which sentence best supports the claim that the garden saves water?",
     "sentences": [
      {
       "text": "The garden has twelve planter boxes.",
       "right": false
      },
      {
       "text": "A drip system delivers water directly to the roots.",
       "right": true
      },
      {
       "text": "The path is made of gravel.",
       "right": false
      }
     ]
    }
   },
   "file": "components/0.11.0/reading-analysis.html"
  }
 },
 "image-dropzone": {
  "0.11.0": {
   "title": "Image labelling",
   "description": "Put labels on the right parts of a picture.",
   "face": {
    "version": "0.11.0",
    "label": "Image labelling",
    "hint": "Put labels on the right parts of a picture.",
    "file": "dist/image-dropzone.html",
    "marker": "__WP_IMAGE_DROPZONE_CONFIG__",
    "objectName": "Labels",
    "size": {
     "width": 560,
     "height": 720
    },
    "settings": [
     {
      "name": "title",
      "label": "Title",
      "type": "text",
      "maxLength": 120,
      "default": "A lever"
     },
     {
      "name": "question",
      "label": "Question",
      "type": "text",
      "maxLength": 400,
      "default": "Label the effort, pivot and load on this lever.",
      "long": true
     },
     {
      "name": "picture",
      "label": "Picture",
      "type": "picture",
      "optional": true,
      "default": "",
      "help": "Leave it empty for the example, a lever."
     },
     {
      "name": "alt",
      "label": "Picture in words",
      "type": "text",
      "maxLength": 1000,
      "default": "A straight horizontal bar supported by a triangle near the middle. A downward arrow is on the left and a block on the right.",
      "long": true,
      "help": "For people who can’t see the picture. Don’t give the answers away."
     },
     {
      "name": "labels",
      "label": "Labels",
      "type": "list",
      "itemLabel": "label",
      "min": 2,
      "max": 16,
      "default": [
       {
        "label": "Effort",
        "zone": "Left arrow",
        "x": 3,
        "y": 5,
        "width": 31,
        "height": 37
       },
       {
        "label": "Pivot",
        "zone": "Triangle support",
        "x": 33,
        "y": 56,
        "width": 34,
        "height": 39
       },
       {
        "label": "Load",
        "zone": "Right block",
        "x": 66,
        "y": 5,
        "width": 31,
        "height": 37
       },
       {
        "label": "Wheel",
        "zone": "",
        "x": 10,
        "y": 10,
        "width": 30,
        "height": 30
       }
      ],
      "help": "Where each label goes, in percent of the picture. For an extra label that goes nowhere, leave Place in words empty.",
      "fields": [
       {
        "name": "label",
        "label": "Label",
        "type": "text",
        "maxLength": 120,
        "default": "New label",
        "unique": true
       },
       {
        "name": "zone",
        "label": "Place in words",
        "type": "text",
        "maxLength": 120,
        "default": "New place",
        "optional": true
       },
       {
        "name": "x",
        "label": "From the left",
        "type": "number",
        "default": 10,
        "min": 0,
        "max": 99
       },
       {
        "name": "y",
        "label": "From the top",
        "type": "number",
        "default": 10,
        "min": 0,
        "max": 99
       },
       {
        "name": "width",
        "label": "Width",
        "type": "number",
        "default": 30,
        "min": 1,
        "max": 100
       },
       {
        "name": "height",
        "label": "Height",
        "type": "number",
        "default": 30,
        "min": 1,
        "max": 100
       }
      ]
     }
    ],
    "sends": [
     {
      "name": "attempts",
      "type": "number",
      "atStart": false,
      "when": "An answer is checked",
      "help": "How many answers have been checked."
     },
     {
      "name": "correct",
      "type": "boolean",
      "atStart": false,
      "when": "An answer is checked, after attempts",
      "help": "True when it was right."
     },
     {
      "name": "result",
      "type": "string",
      "atStart": false,
      "when": "An answer is checked, after the other two",
      "help": "\"Correct\" or \"Try again\"."
     }
    ],
    "actions": [
     {
      "name": "retry",
      "type": "true",
      "example": true,
      "does": "Clear the answer to try again",
      "help": "Send true. The number of attempts stays."
     }
    ],
    "example": {
     "title": "A lever",
     "question": "Label the effort, pivot and load on this lever.",
     "picture": "",
     "alt": "A straight horizontal bar supported by a triangle near the middle. A downward arrow is on the left and a block on the right.",
     "labels": [
      {
       "label": "Effort",
       "zone": "Left arrow",
       "x": 3,
       "y": 5,
       "width": 31,
       "height": 37
      },
      {
       "label": "Pivot",
       "zone": "Triangle support",
       "x": 33,
       "y": 56,
       "width": 34,
       "height": 39
      },
      {
       "label": "Load",
       "zone": "Right block",
       "x": 66,
       "y": 5,
       "width": 31,
       "height": 37
      },
      {
       "label": "Wheel",
       "zone": "",
       "x": 10,
       "y": 10,
       "width": 30,
       "height": 30
      }
     ]
    }
   },
   "file": "components/0.11.0/image-dropzone.html"
  }
 },
 "compare-image": {
  "0.11.0": {
   "title": "Before and after",
   "description": "Slide between two pictures of the same thing.",
   "face": {
    "version": "0.11.0",
    "label": "Before and after",
    "hint": "Slide between two pictures of the same thing.",
    "file": "dist/compare-image.html",
    "marker": "__WP_COMPARE_CONFIG__",
    "objectName": "Compare",
    "size": {
     "width": 560,
     "height": 560
    },
    "settings": [
     {
      "name": "title",
      "label": "Title",
      "type": "text",
      "maxLength": 400,
      "default": "Kerrin catchment"
     },
     {
      "name": "description",
      "label": "Description",
      "type": "text",
      "maxLength": 400,
      "default": "Compare the same made-up slope and lake before and after a storm. The diagrams show change, not actual amounts.",
      "long": true
     },
     {
      "name": "before",
      "label": "Before picture",
      "type": "picture",
      "optional": true,
      "default": "",
      "help": "Leave both pictures empty for the example. Use two the same size."
     },
     {
      "name": "beforeAlt",
      "label": "Before in words",
      "type": "text",
      "maxLength": 240,
      "default": "The bare slope is smooth and the lake entrance has no sediment fan.",
      "long": true
     },
     {
      "name": "after",
      "label": "After picture",
      "type": "picture",
      "optional": true,
      "default": "",
      "help": "The same view, later."
     },
     {
      "name": "afterAlt",
      "label": "After in words",
      "type": "text",
      "maxLength": 240,
      "default": "A small gully cuts into the slope, and a brown sediment fan has formed at the lake entrance.",
      "long": true
     },
     {
      "name": "position",
      "label": "Starts at",
      "type": "number",
      "default": 50,
      "min": 0,
      "max": 100,
      "whole": true,
      "help": "0 is all before and 100 is all after."
     },
     {
      "name": "fade",
      "label": "Fade instead of slide",
      "type": "yesno",
      "default": false
     }
    ],
    "sends": [
     {
      "name": "position",
      "type": "number",
      "atStart": true,
      "when": "The slider moves",
      "help": "How far along it is, from 0 (before) to 100 (after)."
     }
    ],
    "actions": [
     {
      "name": "set_position",
      "type": "number",
      "example": 100,
      "does": "Move the slider",
      "help": "From 0 (before) to 100 (after).",
      "min": 0,
      "max": 100
     }
    ],
    "example": {
     "title": "Kerrin catchment",
     "description": "Compare the same made-up slope and lake before and after a storm. The diagrams show change, not actual amounts.",
     "before": "",
     "beforeAlt": "The bare slope is smooth and the lake entrance has no sediment fan.",
     "after": "",
     "afterAlt": "A small gully cuts into the slope, and a brown sediment fan has formed at the lake entrance.",
     "position": 50,
     "fade": false
    }
   },
   "file": "components/0.11.0/compare-image.html"
  }
 },
 "identify-hotspots": {
  "0.11.0": {
   "title": "Image hotspots",
   "description": "Find the right places on a picture.",
   "face": {
    "version": "0.11.0",
    "label": "Image hotspots",
    "hint": "Find the right places on a picture.",
    "file": "dist/identify-hotspots.html",
    "marker": "__WP_IDENTIFY_HOTSPOTS_CONFIG__",
    "objectName": "Hotspots",
    "size": {
     "width": 560,
     "height": 700
    },
    "settings": [
     {
      "name": "title",
      "label": "Title",
      "type": "text",
      "maxLength": 120,
      "default": "Switch symbols"
     },
     {
      "name": "question",
      "label": "Question",
      "type": "text",
      "maxLength": 400,
      "default": "Find both open switches. Look for a gap between the contacts.",
      "long": true
     },
     {
      "name": "picture",
      "label": "Picture",
      "type": "picture",
      "optional": true,
      "default": "",
      "help": "Leave it empty for the example, four switches."
     },
     {
      "name": "alt",
      "label": "Picture in words",
      "type": "text",
      "maxLength": 1000,
      "default": "Four switch symbols arranged in a grid. A, top left, has a raised arm; B, top right, has a straight joined arm; C, bottom left, has a straight joined arm; D, bottom right, has a raised arm.",
      "long": true,
      "help": "For people who can’t see the picture."
     },
     {
      "name": "maxMisses",
      "label": "Misses allowed",
      "type": "number",
      "default": 2,
      "min": 1,
      "max": 10,
      "whole": true,
      "help": "After this many, the attempt is over."
     },
     {
      "name": "regions",
      "label": "Spots",
      "type": "list",
      "itemLabel": "spot",
      "min": 1,
      "max": 16,
      "default": [
       {
        "label": "Switch A",
        "correct": true,
        "x": 4,
        "y": 6,
        "width": 44,
        "height": 40
       },
       {
        "label": "Switch B",
        "correct": false,
        "x": 52,
        "y": 6,
        "width": 44,
        "height": 40
       },
       {
        "label": "Switch C",
        "correct": false,
        "x": 4,
        "y": 53,
        "width": 44,
        "height": 40
       },
       {
        "label": "Switch D",
        "correct": true,
        "x": 52,
        "y": 53,
        "width": 44,
        "height": 40
       }
      ],
      "help": "Where each spot is, in percent of the picture. Tick the right ones.",
      "fields": [
       {
        "name": "label",
        "label": "Name",
        "type": "text",
        "maxLength": 120,
        "default": "New spot",
        "unique": true
       },
       {
        "name": "correct",
        "label": "Right",
        "type": "yesno",
        "default": false,
        "ticks": [
         1,
         16
        ]
       },
       {
        "name": "x",
        "label": "From the left",
        "type": "number",
        "default": 10,
        "min": 0,
        "max": 99
       },
       {
        "name": "y",
        "label": "From the top",
        "type": "number",
        "default": 10,
        "min": 0,
        "max": 99
       },
       {
        "name": "width",
        "label": "Width",
        "type": "number",
        "default": 30,
        "min": 1,
        "max": 100
       },
       {
        "name": "height",
        "label": "Height",
        "type": "number",
        "default": 30,
        "min": 1,
        "max": 100
       }
      ]
     }
    ],
    "sends": [
     {
      "name": "attempts",
      "type": "number",
      "atStart": false,
      "when": "An answer is checked",
      "help": "How many answers have been checked."
     },
     {
      "name": "correct",
      "type": "boolean",
      "atStart": false,
      "when": "An answer is checked, after attempts",
      "help": "True when it was right."
     },
     {
      "name": "result",
      "type": "string",
      "atStart": false,
      "when": "An answer is checked, after the other two",
      "help": "\"Correct\" or \"Try again\"."
     }
    ],
    "actions": [
     {
      "name": "retry",
      "type": "true",
      "example": true,
      "does": "Clear the answer to try again",
      "help": "Send true. The number of attempts stays."
     }
    ],
    "example": {
     "title": "Switch symbols",
     "question": "Find both open switches. Look for a gap between the contacts.",
     "picture": "",
     "alt": "Four switch symbols arranged in a grid. A, top left, has a raised arm; B, top right, has a straight joined arm; C, bottom left, has a straight joined arm; D, bottom right, has a raised arm.",
     "maxMisses": 2,
     "regions": [
      {
       "label": "Switch A",
       "correct": true,
       "x": 4,
       "y": 6,
       "width": 44,
       "height": 40
      },
      {
       "label": "Switch B",
       "correct": false,
       "x": 52,
       "y": 6,
       "width": 44,
       "height": 40
      },
      {
       "label": "Switch C",
       "correct": false,
       "x": 4,
       "y": 53,
       "width": 44,
       "height": 40
      },
      {
       "label": "Switch D",
       "correct": true,
       "x": 52,
       "y": 53,
       "width": 44,
       "height": 40
      }
     ]
    }
   },
   "file": "components/0.11.0/identify-hotspots.html"
  }
 },
 "text-identification": {
  "0.11.0": {
   "title": "Text identification",
   "description": "Choose the right words, lines or bits of code.",
   "face": {
    "version": "0.11.0",
    "label": "Text identification",
    "hint": "Choose the right words, lines or bits of code.",
    "file": "dist/text-identification.html",
    "marker": "__WP_TEXT_IDENTIFICATION_CONFIG__",
    "objectName": "Words",
    "size": {
     "width": 480,
     "height": 400
    },
    "settings": [
     {
      "name": "question",
      "label": "Question",
      "type": "text",
      "maxLength": 400,
      "default": "Choose every variable name in this Python code.",
      "long": true
     },
     {
      "name": "passage",
      "label": "Text",
      "type": "text",
      "maxLength": 6000,
      "default": "[[score|right]] = [[0]]\n[[score|right]] = [[score|right]] + [[1]]\n[[print]]([[score|right]])",
      "long": true,
      "help": "Put [[ ]] around each part people can choose, and |right in the right ones: [[score|right]]."
     },
     {
      "name": "hint",
      "label": "If wrong",
      "type": "text",
      "maxLength": 800,
      "default": "Look for the names that hold values, rather than the function name or literal numbers.",
      "long": true,
      "optional": true,
      "help": "What it says after a wrong answer."
     },
     {
      "name": "explain",
      "label": "If right",
      "type": "text",
      "maxLength": 800,
      "default": "Correct. score is the variable, 0 and 1 are literal numbers, and print is a built-in function.",
      "long": true,
      "optional": true,
      "help": "What it says after a right answer."
     },
     {
      "name": "code",
      "label": "Show it as code",
      "type": "yesno",
      "default": true
     }
    ],
    "sends": [
     {
      "name": "attempts",
      "type": "number",
      "atStart": false,
      "when": "An answer is checked",
      "help": "How many answers have been checked."
     },
     {
      "name": "correct",
      "type": "boolean",
      "atStart": false,
      "when": "An answer is checked, after attempts",
      "help": "True when it was right."
     },
     {
      "name": "result",
      "type": "string",
      "atStart": false,
      "when": "An answer is checked, after the other two",
      "help": "\"Correct\" or \"Try again\"."
     }
    ],
    "actions": [
     {
      "name": "retry",
      "type": "true",
      "example": true,
      "does": "Clear the answer to try again",
      "help": "Send true. The number of attempts stays."
     }
    ],
    "example": {
     "question": "Choose every variable name in this Python code.",
     "passage": "[[score|right]] = [[0]]\n[[score|right]] = [[score|right]] + [[1]]\n[[print]]([[score|right]])",
     "code": true,
     "hint": "Look for the names that hold values, rather than the function name or literal numbers.",
     "explain": "Correct. score is the variable, 0 and 1 are literal numbers, and print is a built-in function."
    }
   },
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Text identification</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"text-identification-config\">__WP_TEXT_IDENTIFICATION_CONFIG__</script><script>(()=>{function b(e){if(!e||typeof e.question!=\"string\"||!e.question.trim()||e.question.length>400||!Array.isArray(e.parts)||e.parts.length<2||e.parts.length>80)throw Error(\"Supply a question and 2\\u201380 text parts.\");for(let t of[\"hint\",\"explain\"])if(e[t]!==void 0&&(typeof e[t]!=\"string\"||e[t].length>800))throw Error(\"Invalid feedback text.\");let r=e.parts.map(t=>{if(!t||typeof t.text!=\"string\"||!t.text.length||t.text.length>500||t.selectable!==void 0&&typeof t.selectable!=\"boolean\"||t.correct!==void 0&&typeof t.correct!=\"boolean\"||t.correct===!0&&t.selectable!==!0)throw Error(\"Invalid text part.\");if(t.selectable&&!t.text.trim())throw Error(\"Selectable parts must contain text.\");return{text:t.text,selectable:t.selectable===!0,correct:t.correct===!0}}),o=r.map((t,c)=>t.correct?c:-1).filter(t=>t>=0);if(!o.length||r.filter(t=>t.selectable).length<2)throw Error(\"Supply selectable targets and alternatives.\");let i=new Set,s=0,n=!1,a=!1;return{get state(){return{selected:[...i].sort((t,c)=>t-c),attempts:s,correct:n,checked:a}},toggle(t){return!Number.isInteger(t)||!r[t]?.selectable||a?!1:(i.has(t)?i.delete(t):i.add(t),!0)},check(){return a||!i.size?!1:(s++,n=i.size===o.length&&o.every(t=>i.has(t)),a=!0,!0)},retry(){i.clear(),n=!1,a=!1},parts:r.map(({text:t,selectable:c})=>({text:t,selectable:c})),question:e.question.trim(),hint:e.hint||\"Not quite. Try again.\",explain:e.explain||\"Correct.\"}}function d(){customElements.get(\"wp-text-identification\")||customElements.define(\"wp-text-identification\",class extends HTMLElement{#e;#t=[];constructor(){super(),this.attachShadow({mode:\"open\"}),this.shadowRoot.innerHTML=`<style>\r\n      :host{display:block;color:#172033;font:inherit}*{box-sizing:border-box}\r\n      .activity{border:1px solid #bfcbd9;border-radius:10px;padding:14px;background:white}\r\n      p{margin:0 0 12px;line-height:1.45} .parts{white-space:pre-wrap;overflow-wrap:anywhere;line-height:2.3;background:#f3f6fa;padding:12px;border-radius:8px}\r\n      .parts.code{font-family:ui-monospace,monospace}button{font:inherit;color:#172033;min-height:36px;cursor:pointer;border:1px solid #9cacc0;background:#fff;border-radius:5px;padding:3px 5px;white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%}\r\n      button[aria-pressed=true]{border-color:#2563eb;box-shadow:inset 0 0 0 1px #2563eb;background:#dbeafe;color:#173e77}button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}\r\n      button:disabled{cursor:default;opacity:.75}.actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.actions button{padding:6px 12px;min-height:44px}\r\n      .feedback{margin:12px 0 0;min-height:1.5em}\r\n      </style><div class=\"activity\"><p id=\"question\"></p><div class=\"parts\" role=\"group\" aria-labelledby=\"question\"></div><div class=\"actions\"><button type=\"button\" id=\"check\">Check answer</button><button type=\"button\" id=\"retry\">Try again</button></div><p role=\"status\" tabindex=\"-1\" class=\"feedback\"></p></div>`,this.shadowRoot.querySelector(\"#check\").addEventListener(\"click\",()=>{this.check()&&this.shadowRoot.querySelector(this.state.correct?\".feedback\":\"#retry\").focus()}),this.shadowRoot.querySelector(\"#retry\").addEventListener(\"click\",()=>{this.retry(),this.#t[0]?.[1].focus()})}configure(e){this.#e=b(e);let r=this.shadowRoot,o=r.querySelector(\".parts\");r.querySelector(\"#question\").textContent=this.#e.question,o.classList.toggle(\"code\",e.style===\"code\"),this.#t=[],o.replaceChildren(...this.#e.parts.map((i,s)=>{if(!i.selectable)return document.createTextNode(i.text);let n=document.createElement(\"button\");return n.type=\"button\",n.textContent=i.text,n.setAttribute(\"aria-pressed\",\"false\"),n.addEventListener(\"click\",()=>{this.#e.toggle(s)&&this.#n()}),this.#t.push([s,n]),n})),this.#n()}get state(){return this.#e?.state}check(){return this.#e?.check()?(this.#n(),this.dispatchEvent(new CustomEvent(\"identification-check\",{detail:this.state,bubbles:!0,composed:!0})),!0):!1}retry(){this.#e&&(this.#e.retry(),this.#n())}#n(){let{selected:e,checked:r,correct:o}=this.state,i=this.shadowRoot;for(let[s,n]of this.#t)n.setAttribute(\"aria-pressed\",String(e.includes(s))),n.disabled=r;i.querySelector(\"#check\").disabled=r||!e.length,i.querySelector(\"#retry\").disabled=!r,i.querySelector(\".feedback\").textContent=r?o?this.#e.explain:this.#e.hint:\"Select the parts that answer the question.\"}})}function l(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function x(e,{properties:r={},actions:o={},events:i={}},s){let n=new AbortController;for(let[a,t]of Object.entries(i))e.addEventListener(a,c=>{for(let[m,g]of Object.entries(t(c.detail)||{})){let u=l(g);u!==void 0&&s(m,u)}},{signal:n.signal});return{receive(a,t){let c=l(t);c!==void 0&&(Object.hasOwn(r,a)&&r[a](e,c),Object.hasOwn(o,a)&&o[a](e,c))},disconnect(){n.abort()}}}function p(e,r){let o=x(e,r,(s,n)=>{parent!==window&&parent.postMessage({name:s,value:n},\"*\")}),i=s=>{s.source===parent&&parent!==window&&s.data&&typeof s.data==\"object\"&&o.receive(s.data.name,s.data.value)};return window.addEventListener(\"message\",i),()=>{o.disconnect(),window.removeEventListener(\"message\",i)}}function h(e){if(typeof e.passage!=\"string\")return e;let r=[],o=0;for(let n of e.passage.matchAll(/\\[\\[([\\s\\S]+?)\\]\\](?!\\])/g)){n.index>o&&r.push({text:e.passage.slice(o,n.index)});let a=/\\|\\s*right\\s*$/i.test(n[1]);r.push({text:a?n[1].replace(/\\|\\s*right\\s*$/i,\"\"):n[1],selectable:!0,correct:a}),o=n.index+n[0].length}o<e.passage.length&&r.push({text:e.passage.slice(o)});let i=r.filter(n=>n.selectable);if(i.length<2)throw new Error(\"Put [[ ]] around at least two parts people can choose.\");if(!i.some(n=>n.correct))throw new Error(\"Mark a right answer, like [[this|right]].\");let s=r.flatMap(n=>n.selectable||n.text.length<=500?[n]:n.text.match(/[\\s\\S]{1,500}/g).map(a=>({text:a})));return{question:e.question,parts:s,style:e.code?\"code\":void 0,hint:e.hint||void 0,explain:e.explain||void 0}}function f(e){try{return e()}catch(r){let o=document.createElement(\"p\");return o.setAttribute(\"role\",\"alert\"),o.textContent=r.message,document.querySelector(\"main\").replaceChildren(o),null}}d();f(()=>{let e=document.createElement(\"wp-text-identification\");e.configure(h(JSON.parse(document.getElementById(\"text-identification-config\").textContent))),p(e,{actions:{retry:(r,o)=>{o===!0&&r.retry()}},events:{\"identification-check\":r=>({attempts:r.attempts,correct:r.correct,result:r.correct?\"Correct\":\"Try again\"})}}),document.querySelector(\"main\").append(e)});})();\r\n</script></body></html>"
  }
 },
 "viewer-3d": {
  "0.11.0": {
   "title": "3D viewer",
   "description": "Turn a 3D model around and choose its parts.",
   "face": {
    "version": "0.11.0",
    "label": "3D viewer",
    "hint": "Turn a 3D model around and choose its parts.",
    "file": "dist/viewer-3d.html",
    "marker": "__WP_VIEWER_3D_CONFIG__",
    "objectName": "Model",
    "size": {
     "width": 480,
     "height": 460
    },
    "settings": [
     {
      "name": "title",
      "label": "Title",
      "type": "text",
      "maxLength": 120,
      "default": "A chair",
      "help": "Read out to people who can’t see it."
     },
     {
      "name": "model",
      "label": "Model file",
      "type": "model",
      "optional": true,
      "default": "",
      "help": "A .glb file. Leave it empty to make the model from the parts below."
     },
     {
      "name": "parts",
      "label": "Parts",
      "type": "list",
      "itemLabel": "part",
      "min": 0,
      "max": 60,
      "default": [
       {
        "name": "Seat",
        "shape": "box",
        "width": 4.4,
        "height": 0.5,
        "depth": 4.4,
        "across": 0,
        "up": 3.5,
        "forward": 0,
        "colour": "#2563eb",
        "turn": 0,
        "tilt": 0,
        "about": "The part you sit on."
       },
       {
        "name": "Back",
        "shape": "box",
        "width": 4.4,
        "height": 4.2,
        "depth": 0.4,
        "across": 0,
        "up": 4,
        "forward": -2,
        "colour": "#2563eb",
        "turn": 0,
        "tilt": 0,
        "about": "Holds you up when you lean back."
       },
       {
        "name": "Front left leg",
        "shape": "cylinder",
        "width": 0.45,
        "height": 3.5,
        "depth": 0.45,
        "across": -1.8,
        "up": 0,
        "forward": 1.8,
        "colour": "#b45309",
        "turn": 0,
        "tilt": 0,
        "about": ""
       },
       {
        "name": "Front right leg",
        "shape": "cylinder",
        "width": 0.45,
        "height": 3.5,
        "depth": 0.45,
        "across": 1.8,
        "up": 0,
        "forward": 1.8,
        "colour": "#b45309",
        "turn": 0,
        "tilt": 0,
        "about": ""
       },
       {
        "name": "Back left leg",
        "shape": "cylinder",
        "width": 0.45,
        "height": 3.5,
        "depth": 0.45,
        "across": -1.8,
        "up": 0,
        "forward": -1.8,
        "colour": "#b45309",
        "turn": 0,
        "tilt": 0,
        "about": ""
       },
       {
        "name": "Back right leg",
        "shape": "cylinder",
        "width": 0.45,
        "height": 3.5,
        "depth": 0.45,
        "across": 1.8,
        "up": 0,
        "forward": -1.8,
        "colour": "#b45309",
        "turn": 0,
        "tilt": 0,
        "about": ""
       }
      ],
      "help": "Used when there’s no model file. Up is the height of the underside, so 0 stands on the ground.",
      "fields": [
       {
        "name": "name",
        "label": "Name",
        "type": "text",
        "maxLength": 60,
        "default": "New part",
        "unique": true
       },
       {
        "name": "shape",
        "label": "Shape",
        "type": "choice",
        "options": [
         "box",
         "ball",
         "cylinder",
         "cone"
        ],
        "default": "box"
       },
       {
        "name": "width",
        "label": "Width",
        "type": "number",
        "default": 1,
        "above": 0,
        "max": 10000
       },
       {
        "name": "height",
        "label": "Height",
        "type": "number",
        "default": 1,
        "above": 0,
        "max": 10000
       },
       {
        "name": "depth",
        "label": "Depth",
        "type": "number",
        "default": 1,
        "above": 0,
        "max": 10000
       },
       {
        "name": "across",
        "label": "Across",
        "type": "number",
        "default": 0,
        "min": -10000,
        "max": 10000
       },
       {
        "name": "up",
        "label": "Up",
        "type": "number",
        "default": 0,
        "min": -10000,
        "max": 10000
       },
       {
        "name": "forward",
        "label": "Forward",
        "type": "number",
        "default": 0,
        "min": -10000,
        "max": 10000
       },
       {
        "name": "colour",
        "label": "Colour",
        "type": "colour",
        "default": "#2563eb"
       },
       {
        "name": "turn",
        "label": "Turn",
        "type": "number",
        "default": 0,
        "min": -360,
        "max": 360,
        "quiet": true
       },
       {
        "name": "tilt",
        "label": "Tilt",
        "type": "number",
        "default": 0,
        "min": -360,
        "max": 360,
        "quiet": true
       },
       {
        "name": "about",
        "label": "About it",
        "type": "text",
        "maxLength": 300,
        "default": "",
        "optional": true,
        "quiet": true
       }
      ]
     },
     {
      "name": "background",
      "label": "Background colour",
      "type": "colour",
      "default": "#eef3f9"
     },
     {
      "name": "controls",
      "label": "Show the part list and view buttons",
      "type": "yesno",
      "default": true
     },
     {
      "name": "spin",
      "label": "Turn slowly by itself",
      "type": "yesno",
      "default": false,
      "help": "It stops when someone uses it."
     }
    ],
    "sends": [
     {
      "name": "part",
      "type": "string",
      "atStart": true,
      "when": "A part is chosen",
      "help": "The name of the chosen part, or \"\" when nothing is chosen."
     },
     {
      "name": "view",
      "type": "string",
      "atStart": true,
      "when": "A view is chosen",
      "help": "start, front, back, left, right or top."
     }
    ],
    "actions": [
     {
      "name": "choose_part",
      "type": "string",
      "example": "Seat",
      "does": "Choose a part",
      "help": "Its name, or \"\" for none."
     },
     {
      "name": "set_view",
      "type": "string",
      "example": "front",
      "does": "Look from one side",
      "help": "start, front, back, left, right or top."
     },
     {
      "name": "colour_part",
      "type": "string",
      "example": "Seat = red",
      "does": "Change the colour of a part",
      "help": "Its name, = and a colour, such as red or #dc2626."
     },
     {
      "name": "hide_part",
      "type": "string",
      "example": "Back",
      "does": "Hide a part",
      "help": "Its name."
     },
     {
      "name": "show_part",
      "type": "string",
      "example": "Back",
      "does": "Show a hidden part",
      "help": "Its name."
     }
    ],
    "example": {
     "title": "A chair",
     "model": "",
     "parts": [
      {
       "name": "Seat",
       "shape": "box",
       "width": 4.4,
       "height": 0.5,
       "depth": 4.4,
       "across": 0,
       "up": 3.5,
       "forward": 0,
       "colour": "#2563eb",
       "turn": 0,
       "tilt": 0,
       "about": "The part you sit on."
      },
      {
       "name": "Back",
       "shape": "box",
       "width": 4.4,
       "height": 4.2,
       "depth": 0.4,
       "across": 0,
       "up": 4,
       "forward": -2,
       "colour": "#2563eb",
       "turn": 0,
       "tilt": 0,
       "about": "Holds you up when you lean back."
      },
      {
       "name": "Front left leg",
       "shape": "cylinder",
       "width": 0.45,
       "height": 3.5,
       "depth": 0.45,
       "across": -1.8,
       "up": 0,
       "forward": 1.8,
       "colour": "#b45309",
       "turn": 0,
       "tilt": 0,
       "about": ""
      },
      {
       "name": "Front right leg",
       "shape": "cylinder",
       "width": 0.45,
       "height": 3.5,
       "depth": 0.45,
       "across": 1.8,
       "up": 0,
       "forward": 1.8,
       "colour": "#b45309",
       "turn": 0,
       "tilt": 0,
       "about": ""
      },
      {
       "name": "Back left leg",
       "shape": "cylinder",
       "width": 0.45,
       "height": 3.5,
       "depth": 0.45,
       "across": -1.8,
       "up": 0,
       "forward": -1.8,
       "colour": "#b45309",
       "turn": 0,
       "tilt": 0,
       "about": ""
      },
      {
       "name": "Back right leg",
       "shape": "cylinder",
       "width": 0.45,
       "height": 3.5,
       "depth": 0.45,
       "across": 1.8,
       "up": 0,
       "forward": -1.8,
       "colour": "#b45309",
       "turn": 0,
       "tilt": 0,
       "about": ""
      }
     ],
     "background": "#eef3f9",
     "controls": true,
     "spin": false
    }
   },
   "file": "components/0.11.0/viewer-3d.html"
  }
 }
};
