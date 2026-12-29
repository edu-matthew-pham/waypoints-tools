```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tool hire</title>
<style>
  :root { --ink:#1d2430; --muted:#5b6474; --line:#d6dbe3; --bg:#f4f6f9; --card:#ffffff; --accent:#1f6feb; --late:#b42318; --ok:#067647; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; background:var(--bg); color:var(--ink); font-size:16px; line-height:1.4; }
  header { background:var(--ink); color:#fff; padding:14px 20px; }
  header h1 { margin:0; font-size:20px; font-weight:600; }
  main { max-width:720px; margin:0 auto; padding:16px; }
  .screen { display:none; }
  .screen.on { display:block; }
  h2 { font-size:18px; margin:6px 0 12px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px; margin-bottom:14px; }
  .stats { display:flex; gap:12px; flex-wrap:wrap; margin-bottom:14px; }
  .stat { flex:1 1 200px; background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  .label { display:block; font-size:13px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; margin-bottom:4px; }
  .value { display:block; font-size:24px; font-weight:600; }
  .value.small { font-size:18px; }
  .value.late { color:var(--late); }
  .value.ok { color:var(--ok); }
  .field { display:flex; flex-direction:column; margin-bottom:12px; }
  .field label { font-size:14px; color:var(--muted); margin-bottom:4px; }
  input[type=text] { font:inherit; padding:10px 12px; border:1px solid #9aa4b5; border-radius:8px; background:#fff; color:var(--ink); }
  input[type=text]:focus { outline:2px solid var(--accent); outline-offset:1px; }
  input.bad { border-color:var(--late); background:#fff4f2; }
  .hint { font-size:13px; color:var(--muted); margin-top:4px; }
  .btns { display:flex; gap:10px; flex-wrap:wrap; margin-top:6px; }
  button { font:inherit; padding:10px 16px; border-radius:8px; border:1px solid #9aa4b5; background:#fff; color:var(--ink); cursor:pointer; }
  button.primary { background:var(--accent); border-color:var(--accent); color:#fff; }
  button.danger { color:var(--late); border-color:#f0b4ad; }
  .head, ul.list li button { display:grid; grid-template-columns:2fr 1.4fr 1fr; gap:10px; }
  .head { font-size:13px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; padding:6px 12px; }
  ul.list { list-style:none; margin:0; padding:0; }
  ul.list li { border-top:1px solid var(--line); }
  ul.list li button { width:100%; text-align:left; border:none; border-radius:0; background:none; padding:12px; font-size:16px; }
  ul.list li button:hover, ul.list li button:focus { background:#eef4ff; }
  ul.list li.empty { padding:12px; color:var(--muted); }
  .msg { min-height:22px; color:var(--late); font-size:14px; margin:4px 0 8px; }
  @media (max-width:520px) { .head, ul.list li button { grid-template-columns:1.6fr 1.2fr 1fr; font-size:14px; } }
</style>
</head>
<body>
<header><h1>Tool hire</h1></header>
<main>

  <section class="screen on" id="screenHires">
    <h2>Hires</h2>
    <div class="stats">
      <div class="stat"><span class="label">Total to collect</span><span class="value" id="total">$0</span></div>
      <div class="stat"><span class="label">Late count</span><span class="value" id="lateCount">0 late</span></div>
    </div>

    <div class="card">
      <div class="field">
        <label for="today">Today</label>
        <input type="text" id="today" placeholder="e.g. 6 May" autocomplete="off">
        <span class="hint">Type a day and month, like 6 May. Blank uses the real date.</span>
      </div>
    </div>

    <div class="card">
      <h2>Late today</h2>
      <div class="head"><span>Tool</span><span>Who</span><span>Late fee</span></div>
      <ul class="list" id="lateList"></ul>
    </div>

    <div class="card">
      <h2>Out now</h2>
      <div class="head"><span>Tool</span><span>Who</span><span>Due back</span></div>
      <ul class="list" id="outList"></ul>
    </div>

    <div class="btns"><button class="primary" id="newBtn" type="button">New hire</button></div>
  </section>

  <section class="screen" id="screenHire">
    <h2>Hire</h2>
    <div class="card">
      <div class="field">
        <label for="tool">Tool</label>
        <input type="text" id="tool" autocomplete="off">
      </div>
      <div class="field">
        <label for="who">Who</label>
        <input type="text" id="who" autocomplete="off">
      </div>
      <div class="field">
        <label for="due">Due back</label>
        <input type="text" id="due" placeholder="e.g. 3 May" autocomplete="off">
      </div>
      <div class="field">
        <label for="returned">Returned on</label>
        <input type="text" id="returned" placeholder="Blank means today" autocomplete="off">
      </div>
    </div>

    <div class="card">
      <div class="stats" style="margin-bottom:12px">
        <div class="stat"><span class="label">Days late</span><span class="value" id="daysLate">0</span></div>
        <div class="stat"><span class="label">Late fee</span><span class="value" id="lateFee">$0</span></div>
      </div>
      <div><span class="label">Late warning</span><span class="value small" id="warning">No due back day yet</span></div>
    </div>

    <div class="msg" id="hireMsg"></div>
    <div class="btns">
      <button class="primary" id="saveBtn" type="button">Save</button>
      <button class="danger" id="returnedBtn" type="button">Returned</button>
      <button id="backBtn" type="button">Back</button>
    </div>
  </section>

</main>
<script>
(function () {
  'use strict';

  var RATE = 15;
  var KEY = 'tool-hire-v1';
  var MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  var MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var THIS_YEAR = new Date().getFullYear();

  var SAMPLE = [
    { id: 'ex1', tool: 'Hedge trimmer', who: 'Priya', due: '2026-05-03' },
    { id: 'ex2', tool: 'Floor sander', who: 'Tom', due: '2026-05-10' }
  ];

  var state = { today: '', hires: [] };
  var editId = null;

  function $(id) { return document.getElementById(id); }
  var el = {
    total: $('total'), lateCount: $('lateCount'), today: $('today'),
    lateList: $('lateList'), outList: $('outList'),
    tool: $('tool'), who: $('who'), due: $('due'), returned: $('returned'),
    daysLate: $('daysLate'), lateFee: $('lateFee'), warning: $('warning'), hireMsg: $('hireMsg')
  };

  /* ---------- dates ---------- */

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function isoOf(y, m, d) {
    var t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return y + '-' + pad(m) + '-' + pad(d);
  }

  function monthDate(day, name, year) {
    var i = MONTHS.indexOf(name.slice(0, 3));
    if (i < 0) return null;
    return isoOf(year ? +year : THIS_YEAR, i + 1, day);
  }

  // Returns '' for blank, null for text that is not a date, or 'yyyy-mm-dd'.
  function parseDate(text) {
    var s = String(text || '').trim().toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
    if (s === '') return '';
    var m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return isoOf(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2}) ([a-z]{3,}) ?(\d{4})?$/))) return monthDate(+m[1], m[2], m[3]);
    if ((m = s.match(/^([a-z]{3,}) (\d{1,2}) ?(\d{4})?$/))) return monthDate(+m[2], m[1], m[3]);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/))) return isoOf(m[3] ? +m[3] : THIS_YEAR, +m[2], +m[1]);
    return null;
  }

  function fmt(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    var y = +p[0];
    return (+p[2]) + ' ' + MONTH_NAMES[+p[1] - 1] + (y === THIS_YEAR ? '' : ' ' + y);
  }

  function dayNumber(iso) {
    var p = iso.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000;
  }

  function realToday() {
    var t = new Date();
    return isoOf(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }

  function todayIso() { return state.today || realToday(); }

  /* ---------- money and warnings ---------- */

  function lateDays(due, end) {
    if (!due || !end) return 0;
    return Math.max(0, Math.round(dayNumber(end) - dayNumber(due)));
  }

  function feeFor(days) { return days * RATE; }

  function money(n) { return '$' + n; }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  function warningFor(due, days) {
    if (!due) return 'No due back day yet';
    return days > 0 ? 'Late by ' + plural(days, 'day') : 'On time';
  }

  /* ---------- storage ---------- */

  function load() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (data && Array.isArray(data.hires)) {
      state.hires = data.hires;
      state.today = data.today || '';
    } else {
      state.hires = SAMPLE.map(function (h) {
        return { id: h.id, tool: h.tool, who: h.who, due: h.due };
      });
      state.today = realToday();
    }
  }

  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* changes are kept for this visit only */ }
  }

  function findHire(id) {
    for (var i = 0; i < state.hires.length; i++) {
      if (state.hires[i].id === id) return state.hires[i];
    }
    return null;
  }

  function newId() {
    return 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ---------- screens ---------- */

  function show(name) {
    ['screenHires', 'screenHire'].forEach(function (id) {
      $(id).classList.toggle('on', id === name);
    });
    window.scrollTo(0, 0);
  }

  /* ---------- Hires screen ---------- */

  function item(cells, hire) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    cells.forEach(function (text) {
      var s = document.createElement('span');
      s.textContent = text;
      b.appendChild(s);
    });
    b.addEventListener('click', function () { openHire(hire.id); });
    li.appendChild(b);
    return li;
  }

  function emptyRow(text) {
    var li = document.createElement('li');
    li.className = 'empty';
    li.textContent = text;
    return li;
  }

  function renderHires() {
    var today = todayIso();
    var total = 0;
    var lateN = 0;
    el.lateList.innerHTML = '';
    el.outList.innerHTML = '';

    state.hires.forEach(function (h) {
      var days = lateDays(h.due, today);
      var f = feeFor(days);
      total += f;
      if (days > 0) {
        lateN++;
        el.lateList.appendChild(item([h.tool, h.who, money(f)], h));
      }
      el.outList.appendChild(item([h.tool, h.who, h.due ? fmt(h.due) : 'Not set'], h));
    });

    if (!lateN) el.lateList.appendChild(emptyRow('Nothing is late today.'));
    if (!state.hires.length) el.outList.appendChild(emptyRow('Nothing is out.'));

    el.total.textContent = money(total);
    el.lateCount.textContent = lateN + ' late';
  }

  /* ---------- Hire screen ---------- */

  // Reads a date box: '' when blank or not a date, marks the box red when it is not a date.
  function readDateBox(input) {
    var v = parseDate(input.value);
    input.classList.toggle('bad', v === null);
    return v === null ? '' : v;
  }

  function recalcHire() {
    var due = readDateBox(el.due);
    var returned = readDateBox(el.returned);
    var days = lateDays(due, returned || todayIso());
    el.daysLate.textContent = days;
    el.lateFee.textContent = money(feeFor(days));
    el.warning.textContent = warningFor(due, days);
    el.warning.className = 'value small' + (!due ? '' : days > 0 ? ' late' : ' ok');
  }

  function openHire(id) {
    var h = id ? findHire(id) : null;
    editId = h ? h.id : null;
    el.tool.value = h ? h.tool : '';
    el.who.value = h ? h.who : '';
    el.due.value = h ? fmt(h.due) : '';
    el.returned.value = '';
    [el.tool, el.who, el.due, el.returned].forEach(function (x) { x.classList.remove('bad'); });
    el.hireMsg.textContent = '';
    recalcHire();
    show('screenHire');
  }

  function saveHire() {
    var tool = el.tool.value.trim();
    var who = el.who.value.trim();
    var due = parseDate(el.due.value);
    if (!tool) { el.hireMsg.textContent = 'Type the tool first.'; return; }
    if (!who) { el.hireMsg.textContent = 'Type who has it.'; return; }
    if (due === null) { el.hireMsg.textContent = 'Due back needs a day and month, like 10 May.'; return; }

    var h = editId ? findHire(editId) : null;
    if (h) {
      h.tool = tool; h.who = who; h.due = due;
    } else {
      state.hires.push({ id: newId(), tool: tool, who: who, due: due });
    }
    store();
    renderHires();
    show('screenHires');
  }

  function returnHire() {
    if (editId) {
      state.hires = state.hires.filter(function (h) { return h.id !== editId; });
    }
    store();
    renderHires();
    show('screenHires');
  }

  /* ---------- wiring ---------- */

  $('newBtn').addEventListener('click', function () { openHire(null); });
  $('saveBtn').addEventListener('click', saveHire);
  $('returnedBtn').addEventListener('click', returnHire);
  $('backBtn').addEventListener('click', function () { renderHires(); show('screenHires'); });

  el.today.addEventListener('input', function () {
    var v = parseDate(el.today.value);
    el.today.classList.toggle('bad', v === null);
    if (v === null) return;
    state.today = v;
    store();
    renderHires();
  });
  el.today.addEventListener('change', function () {
    var v = parseDate(el.today.value);
    if (v) el.today.value = fmt(v);
  });

  el.due.addEventListener('input', recalcHire);
  el.returned.addEventListener('input', recalcHire);
  el.due.addEventListener('change', function () {
    var v = parseDate(el.due.value);
    if (v) el.due.value = fmt(v);
    recalcHire();
  });
  el.returned.addEventListener('change', function () {
    var v = parseDate(el.returned.value);
    if (v) el.returned.value = fmt(v);
    recalcHire();
  });

  /* ---------- start ---------- */

  load();
  el.today.value = fmt(state.today);
  renderHires();
  show('screenHires');
})();
</script>
</body>
</html>
```

Notes:

- The plan gives no year for its dates, so the app assumes the current year when you type "6 May". The example rows are stored as 2026 dates.
- "Returned on" is used only for the figures on the Hire screen. As the plan says, Save does not store it. Returned removes the hire.
- Everything is kept in this browser's local storage, so it does not sync between devices or people, and clearing the browser's site data brings back the two example rows. Today starts as the real date until you type one, so the examples look very late at first.
- I followed the three flows in "How people use it" through the code by hand, and each gives the answers in the plan. I have not opened it in a browser.


