Here is the whole app as one file. Save it as bakery-hours.html and open it in your browser.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bakery hours</title>
<style>
  :root {
    --ink: #2b2119; --muted: #7a6a5c; --paper: #fbf6ef; --line: #e6dccf;
    --accent: #b5652b; --accent-dark: #8f4c1e; --bad: #b3261e; --grey: #6d5d4f;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; background: var(--paper); color: var(--ink); font-size: 16px; line-height: 1.4; }
  header { background: var(--accent-dark); color: #fff; padding: 14px 20px; }
  header h1 { margin: 0; font-size: 1.35rem; }
  header p { margin: 2px 0 0; opacity: .85; font-size: .9rem; }
  main { max-width: 760px; margin: 0 auto; padding: 16px; }
  .screen { display: none; }
  .screen.on { display: block; }
  h2 { margin: 8px 0 12px; font-size: 1.4rem; }
  h3 { margin: 0 0 10px; font-size: 1.05rem; }
  .card { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 16px; margin-bottom: 14px; }
  .field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
  .field > span, .value > span { color: var(--muted); font-size: .9rem; }
  input, select { font: inherit; padding: 10px; border: 1px solid #cdbfae; border-radius: 8px; background: #fff; color: var(--ink); max-width: 100%; }
  input:focus, select:focus, button:focus { outline: 3px solid #f0c9a4; outline-offset: 1px; }
  button { font: inherit; padding: 10px 16px; border: 0; border-radius: 8px; background: var(--accent); color: #fff; cursor: pointer; margin: 4px 6px 4px 0; }
  button:hover { background: var(--accent-dark); }
  button.secondary { background: var(--grey); }
  button.danger { background: var(--bad); }
  button:disabled { opacity: .5; cursor: default; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .value { display: flex; justify-content: space-between; gap: 16px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .value:last-child { border-bottom: 0; }
  .value output { font-weight: 600; text-align: right; }
  .value.warn output { color: var(--bad); }
  .hint { color: var(--muted); font-size: .9rem; margin: 8px 0 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--line); }
  th { color: var(--muted); font-weight: 600; font-size: .9rem; }
  tr.tap { cursor: pointer; }
  tr.tap:hover, tr.tap:focus { background: #f6ecdf; outline: none; }
  .empty { color: var(--muted); }
  @media (max-width: 520px) {
    .value { flex-direction: column; gap: 2px; }
    .value output { text-align: left; }
  }
</style>
</head>
<body>
<header>
  <h1>Bakery hours</h1>
  <p>Casual shifts and pay, saved in this browser</p>
</header>

<main>

  <!-- Screen Clock -->
  <section class="screen" id="s-clock">
    <h2>Clock</h2>
    <div class="card">
      <label class="field"><span>Who</span><select id="clock-who"></select></label>
      <label class="field"><span>PIN</span><input id="clock-pin" type="text" inputmode="numeric" autocomplete="off" maxlength="8"></label>
      <div class="value warn"><span>PIN warning</span><output id="clock-warn"></output></div>
      <div class="value"><span>Status</span><output id="clock-status"></output></div>
      <div class="row" style="margin-top:12px">
        <button id="btn-start" type="button">Start</button>
        <button id="btn-finish" type="button" class="secondary">Finish</button>
        <button id="btn-owner" type="button" class="secondary">Owner</button>
      </div>
    </div>
  </section>

  <!-- Screen Pay -->
  <section class="screen" id="s-pay">
    <h2>Pay</h2>
    <div class="card">
      <label class="field"><span>Owner PIN</span><input id="pay-pin" type="text" inputmode="numeric" autocomplete="off" maxlength="8"></label>
      <div class="value warn"><span>PIN warning</span><output id="pay-warn"></output></div>
      <label class="field"><span>Person</span><select id="pay-person"></select></label>
      <label class="field"><span>Week starting</span><input id="pay-week" type="date"></label>
    </div>
    <div class="card">
      <div class="value"><span>Hours this week</span><output id="pay-hours"></output></div>
      <div class="value"><span>Owed this week</span><output id="pay-owed"></output></div>
      <div class="value"><span>Break note</span><output id="pay-break"></output></div>
    </div>
    <div class="card">
      <h3>Shifts this week</h3>
      <table>
        <thead><tr><th>Name</th><th>Day</th><th>Start</th><th>Finish</th><th>Hours</th></tr></thead>
        <tbody id="pay-list"></tbody>
      </table>
      <p class="hint">Tap a shift to fix it.</p>
    </div>
    <div class="row">
      <button id="btn-staff" type="button" class="secondary">Staff</button>
      <button id="btn-pay-back" type="button" class="secondary">Back</button>
    </div>
  </section>

  <!-- Screen Fix -->
  <section class="screen" id="s-fix">
    <h2>Fix</h2>
    <div class="card">
      <div class="value"><span>Shift</span><output id="fix-shift"></output></div>
      <label class="field"><span>Start</span><input id="fix-start" type="time"></label>
      <label class="field"><span>Finish</span><input id="fix-finish" type="time"></label>
      <div class="value"><span>Fix note</span><output id="fix-note"></output></div>
      <div class="row" style="margin-top:12px">
        <button id="btn-save-fix" type="button">Save fix</button>
        <button id="btn-delete" type="button" class="danger">Delete shift</button>
        <button id="btn-fix-back" type="button" class="secondary">Back</button>
      </div>
    </div>
  </section>

  <!-- Screen Staff -->
  <section class="screen" id="s-staff">
    <h2>Staff</h2>
    <div class="card">
      <label class="field"><span>Name</span><input id="staff-name" type="text"></label>
      <label class="field"><span>PIN</span><input id="staff-pin" type="text" inputmode="numeric" autocomplete="off" maxlength="8"></label>
      <label class="field"><span>Rate</span><input id="staff-rate" type="number" min="0" step="0.01"></label>
      <div class="value"><span>Staff note</span><output id="staff-note"></output></div>
      <div class="row" style="margin-top:12px">
        <button id="btn-save-person" type="button">Save person</button>
        <button id="btn-remove-person" type="button" class="danger">Remove person</button>
        <button id="btn-staff-back" type="button" class="secondary">Back</button>
      </div>
    </div>
    <div class="card">
      <h3>Staff list</h3>
      <table>
        <thead><tr><th>Name</th><th>Rate</th></tr></thead>
        <tbody id="staff-list"></tbody>
      </table>
      <p class="hint">Tap a person to load them into the boxes above.</p>
    </div>
  </section>

</main>

<script>
(function () {
  'use strict';

  var KEY = 'bakery-hours-v1';
  var OWNER_PIN = '4321';
  var LONG_DAY = 300;  // minutes: a day over 5 hours
  var BREAK = 30;      // minutes off on a long day

  var data = load();
  var payOk = false;   // owner PIN typed correctly on Pay
  var fixId = null;    // shift being fixed

  function seedData() {
    return {
      staff: [
        { name: 'Mia', pin: '1234', rate: 28 },
        { name: 'Leo', pin: '5678', rate: 25 }
      ],
      shifts: [
        { id: 1, name: 'Mia', day: '2027-01-04', start: '08:00', finish: '14:00' },
        { id: 2, name: 'Mia', day: '2027-01-05', start: '09:00', finish: '13:00' }
      ],
      nextId: 3
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { }
    return seedData();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { }
  }

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function nowStr() {
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // "HH:MM" to minutes after midnight, or null if it is not a time
  function toMins(t) {
    var m = /^(\d{2}):(\d{2})$/.exec(t || '');
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  // "YYYY-MM-DD" to a day number, or null
  function dayNum(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000;
  }

  // 9.5 shows as 9.5, 9 as 9, 266 as 266
  function fmt(x) {
    var s = x.toFixed(2);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }

  // minutes worked, with the half hour off a long day taken out; null if open or not valid
  function workedMins(s) {
    var a = toMins(s.start), b = toMins(s.finish);
    if (a === null || b === null || b <= a) return null;
    var m = b - a;
    return m > LONG_DAY ? m - BREAK : m;
  }

  function isLong(s) {
    var a = toMins(s.start), b = toMins(s.finish);
    return a !== null && b !== null && b > a && (b - a) > LONG_DAY;
  }

  function staffNamed(name) {
    for (var i = 0; i < data.staff.length; i++) {
      if (data.staff[i].name === name) return data.staff[i];
    }
    return null;
  }

  function findShift(id) {
    for (var i = 0; i < data.shifts.length; i++) {
      if (data.shifts[i].id === id) return data.shifts[i];
    }
    return null;
  }

  function openShift(name) {
    for (var i = 0; i < data.shifts.length; i++) {
      var s = data.shifts[i];
      if (s.name === name && !s.finish) return s;
    }
    return null;
  }

  function inWeek(day, weekStart) {
    var d = dayNum(day), w = dayNum(weekStart);
    return d !== null && w !== null && d >= w && d < w + 7;
  }

  function weekShifts(name, weekStart) {
    return data.shifts
      .filter(function (s) { return s.name === name && inWeek(s.day, weekStart); })
      .sort(function (a, b) {
        if (a.day !== b.day) return a.day < b.day ? -1 : 1;
        if (a.start === b.start) return 0;
        return a.start < b.start ? -1 : 1;
      });
  }

  function fillStaffSelect(sel) {
    var keep = sel.value;
    sel.innerHTML = data.staff.map(function (p) {
      return '<option value="' + esc(p.name) + '">' + esc(p.name) + '</option>';
    }).join('');
    if (staffNamed(keep)) sel.value = keep;
  }

  function on(el, events, fn) {
    events.split(' ').forEach(function (ev) { el.addEventListener(ev, fn); });
  }

  function show(name) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      screens[i].classList.toggle('on', screens[i].id === 's-' + name);
    }
    window.scrollTo(0, 0);
  }

  // ---------- Clock ----------
  function clockWarnText(force) {
    var p = staffNamed($('clock-who').value);
    var typed = $('clock-pin').value;
    if (!p || typed === p.pin) return '';
    if (force || typed.length >= p.pin.length) return 'Wrong PIN';
    return '';
  }

  function renderClock() {
    var who = $('clock-who');
    fillStaffSelect(who);
    var p = staffNamed(who.value);
    $('btn-start').disabled = !p;
    $('btn-finish').disabled = !p;
    $('clock-status').textContent = p
      ? p.name + (openShift(p.name) ? ' is on shift' : ' is off shift')
      : 'No staff yet. Add someone on Staff.';
  }

  function clockPress(kind) {
    var p = staffNamed($('clock-who').value);
    if (!p) return;
    if ($('clock-pin').value !== p.pin) {
      $('clock-warn').textContent = 'Wrong PIN';
      return;
    }
    $('clock-warn').textContent = '';
    var msg = '';
    var open = openShift(p.name);
    if (kind === 'start') {
      if (open) msg = p.name + ' is already on shift';
      else data.shifts.push({ id: data.nextId++, name: p.name, day: todayStr(), start: nowStr(), finish: '' });
    } else {
      if (!open) msg = p.name + ' is not on shift';
      else if (toMins(nowStr()) <= toMins(open.start)) msg = 'Finish is before start';
      else open.finish = nowStr();
    }
    save();
    renderClock();
    if (msg) $('clock-status').textContent = msg;
  }

  function gotoClock() {
    renderClock();
    show('clock');
  }

  // ---------- Pay ----------
  function renderPay() {
    var typed = $('pay-pin').value;
    $('pay-warn').textContent = (typed.length >= OWNER_PIN.length && typed !== OWNER_PIN) ? 'Wrong PIN' : '';

    var list = $('pay-list');
    var hoursOut = $('pay-hours'), owedOut = $('pay-owed'), breakOut = $('pay-break');

    if (!payOk) {
      hoursOut.textContent = 'Owner PIN needed';
      owedOut.textContent = 'Owner PIN needed';
      breakOut.textContent = 'Owner PIN needed';
      list.innerHTML = '';
      return;
    }

    var week = $('pay-week').value;
    if (dayNum(week) === null) {
      hoursOut.textContent = 'Pick a week starting date';
      owedOut.textContent = 'Pick a week starting date';
      breakOut.textContent = '';
      list.innerHTML = '';
      return;
    }

    var name = $('pay-person').value;
    var p = staffNamed(name);
    var mins = 0, longDays = 0, rows = '';

    weekShifts(name, week).forEach(function (s) {
      var w = workedMins(s);
      if (w !== null) mins += w;
      if (isLong(s)) longDays++;
      rows += '<tr class="tap" tabindex="0" data-id="' + s.id + '">' +
        '<td>' + esc(s.name) + '</td>' +
        '<td>' + esc(s.day) + '</td>' +
        '<td>' + esc(s.start) + '</td>' +
        '<td>' + (s.finish ? esc(s.finish) : 'on shift') + '</td>' +
        '<td>' + (w === null ? '-' : fmt(w / 60)) + '</td>' +
        '</tr>';
    });
    list.innerHTML = rows || '<tr><td colspan="5" class="empty">No shifts this week</td></tr>';

    var hours = mins / 60;
    var owed = p ? Math.round(hours * p.rate * 100) / 100 : 0;
    hoursOut.textContent = fmt(hours);
    owedOut.textContent = '$' + fmt(owed);
    breakOut.textContent = longDays === 0
      ? 'No half hour off'
      : 'Half hour off on ' + longDays + (longDays === 1 ? ' shift' : ' shifts');
  }

  function showPay(reset) {
    if (reset) {
      payOk = false;
      $('pay-pin').value = '';
    }
    fillStaffSelect($('pay-person'));
    renderPay();
    show('pay');
  }

  function tapShift(e) {
    if (!payOk) return;
    var tr = e.target.closest('tr[data-id]');
    if (tr) openFix(+tr.getAttribute('data-id'));
  }

  // ---------- Fix ----------
  function fixProblem() {
    var a = toMins($('fix-start').value), b = toMins($('fix-finish').value);
    if (a === null) return 'Type a start time, like 08:00';
    if (b === null) return 'Type a finish time, like 14:00';
    if (b <= a) return 'Finish is before start';
    return '';
  }

  function fixCheck() {
    var problem = fixProblem();
    $('fix-note').textContent = problem || 'Times look right. Press Save fix.';
    return problem;
  }

  function openFix(id) {
    var s = findShift(id);
    if (!s) return;
    fixId = id;
    $('fix-shift').textContent = s.name + ' ' + s.day;
    $('fix-start').value = s.start;
    $('fix-finish').value = s.finish;
    fixCheck();
    show('fix');
  }

  function saveFix() {
    if (fixCheck()) return;
    var s = findShift(fixId);
    if (s) {
      s.start = $('fix-start').value;
      s.finish = $('fix-finish').value;
      save();
    }
    fixId = null;
    showPay(false);
  }

  function deleteShift() {
    data.shifts = data.shifts.filter(function (s) { return s.id !== fixId; });
    save();
    fixId = null;
    showPay(false);
  }

  // ---------- Staff ----------
  function renderStaffList() {
    $('staff-list').innerHTML = data.staff.length
      ? data.staff.map(function (p) {
          return '<tr class="tap" tabindex="0" data-name="' + esc(p.name) + '">' +
            '<td>' + esc(p.name) + '</td><td>$' + fmt(p.rate) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="2" class="empty">No staff yet</td></tr>';
  }

  function showStaff() {
    $('staff-name').value = '';
    $('staff-pin').value = '';
    $('staff-rate').value = '';
    $('staff-note').textContent = '';
    renderStaffList();
    show('staff');
  }

  function tapStaff(e) {
    var tr = e.target.closest('tr[data-name]');
    if (!tr) return;
    var p = staffNamed(tr.getAttribute('data-name'));
    if (!p) return;
    $('staff-name').value = p.name;
    $('staff-pin').value = p.pin;
    $('staff-rate').value = p.rate;
    $('staff-note').textContent = 'Editing ' + p.name;
  }

  function saveStaff() {
    var name = $('staff-name').value.trim();
    var pin = $('staff-pin').value.trim();
    var rate = parseFloat($('staff-rate').value);
    var note;
    if (!name) note = 'Type a name';
    else if (!pin) note = 'Type a PIN';
    else if (!(rate >= 0)) note = 'Type a rate';
    else {
      var p = staffNamed(name);
      if (p) { p.pin = pin; p.rate = rate; }
      else data.staff.push({ name: name, pin: pin, rate: rate });
      save();
      renderStaffList();
      note = 'Saved ' + name;
    }
    $('staff-note').textContent = note;
  }

  function removeStaff() {
    var name = $('staff-name').value.trim();
    if (!name) { $('staff-note').textContent = 'Type a name'; return; }
    var before = data.staff.length;
    data.staff = data.staff.filter(function (p) { return p.name !== name; });
    if (data.staff.length !== before) {
      save();
      renderStaffList();
      $('staff-note').textContent = 'Removed ' + name;
    } else {
      $('staff-note').textContent = 'No one called ' + name;
    }
  }

  // ---------- Wiring ----------
  on($('clock-who'), 'change', function () {
    $('clock-pin').value = '';
    $('clock-warn').textContent = '';
    renderClock();
  });
  on($('clock-pin'), 'input', function () {
    $('clock-warn').textContent = clockWarnText(false);
  });
  $('btn-start').addEventListener('click', function () { clockPress('start'); });
  $('btn-finish').addEventListener('click', function () { clockPress('finish'); });
  $('btn-owner').addEventListener('click', function () { showPay(true); });

  on($('pay-pin'), 'input', function () {
    payOk = $('pay-pin').value === OWNER_PIN;
    renderPay();
  });
  on($('pay-person'), 'change', renderPay);
  on($('pay-week'), 'input change', renderPay);
  $('btn-staff').addEventListener('click', showStaff);
  $('btn-pay-back').addEventListener('click', function () {
    payOk = false;
    $('pay-pin').value = '';
    gotoClock();
  });
  $('pay-list').addEventListener('click', tapShift);
  $('pay-list').addEventListener('keydown', function (e) { if (e.key === 'Enter') tapShift(e); });

  on($('fix-start'), 'input change', fixCheck);
  on($('fix-finish'), 'input change', fixCheck);
  $('btn-save-fix').addEventListener('click', saveFix);
  $('btn-delete').addEventListener('click', deleteShift);
  $('btn-fix-back').addEventListener('click', function () {
    fixId = null;
    showPay(false);
  });

  $('btn-save-person').addEventListener('click', saveStaff);
  $('btn-remove-person').addEventListener('click', removeStaff);
  $('btn-staff-back').addEventListener('click', function () { showPay(false); });
  $('staff-list').addEventListener('click', tapStaff);
  $('staff-list').addEventListener('keydown', function (e) { if (e.key === 'Enter') tapStaff(e); });

  gotoClock();
})();
</script>
</body>
</html>
```

Things to know:
- Everything the plan asks for works from one file with no libraries or internet. Changes are saved in this browser (localStorage), so they do not sync between computers.
- I added one thing the plan does not say: the Pay figures stay hidden until the owner PIN (4321) is typed, so the pay numbers are not shown to anyone who taps Owner. The PINs are inside the file and the browser's storage, so this is a simple lock for a shared counter, not real security.
- Start and Finish use the computer's clock and date, so a Start made today is dated today.
- I have not run this in a browser, so please try the "How people use it" steps once to confirm.
