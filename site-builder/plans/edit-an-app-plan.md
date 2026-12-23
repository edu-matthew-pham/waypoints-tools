# Changing an app that's in a site: plan (23 Dec 2026)

**Agreed by Matthew:** plan this slice of the site and app work first (`site-and-app-ai-plan.md`, part 3). It helps with or without AI.
He also agreed (23 Dec): what was typed while running an app is always left out of a site, and **Edit in App Builder** shows in lessons too, though lessons don't
point to it.
**Suggested, not settled:** everything else here.

## Where it's up to (23 Dec 2026)
- **Step 1** (leaving out what was typed) is merged (0.39.1).
- **Step 2** (Replace) is being built on `site-builder-replace-app`. Matthew sees it before it's merged.
- **Step 3** (Edit in App Builder) isn't started.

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

## Not in this slice
- **Sending the app straight back**, with no file to save and find. It should be possible, as both tools share a web address, but the two tabs have to
  agree on which app belongs to which site. Do it if saving and replacing turns out to be a nuisance.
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
- The same with a picture, a sound and a web page inside the app. *Not checked yet:* that App Builder opens the downloaded file with those in place.
- Nothing typed reaches the saved site or the export.
- By hand: a phone-sized window, and the keyboard.

## Order
1. Leave out what people typed. Small, and worth merging by itself.
2. Replace.
3. Edit in App Builder.

**Clashes:** pictures from the web is being built and changes `props.js`. Its code isn't on GitHub yet, so check it before step 2. Step 1 only needs
`core/apps.js` and `ui/app-upload.js`.
