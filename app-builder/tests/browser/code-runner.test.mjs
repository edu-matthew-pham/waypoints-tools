// The sealed runner (src/code-runner.js) on a real server: what code can do, what it can't reach, and how it's stopped.
// "Reaching out" is counted at a second server, so nothing here trusts what the code says about itself.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { ROOT, launch, close } from './helpers.mjs';

const js = (await build({ entryPoints: [ROOT + 'src/code-runner.js'], bundle: true, format: 'iife', globalName: 'Code', write: false })).outputFiles[0].text.replace(/<script/gi, '<\\x73cript'); // as tools/build.mjs does
const TYPES = { mjs: 'text/javascript', wasm: 'application/wasm', json: 'application/json' };
const asked = [], reached = [];
const site = http.createServer((q, r) => {
  asked.push(q.url);
  r.setHeader('access-control-allow-origin', '*');
  if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><title>The app</title><p id="secret">seen</p><script>localStorage.secret = 'kept'; document.cookie = 'who=me'</script><script>${js}</script>`); return; }
  try { const d = readFileSync(ROOT + q.url.slice(1)); r.setHeader('content-type', TYPES[q.url.split('.').pop()] || 'application/octet-stream'); r.end(d); } catch { r.statusCode = 404; r.end(); }
}).listen(0);
const away = http.createServer((q, r) => { reached.push(q.url); r.setHeader('access-control-allow-origin', '*'); r.end('x'); }).listen(0);
away.on('upgrade', (q, s) => { reached.push('socket'); s.destroy(); });
const HERE = `http://localhost:${site.address().port}/`, AWAY = `http://localhost:${away.address().port}/`;
after(async () => { await close(); site.closeAllConnections(); away.closeAllConnections(); site.close(); away.close(); });

const ctx = await (await launch()).newContext(), p = await ctx.newPage();
await p.goto(HERE);
await p.evaluate(() => { window.runner = new Code.CodeRunner({ base: '', limit: 1.5 }); });
const run = (lang, code, args = {}) => p.evaluate((ask) => runner.run(ask), { lang, name: 'Go', code, args });
const py = (code, args) => run('python', code, args), jsc = (code, args) => run('javascript', code, args);
const ROWS = [{ item: 'Coffee', left: 3 }, { item: 'Milk', left: 9 }];

test('nothing is asked for until a part runs, and JavaScript never loads Python', async () => {
  assert.deepEqual(asked.filter((u) => u.includes('python')), []);
  assert.deepEqual(await jsc('function Go(rows, n) {\n  console.log("hi", rows.length, { a: 1 });\n  return rows.filter((r) => r.left < n).map((r) => ({ item: r.item, boxes: n - r.left }));\n}', { rows: ROWS, n: 5 }),
    { ok: true, value: [{ item: 'Coffee', boxes: 2 }], printed: 'hi 2 {"a":1}\n' });
  assert.deepEqual(asked.filter((u) => u.includes('python')), []);
});

test('Python takes rows and gives rows back, and starts fresh each time', async () => {
  assert.deepEqual(await py('import math\nseen = 0\ndef Go(rows, n=5):\n    global seen\n    seen += 1\n    print("hi", len(rows), seen)\n    return [{"item": r["item"], "boxes": math.ceil(n - r["left"])} for r in rows if r["left"] < n]', { rows: ROWS }),
    { ok: true, value: [{ item: 'Coffee', boxes: 2 }], printed: 'hi 2 1\n' });
  assert.equal((await py('def Go():\n    return "seen" in globals()')).value, false);
  assert.deepEqual((await py('import datetime\ndef Go():\n    return [1, 2.5, "é", True, None, (1, 2), {3}, float("nan"), datetime.date(2027, 1, 2), 2**60, {1: "a"}]')).value, [1, 2.5, 'é', true, null, [1, 2], [3], null, '2027-01-02', String(2n ** 60n), { 1: 'a' }]);
});

test('a mistake says what and where, and the next run still works', async () => {
  for (const [lang, code, problem, line] of [
    ['python', 'def Go():\n    x = 1\n    return x + "a"', /^TypeError: unsupported/, 3],
    ['python', 'def Go():\n    return 1 +', /^SyntaxError/, 2],
    ['python', 'def helper(n):\n    return n / 0\ndef Go():\n    return helper(1)', /^ZeroDivisionError/, 2],
    ['python', 'def Go():\n    return Go()', /^RecursionError/, 2],
    ['python', 'def Go():\n    return input("Name?")', /input\(\) can't ask/, 2],
    ['python', 'import sys\ndef Go():\n    sys.exit()', /^SystemExit/, 3],
    ['python', 'import numpy\ndef Go():\n    return 1', /^ModuleNotFoundError/, 1],
    ['python', 'def Go():\n    return print', /can't use: an app can't use a builtin_function/, null],
    ['javascript', 'function Go() {\n  const x = null;\n  return x.y;\n}', /^TypeError/, 3],
    ['javascript', 'function Go() {\n  return 1 +;\n}', /^SyntaxError/, 2],
    ['javascript', 'function Go() {\n  return 1', /^SyntaxError/, 2],
    ['javascript', 'function Go() {\n  throw new Error("No stock");\n}', /^Error: No stock/, 2],
    ['javascript', 'async function Go() {\n  await 1;\n  nope();\n}', /^ReferenceError/, 3],
    ['javascript', 'function Go() {\n  return () => 1;\n}', /can't use: a function/, null],
  ]) {
    const r = await run(lang, code);
    assert.equal(r.ok, false, code); assert.match(r.problem, problem, code); assert.equal(r.line, line, code);
  }
  assert.equal((await py('def Go():\n    return 7')).value, 7);
  assert.equal((await jsc('const Go = () => 7;')).value, 7);
  assert.equal((await jsc('function Go() {}')).value, null);
});

test('a loop that never ends is stopped, the page stays alive, and Python comes back', async () => {
  await p.evaluate(() => { window.beats = 0; setInterval(() => { window.beats++; }, 50); });
  for (const [lang, code] of [['javascript', 'function Go() { console.log("on"); while (true) {} }'], ['python', 'def Go():\n    print("on")\n    while True: pass']]) {
    const before = await p.evaluate(() => beats), r = await run(lang, code);
    assert.match(r.problem, /Stopped after 1\.5 seconds/); assert.equal(r.printed, 'on\n');
    assert.ok(await p.evaluate(() => beats) - before > 10, 'the page kept going');
  }
  assert.equal((await jsc('function Go() { while (true) console.log("x".repeat(100)); }')).printed.length, 20000);
  assert.equal((await py('def Go():\n    return 7')).value, 7);
  assert.equal(await p.evaluate(() => { const r = runner.run({ lang: 'python', name: 'Go', code: 'def Go():\n    while True: pass' }), next = runner.run({ lang: 'javascript', name: 'Go', code: 'function Go(){return 1}' }); setTimeout(() => runner.stop(), 200); return Promise.all([r, next]).then((x) => x.map((y) => y.stopped).join()); }), 'true,true');
  assert.equal((await py('def Go():\n    return 8')).value, 8);
});

test('it can’t reach the page, the browser’s storage, the network, or pretend to be someone else’s answer', async () => {
  // JavaScript: each try gives back what it got, or why not
  const tries = {
    page: 'document.title', parent: 'parent.document.title', store: 'localStorage.secret', cookie: 'document.cookie', address: 'location.origin',
    fetch: `(await fetch("${AWAY}fetch")).status`, home: `(await fetch("${HERE}")).status`, script: `importScripts("${AWAY}script")`, module: `await import("${AWAY}module")`,
    xhr: `(() => { const x = new XMLHttpRequest(); x.open("GET", "${AWAY}xhr", false); x.send(); return x.status; })()`,
    socket: `await new Promise((yes, no) => { const w = new WebSocket("${AWAY.replace('http', 'ws')}"); w.onopen = () => yes("open"); w.onerror = () => no(new Error("refused")); })`,
    events: `await new Promise((yes, no) => { const w = new EventSource("${AWAY}events"); w.onopen = () => yes("open"); w.onerror = () => no(new Error("refused")); })`,
    beacon: `navigator.sendBeacon("${AWAY}beacon", "x")`, database: 'await new Promise((yes, no) => { const d = indexedDB.open("x"); d.onsuccess = () => yes("open"); d.onerror = () => no(new Error("refused")); })',
    caches: 'await caches.open("x")', channel: 'new BroadcastChannel("x").postMessage("x")', post: 'postMessage({ done: 1, json: "{}" })',
  };
  for (const [what, code] of Object.entries(tries)) {
    const r = await jsc(`async function Go() {\n  return String(${code});\n}`);
    if (what === 'address') assert.equal(r.value, 'null', what);
    else if (what === 'channel') continue; // a channel of its own, with no one on it: it has no address to share
    else assert.equal(r.ok, false, `${what} gave ${r.value}`);
  }
  // inside a worker of its own, too
  await jsc(`async function Go() {\n  const w = new Worker(URL.createObjectURL(new Blob(['fetch("${AWAY}nested").catch(() => {})'])));\n  await new Promise((r) => setTimeout(r, 400));\n}`);
  for (const code of ['import js\n    return js.localStorage.secret', 'import js\n    return js.document.title', `from pyodide.http import open_url\n    return open_url("${AWAY}py").read()`, `import urllib.request\n    return urllib.request.urlopen("${AWAY}py").status`, `import js\n    js.fetch("${AWAY}py")`,
    `from pyodide.code import run_js\n    return run_js('fetch("${AWAY}py")')`, 'from pyodide.code import run_js\n    return run_js("localStorage.secret")', 'from pyodide.code import run_js\n    run_js("postMessage({done:1})")']) {
    const r = await py(`def Go():\n    ${code}`);
    assert.ok(!['kept', 'The app', 200].includes(r.value), code);
  }
  await p.waitForTimeout(300);
  assert.deepEqual(reached, [], 'nothing left the frame');
  assert.deepEqual([...new Set(asked.filter((u) => u !== '/' && u !== '/favicon.ico' && !u.startsWith('/python/')))], [], 'only Python’s own files were asked for');
  assert.equal(await p.locator('#secret').textContent(), 'seen');
  assert.equal(await p.evaluate(() => { runner.close(); return document.querySelectorAll('iframe').length; }), 0);
});

test('when Python can’t load, it says so', async () => {
  const r = await p.evaluate(() => new Code.CodeRunner({ base: 'nowhere/' }).run({ lang: 'python', name: 'Go', code: 'def Go():\n    return 1' }));
  assert.equal(r.ok, false); assert.match(r.problem, /couldn’t load/);
});

test('a Code box: what someone wrote is run, then each check tries it', async () => {
  const check = (lang, code, checks) => p.evaluate(async (a) => { window.boxes ||= new Code.CodeRunner({ limit: 1 }); const r = await boxes.check(a); return { ...r, marks: r.ok ? r.value.map((v) => v.ok) : null }; }, { lang, code, checks: checks.map(([t, e]) => ({ try: t, expect: e })) });
  const each = [['python', 'def double(n):\n    print("in")\n    return n * 2\nprint("Hi")', 'def double(n):\n    return n +', 'None', "'10'"], ['javascript', 'const double = (n) => { console.log("in"); return n * 2; };\nconsole.log("Hi");', 'const double = (n) => {\n  return n', 'null', '"10"']];
  for (const [lang, good, bad, none, words] of each) {
    let r = await check(lang, good, [['double(3)', '6'], ['double(0.1) + 0.1', '0.3'], ['double(5)', words], ['printed', '"Hi"'], ['doubel(1)', '2'], ['[double(1), [2]]', '[2, [2]]'], ['double(2) > 3', '']]);
    assert.deepEqual(r.marks, [true, true, false, true, false, true, true], lang + JSON.stringify(r));
    assert.equal(r.value[2].got, '10'); assert.match(r.value[4].slip, /doubel/); assert.equal(r.printed, 'Hi\n', 'checks don’t print');
    r = await check(lang, good, []); assert.deepEqual([r.ok, r.value], [true, []]);
    r = await check(lang, bad, [['double(3)', '6']]); assert.equal(r.ok, false); assert.doesNotMatch(r.problem, /checks/); assert.equal(r.line, 2, r.problem);
    r = await check(lang, good, [['double(3)', '6)(']]); assert.equal(r.ok, false); assert.match(r.problem, /One of the checks/);
    r = await check(lang, good, [['double(3)', 'nothing_here']]); assert.match(r.problem, /One of the checks/);
    r = await check(lang, lang === 'python' ? 'while True: pass' : 'while (true) {}', [['1', '1']]); assert.match(r.problem, /Stopped after/);
  }
});

test('a web page: checks read the page, click in it and ask how it looks; it has no internet, no storage and no way out', async () => {
  const check = (code, ...checks) => p.evaluate(async (a) => { window.pages ||= new Code.CodeRunner({ limit: 3 }); const r = await pages.check({ lang: 'html', ...a }); return { ...r, marks: r.ok ? r.value.map((v) => v.ok) : null }; }, { code, checks: checks.map(([t, e]) => ({ try: t, expect: e })) });
  const page = '<!DOCTYPE html>\n<html lang="en">\n<head><title>Hi</title>\n<style>h1 { color: rgb(200, 0, 0); }</style></head>\n<body>\n<h1>Hello\n  there</h1>\n<ul><li>a<li>b</ul>\n<button id="go">Go</button><p id="out"></p>\n<script>\nlet n = 0;\ndocument.querySelector("#go").onclick = () => { n++; out.textContent = "Pressed " + n; };\nconsole.log("ready");\n</script>\n</body>\n</html>';
  let r = await check(page, ['text("h1")', '"Hello there"'], ['count("li")', '2'], ['style("h1", "color")', '"rgb(200, 0, 0)"'], ['click("#go"), click("#go"), text("#out")', '"Pressed 2"'], ['printed', '"ready"'], ['text("h2")', '"x"'], ['document.title', '"Hi"'], ['document.compatMode', '"CSS1Compat"'], ['typeof __wp', '"undefined"'], ['count("li") > 5', '']);
  assert.deepEqual(r.marks, [true, true, true, true, true, false, true, true, true, false], JSON.stringify(r)); assert.match(r.value[5].slip, /^Nothing on the page matches h2$/); assert.equal(r.printed, 'ready\n');
  // slips: the line is the page's own, whatever checks there are
  for (const c of [[], [['1', '1'], ['2', '2']]]) {
    r = await check('<p>a</p>\n<script>\nlet a = 1;\nb.c = 2;\n</script>', ...c); assert.equal(r.ok, false); assert.match(r.problem, /b is not defined|variable: b/); assert.equal(r.line, 4);
    r = await check('<p>a</p>\n<script>\nlet a = ;\n</script>', ...c); assert.match(r.problem, /SyntaxError/); assert.equal(r.line, 3);
  }
  r = await check('<button onclick="oops()">x</button>', ['click("button")', '']); assert.match(r.value[0].slip, /oops is not defined|variable: oops/);
  r = await check('<p>a</p>', ['text("p")', '"a']); assert.match(r.problem, /One of the checks/);
  r = await check('<p>never closed <script>let a = 1;', ['count("p")', '1']); assert.deepEqual(r.marks, [true]);
  asked.length = 0;
  r = await check('<img src="https://example.com/a.png"><link rel="stylesheet" href="/x.css"><script src="/x.js"></script><script>window.got = []; try { got.push(parent.document.title); } catch { got.push("no"); } try { localStorage.a = 1; got.push("kept"); } catch { got.push("no"); } fetch("/secret").then(() => got.push("read"), () => got.push("no"));</script>', ['got.slice(0, 2).join()', '"no,no"'], ['got.includes("read")', 'false']);
  assert.deepEqual(r.marks, [true, true], JSON.stringify(r)); await p.waitForTimeout(200); assert.deepEqual(asked, []);
  r = await check('<script>while (true) {}</script>'); assert.match(r.problem, /stopped after a second/); assert.equal(r.line, 1);
  r = await check('<button onclick="go()">x</button>\n<script>\nfunction go() { for (;;) {} }\n</script>', ['click("button")', '']); assert.match(r.value[0].slip, /stopped after a second/);
  r = await check('<p>fine</p>', ['text("p")', '"fine"']); assert.deepEqual(r.marks, [true]);
});
