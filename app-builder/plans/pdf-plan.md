# PDFs in App Builder

## Where it's up to (31 December 2026, Sydney time)
**Step 1 is built** as App Builder 2.91.0, in pull request 126. Waiting for Matthew to try it before it merges. **Steps 2 to 4 aren't approved,** so nothing in them has been started. `README.md` › 2.91.0 says what Step 1 does and what nobody has tried.

The revised interactive mock-up is in `pdf-mockup-v2/index.html` (open directly in a browser, no server needed). The original mock-up in `pdf-mockup/` is kept for history; it illustrates the earlier one-mark/one-row proposal.

## What he said
- "more general purpose use cases first". A test paper with writing spaces is "a slithgly harder niche case test".
- "this is essentially kami though or no", and "it's not useless to have drawing tools but many things do it".
- On never using outside libraries: "i'm not sure that rule is reliable". Compare the choices each time.
- In the follow-up discussion he chose both creating and attaching/filling rows, the fuller Step 1 without Pen, the names below, and asked to incorporate OCR, student answer boxes, handwritten notes and flexible document reading.

## The idea (agreed direction)
A PDF is a document in an app, not just a picture or a drawing surface. **Marks are linked to table rows.** A pin or box can create a row, attach evidence to an existing record, or fill a field on that record. A box identifies a region of the document regardless of how that region is read. General collaborative markup, stickers and highlighting remain with tools such as Kami.

Examples:
- Construction plans: pin a defect, assign it and attach completion evidence.
- Invoices and progress claims: fill multiple fields of one invoice row; reuse boxes for other invoices. Variable-length line-item tables are a later design problem, not promised by fixed boxes.
- Student answers: define boxes for questions; connect extracted answers or images to question, submission or rubric records. Keep the original evidence and let a teacher review the result.
- Scanned paper forms: reuse boxes for similarly laid-out forms.
- Handwritten notes and work: capture a region, then read it with handwriting recognition or a user-selected AI workflow when available.
- Moderation: link several evidence marks to an existing criterion or review record.

## Decisions already agreed
- **PDF** in Design, `pdf` in Text view.
- **Marks from table**, `marks: jobs` (with `where` where appropriate). Use the same source/filter plumbing as Cards and Tables so filtering, renaming and Rules stay consistent. This is not a second filtering system. Coordinate with the Filters/Rules work, which is not yet approved on main.
- Store marks in table data, not viewer memory. Use a normal number column `page` and a single `mark` column for geometry, with a readable Pin or Box pill in Table views. Use stable row IDs, not row positions or pin numbers. When many marks belong to one record, use a linked marks table with existing `(links to ...)` rather than a new nested structure.
- **Box fills columns**, `fills: "number, date, total"` in Text view: a toolbar field picker writes the extracted text into the selected row's configured field; an event still fires for custom logic.
- Record the agreed new terminology in `event-core/LANGUAGE.md` first when building. No changes to event-core in this planning pass.
- Step 1 includes zoom/pan, both row modes, and no Pen. Reuse Form for one row and Pop-up panels instead of a PDF-specific record editor.
- Keep the region separate from its reading method: digital text extraction first, capture of a selected region as an image early, then OCR and handwriting recognition.

## A region and its readings
The following are design requirements, not additional approved property names.
- The mark identifies its source file, page, kind and geometry in page-relative coordinates. It remains attached to that file/page across zoom, pan, sorting, filtering, reopening and row deletion; multiple PDFs must not accidentally share marks. Exact serialization, file reference and lifecycle are to be specified before building.
- Digital text: read the existing text layer inside the box. If text is absent, do not invent an answer.
- Image: offer a cropped image of the region early (planned for Step 1, with its exact UI to confirm). This works for diagrams, handwriting and scans even without recognition. Reuse the existing media store where suitable rather than putting large images in text cells.
- Printed OCR: later recognise text from an image or scan, comparing local options with an explicit, optional user-controlled AI workflow.
- Handwriting recognition: later support handwritten notes and answers, including an image/AI handoff. Mathematical notation, diagrams and difficult handwriting need human review; recognition is not automatic grading.
- Keep the original region available alongside a reading so people can check and correct it. Before batch filling, flag missing or inconsistent values. A failed reading must not silently overwrite a confirmed answer; do not treat uncertain handwriting as reliable marks or grades.
- Never automatically send private documents or identifiable student work to an external AI service. The optional copy/paste handoff follows existing App Builder practice; use non-sensitive or appropriately authorised material only. No integrated paid AI provider is required.

## Build order (Step 1 built; Steps 2 to 4 NOT approved)
1. **One PDF and structured marks.** View a PDF, go to a page (previous/next and page jump), zoom and pan, create Pin and Box marks with adjustable corner handles to refine a selection, extract existing digital text, and plan early image capture. Pin/Box creates a row, including in a linked marks table; Box also fills a selected row's field. Display the marks matching the active filter. Clicking a mark selects its row; selecting a row jumps to and highlights its mark. Reuse Form for one row and Pop-up panels. Include Text view, event text, Rules integration and AI instructions. File opening and storage choices are pending below. Let users refine the box before confirming the reading; adjust an existing box without adding a duplicate record. Check empty/ambiguous selections and incompatible values before writing, without silently discarding the user's data.
2. **Reusable boxes and batch reading.** Reuse a template across PDFs with the same layout, shift boxes relative to printed anchors (not just a single exact word to the left), set an expected type (text, date, money, number), flag slipped/empty or suspicious values, and jump to the region to correct them. Keep multiple fields of one document together in the same row. Test both ordinary forms and question boxes. Variable layouts, variable-length line-item tables and template authoring UI need further design. Batch OCR is not required for this stage.
3. **Save a marked copy.** Pen strokes and signatures, plus exporting a new PDF with marks baked in. Keep the original file intact. Do not add visual-only Pen to Step 1.
4. **Scanned paper and broader reading.** Support general printed OCR and handwriting recognition with explicit review, and align repeated scanned forms/answer sheets when layout shifts or is skewed. Corner registration squares are one optional technique for designed forms; arbitrary scans and handwritten notes should not require them. Compare local recognition approaches and the existing user-controlled AI handoff before selecting a library/service. Decide what is feasible for school devices, privacy and accuracy; no automatic grading or assumed perfect recognition.

Each stage gets its event text, AI instructions and tests. A scan has no existing digital text layer; it still works as an image region. Each different layout needs its own template unless reliable matching is demonstrated. The object won't edit words already in a PDF.

## Libraries compared (prior investigations, not a commitment to a version)
- **Showing a PDF: PDF.js** (Apache, about 0.55 MB in the prototype, Safari 18+ for the tested version). PDFium is a second choice at about 2.2 MB; MuPDF is AGPL. The browser's own viewer gives no words or taps. Consider the legacy build and check dependencies/compatibility before choosing a version; don't claim older Safari works just because the build is called legacy.
- **Pins, boxes and pen: our own overlay.** PDF.js keeps annotations inside the PDF; we need marks in tables.
- **Saving a copy: Cantoo's version of pdf-lib** (MIT, about 0.25 MB in the earlier comparison). The original hadn't had a release since 2021 at the time of that comparison.
- Lazy-load libraries only in apps using the features.
- OCR/handwriting libraries and performance, licenses and browser support still need investigation. Do not add a recognition model in Step 1 merely to reserve a place for it.

## What was tried (original mock-up)
- Nine details came out right from three made-up invoices with one layout.
- **A box slightly out of place put a customer's name in the date column and said nothing.** Expected types and visible corrections matter.
- On 200 pretend scans, boxes landed up to 10 mm out. Lined up by a black square in each corner, 0.7 mm at worst.
- Not tried: phones, an iPad, Safari, real invoices or scans, very long PDFs, student answers, handwriting, image crops, OCR or any of the revised model. The mock-up used hard-coded files and viewer-memory marks; it does not prove persistence, filtering or accessibility.

## Decision 4a: Touch and layout (agreed)
Adjustable box corners are important and must be in Step 1, not deferred. Use Pan/Browse by default, choose Pin or Box to mark, allow zoom buttons and two-finger gestures even while marking, and reuse the existing record form and Pop-up panel. Redraw-only was turned down because refining a small selection matters on a phone or iPad. Check the controls and touch behaviour in the revised mock-up.

**Added 31 December: dragging a mark to move it** (asked for and approved in the project thread). Drag a pin, or the inside of the box being adjusted, and its own row changes. Up to 5 px is still a tap, or 10 px for a finger, which wobbles more than a mouse. Before this, moving a pin meant deleting it and losing its row's details.

## Decision 4b: Compatibility (agreed)
Target iPadOS 16/17 on a best-effort basis without using an outdated or unmaintained dependency. Start with a current, maintained PDF.js legacy build, loaded only in apps that use a PDF. If needed, evaluate narrowly scoped compatibility fixes against real devices. Do not pin an old unsupported PDF.js version just to make an older iPad work. The official [PDF.js browser support table](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#which-browsersenvironments-are-supported) lists Safari 18+ for the legacy build; older devices are not officially supported and have not been tested. The [maintainer confirms 4.x is unsupported](https://github.com/mozilla/pdf.js/issues/20509). Recheck both guidance and security status when building. Use WebKit tests, but do not claim iPadOS 16/17 works until tested on real hardware. If reliable compatibility is not feasible with maintained software, show a clear unsupported-browser message and retain the current library.

## Decision 4c: Opening, storage and sharing (agreed)
Support all three ways to open a PDF, reusing App Builder's existing IndexedDB `media:` store (`app-builder/src/media-store.js`) and `.app.zip` packaging:
1. **Attached in Design:** Stored in IndexedDB `media:` and bundled in `.app.zip` (and inlined on standalone `.html` / `.json` export). Show a gentle non-blocking warning around **10 MB** so exports don't silently bloat.
2. **Opened at runtime:** Optional `Open PDF` toolbar button and `Open PDF` action; can store the `media:` ref in a table cell (e.g. `bills.file`) so switching rows switches PDFs.
3. **Direct `https://` PDF link:** Supported where the remote host allows CORS; if blocked, show a plain-English message explaining how to download the file and open it from the user's device. (Turned down: local-only PDFs in Step 1, which would block hosted school/council drawings and specs.)
- **Shared rows vs local files:** A table synced via Google Sheets or Supabase can carry a `media:` reference for a PDF that only exists in another person's browser. When that PDF is not on the current device, keep all row data intact and show a clear **"PDF not on this device — open a local copy to view its marks"** prompt so the user can re-attach it locally. True multi-device PDF sharing uses an `https://` link for now, or Drive/Supabase file upload later.
- **Verified in code (`core/media.js`, `media-store.js`, `share-dialog.js`):** `media-store.js` already stores arbitrary blobs with MIME types, handles `QuotaExceededError` and 80% quota warnings, tracks refs recursively across projects and table rows (`collectRefs`), and cleans up orphans after 24 hours. Before building Step 1, two small updates are needed in `core/media.js`: include `project.pdfs` in `uploads(project)` (so `.app.zip`, `moveUploads`, and `inline` include PDFs) and exclude `application/pdf` from `isPictureValue()`.

## How Step 1 settled the details left open
- **What a mark stores:** `pin:x,y` or `box:x,y,w,h` as parts of the page (0 to 1), then `@` and which PDF it's on. That's the app's name for the PDF or its link, or for a file someone opens, the PDF's own id. The id was chosen over the file name, which changes, and over the `media:` reference, which is new each time a file is opened.
- **A linked marks table:** the new row is `marks[PlanPdf.selectedRow]`, so `## PlanPdf.mark added` can set its link. No new setting.
- **Box fills columns with no row chosen** makes a new row. It used to fill the first row, which could overwrite another record.
- **Early image capture:** a `crop (picture)` column keeps a picture of the box.

## Decisions still open
1. Matthew tries Step 1, then says whether to merge it. Actual device tests (phone, iPadOS 16/17, Safari, real PDFs) are outstanding.
2. Whether to approve Step 2 (reusable boxes and batch reading).
