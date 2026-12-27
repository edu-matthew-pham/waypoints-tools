**Overview**

- **What a visitor sees first:** one page called "The four seasons", with a heading, a short line, and four buttons (Spring, Summer, Autumn, Winter). Below that are four cards, one per season, then a small season-picker app, then a footer. Tapping a button or a card's season lights that card up with an outline and bold text.
- **Pages:** there is only one page (index.html). It explains the four seasons and lets a young reader pick one.
- **How the app works:** four buttons. Picking a season changes its heading, its coloured band and its tip, and sends that season to the page, which lights up the matching card. A season picked with the page's buttons shows the same tip in the app, and the app does not send it back, so nothing loops. Nothing is typed, saved or stored.
- **Everything I made up:** the one-line descriptions of each season and the app tips (general, with no dates, places or prices; the wording avoids months so it works in both hemispheres, but check it suits your readers in Australia), the band colours (hex values I chose), and the picture choices (plant for spring, coast for summer, river for autumn, forest for winter). There are no names, dates, prices or contact details.
- **Check before you use it:** the app text has not been run through the App Builder checker or a browser test, so please paste it into App Builder and try all four buttons.

Prompt: App Builder 2.18.0

```text
# Site Four Seasons
- event text: 3
- style: Clean
- colours: Forest
- css:
  .chosen { outline: 4px solid; font-weight: bold; }

# Page Home
- title: The four seasons
- Hero
  - Heading 1: The four seasons
  - Paragraph: Each season has its own weather, plants and things to do. Tap a season to light up its card below.
  - Action button: Spring
    @classes: season-button
  - Action button: Summer
    @classes: season-button
  - Action button: Autumn
    @classes: season-button
  - Action button: Winter
    @classes: season-button
- Heading 2, id seasons: Pick a season
- Card row
  - Card
    @classes: about-spring
    - Image plant: A plant in a pot
    - Heading 3: Spring
    - Paragraph: Plants start to grow, leaves come back and the days get longer.
  - Card
    @classes: about-summer
    - Image coast: Waves meeting a sandy beach, seen from above
    - Heading 3: Summer
    - Paragraph: The days are long and warm, and many people swim or go to the beach.
  - Card
    @classes: about-autumn
    - Image river: A river winding through green hills, with mountains behind
    - Heading 3: Autumn
    - Paragraph: Leaves change colour and fall, and the days get cooler.
  - Card
    @classes: about-winter
    - Image forest: Fir trees in the mist
    - Heading 3: Winter
    - Paragraph: The days are short and cold. Wrap up warm and look for frost.
- App season-picker: Pick a season and read a tip about it
- Footer
  - Paragraph: Made for young readers. Pick a season, then try the app above.

## class season-button clicked
- Match class chosen to button.text: "Spring" = class about-spring, "Summer" = class about-summer, "Autumn" = class about-autumn, "Winter" = class about-winter
- Send to season-picker: param showSeason = button.text

## season-picker sends param seasonPicked
- Match class chosen to app.seasonPicked: "Spring" = class about-spring, "Summer" = class about-summer, "Autumn" = class about-autumn, "Winter" = class about-winter
```

If real photos would help, add photos of a place you know in each season (for example, the same park in spring and in winter) in place of the drawings. The drawings are fine if you'd rather keep it simple.

```markdown
# App Season picker

- event text: 3
- size: web
- theme: warm
- web page: on
- sends to the page: param seasonPicked ("Spring", "Summer", "Autumn", "Winter")
- gets from the page: param showSeason ("Spring", "Summer", "Autumn", "Winter")

---

# Screen Home

- Title: text "Pick a season"; x: 40; y: 20; width: 720; height: 48
- SpringBtn: button "Spring"; x: 40; y: 90; width: 170; height: 60
- SummerBtn: button "Summer"; x: 220; y: 90; width: 170; height: 60
- AutumnBtn: button "Autumn"; x: 400; y: 90; width: 170; height: 60
- WinterBtn: button "Winter"; x: 580; y: 90; width: 170; height: 60
- Band: box; x: 40; y: 180; width: 720; height: 60; colour: "#8bc34a"
- SeasonName: text "Choose a season"; x: 60; y: 196; width: 680; height: 28
- TipText: text ""; x: 40; y: 260; width: 720; height: 200

// Each season button shows its heading, band colour and tip, then tells the web page which season was picked, so the matching card lights up there.
## SpringBtn clicked
- SeasonName.text = "Spring"
- Band.colour = "#8bc34a"
- TipText.text = "Plants start to grow and the days get longer. Look for new leaves and baby animals outside."
- Send to WebPage: param seasonPicked = "Spring"

## SummerBtn clicked
- SeasonName.text = "Summer"
- Band.colour = "#f4b400"
- TipText.text = "Days are long and warm. Drink plenty of water, wear a hat and keep out of the hottest part of the day."
- Send to WebPage: param seasonPicked = "Summer"

## AutumnBtn clicked
- SeasonName.text = "Autumn"
- Band.colour = "#d9822b"
- TipText.text = "Leaves change colour and fall. Go for a walk and see how many colours you can find."
- Send to WebPage: param seasonPicked = "Autumn"

## WinterBtn clicked
- SeasonName.text = "Winter"
- Band.colour = "#7fb3d5"
- TipText.text = "Days are short and cold. Wear a warm jacket and check on the people near you."
- Send to WebPage: param seasonPicked = "Winter"

// When the web page picks a season, show the same heading, colour and tip here. Nothing is sent back, so the two halves cannot loop.
## WebPage sends param showSeason
### WebPage.showSeason == "Spring"
- SeasonName.text = "Spring"
- Band.colour = "#8bc34a"
- TipText.text = "Plants start to grow and the days get longer. Look for new leaves and baby animals outside."
### WebPage.showSeason == "Summer"
- SeasonName.text = "Summer"
- Band.colour = "#f4b400"
- TipText.text = "Days are long and warm. Drink plenty of water, wear a hat and keep out of the hottest part of the day."
### WebPage.showSeason == "Autumn"
- SeasonName.text = "Autumn"
- Band.colour = "#d9822b"
- TipText.text = "Leaves change colour and fall. Go for a walk and see how many colours you can find."
### WebPage.showSeason == "Winter"
- SeasonName.text = "Winter"
- Band.colour = "#7fb3d5"
- TipText.text = "Days are short and cold. Wear a warm jacket and check on the people near you."
```

**What I tested:** nothing. I did not have the App Builder checker or a browser available for this reply, so the app and the site are untested, and the CSS rule is written as a plain one-line rule to check in Site Builder. Paste the app into App Builder and run it, then check that the page's buttons and the app's buttons match each other.
