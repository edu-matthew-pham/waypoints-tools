# More than one layout in an app: plan (26 Dec 2026)

## Where it's up to
**Plan only. No build is approved.** Since 2.63.0 (29 Dec 2026) an app can tick **Rearrange on phones**, which puts its things one under another by itself. That covers the simple case; a phone layout the maker arranges is still only this plan.
 Matthew asked for a plan for a phone layout, as support for multiple layouts, and as an advanced option. Everything else here is suggested.
**Next, if he agrees:** a mock-up of Design with the layout switch.

## In short
**One app, one set of objects and events, and more than one place to put things.** An app keeps the layout it has now, its main one, and can have a phone layout too. On a narrow screen the same objects move to their phone places.

![Linear Graph Explorer at 390 pixels wide: shrunk as it is today, and with the same objects moved by hand](layouts/now-and-phone.jpg)

Both sides run in today's player. The right one was arranged by hand to show the idea, as a separate copy of the app. Nothing here is built.

## Why
An app has one size, and shrinks as one piece to fit. At 390 pixels wide a Widescreen app is drawn at about a third of its size, so its words are too small to read and its buttons too small to press. Going full screen sideways helps, but it doesn't suit an app inside a page.

## How it would work for the maker
1. In Design, with nothing picked, tick **Give phones their own layout** under Screen size. It's off by default, shows only at Everything, and isn't in lessons unless a lesson asks.
2. A switch appears above the screen: **Main | Phone**. Phone shows the same screen at 390 × 700.
3. The first time, App Builder makes a start: everything in one column, in reading order. The maker drags things from there.
4. Moving or resizing something changes only the layout that's showing. Everything else, such as words, colours and events, is shared.
5. **Hide in this layout** takes something off one layout, such as a long hint on a phone.
6. **Arrange again** goes back to the automatic start for this screen.

| If you… | Main | Phone |
|---|---|---|
| Add an object in either | It's there | It's there too, at the bottom, with a note saying so |
| Move or resize it | Only the layout you're in changes | Only the layout you're in changes |
| Change its words, colour or events | Changes in both | Changes in both |
| Delete it | Gone from both, and Undo brings it back | Gone from both |

**What a layout can change:** place, size, hidden or not, and whether a Container is a row or a column. **What it can't:** what's inside what, or anything else about the object. That keeps it one app.

## Which layout someone sees
- **The width the app has,** not the kind of device: the phone layout under **600 pixels**, and the main one otherwise. An app in a narrow column on a computer gets the phone layout too, which is right. A phone held sideways is usually wider than 600, so it gets the main one.
- **Turning the phone changes the layout without restarting.** Scores, typed words and the screen you're on stay.
- **An app with no phone layout does exactly what it does now.**

## The hard part: events that move things
`Star.x = 24` means a different place on a 390-wide screen and a 1200-wide one. Of the 41 templates that could be checked, 8 have events that move or resize something, or create copies.

*Suggested:*
- An event's `x`, `y`, `width` and `height` are always in the layout that's showing.
- When the layout changes while the app runs, everything goes to its place in the new one. What an event moved starts from there again. Created copies stay where they are, inside the screen's edges.
- When someone ticks the box in an app like this, say so: "Events in this app move Star. Check them in both layouts."
- A check such as `Screen.layout == "phone"`, so an event can do something different, comes later, and only if a real app needs it. It would go in `event-core/LANGUAGE.md` first.

Games that place everything by number are better kept to one layout.

## How it's saved and written
- **In the file,** each object keeps `x`, `y`, `w` and `h` as its main layout. A second set sits beside it: `layouts: { phone: { x, y, w, h, hidden } }`. The app lists the layouts it has.
- **The file can hold any of the three sizes** (Web page, Widescreen, Phone), so an app made for a phone could later get a wide layout. **The screen offers only Phone at first.**
- **An older copy of App Builder** should ignore the second set and show the main layout. This needs a test before release.
- **In event text,** a layout is a line under its object, as copies and variables are:

```
# App Linear Graph Explorer
- event text: 3
- size: wide
- layouts: phone

# Screen Explore
- Graph: linear graph; x: 24; y: 66; width: 730; height: 600
  - in phone; x: 8; y: 48; width: 374; height: 372
- Prompt: text "Predict what happens…"; x: 782; y: 80; width: 390; height: 100
  - in phone; hidden: yes
```

The words `layouts:` and `in phone` are suggested and would go in the standard first.

## In Site Builder
An app's box on the page has one shape, set by its size. With a phone layout it needs two, or the phone layout would sit in a short, wide box.
- Site Builder keeps both shapes when an app is added or replaced, and the page's CSS picks one by the **box's** width, at the same 600 pixels the app uses. A container query (`@container`) does that. Going by the window instead would disagree with the app in a narrow column.
- Fit works out its height for each layout.
- **Keep in view** needs a check: a phone layout is tall, and a kept app may use at most 60% of the window. It would shrink again there. *Suggested:* a phone layout isn't kept in view unless it fits.
- Preview's Phone width shows it, and so does the export.

## How others do it
| Tool | One set of objects | New objects | Notes |
|---|---|---|---|
| [Retool](https://docs.retool.com/apps/guides/mobile-layouts) | Yes. Each layout has its own positions, and settings and events apply to both | Only in the layout you're in | Has a **Show on mobile** setting |
| [UI Bakery](https://docs.uibakery.io/concepts/mobile-layout) | Separate positions for each layout | At the bottom of the other layout | A part can be shown in only one |
| [Wix](https://support.wix.com/en/article/wix-editor-about-the-mobile-editor) | Mobile follows desktop, and mobile changes don't go back | Can be mobile-only | Lays out the mobile view for you, then you adjust it |
| [Thunkable](https://docs.thunkable.com/settings/project-settings/tablet-view) | One layout for the whole app | | Changing the size later doesn't move what's there |

The plan is closest to Retool. It differs for new objects, because one that's silently missing on phones is easy to overlook.

## Other ways, and why not
| Way | For | Against |
|---|---|---|
| **A second set of places** (suggested) | Easy to see and explain. Works with how App Builder places things now | Two layouts to look after |
| **Containers that rearrange themselves** | One layout for every width, and closer to real CSS | Harder for beginners, and apps placed by hand get nothing from it. Containers can still be used inside each layout |
| **Two apps, one for each device** | Nothing to build | Every fix is made twice, and the two drift apart |
| **Only choose Phone from the start** | Works today | Wastes space on a computer |

## Order of work
1. **Mock-up:** the tick, the switch, a first automatic layout and a new object's note. Try it with one or two people.
2. **App Builder:** the saved form, event text, the player and the Design switch. Test that apps without a second layout save, export and play exactly as before.
3. **Site Builder:** the second box shape, Preview and export.
4. **Help for the maker:** the automatic start, the note about events that move things, cut-off checks for both layouts, and the AI's instructions.
5. **Templates:** Linear Graph Explorer first, as Site Builder's slope lesson uses it.

Steps 2 and 3 should go live together, or a phone layout inside a site gets the wrong shape.

## To decide, after the mock-up
- Is 600 pixels the right width to change at? Try real phones and a narrow column first.
- Should a new object appear in both layouts, as suggested, or only in the one you're in?
- What should happen to something an event has moved when the phone is turned?

## Not checked
No real phone or iPad was used. Whether an older App Builder opens a file with a second layout is from reading the code's idea of a saved app, not from a test. The other tools were read about, not used.
