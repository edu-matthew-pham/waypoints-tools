# App Class Finder

- event text: 3
- size: phone
- theme: warm
- fit: 16
- web page: on
- sends to the page: param classChosen
- table classes: name, date, start, cost, left (number)

  | name | date | start | cost | left |
  |---|---|---|---|---|
  | Hand building | Thursday 7 January | 6 pm | $55 | 6 |
  | First bowl | Saturday 9 January | 10 am | $70 | 1 |
  | Family clay | Saturday 9 January | 2 pm | $60 for two | 6 |
  | First bowl | Saturday 16 January | 10 am | $70 | 6 |

---

# Screen Finder

- KindPicker: dropdown; x: 16; y: 16; width: 358; height: 44; options: "All, First bowl, Hand building, Family clay"; value: "All"
- ClassCards: cards; x: 16; y: 76; width: 358; height: 500; shows: classes; layout: "stack"
- ClassName: text "{row.name}, {row.cost}"; width: 320; height: 28; in: ClassCards
- ClassWhen: text "{row.date}, {row.start}"; width: 320; height: 26; in: ClassCards
- ClassLeft: text "{if(row.left == 0, "Full", if(row.left == 1, "1 place left", "{row.left} places left"))}"; width: 320; height: 26; in: ClassCards
- ChosenText: text "Which class would you like? Tap one."; x: 16; y: 590; width: 358; height: 56

// Show one kind of class at a time.
## KindPicker changed
### KindPicker.value == "All"
- Filter ClassCards by "name" == ""
### Else
- Filter ClassCards by "name" == KindPicker.value

// Tell the page which class it is. The form’s box is filled in by this.
## ClassCards.item clicked
### ClassCards.clickedItem.left == 0
- ChosenText.text = "Sorry, that class is full. Please tap another."
### Else
- ChosenText.text = "Good choice! {ClassCards.clickedItem.name}, {ClassCards.clickedItem.date} is in the form now."
- Send to WebPage: param classChosen = "{ClassCards.clickedItem.name}, {ClassCards.clickedItem.date}"
