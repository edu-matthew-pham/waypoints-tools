```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Plan Menu costs</title>
<style>
  :root {
    --ink: #1f2933; --muted: #5b6770; --line: #d6dce2; --bg: #f4f6f8; --card: #ffffff;
    --accent: #2563a6; --warn: #a61b12; --warn-bg: #fdecea; --ok: #1d6b44; --ok-bg: #e7f5ec; --fact: #eef3f7;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 16px; line-height: 1.4; color: var(--ink); background: var(--bg); }
  header { background: #1f3b57; color: #fff; padding: 14px 20px; }
  header h1 { margin: 0; font-size: 20px; font-weight: 600; }
  main { max-width: 760px; margin: 0 auto; padding: 20px; }
  h2 { font-size: 24px; margin: 4px 0 16px; }
  h3 { font-size: 17px; margin: 0 0 10px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 16px; margin-bottom: 16px; }
  .hint { color: var(--muted); font-size: 14px; margin: 10px 0 0; }
  .stat { font-size: 17px; margin: 0 0 14px; }
  .stat strong { font-size: 20px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  @media (max-width: 560px) { .grid2 { grid-template-columns: 1fr; } }
  .field { display: grid; gap: 4px; margin-bottom: 12px; }
  .field label { font-size: 14px; font-weight: 600; color: var(--muted); }
  input, select { font: inherit; width: 100%; padding: 9px 10px; border: 1px solid #aab4be; border-radius: 8px; background: #fff; color: var(--ink); }
  .btn { font: inherit; padding: 9px 16px; border-radius: 8px; border: 1px solid #aab4be; background: #fff; color: var(--ink); cursor: pointer; }
  .btn:hover { background: #f0f4f8; }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .btn.primary:hover { background: #1d4f86; }
  .btn.danger { color: var(--warn); border-color: #e3aaa4; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 12px 0 4px; }
  .actions .right { margin-left: auto; }
  button:focus-visible, input:focus, select:focus { outline: 3px solid #9ec5ee; outline-offset: 1px; }
  .listhead { display: flex; justify-content: space-between; font-size: 13px; color: var(--muted); font-weight: 600; padding: 0 14px 6px; }
  ul.list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: #fff; }
  ul.list li + li { border-top: 1px solid var(--line); }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; padding: 12px 14px; border: 0; background: #fff; font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
  .row:hover { background: #f0f6fb; }
  .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .share.over { color: var(--warn); font-weight: 700; }
  .empty { margin: 0; padding: 12px 14px; color: var(--muted); }
  .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .fact { background: var(--fact); border-radius: 8px; padding: 10px 12px; }
  .fact .k { font-size: 13px; color: var(--muted); }
  .fact .v { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .fact.warn { background: var(--warn-bg); color: var(--warn); }
  .fact.warn .k { color: var(--warn); }
  .fact.ok { background: var(--ok-bg); color: var(--ok); }
  .fact.ok .k { color: var(--ok); }
  .msg { color: var(--warn); font-size: 14px; min-height: 20px; margin: 8px 0 0; }
</style>
</head>
<body>
<header><h1>Menu costs</h1></header>
<main>

  <!-- Screen Menu -->
  <section id="screen-menu">
    <h2>Menu</h2>
    <p class="stat">Items over 30%: <strong id="overCount">0</strong></p>
    <div class="card">
      <h3>Share check</h3>
      <div class="listhead"><span>Item</span><span>Share</span></div>
      <ul class="list" id="menuList"></ul>
      <p class="hint">Tap an item to see and change its costs. Changes are saved in this browser.</p>
    </div>
    <div class="actions">
      <button class="btn primary" id="btnNewItem" type="button">New item</button>
      <button class="btn" id="btnIngredients" type="button">Ingredients</button>
    </div>
  </section>

  <!-- Screen Item -->
  <section id="screen-item" hidden>
    <h2>Item</h2>
    <div class="card">
      <div class="grid2">
        <div class="field">
          <label for="itemName">Item</label>
          <input id="itemName" type="text" autocomplete="off">
        </div>
        <div class="field">
          <label for="itemPrice">Price</label>
          <input id="itemPrice" type="number" min="0" step="0.01" inputmode="decimal">
        </div>
      </div>
    </div>
    <div class="card">
      <h3>Add a line to the recipe</h3>
      <div class="grid2">
        <div class="field">
          <label for="lineIngredient">Ingredient</label>
          <select id="lineIngredient"></select>
        </div>
        <div class="field">
          <label for="lineAmount">Amount</label>
          <input id="lineAmount" type="number" min="0" step="any" inputmode="decimal">
        </div>
      </div>
      <div class="actions">
        <button class="btn" id="btnAddLine" type="button">Add line</button>
      </div>
      <p class="msg" id="itemMsg" role="alert"></p>
      <h3 style="margin-top:14px">Lines</h3>
      <div class="listhead"><span>Ingredient</span><span>Amount</span></div>
      <ul class="list" id="lineList"></ul>
      <p class="hint">Tap a line to remove it.</p>
    </div>
    <div class="card">
      <div class="facts">
        <div class="fact">
          <div class="k">Cost to make</div>
          <div class="v" id="costOut">$0.00</div>
        </div>
        <div class="fact">
          <div class="k">Share of price</div>
          <div class="v" id="shareOut">–</div>
        </div>
        <div class="fact" id="warnBox">
          <div class="k">Price warning</div>
          <div class="v" id="warnOut">–</div>
        </div>
        <div class="fact" id="suggBox">
          <div class="k">Suggested price</div>
          <div class="v" id="suggOut">–</div>
        </div>
      </div>
    </div>
    <div class="actions">
      <button class="btn primary" id="btnSaveItem" type="button">Save</button>
      <button class="btn danger" id="btnRemoveItem" type="button">Remove</button>
      <button class="btn right" id="btnBackItem" type="button">Back</button>
    </div>
  </section>

  <!-- Screen Ingredients -->
  <section id="screen-ingredients" hidden>
    <h2>Ingredients</h2>
    <div class="card">
      <div class="listhead"><span>Name</span><span>Cost each</span></div>
      <ul class="list" id="ingList"></ul>
    </div>
    <div class="actions">
      <button class="btn primary" id="btnNewIng" type="button">New ingredient</button>
      <button class="btn right" id="btnBackMenu" type="button">Back</button>
    </div>
  </section>

  <!-- Screen Ingredient -->
  <section id="screen-ingredient" hidden>
    <h2>Ingredient</h2>
    <div class="card">
      <div class="grid2">
        <div class="field">
          <label for="ingName">Name</label>
          <input id="ingName" type="text" autocomplete="off">
        </div>
        <div class="field">
          <label for="ingCost">Cost each</label>
          <input id="ingCost" type="number" min="0" step="0.01" inputmode="decimal">
        </div>
      </div>
      <p class="msg" id="ingMsg" role="alert"></p>
    </div>
    <div class="actions">
      <button class="btn primary" id="btnSaveIng" type="button">Save</button>
      <button class="btn danger" id="btnRemoveIng" type="button">Remove</button>
      <button class="btn right" id="btnBackIngredient" type="button">Back</button>
    </div>
  </section>

</main>

<script>
(function () {
  'use strict';

  var STORE_KEY = 'menuCosts.v1';
  var MAX_SHARE = 30; // percent

  // The examples under "Saved" in the plan
  var DEFAULTS = {
    ingredients: [
      { name: 'Avocado', cost: 2.5 },
      { name: 'Bread slice', cost: 0.5 }
    ],
    recipe: [
      { item: 'Avocado toast', ingredient: 'Avocado', amount: 1 },
      { item: 'Bread roll', ingredient: 'Bread slice', amount: 2 }
    ],
    menu: [
      { item: 'Avocado toast', price: 14 },
      { item: 'Bread roll', price: 3 }
    ]
  };

  var data = load();
  var currentItem = null;       // menu item open on the Item screen; null for a new one
  var currentIngredient = null; // ingredient open on the Ingredient screen; null for a new one

  // ---------- storage ----------
  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && Array.isArray(saved.ingredients) && Array.isArray(saved.recipe) && Array.isArray(saved.menu)) {
        return saved;
      }
    } catch (e) { /* unreadable: use the examples */ }
    return JSON.parse(JSON.stringify(DEFAULTS));
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
  }

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function money(cents) { return '$' + (cents / 100).toFixed(2); }
  function toCents(dollars) { return Math.round(Number(dollars) * 100); }

  function setMsg(node, text) { node.textContent = text || ''; }

  function emptyRow(list, text) {
    var li = el('li');
    li.appendChild(el('p', 'empty', text));
    list.appendChild(li);
  }

  function findIngredient(name) {
    for (var i = 0; i < data.ingredients.length; i++) {
      if (data.ingredients[i].name === name) return data.ingredients[i];
    }
    return null;
  }

  function findMenu(item) {
    for (var i = 0; i < data.menu.length; i++) {
      if (data.menu[i].item === item) return data.menu[i];
    }
    return null;
  }

  // Cost to make of an item, in cents: each line's ingredient cost times its amount
  function costOf(item) {
    var total = 0;
    data.recipe.forEach(function (r) {
      if (r.item !== item) return;
      var g = findIngredient(r.ingredient);
      if (g) total += toCents(g.cost) * Number(r.amount);
    });
    return Math.round(total);
  }

  // costC: cost in cents. price: dollars (may be NaN when empty).
  // Share is cost / price as a percent. Over 30% gets a warning and a suggested price:
  // cost / 0.30 dollars, rounded up (costC / 30 is that in dollars).
  function facts(costC, price) {
    var priceC = price > 0 ? Math.round(price * 100) : 0;
    var f = { share: null, over: null, sugg: null };
    if (priceC > 0) {
      f.share = Math.round(costC * 100 / priceC);
      f.over = costC * 100 > MAX_SHARE * priceC;
    }
    if (f.over) f.sugg = Math.ceil(costC / 30);
    return f;
  }

  // ---------- screens ----------
  var SCREENS = ['menu', 'item', 'ingredients', 'ingredient'];

  function show(name) {
    SCREENS.forEach(function (s) { $('screen-' + s).hidden = (s !== name); });
    window.scrollTo(0, 0);
  }

  // ---------- Menu ----------
  function renderMenu() {
    var list = $('menuList');
    list.innerHTML = '';
    var over = 0;
    if (data.menu.length === 0) emptyRow(list, 'No items yet. Press New item.');
    data.menu.forEach(function (m) {
      var f = facts(costOf(m.item), m.price);
      if (f.over) over++;
      var li = el('li');
      var b = el('button', 'row');
      b.type = 'button';
      b.appendChild(el('span', '', m.item));
      b.appendChild(el('span', 'num share' + (f.over ? ' over' : ''), f.share === null ? '–' : f.share + '%'));
      b.addEventListener('click', function () { openItem(m.item); });
      li.appendChild(b);
      list.appendChild(li);
    });
    $('overCount').textContent = String(over);
  }

  function showMenu() {
    currentItem = null;
    renderMenu();
    show('menu');
  }

  // ---------- Item ----------
  function fillIngredientChoice() {
    var sel = $('lineIngredient');
    sel.innerHTML = '';
    sel.appendChild(new Option('Choose an ingredient', ''));
    data.ingredients.forEach(function (g) { sel.appendChild(new Option(g.name, g.name)); });
    sel.value = '';
  }

  function renderLines() {
    var list = $('lineList');
    list.innerHTML = '';
    var any = false;
    data.recipe.forEach(function (r, i) {
      if (currentItem === null || r.item !== currentItem) return;
      any = true;
      var li = el('li');
      var b = el('button', 'row');
      b.type = 'button';
      b.appendChild(el('span', '', r.ingredient));
      b.appendChild(el('span', 'num', String(r.amount)));
      b.addEventListener('click', function () {
        data.recipe.splice(i, 1);
        save();
        renderItem();
      });
      li.appendChild(b);
      list.appendChild(li);
    });
    if (!any) emptyRow(list, 'No lines yet.');
  }

  function showFacts() {
    var costC = currentItem === null ? 0 : costOf(currentItem);
    var f = facts(costC, parseFloat($('itemPrice').value));
    $('costOut').textContent = money(costC);
    $('shareOut').textContent = f.share === null ? '–' : f.share + '%';

    var warnBox = $('warnBox');
    if (f.over === null) {
      $('warnOut').textContent = '–';
      warnBox.className = 'fact';
    } else if (f.over) {
      $('warnOut').textContent = 'Over ' + MAX_SHARE + '%';
      warnBox.className = 'fact warn';
    } else {
      $('warnOut').textContent = 'OK';
      warnBox.className = 'fact ok';
    }

    $('suggOut').textContent = f.sugg === null ? '–' : '$' + f.sugg;
    $('suggBox').className = f.over ? 'fact warn' : 'fact';
  }

  function renderItem() {
    renderLines();
    showFacts();
  }

  function openItem(item) {
    currentItem = item;
    var m = item === null ? null : findMenu(item);
    $('itemName').value = m ? m.item : '';
    $('itemPrice').value = m ? m.price : '';
    $('lineAmount').value = '';
    fillIngredientChoice();
    setMsg($('itemMsg'), '');
    renderItem();
    show('item');
  }

  $('itemPrice').addEventListener('input', showFacts);

  $('btnAddLine').addEventListener('click', function () {
    var name = $('itemName').value.trim();
    var ingredient = $('lineIngredient').value;
    var amount = parseFloat($('lineAmount').value);
    if (currentItem === null && name === '') return setMsg($('itemMsg'), 'Type the item name first.');
    if (currentItem === null && findMenu(name)) return setMsg($('itemMsg'), 'That name is already on the menu. Open it from Menu.');
    if (ingredient === '') return setMsg($('itemMsg'), 'Choose an ingredient.');
    if (!(amount > 0)) return setMsg($('itemMsg'), 'Type an amount more than 0.');
    if (currentItem === null) currentItem = name;
    data.recipe.push({ item: currentItem, ingredient: ingredient, amount: amount });
    save();
    $('lineAmount').value = '';
    setMsg($('itemMsg'), '');
    renderItem();
  });

  $('btnSaveItem').addEventListener('click', function () {
    var name = $('itemName').value.trim();
    var price = parseFloat($('itemPrice').value);
    if (name === '') return setMsg($('itemMsg'), 'Type the item name.');
    if (!(price > 0)) return setMsg($('itemMsg'), 'Type a price more than 0.');
    var taken = data.menu.some(function (m) { return m.item === name && m.item !== currentItem; });
    if (taken) return setMsg($('itemMsg'), 'Another menu item already has that name.');

    if (currentItem !== null && currentItem !== name) {
      data.recipe.forEach(function (r) { if (r.item === currentItem) r.item = name; });
    }
    var m = currentItem === null ? null : findMenu(currentItem);
    if (m) {
      m.item = name;
      m.price = price;
    } else {
      data.menu.push({ item: name, price: price });
    }
    save();
    showMenu();
  });

  $('btnRemoveItem').addEventListener('click', function () {
    if (currentItem !== null) {
      var gone = currentItem;
      data.menu = data.menu.filter(function (m) { return m.item !== gone; });
      data.recipe = data.recipe.filter(function (r) { return r.item !== gone; });
      save();
    }
    showMenu();
  });

  $('btnBackItem').addEventListener('click', showMenu);

  // ---------- Ingredients ----------
  function showIngredients() {
    currentIngredient = null;
    var list = $('ingList');
    list.innerHTML = '';
    if (data.ingredients.length === 0) emptyRow(list, 'No ingredients yet. Press New ingredient.');
    data.ingredients.forEach(function (g) {
      var li = el('li');
      var b = el('button', 'row');
      b.type = 'button';
      b.appendChild(el('span', '', g.name));
      b.appendChild(el('span', 'num', money(toCents(g.cost))));
      b.addEventListener('click', function () { openIngredient(g.name); });
      li.appendChild(b);
      list.appendChild(li);
    });
    show('ingredients');
  }

  // ---------- Ingredient ----------
  function openIngredient(name) {
    currentIngredient = name;
    var g = name === null ? null : findIngredient(name);
    $('ingName').value = g ? g.name : '';
    $('ingCost').value = g ? g.cost : '';
    setMsg($('ingMsg'), '');
    show('ingredient');
  }

  $('btnSaveIng').addEventListener('click', function () {
    var name = $('ingName').value.trim();
    var cost = parseFloat($('ingCost').value);
    if (name === '') return setMsg($('ingMsg'), 'Type a name.');
    if (!(cost >= 0)) return setMsg($('ingMsg'), 'Type the cost each, 0 or more.');
    var lower = name.toLowerCase();
    var taken = data.ingredients.some(function (g) {
      return g.name.toLowerCase() === lower && g.name !== currentIngredient;
    });
    if (taken) return setMsg($('ingMsg'), 'An ingredient with that name already exists.');

    var g = currentIngredient === null ? null : findIngredient(currentIngredient);
    if (g) {
      if (g.name !== name) {
        var old = g.name;
        data.recipe.forEach(function (r) { if (r.ingredient === old) r.ingredient = name; });
      }
      g.name = name;
      g.cost = cost;
    } else {
      data.ingredients.push({ name: name, cost: cost });
    }
    save();
    showIngredients();
  });

  $('btnRemoveIng').addEventListener('click', function () {
    if (currentIngredient !== null) {
      var gone = currentIngredient;
      var used = data.recipe.filter(function (r) { return r.ingredient === gone; }).length;
      if (used > 0 && !confirm('Remove ' + gone + '? ' + used + ' recipe line(s) use it, and they will be removed too.')) return;
      data.ingredients = data.ingredients.filter(function (g) { return g.name !== gone; });
      data.recipe = data.recipe.filter(function (r) { return r.ingredient !== gone; });
      save();
    }
    showIngredients();
  });

  $('btnBackIngredient').addEventListener('click', showIngredients);

  // ---------- wiring ----------
  $('btnNewItem').addEventListener('click', function () { openItem(null); });
  $('btnIngredients').addEventListener('click', showIngredients);
  $('btnBackMenu').addEventListener('click', showMenu);
  $('btnNewIng').addEventListener('click', function () { openIngredient(null); });

  // Start: keep the examples, show Menu
  save();
  showMenu();
})();
</script>
</body>
</html>
```

This file works entirely in the browser. Changes are kept in this browser's local storage, so they stay after a reload but do not move to another computer, and clearing site data removes them.

I made three choices the plan did not spell out. Removing an ingredient asks first when a recipe uses it, and then removes those recipe lines too. Tapping a line removes it straight away with no undo. A new item that gets lines but is never saved keeps those lines in the recipe.
