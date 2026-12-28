// Made by tools/build.mjs from components/. Don't edit it here.
// id -> version -> { title, description, face (its settings, values and actions), html }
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
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Number line</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"number-line-config\">__WP_NUMBER_LINE_CONFIG__</script><script>(()=>{function y(){if(customElements.get(\"wp-number-line\"))return;let t=(a,e)=>a==null||a===\"\"||!Number.isFinite(Number(a))?e:Number(a),o=a=>Number(a.toPrecision(12));class u extends HTMLElement{static observedAttributes=[\"min\",\"max\",\"step\",\"value\",\"label\"];#n=[];#e;#t;#i;#a;#o;constructor(){super();let e=this.attachShadow({mode:\"open\"});e.innerHTML=`<style>\n        :host{display:block;color:#172235;font:16px system-ui;min-width:0}\n        .panel{box-sizing:border-box;background:#fff;border:1px solid #cad2df;border-radius:8px;padding:12px 18px}\n        .axis{position:relative;height:84px;margin:10px 8px 0}\n        .line{position:absolute;top:37px;height:2px;background:#64748b;left:0;right:0}\n        .tick{position:absolute;top:32px;width:1px;height:12px;background:#64748b}\n        .tick span{position:absolute;top:15px;transform:translateX(-50%);font-size:12px;font-variant-numeric:tabular-nums}\n        .point{position:absolute;top:30px;transform:translateX(-50%);width:14px;height:14px;border-radius:50%;background:#475569;border:2px solid white;box-sizing:border-box}\n        .point span{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);font-size:11px;white-space:nowrap;color:#475569}\n        .moving{position:absolute;top:24px;transform:translateX(-50%);width:13px;height:13px;border:2px solid #fff;outline:1px solid #2563eb;background:#2563eb;box-sizing:border-box;rotate:45deg}\n        .control{display:grid;gap:6px}.control label{font-size:14px;font-weight:600}.control input{width:100%;margin:0;accent-color:#2563eb;min-height:30px}\n        output{font-size:14px;font-variant-numeric:tabular-nums}.fixed{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;margin:8px 0 0}.fixed span{overflow-wrap:anywhere}\n      </style><div class=\"panel\"><div class=\"axis\" aria-hidden=\"true\"></div><div class=\"control\"><label for=\"value\"></label><input id=\"value\" type=\"range\"><output for=\"value\"></output></div><div class=\"fixed\" aria-label=\"Fixed points\"></div></div>`,this.#t=e.querySelector(\".axis\"),this.#i=e.querySelector(\".fixed\"),this.#e=e.querySelector(\"input\"),this.#a=e.querySelector(\"output\"),this.#o=e.querySelector(\"label\"),this.#e.addEventListener(\"input\",()=>{let n=this.snap(Number(this.#e.value));this.value=n,this.dispatchEvent(new CustomEvent(\"value-change\",{detail:{value:n},bubbles:!0,composed:!0}))})}get min(){return t(this.getAttribute(\"min\"),-10)}set min(e){this.setAttribute(\"min\",String(e))}get max(){let e=t(this.getAttribute(\"max\"),10);return e>this.min?e:this.min+20}set max(e){this.setAttribute(\"max\",String(e))}get step(){let e=t(this.getAttribute(\"step\"),1);return e>0&&e<=this.max-this.min?e:Math.min(1,this.max-this.min)}set step(e){this.setAttribute(\"step\",String(e))}snap(e){let n=Math.floor((this.max-this.min)/this.step+1e-9);return o(this.min+Math.max(0,Math.min(n,Math.round((t(e,0)-this.min)/this.step)))*this.step)}get value(){return this.snap(t(this.getAttribute(\"value\"),0))}set value(e){this.setAttribute(\"value\",String(this.snap(e)))}get points(){return this.#n.map(e=>({...e}))}set points(e){this.#n=Array.isArray(e)?e.filter(n=>n&&typeof n.label==\"string\"&&typeof n.value==\"number\"&&Number.isFinite(n.value)).slice(0,8).map(n=>({label:n.label.slice(0,80),value:n.value})):[],this.render()}connectedCallback(){this.render()}attributeChangedCallback(){this.render()}render(){let e=this.min,n=this.max,s=this.step,c=this.value,r=this.getAttribute(\"label\")||\"Movable point\";this.#o.textContent=r,this.#e.min=e,this.#e.max=n,this.#e.step=s,this.#e.value=c,this.#a.textContent=`${r}: ${c}`;let b=i=>`${100*(i-e)/(n-e)}%`,p=(i,l,f)=>{let d=document.createElement(\"div\");if(d.className=i,l!=null&&(d.style.left=b(l)),f!=null){let w=document.createElement(\"span\");w.textContent=f,d.append(w)}return d};this.#t.replaceChildren(p(\"line\"));let m=Math.floor((n-e)/s+1e-9),A=Math.max(1,Math.ceil(m/4));for(let i=0;i<m;i+=A){let l=o(e+i*s);i&&(n-l)/(n-e)<.15||this.#t.append(p(\"tick\",l,l))}this.#t.append(p(\"tick\",n,n)),this.#i.replaceChildren();let v=this.#n.filter(i=>i.value>=e&&i.value<=n);for(let i of v){let l=i.label.length<=4&&v.every(d=>d===i||Math.abs(d.value-i.value)/(n-e)>.12);this.#t.append(p(\"point\",i.value,l?i.label:null));let f=document.createElement(\"span\");f.textContent=`${i.label}: ${i.value}`,this.#i.append(f)}this.#t.append(p(\"moving\",c))}}customElements.define(\"wp-number-line\",u)}function g(t){if(typeof t==\"number\")return Number.isFinite(t)?t:void 0;if(typeof t==\"boolean\")return t;if(typeof t==\"string\")return t.length<=1e3?t:void 0}function M(t,{properties:o={},actions:u={},events:a={}},e){let n=new AbortController;for(let[s,c]of Object.entries(a))t.addEventListener(s,r=>{for(let[b,p]of Object.entries(c(r.detail)||{})){let m=g(p);m!==void 0&&e(b,m)}},{signal:n.signal});return{receive(s,c){let r=g(c);r!==void 0&&(Object.hasOwn(o,s)&&o[s](t,r),Object.hasOwn(u,s)&&u[s](t,r))},disconnect(){n.abort()}}}function E(t,o){let u=M(t,o,(e,n)=>{parent!==window&&parent.postMessage({name:e,value:n},\"*\")}),a=e=>{e.source===parent&&parent!==window&&e.data&&typeof e.data==\"object\"&&u.receive(e.data.name,e.data.value)};return window.addEventListener(\"message\",a),()=>{u.disconnect(),window.removeEventListener(\"message\",a)}}y();var x=JSON.parse(document.getElementById(\"number-line-config\").textContent),h=document.createElement(\"wp-number-line\");for(let t of[\"min\",\"max\",\"step\",\"value\",\"label\"])x[t]!=null&&h.setAttribute(t,String(x[t]));h.points=x.points;E(h,{actions:{set_value(t,o){typeof o==\"number\"&&(t.value=o,t.dispatchEvent(new CustomEvent(\"value-reported\",{detail:{value:t.value}})))}},events:{\"value-change\":t=>({value:t.value}),\"value-reported\":t=>({value:t.value})}});document.querySelector(\"main\").append(h);h.dispatchEvent(new CustomEvent(\"value-reported\",{detail:{value:h.value}}));})();\n</script></body></html>"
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
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Probability trials</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"probability-config\">__WP_PROBABILITY_CONFIG__</script><script>(()=>{function w(e){return function(){e|=0,e=e+1831565813|0;let s=Math.imul(e^e>>>15,1|e);return s=s+Math.imul(s^s>>>7,61|s)^s,((s^s>>>14)>>>0)/4294967296}}function g({outcomes:e=[\"1\",\"2\",\"3\",\"4\",\"5\",\"6\"],target:s=[\"6\"],seed:r=null}={}){if(!Array.isArray(e)||e.length<2||e.length>12||e.some(n=>typeof n!=\"string\"||!n.trim()||n.length>40)||new Set(e).size!==e.length)throw new Error(\"Use 2\\u201312 distinct outcome labels.\");if(!Array.isArray(s)||s.some(n=>!e.includes(n)))throw new Error(\"Choose target outcomes from the sample space.\");if(r!==null&&!Number.isSafeInteger(r))throw new Error(\"Seed must be an integer.\");let t=e.slice(),i=new Set(s),o,c,a,l;function d(){o=Array(t.length).fill(0),c=r===null?Math.random:w(r),a=0,l=0}function p(){return{outcomes:t.slice(),target:t.filter(n=>i.has(n)),counts:o.slice(),trials:a,successes:l,probability:i.size/t.length,relativeFrequency:a?l/a:null}}return d(),{state:p,reset:d,setTarget(n){if(!Array.isArray(n)||n.some(h=>!t.includes(h)))throw new Error(\"Unknown outcome.\");let u=new Set(n);u.size===i.size&&[...u].every(h=>i.has(h))||(i=u,d())},run(n){if(!Number.isSafeInteger(n)||n<1||n>1e3||a+n>1e6)throw new Error(\"Run 1\\u20131000 trials at a time; reset after one million.\");for(let u=0;u<n;u++){let h=Math.floor(c()*t.length);o[h]++,i.has(t[h])&&l++}return a+=n,p()}}}function x(){if(customElements.get(\"wp-probability-trials\"))return;class e extends HTMLElement{#t=g();#e;#n;#i;#o;#s;#l=!1;constructor(){super(),this.#e=this.attachShadow({mode:\"open\"}),this.#e.innerHTML=`<style>\n      :host{display:block;min-width:0;color:#172235;font:15px system-ui}.panel{box-sizing:border-box;background:#fff;border:1px solid #cad2df;border-radius:10px;padding:16px;display:grid;gap:14px}fieldset{border:0;margin:0;padding:0}legend{font-weight:600;margin-bottom:8px} .choices,.buttons{display:flex;flex-wrap:wrap;gap:8px}.choices label{display:flex;gap:6px;align-items:center;padding:7px 12px;border:1px solid #cbd5e1;border-radius:7px;min-height:24px;cursor:pointer}.choices input{accent-color:#2563eb;width:17px;height:17px}button{font:inherit;padding:9px 13px;min-height:40px;border:1px solid #94a3b8;border-radius:7px;background:#f8fafc;color:#172235;cursor:pointer}button:hover{background:#e2e8f0}button:focus-visible,input:focus-visible{outline:3px solid #2563eb;outline-offset:2px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0}dl div{background:#f1f5f9;padding:10px;border-radius:6px}dt{font-size:13px;color:#475569}dd{margin:3px 0 0;font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}table{border-collapse:collapse;width:100%;font-size:13px;text-align:left}th,td{padding:5px;border-bottom:1px solid #e2e8f0}td:last-child,th:last-child{text-align:right;font-variant-numeric:tabular-nums}.meter{width:100%;height:10px;border-radius:3px;background:#e2e8f0;overflow:hidden}.bar{height:100%;background:#64748b}.selected .bar{background:#2563eb}.status{font-size:12px;color:#475569;margin:0}\n      </style><div class=\"panel\"><fieldset><legend>Choose outcomes for event A</legend><div class=\"choices\"></div></fieldset><dl></dl><div class=\"buttons\"><button data-run=\"1\">Run 1</button><button data-run=\"10\">Run 10</button><button data-run=\"100\">Run 100</button><button data-run=\"1000\">Run 1,000</button><button data-reset>Reset trials</button></div><p class=\"status\" role=\"status\">Trials start at zero.</p><table><thead><tr><th>Outcome</th><th>Observed frequency</th><th>Count</th></tr></thead><tbody></tbody></table></div>`,this.#n=this.#e.querySelector(\".choices\"),this.#i=this.#e.querySelector(\"dl\"),this.#o=this.#e.querySelector(\"tbody\"),this.#s=this.#e.querySelector(\".status\"),this.#e.querySelector(\".buttons\").addEventListener(\"click\",r=>{let t=r.target.closest(\"button\");t&&(t.hasAttribute(\"data-reset\")?this.reset():this.runTrials(Number(t.dataset.run)))}),this.#n.addEventListener(\"change\",()=>{this.#t.setTarget([...this.#n.querySelectorAll(\"input:checked\")].map(r=>r.value)),this.#r(\"Event changed. Trials reset.\"),this.#a()})}connectedCallback(){this.#c(),this.#r(\"Trials start at zero.\")}configure({outcomes:r,target:t,seed:i=null,locked:o=!1}){this.#t=g({outcomes:r,target:t,seed:i}),this.#l=!!o,this.#c(),this.#r(\"Trials start at zero.\")}get state(){return this.#t.state()}runTrials(r){try{this.#t.run(r)}catch(t){return this.#s.textContent=t.message,!1}return this.#r(\"Added \"+r+\" trials.\"),this.#a(),!0}reset(){this.#t.reset(),this.#r(\"Trials reset.\"),this.#a()}#a(){this.dispatchEvent(new CustomEvent(\"trial-change\",{bubbles:!0,composed:!0,detail:this.state}))}#c(){this.#n.replaceChildren();let r=this.state;for(let t of r.outcomes){let i=document.createElement(\"label\"),o=document.createElement(\"input\");o.type=\"checkbox\",o.value=t,o.checked=r.target.includes(t),o.disabled=this.#l,i.append(o,document.createTextNode(t)),this.#n.append(i)}}#r(r){let t=this.state;this.#s.textContent=r,this.#i.replaceChildren();let i=o=>`${(o*100).toFixed(1)}%`;for(let[o,c]of[[\"Theoretical P(A)\",`${t.target.length}/${t.outcomes.length} (${i(t.probability)})`],[\"Trials\",t.trials.toLocaleString(\"en\")],[\"Event A occurred\",t.successes.toLocaleString(\"en\")],[\"Relative frequency\",t.relativeFrequency===null?\"Not yet measured\":i(t.relativeFrequency)]]){let a=document.createElement(\"div\"),l=document.createElement(\"dt\"),d=document.createElement(\"dd\");l.textContent=o,d.textContent=c,a.append(l,d),this.#i.append(a)}this.#o.replaceChildren(),t.outcomes.forEach((o,c)=>{let a=document.createElement(\"tr\"),l=document.createElement(\"th\"),d=document.createElement(\"td\"),p=document.createElement(\"td\"),n=document.createElement(\"div\"),u=document.createElement(\"div\");l.scope=\"row\",l.textContent=o+(t.target.includes(o)?\" (A)\":\"\"),p.textContent=t.counts[c],n.className=\"meter\",n.setAttribute(\"aria-hidden\",\"true\"),u.className=\"bar\",u.style.width=(t.trials?t.counts[c]/t.trials*100:0)+\"%\",n.append(u),d.append(n),t.target.includes(o)&&(a.className=\"selected\"),a.append(l,d,p),this.#o.append(a)})}}customElements.define(\"wp-probability-trials\",e)}function b(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function v(e,{properties:s={},actions:r={},events:t={}},i){let o=new AbortController;for(let[c,a]of Object.entries(t))e.addEventListener(c,l=>{for(let[d,p]of Object.entries(a(l.detail)||{})){let n=b(p);n!==void 0&&i(d,n)}},{signal:o.signal});return{receive(c,a){let l=b(a);l!==void 0&&(Object.hasOwn(s,c)&&s[c](e,l),Object.hasOwn(r,c)&&r[c](e,l))},disconnect(){o.abort()}}}function y(e,s){let r=v(e,s,(i,o)=>{parent!==window&&parent.postMessage({name:i,value:o},\"*\")}),t=i=>{i.source===parent&&parent!==window&&i.data&&typeof i.data==\"object\"&&r.receive(i.data.name,i.data.value)};return window.addEventListener(\"message\",t),()=>{r.disconnect(),window.removeEventListener(\"message\",t)}}x();var m=JSON.parse(document.getElementById(\"probability-config\").textContent),f=document.createElement(\"wp-probability-trials\"),E=Array.isArray(m.outcomes)&&m.outcomes.every(e=>e&&typeof e==\"object\");f.configure(E?{...m,outcomes:m.outcomes.map(e=>e.label),target:m.outcomes.filter(e=>e.counts===!0).map(e=>e.label)}:m);y(f,{actions:{reset(e,s){s===!0&&e.reset()},run(e,s){typeof s==\"number\"&&e.runTrials(s)}},events:{\"trial-change\":e=>({trials:e.trials,successes:e.successes,probability:e.probability,frequency:e.relativeFrequency??-1})}});document.querySelector(\"main\").append(f);f.dispatchEvent(new CustomEvent(\"trial-change\",{detail:f.state}));})();\n</script></body></html>"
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
   "html": "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Timeline</title><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'\"><style>body{margin:8px;font:16px system-ui}main{max-width:100%}</style></head><body><main></main><script type=\"application/json\" id=\"timeline-config\">__WP_TIMELINE_CONFIG__</script><script>(()=>{function g(e={}){if(!Array.isArray(e.events)||e.events.length<2||e.events.length>12)throw new RangeError(\"Supply 2\\u201312 ordered events\");let o=(t,a)=>{if(typeof t!=\"string\"||!t.trim()||t.length>a)throw new TypeError(\"Invalid timeline text\");return t.trim()},i=e.events.map(t=>({date:o(t?.date,60),heading:o(t?.heading,120),detail:o(t?.detail,1200)})),r=0,n=t=>!Number.isInteger(t)||t<0||t>=i.length?!1:(r=t,!0);if(e.index!==void 0&&!n(e.index))throw new RangeError(\"Invalid initial index\");return{select:n,get state(){return{index:r,count:i.length,events:i.map(t=>({...t}))}}}}function p(){customElements.get(\"wp-timeline\")||customElements.define(\"wp-timeline\",class extends HTMLElement{#e;#t=[];constructor(){super(),this.attachShadow({mode:\"open\"}),this.shadowRoot.innerHTML=`<style>\n        :host{display:block;color:#182334;font:inherit;box-sizing:border-box;min-width:0}\n        *{box-sizing:border-box} .wrap{border:1px solid #c7d0da;border-radius:12px;padding:14px;background:#fff}\n        p{margin:.5em 0;line-height:1.5;overflow-wrap:anywhere}\n        .note{font-size:.875em;color:#4b5563;margin-top:0}\n        ol{list-style:none;padding:0;margin:12px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:6px}\n        button{font:inherit;cursor:pointer;color:inherit;background:#fff;border:1px solid #9baabd;border-radius:7px;min-height:44px;padding:8px;overflow-wrap:anywhere}\n        button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}\n        li button{width:100%;height:100%;text-align:left} li button span{display:block;font-size:.85em}\n        button[aria-current=step]{background:#eaf2ff;color:#153e79;border:2px solid #2563eb}\n        button:disabled{cursor:default;opacity:.5}\n        section{padding:12px;background:#f4f7fa;border-radius:8px;min-height:100px}\n        h3{margin:4px 0;font-size:1.15em;overflow-wrap:anywhere}\n        .controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:12px}\n        .controls span{font-size:.85em}\n      </style><div class=\"wrap\"><p class=\"note\">Events in chronological order, not to scale.</p><ol aria-label=\"Timeline events\"></ol><section aria-live=\"polite\" aria-atomic=\"true\"><p id=\"date\"></p><h3></h3><p id=\"detail\"></p></section><div class=\"controls\"><button type=\"button\" id=\"previous\">Previous</button><span id=\"position\"></span><button type=\"button\" id=\"next\">Next</button></div></div>`,this.shadowRoot.querySelector(\"#previous\").addEventListener(\"click\",()=>this.select(this.state.index-1)),this.shadowRoot.querySelector(\"#next\").addEventListener(\"click\",()=>this.select(this.state.index+1))}configure(e){this.#e=g(e);let o=this.shadowRoot.querySelector(\"ol\");this.#t=this.state.events.map((i,r)=>{let n=document.createElement(\"li\"),t=document.createElement(\"button\"),a=document.createElement(\"span\");return t.type=\"button\",a.textContent=i.date,t.append(a,document.createTextNode(i.heading)),t.addEventListener(\"click\",()=>this.select(r)),n.append(t),t}),o.replaceChildren(...this.#t.map(i=>i.parentElement)),this.#n()}get state(){return this.#e?.state}select(e){return this.#e?.select(e)?(this.#n(),this.dispatchEvent(new CustomEvent(\"timeline-change\",{detail:this.state,bubbles:!0,composed:!0})),!0):!1}#n(){let{index:e,count:o,events:i}=this.state,r=i[e],n=this.shadowRoot;this.#t.forEach((t,a)=>a===e?t.setAttribute(\"aria-current\",\"step\"):t.removeAttribute(\"aria-current\")),n.querySelector(\"#date\").textContent=r.date,n.querySelector(\"h3\").textContent=r.heading,n.querySelector(\"#detail\").textContent=r.detail,n.querySelector(\"#position\").textContent=`Event ${e+1} of ${o}`,n.querySelector(\"#previous\").disabled=e===0,n.querySelector(\"#next\").disabled=e===o-1}})}function c(e){if(typeof e==\"number\")return Number.isFinite(e)?e:void 0;if(typeof e==\"boolean\")return e;if(typeof e==\"string\")return e.length<=1e3?e:void 0}function x(e,{properties:o={},actions:i={},events:r={}},n){let t=new AbortController;for(let[a,l]of Object.entries(r))e.addEventListener(a,s=>{for(let[h,f]of Object.entries(l(s.detail)||{})){let u=c(f);u!==void 0&&n(h,u)}},{signal:t.signal});return{receive(a,l){let s=c(l);s!==void 0&&(Object.hasOwn(o,a)&&o[a](e,s),Object.hasOwn(i,a)&&i[a](e,s))},disconnect(){t.abort()}}}function m(e,o){let i=x(e,o,(n,t)=>{parent!==window&&parent.postMessage({name:n,value:t},\"*\")}),r=n=>{n.source===parent&&parent!==window&&n.data&&typeof n.data==\"object\"&&i.receive(n.data.name,n.data.value)};return window.addEventListener(\"message\",r),()=>{i.disconnect(),window.removeEventListener(\"message\",r)}}p();var d=document.createElement(\"wp-timeline\");d.configure(JSON.parse(document.getElementById(\"timeline-config\").textContent));m(d,{actions:{set_index(e,o){e.select(o)}},events:{\"timeline-change\":e=>({event_index:e.index,event_count:e.count})}});document.querySelector(\"main\").append(d);d.select(d.state.index);})();\n</script></body></html>"
  }
 }
};
