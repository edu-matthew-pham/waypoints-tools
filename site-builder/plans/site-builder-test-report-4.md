# Site Builder test report 4

## Where it's up to

- Done. All seven journeys, four reproducible faults, beginner notes and screenshots. No permanent loss of saved work reproduced.
- Now. Faults 2, 3 and 4 fixed in 0.40.1; the regression tests passed. The original observations and screenshots below are retained.
- Fault 1 (exported forms) is fixed in 0.72.0: a form can send to the maker's Google Form. Finished.

Original walkthrough tested on 23 December 2026 from main at 248f23d, before the fixes.

## Broken, most serious first

### 1. Exported form puts the visitor's answers in the address

1. Add Form. In Preview, fill in the three fields and press Send. Repeat in a shared view on a site without uploads.
2. Choose Share → Export website. Unzip it, open the page from disk and repeat with Zed, zed@example.org and Yes.

**Expected** a clear indication that this is a demonstration, with the answers kept out of the URL. No server is expected.

**Observed** Preview says “Sent! (pretend)” and shows what would be sent. The shared view says forms don't send anywhere. The exported page reloads silently at `join-us.html?your-name=Zed&email=zed%40example.org&message=Yes#`. Repeated twice. Anyone copying that address could pass on the answers. This was a local file test. I saw no evidence of delivery to a server.

**Suggestion for a later change.** Version 0.27.0 deliberately exported the form unchanged.

- Keep the HTML and warn during export. Lowest effort and preserves the lesson example. Visitors can still put answers in the URL if they press Send.
- Export the built-in Form in demo mode by default, with an explicit option to keep native submission. This prevents accidental submission by default. It needs export and offline browser tests. Students wiring up a real form would have one more choice to make.
- Support real submission through a configured endpoint. This needs a receiver, validation, and decisions about where responses go and who can see them. Keep this separate from the starter form.

I’d use demo mode for the built-in Form and preserve hand-written HTML. The current export behaviour stays as it is for now.

### 2. A page rename leaves a dead link that passes two checks (fixed in 0.40.1)

**Fix:** Settings and export now warn about missing internal links in Custom HTML, without rewriting the learner’s code.

1. Make a page called Trail. On Home add a paragraph with `[route](trail.html)` and a Custom HTML block with `<a href="trail.html">Go</a>`.
2. Rename Trail to Hills. Select the block again, then export. Click Go in Preview and in the unzipped site.

**Expected** a warning about the old file in the hand-written block. Leaving the student's HTML alone makes sense.

**Observed** the paragraph changes to hills.html. The block keeps trail.html, says “No mistakes spotted” and export reports success without a broken-link warning. Preview only flags it after the click. From disk the browser opens an error page. As a control, deleting Visit in the Small business template produced warnings for four ordinary links both on deletion and export.

![The old link passes the block check and export](report-4/export.jpg)
![Clicking Go reveals the missing file](report-4/go.jpg)

### 3. Checking a different width restarts the embedded app (fixed in 0.40.1)

**Fix:** Switching Preview width preserves the embedded app and its current session.

1. In App Builder download Practice tracker via Share → Web app (.html). In Site Builder add App and choose that file.
2. In full-width Preview press +10 minutes, then Summary. Select Tablet. Repeat with two presses and Phone.

**Expected** to see the same summary at the new width. The form retained its answers when switching to Tablet.

**Observed** both changes went back to the app's first screen at zero. This loses the test session, not the saved site or app design. It also happened after opening a saved site.

![Summary before switching](report-4/before.jpg)
![Tablet shows the initial screen again](report-4/after.jpg)

### 4. The HTML checker calls a mistyped closing tag a working paragraph (fixed in 0.40.1)

**Fix:** The checker identifies malformed closing tags such as `</2>` on the line with the mistake.

1. Choose Write the HTML. Type a paragraph and change its closing tag to make `<p>Water</2>`. Put an image with alt text on the next line. Pause.
2. Replace the 2 with p and pause again.

**Expected** the checker to identify the malformed closing tag. **Observed** it says “This works” and suggests adding a closing tag. Following that literally leaves the typo behind. Replacing the 2 cleared the tip. The browser still displayed Water.

![The malformed closing tag and the tip](report-4/tag.jpg)

## Confusing, separate from faults

### 5. A student can share the site and leave their latest work out of reach

1. Start by writing Home in HTML. Include a heading, paragraph and a Back to top link. Choose Turn into parts. Add a Navbar and a paragraph saying “Meet at noon” on Home (parts).
2. With the edited page selected, use Share → Share by link → Try the link. Also export and open index.html.

**Expected as a beginner** to show someone the page I just edited, or at least give them a way to reach it.

**Observed** both start on the original typed Home. Its only link goes back to the top. Home (parts) starts outside the menu and adding a navbar there doesn't put one on the typed original. The conversion note explains that it made a second page, but it's easy to miss what that means when sharing later. The work is safe. I found “Meet at noon” in the editable copy and by opening home-parts.html directly. A link from the original Home is needed for this example.

![Edited page in the copy](report-4/parts.jpg)
![What a visitor sees, with no route to the edited page](report-4/view.jpg)

### 6. The name at the top and the browser tab disagree

Rename a blank site Pine Club, add a navbar, export and open index.html. I expected Pine Club on the tab too. The navbar and download name changed, but the tab still said My site. This page → Browser tab → Change is a separate setting. A copied Shop page also kept the old template title when I renamed it Spring.

### 7. A picture can rule out link sharing late in the task

Add a gallery, upload a photo and try Share by link. I expected to send a link just as I could with the built-in pictures. Only then did I see the explanation that uploads and apps require files. The two file choices were clear. The surprise is finding out after building a site for someone else.

### 8. Getting back to Add takes effort without a mouse

Use Tab to reach Heading, press Enter, type and press Enter again. I expected another part to be close by. Focus moved to the heading in Outline. Tab led through page controls and Settings before cycling back to Add. On a portrait tablet, tapping Image after Gallery left the selected fourth image in Outline with its picture choices below the screen. A beginner has to scroll past the page to find them.

## What I checked

I served the checked-in Site Builder and App Builder locally. The version is from the handoff and roadmap. The visible heading says “prototype”. I used headless Chromium (reported 158.0.8127.0) at 1366 × 650 with Playwright driving clicks, typing, keyboard shortcuts, file choices and taps. I checked what the browser displayed, without calling the builders' internal functions or editing their data.

| Journey | Result |
| --- | --- |
| Empty site | Pine Club had Home, Dates and Join us, a navbar, gallery with River, Forest, Coast and an uploaded flower photo, edited table, form, Playful style and Forest colours. Reserve a spot still worked after renaming Join to Join us. Removing an in-use photo was blocked. Switching pictures, removing the upload and undoing twice restored the photo. |
| Write and convert | Fixed a malformed end tag, missing alt and a link to a missing file. Converted the corrected page, checked its heading ID and fragment link, added a navbar and paragraph, then recovered both pages from the shared copy. A paragraph with a line break stayed as Custom HTML with an explanation. |
| Template | Started with Small business. Changed the site name, hero, style and colours. Renamed Shop, copied it, renamed the copy, added a form, table, gallery and footer, then deleted Visit. Thirteen Undos returned to Pine Club. Thirteen Redos restored the edited template and the same visible text on Spring. |
| App | Imported the downloaded Practice tracker. Increment and Summary worked in Preview. From disk I also tried Back. See 3 for the reset. |
| Save and recovery | Reload kept the site. Rebuilt the three-page example in a browser using download saves, saved a .site.zip, reloaded, chose New and opened the file. The photo and app worked. Opening an older .site.json then pressing Undo restored a newer paragraph. Reload during a paragraph edit also kept it. |
| Share | Tested the link limitation separately. On a site without uploads, the shared paragraph link and navbar worked. With Blue Boat open in another tab, opened a copy of Fern Walk, then recovered Blue Boat and its “Only draft” heading from File → Recent. |
| Export | Unzipped the full Pine Club website. Opened all three pages from disk, checked all four images, the site-name links, every navbar destination including current pages, the extra link, table, app and form. Separate exports verified 2 and 5. |
| Keyboard and tablet | Keyboard only for site name, heading, navbar and adding and naming Walks. Emulated touch at 768 × 1024 for navbar, heading, gallery, changing the fourth picture, second page and table. Added the form at 1024 × 768. |

## Limits

No real students, physical tablet, on-screen keyboard, screen reader, Firefox or Safari. No live hosting, external message delivery, real form receiver, large projects, storage exhaustion or browser crash. I used the local share links. I did not test the native operating-system Save dialog or overwriting an existing file. For the download route I disabled Chromium's local file picker feature in a separate browser session. I tested one exported App Builder HTML app, not every app format or device feature. I did not retest guided lessons or repeat the open lesson and sound issues in report 3.

In the original walkthrough, the 196 Site Builder core tests passed. A separate build reproduced the checked-in page. Site Builder has no validate script. I did not run the full automated browser suite. No tutorial files, workflows or product files changed during the original walkthrough. For the 0.40.1 fixes, all 200 core and 192 Chromium browser tests passed, including the new regression tests; GitHub also passed on the fixes branch. See [the fixes plan](report-4-fixes.md).
