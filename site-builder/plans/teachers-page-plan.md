# Site Builder teacher and tester pages

## Where it's up to

- **Done:** Drafted and checked both pages in desktop Chromium. Added a screenshot for each tester activity and explained the purpose of each lesson in the teacher page. Added clickable screenshots from lessons 1, 3 and 6, and updated both pages for Site Builder 0.43.0.
- **Now:** Finished. Both pages merged at b756d49 and published. All live links checked.
- **Questions:** None.

## Pages

- [For teachers](../teachers.html) introduces the editor, shows all six templates, explains how the lessons build up, and covers saving, sharing, exporting and privacy. The template gallery images show home pages from the Templates window. The lesson screenshots show the first HTML heading, the parts of a banner in Outline alongside the rendered banner, and two pages sharing a colour scheme. Refresh them if those home pages change.
- [Tester guide](../testers.html) gives adults about 20 minutes to try the first lesson, make a site with Create with text / AI and leave feedback. Screenshots show where to type during the lesson and what Paste & build looks like after Read it. A sample reply lets people try the second activity without an outside AI chat.
- Both pages are standalone and use a small shared stylesheet. The Site Builder menus and build are separate from these pages.

## Checks

- Built Site Builder and ran its 199 unit tests and 33 targeted browser tests. Chromium exercised all six lesson paths, the AI dialog, the top bar, and shared links.
- Opened all six templates and the six lesson sources from the fresh clones. Ran the first lesson through Preview and Save.
- Copied the editor's prompt, pasted a ChatGPT-written example reply in the tool, and made the site. Checked Code, Save and File › Open, reload, sharing and website export. Also checked the tester page's shorter sample. The prompt and reply were tested without opening a separate AI chat.
- Checked the two pages at desktop and narrow widths. Verified that the published course and all six lesson pages respond. Safari, real iPads, native file pickers and first-time tester timings are still to check.

- Tried Report a problem on the published 0.43.0 tool in desktop Chromium. Confirmed no request to Google while filling the local dialog. Open Google Form made a GET request with the selected details; the form was prefilled and Submit was available. No report was submitted. The pages explain this distinction.
- Rebuilt 0.43.0 (no generated change), passed 204 unit tests, opened all six templates with pixel-identical gallery pictures, checked the AI sample, Save/Open, Share and Export, and opened the current six lesson sources. Re-captured the component screenshot and checked desktop and narrow layouts.

- GitHub full Site Builder (51390465083) and App Builder (51390465069) runs passed on ce3c103. Main had changed only in NOW.md, which was preserved. Publish site run 51392693264 passed. The live pages match the checked files, all seven distinct links and the images and stylesheet work, and the first step of the linked live lesson ticks.
