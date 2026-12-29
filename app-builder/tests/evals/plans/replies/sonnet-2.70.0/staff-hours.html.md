```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Plan Bakery hours</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #faf6f0; color: #33261c; font: 16px/1.45 system-ui, sans-serif; }
  header { background: #7a4a22; color: #fff; padding: 14px 20px; font-size: 1.25rem; font-weight: 600; }
  main { max-width: 720px; margin: 0 auto; padding: 20px; }
  h1 { margin: 0 0 14px; font-size: 1.4rem; }
  h2 { margin: 0 0 8px; font-size: 1.05rem; }
  .card { background: #fff; border: 1px solid #e5d8c8; border-radius: 10px; padding: 16px; margin-bottom: 14px; }
  label { display: block; font-weight: 600; margin-bottom: 12px; }
  input, select { display: block; width: 100%; margin-top: 4px; padding: 9px; font: inherit; border: 1px solid #bfae99; border-radius: 6px; background: #fff; color: inherit; }
  button { font: inherit; cursor: pointer; border-radius: 6px; border: 1px solid #7a4a22; background: #7a4a22; color: #fff; padding: 9px 16px; }
  button.plain { background: #fff; color: #7a4a22; }
  button:disabled { opacity: .4; cursor: default; }
  .buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .row { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; width: 100%; padding: 8px 10px; text-align: left; border: 0; border-bottom: 1px solid #eee3d5; border-radius: 0; background: none; color: inherit; }
  button.row:hover, button.row:focus-visible { background: #f6ecdf; }
  .head { font-weight: 600; font-size: .9rem; color: #7d6a58; }
  .big { font-size: 1.5rem; font-weight: 700; }
  .label { font-weight: 600; }
  .error { color: #a12216; font-weight: 700; margin: 10px 0 0; }
  .warn { display: block; width: 100%; text-align: left; margin-top: 6px; background: #fff3cd; color: #6b4a00; border-color: #e3bd55; }
  .empty { color: #7d6a58; padding: 8px 10px; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  [hidden] { display: none !important; }
  @media (max-width: 520px) { .two { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header>Plan Bakery hours</header>
<main>

<section id="clock">
  <h1>Clock</h1>
  <div class="card">
    <label>Name <select id="clockName"></select></label>
    <label>PIN <input id="pin" type="password" inputmode="numeric" autocomplete="off"></label>
    <div><span class="label">Work status:</span> <span id="status" class="big"></span></div>
    <p id="wrong" class="error" role="alert" hidden>Wrong PIN</p>
    <p id="clockNote" hidden></p>
    <div class="buttons">
      <button id="startWork">Start work</button>
      <button id="finishWork" class="plain">Finish work</button>
    </div>
  </div>
  <form class="card" id="ownerForm">
    <label>Owner PIN <input id="ownerPin" type="password" inputmode="numeric" autocomplete="off"></label>
    <p id="ownerWrong" class="error" role="alert" hidden>Wrong PIN</p>
    <button>Open pay</button>
  </form>
</section>

<section id="pay" hidden>
  <h1>Pay</h1>
  <div class="card">
    <label>Week starting <input id="week" type="date"></label>
    <h2>week pay</h2>
    <div class="row head"><span>name</span><span>hours</span><span>owed</span></div>
    <div id="weekPay"></div>
    <p><span class="label">Total to pay:</span> <span id="total" class="big"></span></p>
    <div><span class="label">Not finished</span><div id="unfinished"></div></div>
  </div>
  <div class="card">
    <label>Person <select id="person"></select></label>
    <div class="two">
      <div><span class="label">Paid hours</span><div id="paidHours" class="big"></div></div>
      <div><span class="label">Pay owed</span><div id="payOwed" class="big"></div></div>
    </div>
  </div>
  <div class="card">
    <h2>shifts</h2>
    <div class="row head"><span>name</span><span>date</span><span>start</span><span>finish</span></div>
    <div id="shiftList"></div>
    <div class="buttons"><button id="newTime">New time</button></div>
  </div>
  <div class="card">
    <h2>staff</h2>
    <div class="row head"><span>name</span><span>rate</span></div>
    <div id="staffList"></div>
    <div class="buttons"><button id="newPerson">New person</button></div>
  </div>
  <button id="lock" class="plain">Lock</button>
</section>

<section id="time" hidden>
  <h1>Time</h1>
  <form class="card" id="timeForm" novalidate>
    <label>Name <select id="timeName"></select></label>
    <label>Date <input id="date" type="date"></label>
    <label>Start <input id="start" type="time"></label>
    <label>Finish <input id="finish" type="time"></label>
    <p id="timeError" class="error" role="alert"></p>
    <div class="buttons">
      <button>Save time</button>
      <button type="button" id="removeTime" class="plain">Remove time</button>
      <button type="button" id="timeBack" class="plain">Back</button>
    </div>
  </form>
</section>

<section id="member" hidden>
  <h1>Staff member</h1>
  <form class="card" id="memberForm" novalidate>
    <label>Person's name <input id="memberName" autocomplete="off"></label>
    <label>Hourly rate <input id="rate" type="number" min="0" step="any"></label>
    <label>Their PIN <input id="memberPin" inputmode="numeric" autocomplete="off"></label>
    <p id="memberError" class="error" role="alert"></p>
    <div class="buttons">
      <button>Save person</button>
      <button type="button" id="removePerson" class="plain">Remove person</button>
      <button type="button" id="memberBack" class="plain">Back</button>
    </div>
  </form>
</section>

</main>
<script>
const OWNER_PIN = "9999";
const KEY = "plan-bakery-hours";
const $ = id => document.getElementById(id);

let data = {
  staff: [
    { name: "Mia", rate: 28, pin: "1111" },
    { name: "Ben", rate: 26, pin: "2222" }
  ],
  shifts: [
    { name: "Mia", date: "2026-12-21", start: "08:00", finish: "14:00" },
    { name: "Mia", date: "2026-12-22", start: "09:00", finish: "13:00" }
  ]
};
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && saved.staff && saved.shifts) data = saved;
} catch (e) {}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert("This browser could not save the change. It will be lost when you close the page."); }
}

const two = n => String(n).padStart(2, "0");
const dateText = d => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
const timeText = d => two(d.getHours()) + ":" + two(d.getMinutes());
const money = n => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const hoursText = minutes => String(Math.round(minutes / 60 * 100) / 100);

function thisMonday() {
  const d = new Date();
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return dateText(d);
}

let week = thisMonday();
let editShift = null;   // the time being changed, or null for a new one
let editPerson = null;  // the person being changed, or null for a new one

function show(id) {
  document.querySelectorAll("section").forEach(s => s.hidden = s.id !== id);
  window.scrollTo(0, 0);
}

function fillChoice(select, chosen) {
  const names = data.staff.map(p => p.name);
  if (chosen && !names.includes(chosen)) names.push(chosen);
  select.replaceChildren(...names.map(n => new Option(n, n)));
  if (chosen) select.value = chosen;
}

/* ---------- Clock ---------- */

// An unfinished time that started in the last 16 hours means the person is at work now.
function openShift(name) {
  const now = Date.now();
  return data.shifts.find(s => {
    const age = now - new Date(s.date + "T" + s.start).getTime();
    return s.name === name && !s.finish && age > -60000 && age < 16 * 3600000;
  });
}

function showStatus() {
  $("status").textContent = openShift($("clockName").value) ? "Working now" : "Not working";
}

function clearMessages() {
  $("wrong").hidden = $("clockNote").hidden = $("ownerWrong").hidden = true;
}

let pinTimer;
function pinOk() {
  clearMessages();
  const person = data.staff.find(p => p.name === $("clockName").value);
  if (person && $("pin").value === person.pin) {
    clearTimeout(pinTimer);
    pinTimer = setTimeout(() => $("pin").value = "", 20000);
    return true;
  }
  $("wrong").hidden = false;
  $("pin").value = "";
  return false;
}

function note(text) {
  $("clockNote").textContent = text;
  $("clockNote").hidden = false;
}

$("startWork").onclick = () => {
  if (!pinOk()) return;
  const name = $("clockName").value;
  if (openShift(name)) note("You have already started.");
  else {
    const now = new Date();
    data.shifts.push({ name, date: dateText(now), start: timeText(now), finish: "" });
    save();
    note("Started at " + timeText(now) + ".");
  }
  showStatus();
};

$("finishWork").onclick = () => {
  if (!pinOk()) return;
  const shift = openShift($("clockName").value);
  if (!shift) note("You have not started. Ask the owner if a time is missing.");
  else {
    shift.finish = timeText(new Date());
    save();
    note("Finished at " + shift.finish + ".");
    $("pin").value = "";
  }
  showStatus();
};

$("clockName").onchange = () => {
  $("pin").value = "";
  clearMessages();
  showStatus();
};
$("pin").oninput = clearMessages;

function goClock() {
  fillChoice($("clockName"), data.staff.some(p => p.name === $("clockName").value) ? $("clockName").value : "");
  $("pin").value = $("ownerPin").value = "";
  clearMessages();
  showStatus();
  show("clock");
}

$("ownerForm").onsubmit = e => {
  e.preventDefault();
  clearMessages();
  const ok = $("ownerPin").value === OWNER_PIN;
  $("ownerPin").value = "";
  if (ok) { $("pin").value = ""; goPay(); }
  else $("ownerWrong").hidden = false;
};

/* ---------- Pay ---------- */

function minutesOf(shift) {
  if (!shift.start || !shift.finish) return 0;
  const toMinutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  let m = toMinutes(shift.finish) - toMinutes(shift.start);
  if (m < 0) m += 1440; // worked past midnight
  return m;
}

function inWeek(date) {
  if (!week) return false;
  const end = new Date(week + "T12:00");
  end.setDate(end.getDate() + 6);
  return date >= week && date <= dateText(end);
}

// Add up each day, take off 30 minutes if the day is over 5 hours, then add up the week.
function paidMinutes(name) {
  const days = {};
  data.shifts.filter(s => s.name === name && inWeek(s.date))
    .forEach(s => days[s.date] = (days[s.date] || 0) + minutesOf(s));
  return Object.values(days).reduce((sum, m) => sum + (m > 300 ? m - 30 : m), 0);
}

const payFor = p => Math.round(paidMinutes(p.name) * p.rate / 60 * 100) / 100;

function row(cells, onTap) {
  const el = document.createElement(onTap ? "button" : "div");
  el.className = "row";
  if (onTap) { el.type = "button"; el.onclick = onTap; }
  cells.forEach(text => {
    const span = document.createElement("span");
    span.textContent = text;
    el.append(span);
  });
  return el;
}

function fillList(id, rows, emptyText) {
  if (!rows.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = emptyText;
    rows = [empty];
  }
  $(id).replaceChildren(...rows);
}

const byDate = (a, b) => (a.date + a.start + a.name).localeCompare(b.date + b.start + b.name);

function drawPay() {
  fillList("weekPay", data.staff.map(p => row([p.name, hoursText(paidMinutes(p.name)), money(payFor(p))])), "No staff yet.");
  const cents = data.staff.reduce((sum, p) => sum + Math.round(payFor(p) * 100), 0);
  $("total").textContent = money(cents / 100);

  const warnings = data.shifts.filter(s => s.start && !s.finish).sort(byDate).map(s => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "warn";
    b.textContent = s.name + " " + s.date + " has no finish";
    b.onclick = () => goTime(s);
    return b;
  });
  fillList("unfinished", warnings, "Nothing unfinished.");

  const person = data.staff.find(p => p.name === $("person").value);
  $("paidHours").textContent = person ? hoursText(paidMinutes(person.name)) : "0";
  $("payOwed").textContent = person ? money(payFor(person)) : "$0";

  fillList("shiftList", data.shifts.filter(s => inWeek(s.date)).sort(byDate)
    .map(s => row([s.name, s.date, s.start, s.finish || "(none)"], () => goTime(s))), "No times this week.");

  fillList("staffList", data.staff.map(p => row([p.name, money(p.rate)], () => goMember(p))), "No staff yet.");
}

function goPay() {
  const chosen = $("person").value;
  fillChoice($("person"), data.staff.some(p => p.name === chosen) ? chosen : "");
  $("week").value = week;
  drawPay();
  show("pay");
}

$("week").oninput = () => { week = $("week").value; drawPay(); };
$("person").onchange = drawPay;
$("newTime").onclick = () => goTime(null);
$("newPerson").onclick = () => goMember(null);
$("lock").onclick = goClock;

/* ---------- Time ---------- */

function goTime(shift) {
  editShift = shift;
  fillChoice($("timeName"), shift ? shift.name : "");
  $("date").value = shift ? shift.date : "";
  $("start").value = shift ? shift.start : "";
  $("finish").value = shift ? shift.finish : "";
  $("timeError").textContent = "";
  $("removeTime").disabled = !shift;
  show("time");
}

$("timeForm").onsubmit = e => {
  e.preventDefault();
  const s = { name: $("timeName").value, date: $("date").value, start: $("start").value, finish: $("finish").value };
  if (!s.name || !s.date || !s.start) {
    $("timeError").textContent = "Choose a name, date and start. Finish can be added later.";
    return;
  }
  if (s.finish && s.finish < s.start &&
      !confirm("Finish is earlier than start. Did this shift go past midnight?")) return;
  if (editShift) Object.assign(editShift, s);
  else data.shifts.push(s);
  save();
  goPay();
};

$("removeTime").onclick = () => {
  if (!editShift || !confirm("Remove this time?")) return;
  data.shifts.splice(data.shifts.indexOf(editShift), 1);
  save();
  goPay();
};
$("timeBack").onclick = goPay;

/* ---------- Staff member ---------- */

function goMember(person) {
  editPerson = person;
  $("memberName").value = person ? person.name : "";
  $("rate").value = person ? person.rate : "";
  $("memberPin").value = person ? person.pin : "";
  $("memberError").textContent = "";
  $("removePerson").disabled = !person;
  show("member");
}

$("memberForm").onsubmit = e => {
  e.preventDefault();
  const name = $("memberName").value.trim();
  const rate = Number($("rate").value);
  const pin = $("memberPin").value.trim();
  let error = "";
  if (!name) error = "Type the person's name.";
  else if (data.staff.some(p => p !== editPerson && p.name.toLowerCase() === name.toLowerCase())) error = "Someone already has that name.";
  else if ($("rate").value === "" || !(rate >= 0)) error = "Type an hourly rate.";
  else if (!/^\d+$/.test(pin)) error = "The PIN must be numbers only.";
  $("memberError").textContent = error;
  if (error) return;

  if (editPerson) {
    data.shifts.forEach(s => { if (s.name === editPerson.name) s.name = name; });
    Object.assign(editPerson, { name, rate, pin });
  } else {
    data.staff.push({ name, rate, pin });
  }
  save();
  goPay();
};

$("removePerson").onclick = () => {
  if (!editPerson || !confirm("Remove " + editPerson.name + "? Their times are kept, but they will no longer be counted in any week's pay.")) return;
  data.staff.splice(data.staff.indexOf(editPerson), 1);
  save();
  goPay();
};
$("memberBack").onclick = goPay;

goClock();
</script>
</body>
</html>
```

**What can't be done this way:** a single HTML file can't keep PINs or pay secret from someone who knows how to use the browser's tools, and the records stay only in this browser on this computer, so clearing the browser's data erases them.

Before you use it:

- **Owner PIN:** it is 9999, as in your examples. To change it, edit `OWNER_PIN` near the top of the script.
- **Rates:** changing someone's rate also recalculates their earlier weeks, so note what you paid before changing it.
- **Past midnight:** a finish earlier than the start is counted as running into the next day.

I checked your three examples by reading through the code; I haven't run it in a browser.
