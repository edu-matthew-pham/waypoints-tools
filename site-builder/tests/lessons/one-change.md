---
order: 5
unit: structure
moveId: which-file-changes
recipes: [page-wrapper]
title: One change, whole site
summary: Change a two-page site's look in one place, watch style.css update live, and decide which file a change belongs in.
language: html
hook: "A website isn't one big file. Each page holds its own HTML, and one shared style.css controls how every page looks."
---
A website is more than one file. Each file has its own job.

## Which files change?

```step
stage: predict
insight: "Students often assume colours are saved inside each page, so changing colours would edit every HTML file. Predicting first makes the single-file CSS change stand out."
check:
  type: predict
  q: "A site has two pages, index.html and about.html, and one style.css. You choose new colours. Which files change?"
  options: ["index.html only", "index.html and about.html", "style.css only", "All three files"]
  fault: logic
  misconception: each-page-own-look
  actual: "style.css only. The look lives in one shared file, and both HTML pages link to it."
```

A site has two pages, `index.html` and `about.html`, and one `style.css`. You choose new colours. Which files change?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/one-change-whole-site" target="_blank" rel="noopener">Site Builder</a> (it opens in a new tab).

## Change the colours

```step
tool: site-builder
stage: run
insight: "Adding a second page and changing the palette once shows both pages updating together while the HTML stays untouched."
hint: "After pressing **+ Page**, type `About` in **Page name** on the right, then add a **Hero** from the left."
check: { type: reflect, text: "Both pages changed, and I know which file did it." }
```

Add a second page, change the site's colours once, and see what updates.

1. Press **File**, then **New**, then **Start with an example**.
2. Press **+ Page**. In **Page name** on the right, rename it to `About`, then add a **Hero**.
3. Press **Style**, scroll down to **Colours**, and choose a different palette.
4. Read the message at the bottom, then switch between **Home** and **About**.

## Behind the look

```step
tool: site-builder
stage: investigate
insight: "Watching --primary change live in css/style.css connects the Style panel to the real CSS file both pages share."
hint: "Click **Code** on the left, then click the **css/style.css** tab. Keep **Code** open when you press **Style** on the right."
check: { type: reflect, text: "I saw --primary: change in css/style.css when I picked new colours." }
```

Each file has its own job. Watch `css/style.css` update live when you change the colours.

1. Open **Code**, then click **css/style.css**.
2. Find `--primary:` near the top.
3. Press **Style**, scroll down to **Colours**, and pick another palette. Watch `--primary:` change in **Code**.

| File | Its job |
|---|---|
| `index.html`, `about.html` | What's on each page, and in what order |
| `css/style.css` | How everything looks |
| `images/` | The pictures |

Both pages have this line, so they share one look:

```html
<link rel="stylesheet" href="css/style.css">
```

## Add one more card

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, has: article, class: card, inside: div, count: 4, say: "In Outline, click a card, then press Copy." }
  guide:
    - { part: 1, page: built, at: [Copy a card, Card in the outline], label: "Click a card, then Copy", until: done }
stage: modify
insight: "Every card shares the class card, so another one adds nothing to style.css. That's the point of a class."
hint: "Can't see any cards in **Outline**? Click the small arrow beside **Card row**. Then click a **Card**, press **Copy**, and read the message at the bottom of the screen."
check:
  type: question
  q: "You added a fourth card. What changed in style.css?"
  options: ["It gets new rules for the card", "Nothing changes in style.css", "The card rules repeat again"]
  answer: 1
  feedback: ["Look at the message when you press Copy: it says no new CSS was added.", null, "All four cards share the class card, so one set of rules styles them all."]
  fault: logic
  misconception: copy-adds-style
  explain: "Nothing changes in style.css. All four cards have class=\"card\", so they share the same rules."
```

Every card in the **Card row** on **Home** looks the same. Does another card need more CSS?

1. On **Home**, open **Outline**. Click one **Card** and press **Copy**.
2. Read the message at the bottom. What changed in `style.css`?

## Which file?

```step
stage: practise
insight: "Sorting real edits into HTML vs style.css checks whether students can separate content and order from appearance."
hint: "Ask yourself: is this about what's on the page, or how it looks?"
check:
  type: sort
  q: "For each change, is it the page's HTML or style.css?"
  options: ["The page's HTML", "style.css"]
  items:
    - ["Fix a spelling mistake in a heading", "The page's HTML", "Words on the page live in that page's HTML."]
    - ["Make all the corners rounder", "style.css", "How things look lives in style.css."]
    - ["Move the footer's words into the hero", "The page's HTML", "What's on the page, and in what order, lives in HTML."]
    - ["Make every button orange", "style.css", "Button colours are styled once in style.css."]
  explain: "Content and order belong in the page's HTML. Colours, corners and look belong in style.css."
```

For each change below, decide whether it belongs in the page's HTML or in `style.css`.

## Change it by hand

```step
stage: modify
insight: "Editing css/style.css in a plain text editor outside Site Builder proves that the exported website is just ordinary files on the computer."
hint: "Unzip the downloaded folder first before opening `index.html`. Check that you kept the `;` at the end of the `--primary:` line and saved `css/style.css`."
check: { type: reflect, text: "I changed --primary: to purple in css/style.css and saw both pages update." }
```

See the same colour change work outside Site Builder, in the real files.

1. Press **Export website** and unzip the folder.
2. Open `index.html` in your browser.
3. Open `css/style.css` in a text editor.
4. Find `--primary:` near the top, change its colour to `purple` (keeping the `;` at the end), and save.
5. Go back to your browser and refresh `index.html`, then open `about.html`.

Which things changed on both pages?

## The page with no look

```step
stage: investigate
insight: "Diagnosing a misspelt stylesheet link makes students reason across files: if index.html looks right, style.css is fine and the bug must be in about.html."
hint: "Compare the filename in `about.html` carefully with `css/style.css`."
check:
  type: question
  q: "Which file does Sam need to fix, and why?"
  options: ["about.html: the link to style.css is spelt wrong", "style.css: the colours for about.html are missing", "index.html: it needs to pass its look to about.html"]
  answer: 0
  feedback: [null, "Sam's home page looks right, so style.css must be working. Look closely at the filename in about.html.", "Pages don't pass colours to each other — each page links to style.css itself."]
  fault: syntax
  misconception: each-page-own-look
  explain: "The home page looks right, so style.css is fine. The link in about.html says styles.css with an extra s, so the browser can't find css/style.css."
```

Sam's home page (`index.html`) looks right, with colours and styled cards. The About page (`about.html`) shows plain black words on a white page, with no style at all.

Here is the top of `about.html`:

```html
<head>
  <title>About us</title>
  <link rel="stylesheet" href="css/styles.css">
</head>
```

Which file does Sam need to fix, and why?
