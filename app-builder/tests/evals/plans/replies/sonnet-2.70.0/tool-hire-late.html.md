```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Late hires</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f3f4f6; color: #1f2937; }
  main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { margin: 0 0 16px; font-size: 1.7rem; }
  h2 { margin: 28px 0 8px; font-size: 1.1rem; }
  .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px; }
  label { display: block; font-weight: 600; margin-bottom: 12px; }
  input { display: block; width: 100%; margin-top: 4px; padding: 9px 10px; font: inherit; font-weight: 400; border: 1px solid #9ca3af; border-radius: 6px; }
  .top { display: flex; flex-wrap: wrap; gap: 12px; align-items: stretch; }
  .top > * { flex: 1 1 180px; }
  .top label { margin: 0; }
  .figure span { display: block; font-weight: 600; }
  .figure strong { font-size: 2rem; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e5e7eb; }
  th, td { text-align: left; padding: 10px; border-bottom: 1px solid #e5e7eb; }
  th { font-size: .85rem; color: #4b5563; background: #f9fafb; }
  tbody tr.hire { cursor: pointer; }
  tbody tr.hire:hover, tbody tr.hire:focus { background: #eff6ff; }
  .none { color: #6b7280; }
  button { font: inherit; font-weight: 600; padding: 10px 18px; border-radius: 6px; border: 1px solid #9ca3af; background: #fff; color: #1f2937; cursor: pointer; }
  button.main { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
  button.danger { color: #b91c1c; border-color: #b91c1c; }
  button:disabled { opacity: .4; cursor: default; }
  #newHire { margin-top: 24px; }
  .buttons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
  .results { display: flex; gap: 32px; margin-top: 8px; }
  [hidden] { display: none !important; }
</style>
</head>
<body>
<main>

  <section id="hiresScreen">
    <h1>Hires</h1>
    <div class="top">
      <label class="card">Count up to
        <input type="date" id="countTo">
      </label>
      <div class="card figure"><span>Late today</span><strong id="lateToday">0</strong></div>
      <div class="card figure"><span>Total late fees</span><strong id="totalFees">$0</strong></div>
    </div>

    <h2>Late hires</h2>
    <table>
      <thead><tr><th>Tool</th><th>Who</th><th>Due back</th><th>Days late</th><th>Late fee</th></tr></thead>
      <tbody id="lateList"></tbody>
    </table>

    <h2>Returned late</h2>
    <table>
      <thead><tr><th>Tool</th><th>Who</th><th>Returned on</th><th>Late fee</th></tr></thead>
      <tbody id="returnedList"></tbody>
    </table>

    <h2>Other hires</h2>
    <table>
      <thead><tr><th>Tool</th><th>Who</th><th>Due back</th></tr></thead>
      <tbody id="otherList"></tbody>
    </table>

    <button type="button" class="main" id="newHire">New hire</button>
  </section>

  <section id="hireScreen" hidden>
    <h1>Hire</h1>
    <form class="card" id="hireForm">
      <label>Tool <input type="text" id="tool" required autocomplete="off"></label>
      <label>Who <input type="text" id="who" required autocomplete="off"></label>
      <label>Due back <input type="date" id="due" required></label>
      <label>Returned on <input type="date" id="returned"></label>
      <div class="results">
        <div class="figure"><span>Days late</span><strong id="daysLate">0</strong></div>
        <div class="figure"><span>Late fee</span><strong id="lateFee">$0</strong></div>
      </div>
      <div class="buttons">
        <button type="submit" class="main">Save</button>
        <button type="button" class="danger" id="remove">Remove</button>
        <button type="button" id="back">Back</button>
      </div>
    </form>
  </section>

</main>
<script>
  const FEE_PER_DAY = 15;
  const KEY = "plan-late-hires";
  const $ = id => document.getElementById(id);

  let hires = load();
  let editing = null; // position of the hire being edited, or null for a new one

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved)) return saved;
    } catch (e) {}
    return [
      { tool: "Hedge trimmer", who: "Priya", due: "2027-05-03", returned: "" },
      { tool: "Floor sander", who: "Tom", due: "2027-05-10", returned: "" }
    ];
  }

  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(hires)); } catch (e) {}
  }

  function todayText() {
    const d = new Date();
    const two = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
  }

  function dayNumber(text) {
    const [y, m, d] = text.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }

  function daysLate(hire) {
    if (!hire.due) return 0;
    const end = hire.returned || $("countTo").value || todayText();
    return Math.max(0, dayNumber(end) - dayNumber(hire.due));
  }

  const fee = hire => daysLate(hire) * FEE_PER_DAY;

  function showDate(text) {
    if (!text) return "";
    return new Date(dayNumber(text) * 86400000).toLocaleDateString("en-GB",
      { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }

  function fillList(id, items, cells, columns) {
    const body = $(id);
    body.textContent = "";
    if (!items.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan = columns;
      cell.className = "none";
      cell.textContent = "None";
      return;
    }
    items.forEach(({ hire, index }) => {
      const row = body.insertRow();
      row.className = "hire";
      row.tabIndex = 0;
      cells(hire).forEach(value => row.insertCell().textContent = value);
      row.addEventListener("click", () => openHire(index));
      row.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHire(index);
        }
      });
    });
  }

  function showHires() {
    const all = hires.map((hire, index) => ({ hire, index }));
    const late = all.filter(x => !x.hire.returned && daysLate(x.hire) > 0);
    const returnedLate = all.filter(x => x.hire.returned && daysLate(x.hire) > 0);
    const other = all.filter(x => daysLate(x.hire) === 0);

    $("lateToday").textContent = late.length;
    $("totalFees").textContent = "$" + hires.reduce((sum, h) => sum + fee(h), 0);

    fillList("lateList", late,
      h => [h.tool, h.who, showDate(h.due), daysLate(h), "$" + fee(h)], 5);
    fillList("returnedList", returnedLate,
      h => [h.tool, h.who, showDate(h.returned), "$" + fee(h)], 4);
    fillList("otherList", other,
      h => [h.tool, h.who, showDate(h.due)], 3);
  }

  function goToHires() {
    $("hireScreen").hidden = true;
    $("hiresScreen").hidden = false;
    showHires();
  }

  function openHire(index) {
    editing = index;
    const hire = index === null ? { tool: "", who: "", due: "", returned: "" } : hires[index];
    $("hireForm").reset();
    ["tool", "who", "due", "returned"].forEach(name => $(name).value = hire[name]);
    $("remove").disabled = index === null;
    $("hiresScreen").hidden = true;
    $("hireScreen").hidden = false;
    showFee();
  }

  function formHire() {
    return {
      tool: $("tool").value.trim(),
      who: $("who").value.trim(),
      due: $("due").value,
      returned: $("returned").value
    };
  }

  function showFee() {
    const hire = formHire();
    $("daysLate").textContent = daysLate(hire);
    $("lateFee").textContent = "$" + fee(hire);
  }

  $("countTo").value = todayText();
  $("countTo").addEventListener("input", showHires);
  $("newHire").addEventListener("click", () => openHire(null));
  $("hireForm").addEventListener("input", showFee);

  $("hireForm").addEventListener("submit", e => {
    e.preventDefault();
    const hire = formHire();
    if (!hire.tool || !hire.who) {
      const box = $(hire.tool ? "who" : "tool");
      box.value = "";
      box.reportValidity();
      return;
    }
    if (editing === null) hires.push(hire);
    else hires[editing] = hire;
    store();
    goToHires();
  });

  $("remove").addEventListener("click", () => {
    if (editing !== null) hires.splice(editing, 1);
    store();
    goToHires();
  });

  $("back").addEventListener("click", goToHires);

  showHires();
</script>
</body>
</html>
```

Each "How people use it" example assumes you're starting with just the two example rows. Because the page remembers changes, running them one after another will give different totals in the last one (Priya's hire will already have been removed). Also, "Count up to" starts at today's date each time you open the page.
