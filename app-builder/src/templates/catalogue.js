export default {
  id: 'catalogue',
  title: 'Recipe Box & Catalogue',
  tier: 'data',
  blurb: 'Browseable Cards grid with live search, category filter, full detail panel, and an Add new tab that keeps your place.',
  tags: ['Cards', 'Tabs', 'Groups', 'Filter', 'Remember'],
  text: `# App Recipe Box & Catalogue
- size: wide
- theme: warm
- group BrowseGroup = [SearchInput, CatFilter, Grid, DetailBox, DetailPic, DetailTitle, DetailMeta, DetailSteps]
- group AddGroup = [AddHeading, NewTitle, NewCat, NewTime, NewSummary, NewSteps, NewPic, SaveRecipeBtn, AddStatus]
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
- Title: text "Recipe Box"; x: 24; y: 18; width: 260; height: 38
- NavTabs: tabs; x: 300; y: 16; width: 320; height: 42; tabs: "Browse, Add new"; value: "Browse"
- SearchInput: text input ""; x: 24; y: 74; width: 420; height: 42
- CatFilter: dropdown; x: 458; y: 74; width: 256; height: 42; options: "All, Breakfast, Lunch, Dinner, Snack"; value: "All"
- Grid: cards; x: 24; y: 132; width: 690; height: 560; shows: Recipes; titleField: "title"; bodyField: "summary"; pictureField: "pic"; layout: "grid"; cols: 2
- DetailBox: box; x: 740; y: 74; width: 436; height: 618; colour: "#fff7ed"
- DetailPic: image; x: 764; y: 98; width: 96; height: 96; picture: Pictures.heart
- DetailTitle: text "Pick a recipe"; x: 878; y: 106; width: 274; height: 40
- DetailMeta: text "Click any card on the left to read the steps."; x: 878; y: 150; width: 274; height: 40
- DetailSteps: text ""; x: 764; y: 218; width: 388; height: 440
- AddHeading: text "Add a new recipe"; x: 24; y: 84; width: 400; height: 36; hidden: yes
- NewTitle: text input ""; x: 24; y: 134; width: 420; height: 42; hidden: yes
- NewCat: dropdown; x: 460; y: 134; width: 220; height: 42; hidden: yes; options: "Breakfast, Lunch, Dinner, Snack"; value: "Dinner"
- NewTime: text input ""; x: 696; y: 134; width: 140; height: 42; hidden: yes
- NewPic: dropdown; x: 852; y: 134; width: 160; height: 42; hidden: yes; options: "star, heart, water, smile, trophy, tick"; value: "star"
- NewSummary: text input ""; x: 24; y: 194; width: 988; height: 42; hidden: yes
- NewSteps: text input ""; x: 24; y: 254; width: 988; height: 42; hidden: yes
- SaveRecipeBtn: button "Save recipe"; x: 24; y: 318; width: 240; height: 48; hidden: yes; colour: "#2fa36b"
- AddStatus: text "Fill in title, minutes, summary and steps."; x: 280; y: 326; width: 520; height: 36; hidden: yes

## Screen starts
- DetailTitle.text = Recipes[0].title
- DetailMeta.text = "{Recipes[0].category}  ·  {Recipes[0].time} min"
- DetailSteps.text = Recipes[0].steps
- DetailPic.picture = Recipes[0].pic

## NavTabs tab changed
### NavTabs.value == "Browse"
- Show BrowseGroup
- Hide AddGroup
### Else
- Hide BrowseGroup
- Show AddGroup

## SearchInput.text changes
- Filter Grid: "any" contains SearchInput.text

## CatFilter changed
### CatFilter.value == "All"
- Filter Grid: "category" == ""
### Else
- Filter Grid: "category" == CatFilter.value

## Grid item clicked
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
- Show BrowseGroup
- Hide AddGroup
### Else
- AddStatus.text = "Give the recipe at least a title and steps."
`,
};
