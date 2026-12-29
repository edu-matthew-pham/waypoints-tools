export default {
  id: 'catalogue',
  title: 'Recipe Box & Catalogue',
  tier: 'data',
  blurb: 'Browseable Cards grid with live search, category filter, full detail panel, and an Add new tab that keeps your place.',
  tags: ['Cards', 'Tabs', 'Container', 'Filter', 'Remember'],
  text: `# App Recipe Box & Catalogue

- event text: 3
- rearrange on phones: on
- size: wide
- theme: warm
- table recipes: title, category, time (number), summary, steps, pic (picture) (remembered)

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
- LeftColumn: container; width: 680; height: 560; layout: "column"; gap: 12; padding: 0; border: no; in: BrowseRow; fill: yes
- SearchRow: container; width: 680; height: 42; layout: "row"; gap: 12; padding: 0; border: no; in: LeftColumn
- SearchInput: text input ""; width: 400; height: 42; in: SearchRow; fill: yes
- CategoryFilter: dropdown; width: 240; height: 42; options: "All, Breakfast, Lunch, Dinner, Snack"; value: "All"; in: SearchRow
- Grid: cards; width: 680; height: 500; shows: recipes; titleField: "title"; bodyField: "summary"; pictureField: "pic"; layout: "grid"; cols: 2; in: LeftColumn; fill: yes
- DetailPanel: container; width: 420; height: 560; layout: "column"; gap: 14; padding: 18; colour: "#fff7ed"; in: BrowseRow
- DetailHeader: container; width: 384; height: 96; layout: "row"; gap: 14; padding: 0; align: center; border: no; in: DetailPanel
- DetailPicture: image; width: 96; height: 96; picture: Pictures.heart; in: DetailHeader
- DetailInfoColumn: container; width: 274; height: 88; layout: "column"; gap: 4; padding: 0; border: no; in: DetailHeader; fill: yes
- DetailTitle: text "Pick a recipe"; width: 274; height: 40; in: DetailInfoColumn
- DetailInfo: text "Click any card on the left to read the steps."; width: 274; height: 40; in: DetailInfoColumn
- DetailSteps: text ""; width: 384; height: 380; in: DetailPanel; fill: yes
- AddForm: container; width: 1124; height: 560; layout: "column"; gap: 14; padding: 8; border: no; in: NavTabs; tab: "Add new"; fill: yes
- AddHeading: text "Add a new recipe"; width: 400; height: 34; in: AddForm
- AddInfoRow: container; width: 1108; height: 42; layout: "row"; gap: 12; padding: 0; border: no; in: AddForm
- NewTitleInput: text input ""; width: 420; height: 42; in: AddInfoRow; fill: yes
- NewCategoryPicker: dropdown; width: 200; height: 42; options: "Breakfast, Lunch, Dinner, Snack"; value: "Dinner"; in: AddInfoRow
- NewTimeInput: text input ""; width: 140; height: 42; in: AddInfoRow
- NewPicturePicker: dropdown; width: 160; height: 42; options: "star, heart, water, smile, trophy, tick"; value: "star"; in: AddInfoRow
- NewSummaryInput: text input ""; width: 1108; height: 42; in: AddForm
- NewStepsInput: text input ""; width: 1108; height: 42; in: AddForm
- AddSaveRow: container; width: 1108; height: 48; layout: "row"; gap: 16; padding: 0; align: center; border: no; in: AddForm
- SaveRecipeButton: button "Save recipe"; width: 240; height: 48; colour: "#2fa36b"; in: AddSaveRow
- AddStatus: text "Fill in title, minutes, summary and steps."; width: 520; height: 36; in: AddSaveRow; fill: yes

## Screen starts
- DetailTitle.text = recipes[0].title
- DetailInfo.text = "{recipes[0].category}  ·  {recipes[0].time} min"
- DetailSteps.text = recipes[0].steps
- DetailPicture.picture = recipes[0].pic

## SearchInput.text changed
- Filter Grid by "any" contains SearchInput.text

## CategoryFilter changed
### CategoryFilter.value == "All"
- Filter Grid by "category" == ""
### Else
- Filter Grid by "category" == CategoryFilter.value

## Grid.item clicked
- DetailTitle.text = Grid.clickedItem.title
- DetailInfo.text = "{Grid.clickedItem.category}  ·  {Grid.clickedItem.time} min"
- DetailSteps.text = Grid.clickedItem.steps
- DetailPicture.picture = Grid.clickedItem.pic

## SaveRecipeButton clicked
### NewTitleInput.text != "" and NewStepsInput.text != ""
- Add row to recipes: title = NewTitleInput.text, category = NewCategoryPicker.value, time = max(1, int(NewTimeInput.text)), summary = if(NewSummaryInput.text != "", NewSummaryInput.text, NewCategoryPicker.value), steps = NewStepsInput.text, pic = NewPicturePicker.value
- NewTitleInput.text = ""
- NewTimeInput.text = ""
- NewSummaryInput.text = ""
- NewStepsInput.text = ""
- AddStatus.text = "Saved!"
- NavTabs.value = "Browse"
### Else
- AddStatus.text = "Give the recipe at least a title and steps."
`,
};
