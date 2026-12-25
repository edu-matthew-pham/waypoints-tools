export default {
  id: 'catalogue',
  title: 'Recipe Box & Catalogue',
  tier: 'data',
  blurb: 'Browseable Cards grid with live search, category filter, full detail panel, and an Add new tab that keeps your place.',
  tags: ['Cards', 'Tabs', 'Container', 'Filter', 'Remember'],
  text: `# App Recipe Box & Catalogue

- event text: 3
- size: wide
- theme: warm
- table Recipes: title, category, time (number), summary, steps, pic (picture) (remembered)

  | title | category | time | summary | steps | pic |
  |---|---|---|---|---|---|
  | Berry Oat Bowl | Breakfast | 5 | Warm oats with fruit and honey | Simmer rolled oats with milk for 4 minutes, then top with sliced berries and a drizzle of honey. | heart |
  | Veggie Pita Wrap | Lunch | 10 | Crunchy salad wrap with hummus | Spread hummus across a warm pita, layer lettuce, cucumber, grated carrot and tomato, then roll tightly. | tick |
  | Tomato Basil Pasta | Dinner | 20 | Quick weeknight pasta sauce | Cook pasta until tender. Simmer crushed tomatoes with garlic and olive oil, toss together and top with basil. | star |
  | Banana Smoothie | Snack | 3 | Cold banana and milk blend | Blend one ripe banana, a cup of cold milk, a pinch of cinnamon and two ice cubes until smooth. | water |
  | Cheese Toastie | Lunch | 8 | Golden pan-toasted sandwich | Butter the outside of two slices of bread, fill with grated cheese and tomato, and toast until golden on both sides. | smile |
  | Apple Cinnamon Bites | Snack | 12 | Warm spiced apple slices | Slice two apples, toss with a pinch of cinnamon, and bake or pan-soften until tender. | trophy |

# Screen Catalogue
- Title: text "Recipe Box"; x: 24; y: 16; width: 320; height: 36
- NavTabs: tabs; x: 24; y: 58; width: 1152; height: 638; tabs: "Browse, Add new"; value: "Browse"; layout: "column"; gap: 12; padding: 14
- BrowseRow: container; width: 1124; height: 560; layout: "row"; gap: 16; padding: 0; border: no; in: NavTabs; tab: "Browse"; fill: yes
- LeftCol: container; width: 680; height: 560; layout: "column"; gap: 12; padding: 0; border: no; in: BrowseRow; fill: yes
- SearchRow: container; width: 680; height: 42; layout: "row"; gap: 12; padding: 0; border: no; in: LeftCol
- SearchInput: text input ""; width: 400; height: 42; in: SearchRow; fill: yes
- CatFilter: dropdown; width: 240; height: 42; options: "All, Breakfast, Lunch, Dinner, Snack"; value: "All"; in: SearchRow
- Grid: cards; width: 680; height: 500; shows: Recipes; titleField: "title"; bodyField: "summary"; pictureField: "pic"; layout: "grid"; cols: 2; in: LeftCol; fill: yes
- DetailPanel: container; width: 420; height: 560; layout: "column"; gap: 14; padding: 18; colour: "#fff7ed"; in: BrowseRow
- DetailHeader: container; width: 384; height: 96; layout: "row"; gap: 14; padding: 0; align: center; border: no; in: DetailPanel
- DetailPic: image; width: 96; height: 96; picture: Pictures.heart; in: DetailHeader
- DetailMetaCol: container; width: 274; height: 88; layout: "column"; gap: 4; padding: 0; border: no; in: DetailHeader; fill: yes
- DetailTitle: text "Pick a recipe"; width: 274; height: 40; in: DetailMetaCol
- DetailMeta: text "Click any card on the left to read the steps."; width: 274; height: 40; in: DetailMetaCol
- DetailSteps: text ""; width: 384; height: 380; in: DetailPanel; fill: yes
- AddForm: container; width: 1124; height: 560; layout: "column"; gap: 14; padding: 8; border: no; in: NavTabs; tab: "Add new"; fill: yes
- AddHeading: text "Add a new recipe"; width: 400; height: 34; in: AddForm
- AddMetaRow: container; width: 1108; height: 42; layout: "row"; gap: 12; padding: 0; border: no; in: AddForm
- NewTitle: text input ""; width: 420; height: 42; in: AddMetaRow; fill: yes
- NewCat: dropdown; width: 200; height: 42; options: "Breakfast, Lunch, Dinner, Snack"; value: "Dinner"; in: AddMetaRow
- NewTime: text input ""; width: 140; height: 42; in: AddMetaRow
- NewPic: dropdown; width: 160; height: 42; options: "star, heart, water, smile, trophy, tick"; value: "star"; in: AddMetaRow
- NewSummary: text input ""; width: 1108; height: 42; in: AddForm
- NewSteps: text input ""; width: 1108; height: 42; in: AddForm
- AddSaveRow: container; width: 1108; height: 48; layout: "row"; gap: 16; padding: 0; align: center; border: no; in: AddForm
- SaveRecipeBtn: button "Save recipe"; width: 240; height: 48; colour: "#2fa36b"; in: AddSaveRow
- AddStatus: text "Fill in title, minutes, summary and steps."; width: 520; height: 36; in: AddSaveRow; fill: yes

## Screen starts
- DetailTitle.text = Recipes[0].title
- DetailMeta.text = "{Recipes[0].category}  ·  {Recipes[0].time} min"
- DetailSteps.text = Recipes[0].steps
- DetailPic.picture = Recipes[0].pic

## SearchInput.text changed
- Filter Grid by "any" contains SearchInput.text

## CatFilter changed
### CatFilter.value == "All"
- Filter Grid by "category" == ""
### Else
- Filter Grid by "category" == CatFilter.value

## Grid.item clicked
- DetailTitle.text = Grid.clickedItem.title
- DetailMeta.text = "{Grid.clickedItem.category}  ·  {Grid.clickedItem.time} min"
- DetailSteps.text = Grid.clickedItem.steps
- DetailPic.picture = Grid.clickedItem.pic

## SaveRecipeBtn clicked
### NewTitle.text != "" and NewSteps.text != ""
- Add row to Recipes: title = NewTitle.text, category = NewCat.value, time = max(1, int(NewTime.text)), summary = if(NewSummary.text != "", NewSummary.text, NewCat.value), steps = NewSteps.text, pic = NewPic.value
- NewTitle.text = ""
- NewTime.text = ""
- NewSummary.text = ""
- NewSteps.text = ""
- AddStatus.text = "Saved!"
- NavTabs.value = "Browse"
### Else
- AddStatus.text = "Give the recipe at least a title and steps."
`,
};
