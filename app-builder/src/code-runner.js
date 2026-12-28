// Runs an app's code parts (core/code-parts.js), sealed off from the app and from the page it's on.
//
// The code runs in a worker, inside a frame that has no address of its own (sandbox without allow-same-origin). So it can't
// reach the page, what this site keeps in the browser, or who's signed in. The frame's own rules (its Content-Security-Policy)
// let it load Python from one folder of this site and nothing else, so it can't send anything anywhere either.
// Values go in as JSON and come out as JSON. A run that takes too long is stopped by throwing the whole frame away.
//
// Nothing is loaded until a part runs. Python is about 6 MB the first time, and the browser keeps it.
export const PYTHON = 'python/314.0.7/';
export const LIMIT = 5; // seconds a run may take
import { checkedPage } from './core/code-page.js';
const LOADING = 90, MOST = 20000, BIGGEST = 5_000_000;

// ---- inside the frame ----

// Python's side: runs the code fresh each time, and says what went wrong and on which line
const HELPER = `
import builtins, contextlib, io, json, math, sys, traceback
def _wp_plain(v, deep=0):
    if deep > 20: raise TypeError("it's too many layers deep")
    if v is None or isinstance(v, (bool, str)): return v
    if isinstance(v, int): return v if abs(v) < 2 ** 53 else str(v)
    if isinstance(v, float): return v if v - v == 0 else None
    if isinstance(v, dict): return {str(k): _wp_plain(x, deep + 1) for k, x in v.items()}
    if isinstance(v, (list, tuple, set, frozenset)): return [_wp_plain(x, deep + 1) for x in v]
    if hasattr(v, "isoformat"): return v.isoformat()
    raise TypeError("an app can't use a " + type(v).__name__)
def _wp_input(*a): raise RuntimeError("input() can't ask anyone here. Give the function the value instead")
builtins.input = _wp_input
def _wp_wrong(e):
    line = e.lineno if isinstance(e, SyntaxError) and e.filename == "<your code>" else None
    for f in traceback.extract_tb(e.__traceback__):
        if f.filename == "<your code>": line = f.lineno
    said = e.msg if isinstance(e, SyntaxError) else str(e)
    return json.dumps({"problem": type(e).__name__ + (": " + said if said else ""), "line": line})
def _wp_run(code, name, args):
    space = {"__name__": "__main__", "__builtins__": builtins}
    sys.setrecursionlimit(400)
    try:
        exec(compile(code, "<your code>", "exec"), space)
        out = space[name](**json.loads(args))
    except BaseException as e: return _wp_wrong(e)
    try:
        return json.dumps({"value": _wp_plain(out)})
    except TypeError as e:
        return json.dumps({"problem": name + " gave back something the app can't use: " + str(e) + ". Give back a number, text, True or False, a list, or a list of rows"})
# A Code box: runs what someone wrote, then each check: does \`try\` give what \`expect\` gives?
class _wp_Tee(io.StringIO):
    def write(self, t):
        sys.__stdout__.write(t)
        return super().write(t)
def _wp_same(a, b):
    if isinstance(a, bool) or isinstance(b, bool): return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)): return a == b or math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    if isinstance(a, (list, tuple)) and type(a) is type(b): return len(a) == len(b) and all(map(_wp_same, a, b))
    return a == b
def _wp_said(e): return type(e).__name__ + (": " + str(e) if str(e) else "")
def _wp_check(code, checks):
    space = {"__name__": "__main__", "__builtins__": builtins}
    sys.setrecursionlimit(400)
    out = _wp_Tee()
    try:
        with contextlib.redirect_stdout(out): exec(compile(code, "<your code>", "exec"), space)
    except BaseException as e: return _wp_wrong(e)
    space["printed"] = out.getvalue().strip()
    found = []
    for c in json.loads(checks):
        with contextlib.redirect_stdout(io.StringIO()):
            try: want = eval(c["expect"], space) if c["expect"].strip() else True
            except BaseException as e: return json.dumps({"problem": "One of the checks can't be read: " + c["expect"] + " (" + _wp_said(e) + ")"})
            try:
                got = eval(c["try"], space)
                found.append({"ok": bool(_wp_same(got, want)), "got": repr(got)[:300]})
            except BaseException as e: found.append({"ok": False, "got": "", "slip": _wp_said(e)[:300], "line": json.loads(_wp_wrong(e)).get("line")})
    return json.dumps({"value": found})
(_wp_run, _wp_check)
`;
// say() is taken before any of the app's code runs, and the usual ways to it are closed, so a run's only messages are ours
const SAY = 'const say=self.postMessage.bind(self);let left=' + MOST + ';const print=(t)=>{if(left>0){t=String(t).slice(0,left);left-=t.length;say({out:t})}};delete self.postMessage;delete DedicatedWorkerGlobalScope.prototype.postMessage;for(let o=self;o;o=Object.getPrototypeOf(o))delete o.caches;';
const pythonWorker = (from) => `(async()=>{${SAY}
try{const {loadPyodide}=await import(${JSON.stringify(from + 'pyodide.mjs')});
const py=await loadPyodide({indexURL:${JSON.stringify(from)},jsglobals:Object.create(null)});
py.setStdout({batched:(t)=>print(t+"\\n")});py.setStderr({batched:(t)=>print(t+"\\n")});
const [run,check]=py.runPython(${JSON.stringify(HELPER)});
self.onmessage=({data:m})=>{left=${MOST};say({started:m.id});try{say({done:m.id,json:m.checks?check(m.code,m.checks):run(m.code,m.name,m.args)})}catch(e){say({done:m.id,json:JSON.stringify({problem:"Python stopped: "+String(e&&e.message).split("\\n").filter(Boolean).pop()}),broken:true})}};
say({ready:true})}catch(e){say({cannot:String(e&&e.message||e)})}})()`;
const SAME = `check(list){quiet=true;const same=(a,b)=>{if(typeof a==="number"&&typeof b==="number")return Object.is(a,b)||a===b||Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));if(!a||!b||typeof a!=="object"||typeof b!=="object")return a===b;const x=Object.keys(a),y=Object.keys(b);return Array.isArray(a)===Array.isArray(b)&&x.length===y.length&&x.every((k)=>k in b&&same(a[k],b[k]))};
const said=(e)=>e&&e.name?e.name+": "+e.message:String(e),shown=(v)=>String(typeof v==="string"?J(v):typeof v==="function"?"a function":v&&typeof v==="object"?J(v):v).slice(0,300),printed=all.trim(),value=[];
for(const [run,want,text] of list){let w;try{w=want(printed)}catch(e){return say({done:ID,json:J({problem:"One of the checks can't be read: "+text+" ("+said(e)+")"})})}try{const got=run(printed);value.push({ok:same(got,w),got:shown(got)})}catch(e){const m=/blob:[^\\s)]*?:(\\d+):\\d+/.exec(e&&e.stack||"");value.push({ok:false,got:"",slip:said(e).slice(0,300),line:m?+m[1]:null})}}
say({done:ID,json:J({value})})}`.replace(/\n/g, '');
// JavaScript's side: the code is the worker, so the browser's own messages have the right line numbers. Everything of ours
// is on its first line, or after its last.
const jsWorker = ({ id, code, name, args, checks }) => `const __wp=(()=>{${SAY}
`.replace(/\n/g, '') + `const show=(v)=>{if(typeof v==="string")return v;try{return JSON.stringify(v)??String(v)}catch{return String(v)}};for(const k of ["log","info","warn","error","debug"])console[k]=(...a)=>{const t=a.map(show).join(" ")+"\\n";if(!quiet){all+=t.slice(0,99999);print(t)}};let quiet=false,all="";say({started:${id}});const J=JSON.stringify,P=JSON.parse;return{args:P(${JSON.stringify(args)}),done(v){let bad="";const t=J({value:v===undefined?null:v},(k,x)=>{if(typeof x==="function"||typeof x==="symbol")bad=typeof x;if(x instanceof Map)return Object.fromEntries(x);if(x instanceof Set)return[...x];return typeof x==="bigint"?String(x):x});say({done:${id},json:bad?J({problem:${JSON.stringify(name)}+" gave back something the app can't use: a "+bad}):t})},failed(e){const s=e&&e.stack||"",m=/blob:[^\\s)]*?:(\\d+):\\d+/.exec(s);say({done:${id},json:J({problem:e&&e.name?e.name+": "+e.message:String(e),line:m?+m[1]:null})})},${checks ? SAME.replace(/ID/g, id) : ''}}})();${code}
${checks ? `;__wp.check([${checks.map((c) => `[(printed)=>(${c.try}\n),(printed)=>(${c.expect.trim() || 'true'}\n),${JSON.stringify(c.expect)}]`).join(',')}])` : `;try{Promise.resolve(${name}(...__wp.args)).then(__wp.done).catch(__wp.failed)}catch(e){__wp.failed(e)}`}`;

const inScript = (text) => JSON.stringify(text).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const frameHtml = (worker, from) => `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:${from ? ` 'wasm-unsafe-eval' ${from}` : ''}; worker-src blob:; connect-src ${from || "'none'"}"><script>
const code=${inScript(worker)},w=new Worker(URL.createObjectURL(new Blob([code],{type:"text/javascript"})));let n=0;
// Firefox and Safari don't say what's wrong with code it can't read, so it's read again here, inside a function that never runs
const why=()=>{let found=null;const hear=(e)=>{e.preventDefault();found={crashed:e.message,line:e.lineno||null}};addEventListener("error",hear);const s=document.createElement("script");s.textContent="(()=>{"+code+"\\n})";document.head.append(s);removeEventListener("error",hear);return found};
w.onmessage=(e)=>{if(n++<50000)parent.postMessage(e.data,"*")};w.onerror=(e)=>{e.preventDefault();parent.postMessage(e.message&&e.message!=="Script error."?{crashed:e.message,line:e.lineno||null}:why()||{crashed:"The code could not start",line:null},"*")};
addEventListener("message",(e)=>{if(e.source===parent)w.postMessage(e.data)});
</script>`;

// ---- outside it ----

class Sealed {
  constructor(worker, from, hear, page = null) {
    this.el = document.createElement('iframe');
    this.el.setAttribute('sandbox', 'allow-scripts');
    this.el.setAttribute('aria-hidden', 'true'); this.el.tabIndex = -1; this.el.title = 'Runs this app’s code'; this.el.hidden = !page;
    if (page) this.el.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:600px;border:0;opacity:0;pointer-events:none'; // out of sight, but laid out, as checks ask how things look
    // a data: address, not srcdoc: Safari only says "Script error." about a mistake in a sealed srcdoc
    this.el.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(page ?? frameHtml(worker, from));
    this.hear = (e) => { if (e.source === this.el.contentWindow && e.data && typeof e.data === 'object') hear(e.data); };
    addEventListener('message', this.hear);
    document.body.append(this.el);
  }
  send(m) { this.el.contentWindow?.postMessage(m, '*'); }
  close() { removeEventListener('message', this.hear); this.el.remove(); }
}

const plainProblem = (t) => String(t).replace(/^Uncaught /, '');
function answer(json) {
  if (typeof json !== 'string') return { ok: false, problem: 'The code gave no answer.' };
  if (json.length > BIGGEST) return { ok: false, problem: 'The code gave back too much for an app to hold.' };
  let r; try { r = JSON.parse(json); } catch { return { ok: false, problem: 'The code gave no answer.' }; }
  return r?.problem ? { ok: false, problem: String(r.problem).slice(0, 2000), line: Number.isInteger(r.line) && r.line > 0 ? r.line : null } : { ok: true, value: r?.value ?? null };
}

// Runs one part at a time, in the order asked. base: where App Builder's files are, ending in /
//   run({ lang, name, code, args, params }) -> { ok: true, value, printed } | { ok: false, problem, line, printed }
// args: { param: value }. params: their order. It always answers, and never throws.
export class CodeRunner {
  constructor({ base = '', limit = LIMIT } = {}) { this.base = base; this.limit = limit; this.python = null; this.queue = Promise.resolve(); this.count = 0; this.stopping = null; }
  get from() { return new URL(this.base + PYTHON, document.baseURI).href; }

  // Python takes a second or two to start, so an app that has some gets it going as it opens
  warm() {
    if (this.python) return this.python.ready;
    const p = this.python = { ready: null, frame: null, hear: null };
    p.ready = new Promise((yes, no) => {
      const fail = (why) => { clearTimeout(timer); if (this.python === p) this.#dropPython(); no(new Error(why)); };
      const timer = setTimeout(() => fail('Python took too long to load. Check the internet connection, and try again.'), LOADING * 1000);
      p.fail = fail;
      p.frame = new Sealed(pythonWorker(this.from), this.from, (m) => {
        if (m.ready) { clearTimeout(timer); yes(); } else if (m.cannot || (m.crashed && !p.hear)) fail('Python couldn’t load. It needs the internet the first time.');
        else p.hear?.(m);
      });
    });
    p.ready.catch(() => {});
    return p.ready;
  }
  #dropPython() { this.python?.frame?.close(); this.python = null; }

  // A Code box: runs what someone wrote, then tries each check. The same answer as run(), with value: [{ ok, got, slip? }],
  // one for each of checks: [{ try, expect }], both written in the same language
  async check({ lang, code, checks = [] }) {
    const r = await this.run({ lang, name: '', code, checks });
    if (r.ok || !r.past || !checks.length) return r;
    // it stopped after the code's own last line: is that a bracket left open, or a check that can't be read?
    const alone = await this.run({ lang, name: '', code, checks: [] });
    return alone.ok ? { ...r, problem: `One of the checks can’t be read: ${r.problem}`, line: null } : alone;
  }
  run(ask) {
    const mine = this.epoch, next = this.queue.then(() => (mine === this.epoch ? this.#one(ask) : { ok: false, stopped: true, problem: 'The app stopped.', printed: '' }));
    this.queue = next.catch(() => {});
    return next;
  }
  async #one({ lang, name, code, args = {}, params = Object.keys(args), checks }) {
    const id = ++this.count, epoch = this.epoch; let json;
    try { json = JSON.stringify(lang === 'python' ? args : params.map((p) => args[p])); } catch { return { ok: false, problem: 'Those values can’t be given to code.', printed: '' }; }
    if (lang === 'python') {
      try { await this.warm(); } catch (e) { return { ok: false, problem: e.message, printed: '' }; }
      if (epoch !== this.epoch) return { ok: false, stopped: true, problem: 'The app stopped.', printed: '' };
    }
    return new Promise((resolve) => {
      let printed = '', frame = null, timer = 0;
      const end = (r, broken) => {
        clearTimeout(timer); this.stopping = null;
        if (lang !== 'python') frame?.close(); else if (broken) this.#dropPython(); else if (this.python) this.python.hear = null;
        resolve({ ...r, printed });
      };
      const wait = () => { clearTimeout(timer); timer = setTimeout(() => end({ ok: false, problem: `Stopped after ${this.limit} seconds. Is there a loop that never ends?`, line: null }, true), this.limit * 1000); };
      const last = code.split('\n').length;
      const hear = (m) => {
        if (m.started === id) wait();
        else if (typeof m.out === 'string') printed = (printed + m.out).slice(0, MOST);
        else if (m.done === id) end(answer(m.json), m.broken);
        else if (m.crashed) end({ ok: false, problem: plainProblem(m.crashed), line: m.line ? Math.min(m.line, last) : null, past: m.line > last }, true);
      };
      this.stopping = () => end({ ok: false, stopped: true, problem: 'The app stopped.', line: null }, true);
      wait();
      if (lang === 'python') { this.python.hear = hear; this.python.frame.send({ id, code, name, args: json, checks: checks && JSON.stringify(checks) }); }
      else if (lang === 'html') frame = new Sealed(null, '', hear, checkedPage({ id, code, checks: checks || [], same: SAME.replace(/ID/g, id), most: MOST }));
      else frame = new Sealed(jsWorker({ id, code, name, args: json, checks }), '', hear);
    });
  }

  // The app stopped: end what's running and what's waiting. Python stays loaded, unless it was busy
  stop() { this.epoch++; this.stopping?.(); }
  close() { this.stop(); this.#dropPython(); }
  epoch = 0;
}
