# Growing a website into an app: what got in the way (29 Dec 2026)

A made-up business, Thimblewick Pottery, built with the tools as they were (App Builder 2.55.0, Site Builder 0.72.0). Nothing in either tool was changed at first.

**Where it's up to (29 Dec): the gaps Matthew chose to fix are closed, and live.**
- **The form and the app, step 1** (Site Builder 0.73.0): an app can fill in a form's box, and forms have Number and Choices, so gaps 2 and 4 are closed. The class finder and website here use them.
- **Step 2** (App Builder 2.62.0): Google Form answers come into the owner's app, which closes gap 1. The test page worked with Matthew's real form. The built-in version hasn't been tried with a real account.
- **A private home for the owner's app** (App Builder 2.61.0, My apps) closes gap 5.
- **The faults it found** are fixed: the freeze (2.59.1), shared rows and renaming (2.58.1).
- **Still open, not agreed:** class dates typed twice (gap 3), and an app's colours and sizes not following the site (gap 6).

**The plan (29 Dec):** first, a **Filled in by** setting on a form box (`@filled in by: class-finder.classChosen`), with Choices and Number boxes. Then **Get new messages** in the owner's app: a Google sign-in and the sheet they pick, with the `drive.file` permission App Builder already asks for, plus Google's file picker. That works only at registered addresses.

**Reworded (29 Dec):** Matthew said the example didn't use human-friendly language. Dates, counts and buttons now read as people say them, and lists are Cards, because a Table shows its field names as headings and plain dates (`2026-12-19`). That needs App Builder 2.56.0 or later, for `asDate`.

| File | What it is |
|---|---|
| `1-website.md` | The first website, as text: details and a contact form |
| `2-stock-app.md` | The first app: a stocktake |
| `3-workshop-app.md` | The same app, grown: classes, bookings and messages from the website |
| `4-class-finder-app.md` | The small app that goes on the website's Classes page |
| `5-website-with-classes.md` | The website with it. Add the app file in Site Builder first, then paste this in the Text tab |

## Between the two tools
1. **Form answers don't reach the app.** Google Form, sheet, CSV, then `Import CSV`, every time.
2. **Choosing in an app can't fill in the page's form.** Fixed in 0.73.0. A message can't set a site value either: `Site.chosen = app.chosen` is refused.
3. **Classes are typed twice.** Dates and places left are in the owner's app and in the class finder, and prices are on the page too. Places left go out of date after each booking.
4. **The Form part has only short text, email and long text.** Number and Choices came in 0.73.0. Still no date.
5. **The owner's app has no private home.** In a site it's public, with its starting rows. Exported by itself it opens with the starting rows until a backup is restored, and stays in one browser.
6. **Looks and sizes don't carry over.** Four app themes, none from the site. One layout for each app, so a `web` size app in a page was tiny on a phone.

## Faults in App Builder (all three fixed, 29 Dec)
1. **Apps share remembered rows by table name.** In the editor, values are kept under one key and the variable's name (`STORE_KEY.remember.<name>`, `src/app.js`), whichever app is open. With the pottery app and then the gift shop app from the text to app test, both with a `stock` table: the gift shop showed the pottery's rows, and selling 3 changed the pottery's count from 7 to 4. The same thing is why a grown version of an app keeps its rows, so a fix has to keep that.
2. **A function that changes a variable, called from a card's words, can freeze the tab.** With two cards it stops with "called inside itself more than 50 times". With four, Read it was still frozen after 40 seconds. A card had `{PlacesLeft(row.id)}`, and `PlacesLeft` does `booked = 0`, adds to `booked` in a loop, then returns.
3. **Renaming an app loses its rows in an exported page,** as they're kept under the app's name (`src/app-player.js`).

Smaller: `stock[0].have -= 1` isn't read, though `+=` is.

## What worked
- Pasting the grown app kept the counts already made.
- Google's headings go straight in when the columns are named like the questions (`howManyPeople` for "How many people?"), and `match = "timestamp"` stops doubles.
- A backup moves the rows from the editor to the exported page.

## Not tested
A real Google Form (a made-up CSV with Google's headings stood in for it), a real phone, Safari or Firefox, and Supabase, which was left alone as Matthew asked.
