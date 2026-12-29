# Changing an app that's in a site: plan (23 Dec 2026)

**Agreed by Matthew:** plan this slice of the site and app work first (`site-and-app-ai-plan.md`, part 3). It helps with or without AI.
He also agreed (23 Dec): what was typed while running an app is always left out of a site, **Edit in App Builder** shows in lessons too (though lessons don't point to it), and for **Replace…** (step 2): the button sits under the currently chosen app only, the folder slug (`apps/<slug>`) stays the same, built App part titles follow the new name only when blank or still matching the old name, Custom HTML `<iframe>` titles stay untouched, and the status message names everywhere it was replaced (pages and My components).
**Suggested, not settled:** step 3 details below.

## Where it's up to (23 Dec 2026)
- **Step 1** (leaving out what was typed) is merged (0.39.1).
- **Step 2** (Replace) is merged (`0.42.0`).
- **Step 3** (Edit in App Builder) is merged (`0.44.0`). Full branch CI passed (`3062f87`, run `51396444599`). Steps 1 to 3 are complete.
- **Step 4** (Update my site) is built in 0.74.0, with App Builder 2.64.0. Matthew said yes to it on 29 Dec. See *Step 4*, below.
- **Who built step 3:** Gemini, now that Pictures from the web (0.40.0) is merged (Matthew, 23 Dec). Start each step on a new branch from `main`. Matthew sees each
  step before it's merged. *Notes for whoever builds this*, below, says what was found by reading the code.

## The problem
- **Changing an app adds a second one.** Choose the changed file and there's `tool-finder` and `tool-finder-2`, and any other page still shows the old one.
- **There's no way to get an app out of a site.** If the app's file is lost, it can't be changed.
- **Typed names can end up in the website.** When an app remembers things between visits, App Builder's **Save** includes what people typed unless you untick a box.
  If that file goes into a site, the exported website holds it too. Checked 23 Dec with a made-up name: it was in the exported page's code.

## What to build
In an App part's settings, under the app that's chosen:

```text
App
Your apps
( • ) Tool finder                     ×
      Web · apps/tool-finder
      [ Edit in App Builder ]  [ Replace… ]
[ + Choose app file ]
```

### 1. Leave out what was typed (first, and on its own)
This is what someone typed while **running the app in App Builder**, before it was saved. Visitors to the website aren't affected: what they type stays in
their own browser.

- When an app's file is added or replaced, drop its saved answers and its place in a tutorial (`remembered` and `progress`). Starting rows stay.
- **Nothing is lost:** the app's own file still has it, and the message says so: *"Added Tool finder. What was typed while running it was left out. It's still in
  your app's file."*
- **Sites made before this:** the exported website leaves it out too. The saved site file isn't changed, as it may be the only copy.

### 2. Replace…
- Choose a file, and it takes the place of this app **everywhere it's used**, on every page and in My components.
- **The folder name stays** (`apps/tool-finder`), so links to it keep working. The name and size come from the new file.
- **The title for screen readers stays** if someone wrote their own. If it was only the app's name, it follows the new name.
- One Undo brings the old app back.
- A file that can't be read changes nothing, and says why.

### 3. Edit in App Builder
- **Most apps:** it opens a copy in App Builder in a new tab, using the link App Builder already understands (`#open=`). The app open there before goes to
  Recent. The longest of our templates makes a link of about 6,000 characters.
- **Apps with their own pictures, sounds or web pages** can't go in a link. The button says **Download to edit** and saves the app's file, to open in App Builder.
- A line under it says how to finish: *"When you've changed it, save it there, then press Replace."*
- It's a copy, so the site doesn't change until Replace.

## Step 4: Update my site (29 Dec 2026)
Saving a file and finding it again was a nuisance, so the app now goes straight back.

- **Edit in App Builder** opens the app with an **Update my site** button there, beside Save. Pressing it does what Replace… does: everywhere the app is used, same folder, one Undo.
- **Which app, which site:** the link carries a ticket (`?site=`). Site Builder keeps what each ticket stands for (`src/core/app-tickets.js`): the app's folder, and the names the
  site has had, since a site gets a new one each time Site Builder opens. So it still works after a refresh, and never goes into another site.
- **How it travels:** `shared/app-handoff.js`. The app waits in a box in this browser until the other tab takes it. That's why it works when the other tab is asleep or closed: App
  Builder says the site isn't open, and the app goes in when that site is next opened. Anything nobody came for is cleared after a week.
- **Apps with their own pictures, sounds or web pages,** or the maker's own Supabase project, go over the same way instead of in a link. **Download to edit** is only for a browser that can't do this.
- **What was typed while running the app** never goes. The app keeps its own `appId`, so visitors keep what it had kept for them, even if it's renamed.
- **It's still a copy:** the site changes only when the button is pressed. Turned down: updating the site with every change, as a half-made app would go into it.
- **Limits:** the same browser on the same computer. Opening the site from its saved file makes it a new site here, so an app opened before that goes back with Save and Replace….

## Not in this slice
- **Wide and Whole page sizes** (`app-size-plan.md`), making a site and app with one prompt, and messages between the two.

## How it's built
- **`src/core/apps.js`** (no screen code): cleaning, replacing, and whether an app fits in a link. Test all three there.
- **`src/ui/app-field.js`** (new): move the App part's settings out of `src/ui/props.js` first, with no change to how they work. Pictures from the web
  and the app sizes also change `props.js`, so this keeps them apart.
- **The link is ready before it's pressed.** Making it takes a moment, and browsers block a tab that opens late.
- **App Builder doesn't change.**

## Tests
- Replace an app used on two pages and in a saved component: one app left, same folder, and one Undo.
- A title someone wrote stays; a title that was only the name follows it.
- **There and back:** edit, save, replace, export. The website runs the changed app.
- The same with a picture, a sound and a web page inside the app. Checked (0.44.0): App Builder opens the downloaded `.app.json` with all three intact and saves as `.app.zip`; also fixed `readAppZip` in `src/ui/app-upload.js` to resolve `mediaFiles` paths (such as `pages/…`) when replacing with that `.app.zip`.
- Nothing typed reaches the saved site or the export.
- By hand: a phone-sized window, and the keyboard.

## Order
1. Leave out what people typed. Small, and worth merging by itself.
2. Replace.
3. Edit in App Builder.

**Clashes:** Pictures from the web (`site-builder-web-pictures`) changes `props.js`: the imports and the picture settings, not the App part's. Start step 2
after it's merged.

## Notes for whoever builds this
From reading the code on 23 Dec (Site Builder 0.39.1, App Builder 2.9.6). None of it has been tried yet, so check it as you build.

**Where things are**
- The App part's settings are in `src/ui/props.js`, under `if (f.kind === 'app')`: choosing, removing and adding an app. That's the piece to move to
  `src/ui/app-field.js`.
- Reading a file, and leaving out what was typed, is `pickAppFile` in `src/ui/app-upload.js`. Replace can use it as it is. It gives the name, device,
  size, data and `left` (whether anything typed was left out, for the message).
- The site keeps `{ slug, name, device, data, size }` for each app in `project.apps`. Pages point to the `slug`, so changing the other four for one
  entry changes the app everywhere, and the folder name stays.

**Replace**
- **Titles:** each App part has its own `props.title`. Look on every page, in the shared navbar and footer, and in each saved component's `template`.
  Change only titles that match the app's **old** name, and read the old name before changing the entry.
- **A page typed as code:** an app can also be an `<iframe>` in a Custom HTML block. The folder stays, so it still works. Its title is the person's own
  code, so leave it (*suggested*).
- **One Undo:** save the file with `keep()` first, then do everything in one `commit()`. The person may have removed the app, or opened another site, while
  the file picker was open, so check that the app is still there inside the `commit()`, as adding one does for its part.
- **The old app's file:** `tidy()` runs only when Site Builder loads (`src/app.js`), so Undo should still find the old app until then.

**Edit in App Builder**
- App Builder makes and reads its links in `app-builder/src/core/share-link.js` (`encodeApp`, `decodeApp`, `canShareByLink`). Site Builder's own
  `src/core/share-link.js` compresses in the same way but adds other things, so it isn't a match.
- Files in Site Builder's `src/core/` may import only from `src/core/` (`tests/layers.test.js` checks). So either move App Builder's encoder to `shared/`, which means
  running both builders' tests, or import it from `src/ui/`, or write a small copy with a test that App Builder's `decodeApp` can read it.
- An app is too much for a link if it has pictures, sounds or web pages of its own, or an Embed from a site that isn't on App Builder's list. `canShareByLink` checks all four.
- `#open=` leaves the app that was open in **File › Recent**, and says so.
- For **Download to edit**, the app in a site is one piece of JSON with its pictures and sounds already inside, so it can be saved as `.app.json`.
- In App Builder, **Save** is on the top bar, and **Open** and **Recent** are in its **File** menu (since 2.9.2). The hint should use those words.

**Testing**
- `tests/apps.test.js` and `tests/browser/app-embed.test.mjs` have the app files, and the check that nothing typed gets into a site.
- Browser tests that press **Save** need `window.showSaveFilePicker = undefined`, or they wait for a file window.
- `index.html` is built. Never merge it by hand: bring in `main`, run `npm run build`, then test. After a merge, check that it worked (no `<<<<<<<` in any file)
  **before** committing or pushing. A merge of step 1 was pushed with those marks in it and broke the live tool for a minute and a half.
