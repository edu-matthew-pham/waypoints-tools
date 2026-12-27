import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

const RECIPE_APP = `# App Recipe Filter
- table Recipes: title, diet, cuisine

  | title | diet | cuisine |
  |---|---|---|
  | Bibimbap | Gluten free | Korean |
  | Ramen | Regular | Japanese |
  | Miso Soup | Gluten free | Japanese |
  | Pasta | Regular | Italian |

- list Cuisines = ["Korean", "Japanese"]
- variable matchCount = 0
- variable pickedTitle = ""

# Screen Main
- RecipeCards: cards; shows: Recipes; titleField: title; bodyField: cuisine
- BtnGF: button "GF"
- BtnCuisines: button "K or J"
- BtnSearch: button "Soup"
- BtnClearSearch: button "Clear search"
- BtnClearAll: button "Reset"
- BtnCount: button "Count"

## BtnGF clicked
- Filter RecipeCards: "diet" == "Gluten free"

## BtnCuisines clicked
- Filter RecipeCards: "cuisine" == Cuisines

## BtnSearch clicked
- Filter RecipeCards: "any" contains "soup"

## BtnClearSearch clicked
- Filter RecipeCards: "any" contains ""

## BtnClearAll clicked
- Filter RecipeCards: "" == ""

## BtnCount clicked
- matchCount = count(filter(Recipes, "cuisine", Cuisines))

## RecipeCards item clicked
- pickedTitle = RecipeCards.clickedItem.title
`;

test('filter() expression and Filter view action round-trip in Event Text', () => {
  const r = readEventText(RECIPE_APP);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /Filter RecipeCards by "diet" == "Gluten free"/);
  assert.match(printed, /Filter RecipeCards by "any" contains "soup"/);
  const r2 = readEventText(printed);
  assert.deepEqual(r2.errors, []);
});

test('Faceted Filter view: AND across fields, OR within list, contains on any, and click picks filtered row', () => {
  const { project, errors } = readEventText(RECIPE_APP);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project);
  rt.start();

  const cards = rt.instancesOf('RecipeCards')[0];
  assert.equal(rt.viewItems(cards).length, 4);

  // filter() expression with list (Korean OR Japanese)
  rt.click(rt.instancesOf('BtnCount')[0].id);
  assert.equal(rt.getVar('matchCount'), 3);

  // Filter 1: diet == "Gluten free" -> Bibimbap, Miso Soup
  rt.click(rt.instancesOf('BtnGF')[0].id);
  assert.deepEqual(rt.viewItems(cards).map((r) => r.title), ['Bibimbap', 'Miso Soup']);

  // Filter 2 stacked (AND): cuisine in ["Korean", "Japanese"] -> still Bibimbap, Miso Soup
  rt.click(rt.instancesOf('BtnCuisines')[0].id);
  assert.deepEqual(rt.viewItems(cards).map((r) => r.title), ['Bibimbap', 'Miso Soup']);

  // Filter 3 stacked (AND): any contains "soup" -> only Miso Soup
  rt.click(rt.instancesOf('BtnSearch')[0].id);
  assert.deepEqual(rt.viewItems(cards).map((r) => r.title), ['Miso Soup']);

  // Clicking the 0th visible card picks Miso Soup (NOT Bibimbap!)
  rt.itemClick(cards.id, 0);
  assert.equal(rt.getVar('pickedTitle'), 'Miso Soup');

  // Clearing just "any" keeps diet + cuisine filters active
  rt.click(rt.instancesOf('BtnClearSearch')[0].id);
  assert.deepEqual(rt.viewItems(cards).map((r) => r.title), ['Bibimbap', 'Miso Soup']);

  // Clearing all restores all 4, and the stored table was never mutated
  rt.click(rt.instancesOf('BtnClearAll')[0].id);
  assert.equal(rt.viewItems(cards).length, 4);
  assert.equal(rt.tableOf('Recipes').length, 4);
});

test('Filter both levels: match: any (top-level OR) and contains all (inner-level AND)', () => {
  const src = `# App Two-level filter
- table Tasks: title, priority, overdue, tags

  | title | priority | overdue | tags |
  |---|---|---|---|
  | Tax | high | no | finance, urgent |
  | Milk | low | yes | home, quick |
  | Essay | low | no | school, urgent, quick |

# Screen Main
- AnyCards: cards; shows: Tasks; titleField: title; match: any
- AllCards: cards; shows: Tasks; titleField: title
- BtnOr: button "Urgent or Overdue"
- BtnTagsAll: button "Urgent AND Quick"

## BtnOr clicked
- Filter AnyCards: "priority" == "high"
- Filter AnyCards: "overdue" == "yes"

## BtnTagsAll clicked
- Filter AllCards: "tags" contains all ["urgent", "quick"]
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /match: any/);
  assert.match(printed, /contains all \["urgent", "quick"\]/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(r.project);
  rt.start();

  // Top-level OR (match: any): priority == high OR overdue == yes -> Tax, Milk
  rt.click(rt.instancesOf('BtnOr')[0].id);
  assert.deepEqual(rt.viewItems(rt.instancesOf('AnyCards')[0]).map((x) => x.title), ['Tax', 'Milk']);

  // Inner-level AND (contains all): tags has BOTH "urgent" AND "quick" -> Essay only
  rt.click(rt.instancesOf('BtnTagsAll')[0].id);
  assert.deepEqual(rt.viewItems(rt.instancesOf('AllCards')[0]).map((x) => x.title), ['Essay']);
});

test('Table list field: Event Text round-trip, chained indexing row.notes[i], Add row with list, and Filter on list field', () => {
  const src = `# App List field test
- table Songs: title, notes (list), tags (list)

  | title | notes | tags |
  |---|---|---|
  | Ode | [64, 64, 65, 67] | ["classical", "easy"] |
  | Blues | [60, 63, 65] | ["jazz", "easy"] |

- variable secondNote = 0
- variable noteCount = 0

# Screen Main
- SongCards: cards; shows: Songs; titleField: title; bodyField: tags
- BtnRead: button "Read"
- BtnAdd: button "Add"
- BtnFilter: button "Filter"

## BtnRead clicked
- secondNote = Songs[0].notes[2]
- noteCount = count(Songs[0].notes)

## BtnAdd clicked
- Add row to Songs: title = "Scale", notes = [60, 62, 64], tags = ["classical", "jazz"]

## BtnFilter clicked
- Filter SongCards: "tags" contains all ["classical", "jazz"]
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.project.variables[0].value[0].notes, [64, 64, 65, 67]);
  assert.deepEqual(r.project.variables[0].value[0].tags, ['classical', 'easy']);
  const printed = eventText(r.project);
  assert.match(printed, /notes \(list\), tags \(list\)/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(r.project);
  rt.start();

  rt.click(rt.instancesOf('BtnRead')[0].id);
  assert.equal(rt.getVar('secondNote'), 65);
  assert.equal(rt.getVar('noteCount'), 4);

  rt.click(rt.instancesOf('BtnAdd')[0].id);
  assert.deepEqual(rt.tableOf('Songs')[2].notes, [60, 62, 64]);
  assert.deepEqual(rt.tableOf('Songs')[2].tags, ['classical', 'jazz']);

  rt.click(rt.instancesOf('BtnFilter')[0].id);
  assert.deepEqual(rt.viewItems(rt.instancesOf('SongCards')[0]).map((x) => x.title), ['Scale']);
});
