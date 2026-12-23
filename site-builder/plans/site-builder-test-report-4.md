# Site Builder test report 4

## Where it's up to

- Done. Ran all seven journeys on 0.39.1. The exported form puts answers in the URL, a Custom HTML link broke after a page rename without an export warning, and switching Preview widths cleared the running app.
- Now. Reproduced the faults below. Finishing the beginner notes and checking coverage.
- Waiting for Matthew. Nothing.

Tested on 23 December 2026 from main at 248f23d. No fixes.

## Broken, most serious first

### 1. Exported form puts the visitor's answers in the address

1. Add Form. In Preview, fill in the three fields and press Send. Repeat in a shared view on a site without uploads.
2. Choose Share → Export website. Unzip it, open the page from disk and repeat with Zed, zed@example.org and Yes.

**Expected** a clear indication that this is a demonstration, with the answers kept out of the URL. No server is expected.

**Observed** Preview says “Sent! (pretend)” and shows what would be sent. The shared view says forms don't send anywhere. The exported page reloads silently at `join-us.html?your-name=Zed&email=zed%40example.org&message=Yes#`. Repeated twice. Anyone copying that address could pass on the answers. This was a local file test. I saw no evidence of delivery to a server.

### 2. A page rename leaves a dead link that passes two checks

1. Make a page called Trail. On Home add a paragraph with `[route](trail.html)` and a Custom HTML block with `<a href="trail.html">Go</a>`.
2. Rename Trail to Hills. Select the block again, then export. Click Go in Preview and in the unzipped site.

**Expected** a warning about the old file in the hand-written block. Leaving the student's HTML alone makes sense.

**Observed** the paragraph changes to hills.html. The block keeps trail.html, says “No mistakes spotted” and export reports success without a broken-link warning. Preview only flags it after the click. From disk the browser opens an error page. As a control, deleting Visit in the Small business template produced warnings for four ordinary links both on deletion and export.

![The old link passes the block check and export](report-4/export.jpg)
![Clicking Go reveals the missing file](report-4/go.jpg)

### 3. Checking a different width restarts the embedded app

1. In App Builder download Practice tracker via Share → Web app (.html). In Site Builder add App and choose that file.
2. In full-width Preview press +10 minutes, then Summary. Select Tablet. Repeat with two presses and Phone.

**Expected** to see the same summary at the new width. The form retained its answers when switching to Tablet.

**Observed** both changes went back to the app's first screen at zero. This loses the test session, not the saved site or app design. It also happened after opening a saved site.

![Summary before switching](report-4/before.jpg)
![Tablet shows the initial screen again](report-4/after.jpg)

### 4. The HTML checker calls a mistyped closing tag a working paragraph

1. Choose Write the HTML. Type a paragraph and change its closing tag to make `<p>Water</2>`. Put an image with alt text on the next line. Pause.
2. Replace the 2 with p and pause again.

**Expected** the checker to identify the malformed closing tag. **Observed** it says “This works” and suggests adding a closing tag. Following that literally leaves the typo behind. Replacing the 2 cleared the tip. The browser still displayed Water.

![The malformed closing tag and the tip](report-4/tag.jpg)
