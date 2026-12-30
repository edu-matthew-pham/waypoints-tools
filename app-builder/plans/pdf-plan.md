# PDFs in App Builder

## Where it's up to (31 December 2026, Sydney time)
**Not approved. Plan and mock-up only: don't build it until Matthew says yes.** Two questions wait for him: is "a mark becomes a row" the right centre, and should step 1 be built?
Pictures and source of the mock-up: `pdf-mockup/`. Its scripts have fixed paths to change before they run, and need `pdfjs-dist` 6.5.438 from npm.

## What he said
- "more general purpose use cases first". A test paper with writing spaces is "a slithgly harder niche case test".
- "this is essentially kami though or no", and "it's not useless to have drawing tools but many things do it".
- On never using outside libraries: "i'm not sure that rule is reliable". So compare the choices each time.

## The idea (a suggestion)
Put a PDF in an app and tap or draw a box on it. **Each mark becomes a row in a table.** A pin on a plan becomes a job, and a box around an invoice total becomes an expense. Highlighting, stickers and marking up together stay with tools such as Kami.

- **One new object** shows the file, turns pages, and has Pin, Box and a simple Pen.
- **A pin** gives its page and place. **A box** also gives the words inside it, or a picture of that part.
- **Four actions:** open a PDF, go to a mark, use these boxes on more files, save a copy with the marks on.
- Each part gets its event text and AI instructions at the same time.

## Libraries compared
- **Showing a PDF: PDF.js** (Apache, about 0.55 MB, needs Safari 18 or later). PDFium is a good second choice at about 2.2 MB. MuPDF is AGPL. The browser's own viewer gives no words or taps.
- **Pins, boxes and pen: our own.** PDF.js keeps marks inside the PDF, and we want them in a table.
- **Saving a copy: Cantoo's version of pdf-lib** (MIT, about 0.25 MB). The original hasn't had a release since 2021.
- Both load only in apps that use them.

## What was tried
- Nine details came out right from three made-up invoices with one layout.
- **A box slightly out of place put a customer's name in the date column and said nothing.** So each box should say what it expects, and ask people to check anything that doesn't fit.
- On 200 pretend scans, boxes landed up to 10 mm out. Lined up by a black square in each corner, 0.7 mm at worst.
- Not tried: phones, an iPad, Safari, real invoices or scans, very long PDFs.

## Order (a suggestion)
1. One PDF: show it, pins, boxes, words, each mark a row.
2. The same boxes on many PDFs, with a check.
3. Save a copy, with the pen and a signature.
4. Scanned paper, lined up by corner squares.

**Limits:** a scan has no words in it, so it goes through the person's own AI chat. Each layout needs its own boxes. It won't change words already in a PDF.
