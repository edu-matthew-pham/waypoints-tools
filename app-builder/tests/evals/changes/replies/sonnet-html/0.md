```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Plan Cafe menu costs</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #f6f1ea; color: #2d241c; }
  main { max-width: 760px; margin: 0 auto; padding: 24px 16px; }
  .screen { background: #fff; border-radius: 12px; padding: 24px; box-shadow: 0 2px 10px rgba(0,0,0,.08); }
  .screen[hidden], [hidden] { display: none !important; }
  h1 { margin: 0 0 16px; font-size: 1.5rem; }
  h2 { margin: 24px 0 8px; font-size: 1.1rem; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e8dfd4; }
  th { font-size: .85rem; color: #75665a; }
  tr.tap { cursor: pointer; }
  tr.tap:hover { background: #fbf5ec; }
  label { display: block; margin: 12px 0; font-weight: 600; }
  input, select { display: block; width: 100%; margin-top: 4px; padding: 9px; font: inherit; border: 1px solid #c9bbab; border-radius: 7px; background: #fff; }
  button { font: inherit; padding: 9px 16px; border-radius: 7px; border: 1px solid #7a4b2a; background: #fff; color: #7a4b2a; cursor: pointer; }
  button.main { background: #7a4b2a; color: #fff; }
  button.danger { border-color: #a32d22; color: #a32d22; }
  button.link { border: 0; background: none; padding: 0; text-decoration: underline; }
  .buttons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
  .results { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 16px 0; }
  .result { background: #fbf5ec; border-radius: 8px; padding: 12px; }
  .result span { display: block; font-size: .85rem; color: #75665a; }
  .result strong { font-size: 1.4rem; }
  .over { color: #a32d22; font-weight: 700; }
  .ok { color: #23703a; font-weight: 700; }
  .add { display: grid; grid-template-columns: 2fr 1fr auto; gap: 10px; align-items: end; margin-top: 12px; }
  .add label { margin: 0; }
  .message { color: #a32d22; min-height: 1.3em; margin: 12px 0 0; }
  .empty { color: #75665a; }
</style>
</head>
<body>
<main>

  <section class="screen" id="menu">
    <h1>Menu</h1>
    <h2>Menu costs</h2>
    <table>
      <thead><tr><th>Item</th><th>Sell price</th><th>Cost to make</th><th>Share of price</th><th>Over 30%</th></tr></thead>
      <tbody id="menuRows"></tbody>
    </table>
    <div class="buttons">
      <button class="main" id="newItem">New item</button>
      <button id="toIngredients">Ingredients</button>
    </div>
  </section>

  <section class="screen" id="item" hidden>
    <h1>Item</h1>
    <label>Item <input id="itemName" type="text" autocomplete="off"></label>
    <label>Sell price <input id="sellPrice" type="number" min="0" step="any"></label>
    <div class="results">
      <div class="result"><span>Cost to make</span><strong id="cost"></strong></div>
      <div class="result"><span>Share of price</span><strong id="share"></strong></div>
      <div class="result"><span>Over 30%</span><strong id="over"></strong></div>
      <div class="result"><span>Price to charge</span><strong id="charge"></strong></div>
    </div>
    <h2>Item ingredients</h2>
    <table>
      <thead><tr><th>Ingredient</th><th>How many</th><th>Cost</th><th></th></tr></thead>
      <tbody id="recipeRows"></tbody>
    </table>
    <div class="add">
      <label>Ingredient <select id="choice"></select></label>
      <label>How many <input id="howMany" type="number" min="0" step="any"></label>
      <button id="putIn">Put in item</button>
    </div>
    <p class="message" id="itemMessage" role="alert"></p>
    <div class="buttons">
      <button class="main" id="saveItem">Save item</button>
      <button class="danger" id="deleteItem">Delete item</button>
      <button id="back">Back</button>
    </div>
  </section>

  <section class="screen" id="ingredients" hidden>
    <h1>Ingredients</h1>
    <table>
      <thead><tr><th>Ingredient</th><th>Price each</th></tr></thead>
      <tbody id="ingredientRows"></tbody>
    </table>
    <div class="buttons">
      <button class="main" id="newIngredient">New ingredient</button>
      <button id="backToMenu">Back to menu</button>
    </div>
  </section>

  <section class="screen" id="ingredient" hidden>
    <h1>Ingredient</h1>
    <label>Ingredient name <input id="ingredientName" type="text" autocomplete="off"></label>
    <label>Price each <input id="priceEach" type="number" min="0" step="any"></label>
    <h2>Used in</h2>
    <div id="usedIn"></div>
    <p class="message" id="ingredientMessage" role="alert"></p>
    <div class="buttons">
      <button class="main" id="saveIngredient">Save ingredient</button>
      <button class="danger" id="removeIngredient">Remove ingredient</button>
      <button id="cancel">Cancel</button>
    </div>
  </section>

</main>
<script>
const KEY = "cafeMenuCosts";

const START = {
  nextId: 100,
  ingredients: [
    { id: 1, name: "Avocado", price: 2.5 },
    { id: 2, name: "Bread slice", price: 0.5 },
    { id: 3, name: "Feta serve", price: 1.6 },
    { id: 4, name: "Egg", price: 0.6 }
  ],
  items: [
    { id: 11, name: "Avocado toast", price: 14 },
    { id: 12, name: "Eggs on toast", price: 12 }
  ],
  recipes: [
    { item: 11, ingredient: 1, qty: 1 },
    { item: 11, ingredient: 2, qty: 2 },
    { item: 11, ingredient: 3, qty: 1 },
    { item: 12, ingredient: 4, qty: 2 },
    { item: 12, ingredient: 2, qty: 2 }
  ]
};

let data = load();
let itemId = null;        // null means a new item
let ingredientId = null;  // null means a new ingredient

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.items && saved.ingredients && saved.recipes) return saved;
  } catch (e) {}
  return JSON.parse(JSON.stringify(START));
}

function store() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert("This browser would not save the change."); }
}

const $ = id => document.getElementById(id);
const findItem = id => data.items.find(x => x.id === id);
const findIngredient = id => data.ingredients.find(x => x.id === id);
const linesFor = id => data.recipes.filter(r => r.item === id);

function money(n) { return "$" + n.toFixed(2); }
function shortMoney(n) { return Number.isInteger(n) ? "$" + n : money(n); }

function costCents(id) {
  const total = linesFor(id).reduce((sum, r) => sum + findIngredient(r.ingredient).price * 100 * r.qty, 0);
  return Math.round(total);
}

// Works in cents so that exactly 30% is OK and $5.10 gives $17
function figures(id, price) {
  const cents = costCents(id);
  const result = { cost: money(cents / 100), share: "—", over: "—", charge: "—", isOver: null };
  if (price === null || price <= 0) return result;
  const sellCents = Math.round(price * 100);
  result.isOver = cents * 10 > sellCents * 3;
  result.share = (cents / sellCents * 100).toFixed(1) + "%";
  result.over = result.isOver ? "Over 30%" : "OK";
  if (result.isOver) result.charge = "$" + Math.ceil(cents / 30);
  return result;
}

function show(screen) {
  document.querySelectorAll(".screen").forEach(s => s.hidden = s.id !== screen);
  window.scrollTo(0, 0);
}

function cell(row, content) {
  const td = row.insertCell();
  td.append(content);
  return td;
}

function button(text, className, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.className = className;
  b.onclick = action;
  return b;
}

function emptyRow(body, text, columns) {
  const td = cell(body.insertRow(), text);
  td.colSpan = columns;
  td.className = "empty";
}

function openMenu() {
  const body = $("menuRows");
  body.textContent = "";
  data.items.forEach(item => {
    const f = figures(item.id, item.price);
    const row = body.insertRow();
    row.className = "tap";
    row.onclick = () => openItem(item.id);
    cell(row, button(item.name, "link"));
    cell(row, item.price === null ? "—" : shortMoney(item.price));
    cell(row, f.cost);
    cell(row, f.share);
    cell(row, f.over).className = f.isOver === null ? "" : f.isOver ? "over" : "ok";
  });
  if (!data.items.length) emptyRow(body, "No items yet", 5);
  show("menu");
}

function openItem(id) {
  itemId = id;
  const item = findItem(id);
  $("itemName").value = item ? item.name : "";
  $("sellPrice").value = item && item.price !== null ? item.price : "";
  $("howMany").value = "";
  $("itemMessage").textContent = "";

  const choice = $("choice");
  choice.textContent = "";
  choice.add(new Option("Choose…", ""));
  data.ingredients.forEach(i => choice.add(new Option(i.name, i.id)));

  drawItem();
  show("item");
}

function typedPrice() {
  const text = $("sellPrice").value;
  return text === "" ? null : Number(text);
}

function drawFigures() {
  const f = figures(itemId, typedPrice());
  $("cost").textContent = f.cost;
  $("share").textContent = f.share;
  $("over").textContent = f.over;
  $("over").className = f.isOver === null ? "" : f.isOver ? "over" : "ok";
  $("charge").textContent = f.charge;
}

function drawItem() {
  const body = $("recipeRows");
  body.textContent = "";
  const lines = linesFor(itemId);
  lines.forEach(line => {
    const ingredient = findIngredient(line.ingredient);
    const row = body.insertRow();
    cell(row, ingredient.name);
    cell(row, String(line.qty));
    cell(row, money(ingredient.price * line.qty));
    cell(row, button("Take out", "danger", () => {
      data.recipes = data.recipes.filter(r => r !== line);
      store();
      drawItem();
    }));
  });
  if (!lines.length) emptyRow(body, "No ingredients yet", 4);
  $("deleteItem").hidden = itemId === null;
  drawFigures();
}

// Saves the name and sell price. Returns false if something needs fixing.
function saveItemDetails() {
  const name = $("itemName").value.trim();
  const price = typedPrice();
  let problem = "";
  if (!name) problem = "Type a name in Item.";
  else if (data.items.some(x => x.id !== itemId && x.name.toLowerCase() === name.toLowerCase()))
    problem = "There is already an item with that name.";
  else if ($("sellPrice").validity.badInput || (price !== null && price < 0))
    problem = "Sell price needs to be a number, 0 or more.";
  $("itemMessage").textContent = problem;
  if (problem) return false;

  if (itemId === null) {
    itemId = data.nextId++;
    data.items.push({ id: itemId, name, price });
  } else {
    Object.assign(findItem(itemId), { name, price });
  }
  store();
  return true;
}

$("putIn").onclick = () => {
  const ingredient = Number($("choice").value);
  const qty = Number($("howMany").value);
  if (!ingredient) { $("itemMessage").textContent = "Choose an Ingredient."; return; }
  if (!(qty > 0)) { $("itemMessage").textContent = "Type a number above 0 in How many."; return; }
  if (!saveItemDetails()) return;

  const line = data.recipes.find(r => r.item === itemId && r.ingredient === ingredient);
  if (line) line.qty = qty;
  else data.recipes.push({ item: itemId, ingredient, qty });
  store();
  $("choice").value = "";
  $("howMany").value = "";
  drawItem();
};

$("saveItem").onclick = () => {
  if (!saveItemDetails()) return;
  if (typedPrice() === null) { $("itemMessage").textContent = "Type a number in Sell price."; return; }
  openMenu();
};

$("deleteItem").onclick = () => {
  if (!confirm("Delete this item?")) return;
  data.items = data.items.filter(x => x.id !== itemId);
  data.recipes = data.recipes.filter(r => r.item !== itemId);
  store();
  openMenu();
};

function openIngredients() {
  const body = $("ingredientRows");
  body.textContent = "";
  data.ingredients.forEach(i => {
    const row = body.insertRow();
    row.className = "tap";
    row.onclick = () => openIngredient(i.id);
    cell(row, button(i.name, "link"));
    cell(row, money(i.price));
  });
  if (!data.ingredients.length) emptyRow(body, "No ingredients yet", 2);
  show("ingredients");
}

function openIngredient(id) {
  ingredientId = id;
  const ingredient = findIngredient(id);
  $("ingredientName").value = ingredient ? ingredient.name : "";
  $("priceEach").value = ingredient ? ingredient.price.toFixed(2) : "";
  $("ingredientMessage").textContent = "";
  $("removeIngredient").hidden = id === null;

  const names = data.recipes.filter(r => r.ingredient === id).map(r => findItem(r.item).name);
  const used = $("usedIn");
  used.textContent = "";
  (names.length ? names : ["Not used yet"]).forEach(name => {
    const line = document.createElement("div");
    line.textContent = name;
    used.append(line);
  });
  show("ingredient");
}

$("saveIngredient").onclick = () => {
  const name = $("ingredientName").value.trim();
  const text = $("priceEach").value;
  const price = Number(text);
  let problem = "";
  if (!name) problem = "Type an Ingredient name.";
  else if (data.ingredients.some(x => x.id !== ingredientId && x.name.toLowerCase() === name.toLowerCase()))
    problem = "There is already an ingredient with that name.";
  else if (text === "" || !(price >= 0)) problem = "Type a number, 0 or more, in Price each.";
  $("ingredientMessage").textContent = problem;
  if (problem) return;

  if (ingredientId === null) data.ingredients.push({ id: data.nextId++, name, price });
  else Object.assign(findIngredient(ingredientId), { name, price });
  store();
  openIngredients();
};

$("removeIngredient").onclick = () => {
  if (!confirm("Remove this ingredient? It will also come out of every item that uses it.")) return;
  data.ingredients = data.ingredients.filter(x => x.id !== ingredientId);
  data.recipes = data.recipes.filter(r => r.ingredient !== ingredientId);
  store();
  openIngredients();
};

$("sellPrice").oninput = drawFigures;
$("newItem").onclick = () => openItem(null);
$("toIngredients").onclick = openIngredients;
$("back").onclick = openMenu;
$("newIngredient").onclick = () => openIngredient(null);
$("backToMenu").onclick = openMenu;
$("cancel").onclick = openIngredients;

openMenu();
</script>
</body>
</html>
```

Everything in the plan can be done this way. Some things to know when you try it:

- **Your second example assumes Avocado toast still sells for $14.** If you do the first example and save the price as $17, the second will show 32.9% instead of 40.0% (cost to make and price to charge still match). To follow it exactly, set the sell price back to 14 and press Save item first.
- **Put in item and Take out save straight away.** Put in item also saves the item's name and sell price, so Back won't undo it.
- **Putting in an ingredient that's already there** replaces its "How many" rather than adding to it.

