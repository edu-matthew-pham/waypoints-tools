---
order: 6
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

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/one-change-whole-site" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). It has Bush Club's site ready for you. Your own site stays as you left it.

## Change the colours

```step
tool:
  name: site-builder
  level: 2
  starter: bush-club
  ask: 4
  check:
    page: built
    with: new page
    needs:
      - { part: 1, made: new page, say: "Press + Page, above the page." }
      - { part: 1, named: new page, name: About, say: "Name your new page About." }
      - { part: 2, has: section, class: hero, say: "Press Hero, so the page has something on it." }
      - { part: 3, did: style, say: "Press Style, above the page." }
      - { part: 3, changed: look, say: "Under Colours, on the right, choose different ones." }
  guide:
    - { part: 1, page: built, at: + Page, label: "Press + Page", until: [{ made: new page }] }
    - { part: 1, page: built, at: [Page name, This page], label: "Name it About", until: [{ named: new page, name: About }] }
    - { part: 2, page: built, at: Add Hero, label: "Press Hero", until: done }
    - { part: 3, page: built, at: [Colours, Style], label: "Choose different colours", until: done }
stage: run
insight: "One choice changes both pages. They see it happen before finding out which file did it."
hint: "Press **Style**, then scroll down on the right, past the styles, to **Colours**."
check:
  type: question
  q: "What happened to Home?"
  options: ["It has the new colours too", "It still has the old colours", "It's empty now"]
  answer: 0
  shuffle: false
  feedback: [null, "Click Home again, and look at its banner and button.", "Click Home, the first tab above the page."]
  fault: logic
  misconception: each-page-own-look
  explain: "You changed the colours once, and both pages changed. So the colours can't be kept in either page."
```

This is Bush Club's site. Give it a second page, then change the colours once.

1. Press **+ Page**. Name it `About`.
2. Press **Hero**, so there's something on it.
3. Press **Style**. Scroll down to **Colours**, on the right, and choose different ones.
4. Click **Home**. What happened to it?

## Find where the colours are

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, did: style.css, say: "Open Code, then click css/style.css." }
  guide:
    - { part: 1, page: built, at: ["style.css tab", Code tab], label: "Open Code, then css/style.css", until: done }
stage: investigate
insight: "Watching one line of style.css change as they choose colours joins the Style panel to the real file."
hint: "Can't see the colours to choose from? Press **Style**, then scroll down on the right."
check:
  type: question
  q: "Which part of that line changes?"
  options: ["The code after --primary:", "The word --primary", "Nothing in this file changes"]
  answer: 0
  shuffle: false
  feedback: [null, "Choose another colour, and read the line from the start. Which part is different?", "Scroll to the top of css/style.css. Look for --primary: while you choose."]
  fault: logic
  misconception: each-page-own-look
  explain: "That code is the main colour. It's kept once, in style.css, and every page uses it."
```

The colours aren't in either page. They're in a file of their own, called `style.css`.

1. Open **Code**, then click **css/style.css**.
2. Near the top, find the line that starts with `--primary:`. That's the main colour. Watch it while you choose different **Colours** on the right. Which part changes?

## Add one more card

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, has: article, class: card, inside: div, count: 4, say: "On Home, click a card in Outline, then press Copy." }
  guide:
    - { part: 1, page: built, at: Home tab, label: "Click Home", until: home }
    - { part: 1, page: built, at: [Copy a card, Card in the outline, Card row in the outline, Outline tab], label: "In Outline, click a card, then Copy", until: done }
stage: modify
insight: "Every card shares the class card, so another one adds nothing to style.css. That's the point of a class."
hint: "Can't see any cards in **Outline**? Click the small arrow beside **Card row**. Then click a **Card**, press **Copy**, and read the message at the bottom of the screen."
check:
  type: question
  q: "You added a fourth card. What changed in style.css?"
  options: ["It gets new rules for the card", "Nothing changes in style.css", "The card rules repeat again"]
  answer: 1
  shuffle: false
  feedback: ["Look at the message when you press Copy. Does it say anything was added?", null, "Look at the message when you press Copy. Does it say anything was added?"]
  fault: logic
  misconception: copy-adds-style
  explain: "Nothing changes in style.css. All four cards have class=\"card\", so they share the same rules."
```

The cards on **Home** all look the same, because they share a class, `card`. Does one more card need anything new in `style.css`?

1. On **Home**, open **Outline**. Click one **Card**, then press **Copy**.
2. Read the message at the bottom of the screen. What changed in `style.css`?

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

Each file in a website has its own job:

| File | Its job |
|---|---|
| `index.html`, `about.html` | What's on each page, and in what order |
| `css/style.css` | How everything looks |
| `images/` | The pictures |

For each change below, choose the file it belongs in.

## Change it by hand

```step
stage: modify
insight: "Editing css/style.css in a plain text editor outside Site Builder proves that the exported website is just ordinary files on the computer."
hint: "Unzip the downloaded folder first before opening `index.html`. Check that you kept the `;` at the end of the `--primary:` line and saved `css/style.css`."
check: { type: reflect, text: "I changed --primary: to purple in css/style.css and saw both pages update." }
```

See the same colour change work outside Site Builder, in the real files.

1. In Site Builder, press **Share**, then **Export website**. Unzip the folder.
2. Open `index.html` in your browser.
3. Open `css/style.css` in a text editor.
4. Find `--primary:` near the top, change its colour to `purple` (keeping the `;` at the end), and save.
5. Go back to your browser and refresh `index.html`, then open `about.html`. Both have purple buttons now.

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
  feedback: [null, "Sam's home page looks right, so style.css must be working. Look closely at the filename in about.html.", "Pages don't pass colours to each other. Each page links to style.css itself."]
  fault: syntax
  misconception: each-page-own-look
  explain: "The home page looks right, so style.css is fine. The link in about.html says styles.css with an extra s, so the browser can't find css/style.css."
```

Every page has a line that says where to find its look. Sam's home page (`index.html`) looks right, with colours and styled cards. The About page (`about.html`) shows plain black words on a white page, with no style at all.

Here is the top of `about.html`:

```html
<head>
  <title>About us</title>
  <link rel="stylesheet" href="css/styles.css">
</head>
```

Which file does Sam need to fix, and why?
