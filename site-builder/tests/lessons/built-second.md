---
order: 2
unit: structure
moveId: outline-is-html
recipes: [heading, paragraph, image, attribute, list]
title: Same page, two ways
summary: Make the page you typed again, this time from ready-made parts, and find out that the tool writes the same HTML you did.
language: html
hook: "Most people who make websites use a builder. Now that you've typed a page yourself, find out what a builder does for you."
---
You typed your first page tag by tag. Now make it again without typing a single tag, and see what the tool does for you.

Open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/same-page-two-ways" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab) and follow the steps in its lesson panel. Your page from the last lesson should be there. If it isn't, press **File**, then **Open**, and choose the file you saved.

## Start a new page

```step
tool:
  name: site-builder
  level: 1
  starter: page.html#example
  from: type-your-first-page
  stand-in: Bush Club
  check:
    page: built
    needs:
      - { part: 1, made: page, say: "Press + Page, above your page." }
      - { part: 2, named: page, name: Built, say: "Name your new page Built." }
  guide:
    - { part: 1, page: built, at: + Page, label: "Press + Page", until: made }
    - { part: 2, page: built, at: [Page name, This page], label: "Name it Built", until: [{ named: page, name: Built }] }
stage: run
insight: "Their typed page stays beside the new one, so the two can be compared all the way through."
check: { type: reflect, text: "I have a new, empty page called Built." }
```

**Home** is the page you typed. Keep it, and make a second page for the new one.

1. Press **+ Page**.
2. Name it `Built`.

## Add the first three parts

```step
tool:
  name: site-builder
  uses:
    - { made: page, step: Start a new page, say: "This step needs your new page." }
  check:
    page: built
    needs:
      - { part: 1, has: [h1, h2, h3], say: "Your Built page needs a heading." }
      - { part: 1, has: [h1, h2, h3], own: true, say: "Type your own words in the heading." }
      - { part: 2, has: p, say: "Next, your sentence." }
      - { part: 2, has: p, own: true, say: "Type your own sentence." }
      - { part: 3, has: img, say: "Press Image." }
      - { part: 3, did: picture, say: "Choose your picture on the right." }
  guide:
    - { part: 1, page: built, at: Add Heading, label: "Press Heading", until: [{ has: [h1, h2, h3] }] }
    - { part: 1, page: built, at: Heading on the page, label: "Type your heading", until: [{ has: [h1, h2, h3], own: true }] }
    - { part: 2, page: built, at: Add Paragraph, label: "Press Paragraph", until: [{ has: p }] }
    - { part: 2, page: built, at: Paragraph on the page, label: "Type your sentence", until: [{ has: p, own: true }] }
    - { part: 3, page: built, at: Add Image, label: "Press Image", until: [{ has: img }] }
    - { part: 3, page: built, at: Picture choices, label: "Choose your picture", until: done }
stage: run
insight: "Each button does in one press what took a line of typing, so the saving is obvious because they've done the work."
hint:
  - "Click **Home** to check what you wrote, then click **Built** to come back."
  - "To change words later, double-click them on the page."
check: { type: reflect, text: "My Built page has my heading, sentence and picture." }
```

Make the same page again. This time, don't type any tags.

1. Press **Heading**. Type the same heading as before.
2. Press **Paragraph**. Type your sentence.
3. Press **Image**. Choose your picture on the right.

## Add the list

```step
tool:
  name: site-builder
  uses:
    - { made: page, step: Start a new page, say: "This step needs your new page." }
  check:
    page: built
    needs:
      - { part: 1, has: ul, say: "Your Built page needs its list." }
      - { part: 1, has: li, inside: ul, own: true, say: "Type your own first thing in the list." }
      - { part: 2, has: li, inside: ul, own: true, count: 3, say: "{count} of 3 things in your list so far." }
  guide:
    - { part: 1, page: built, at: Add List, label: "Press List", until: [{ has: ul }] }
    - { part: 1, page: built, at: List item on the page, label: "Type your first thing", until: [{ has: li, inside: ul, own: true }] }
    - { part: 2, page: built, at: List item on the page, label: "Press Enter, then type the next one", until: [{ has: li, inside: ul, own: true, count: 3 }] }
stage: run
insight: "The list makes its own items, so the tool is looking after what's inside what."
hint: "Clicked away from your list? Double-click the last thing in it, then press **Enter**."
check: { type: reflect, text: "My list on Built has the same three things." }
```

1. Press **List**. Type your first thing.
2. Press **Enter** and type the next one, until you have all three.

## Look underneath

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: [h1, h2, h3, p, ul], step: Add the first three parts, say: "This step needs something on your Built page." }
  check:
    page: built
    needs:
      - { part: 1, did: code, say: "Open the Code tab." }
  guide:
    - { part: 1, page: built, at: Code tab, label: "Open Code", until: done }
stage: investigate
insight: "The builder wrote ordinary HTML, the same tags they typed. There's no secret language underneath."
check:
  type: question
  q: "What did Site Builder write for you?"
  options: ["The same tags I typed", "Its own special code", "Only my words, with no tags"]
  answer: 0
  shuffle: false
  feedback: [null, "Look for the line with your heading. Have you seen those tags before?", "Look at each side of your heading's words."]
  fault: logic
  misconception: builder-has-own-code
  explain: "Site Builder writes the same HTML that you typed. Each button saves you typing the tags."
```

You didn't type any tags on **Built**. So what's underneath?

1. On **Built**, open **Code**.
2. Find your heading, your sentence and your list. What did Site Builder write?

## Read the outline

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: ul, step: Add the list, say: "This step needs the list on your Built page." }
  check:
    page: built
    needs:
      - { part: 1, did: outline, say: "Open the Outline tab." }
  guide:
    - { part: 1, page: built, at: Outline tab, label: "Open Outline", until: done }
stage: investigate
insight: "The outline is the HTML drawn another way: an indented row is an element inside another. The next lesson depends on reading it."
check:
  type: question
  q: "What's inside your list?"
  options: ["The three things I wrote", "My picture", "Everything on the page"]
  answer: 0
  shuffle: false
  feedback: [null, "Find List in the outline. Which rows are set in underneath it?", "Everything is inside Page. Which rows are set in under List?"]
  fault: logic
  misconception: every-line-a-thing
  explain: "The three items sit between <ul> and </ul>, so they're inside the list. The outline shows that by setting them in."
```

The outline is your HTML drawn another way. When a row is set in, it's inside the row above it.

1. Open **Outline**.
2. Find **List**. What's inside it?

## Choose a look

```step
tool:
  name: site-builder
  uses:
    - { made: page, step: Start a new page, say: "This step needs your new page." }
  check:
    page: built
    needs:
      - { part: 1, did: style, say: "Press Style, above your page." }
      - { part: 2, changed: look, say: "Choose a different style. If you can't see them, press Style again." }
  ask: 3
  guide:
    - { part: 1, page: built, at: Style, label: "Press Style", until: done }
    - { part: 2, page: built, at: [Looks, Style], label: "Try Editorial", until: done }
stage: modify
insight: "One choice changes both pages, because the look isn't in either page's HTML. A later lesson explains why."
check:
  type: question
  q: "What happened to Home?"
  options: ["It has the new look too", "It still looks plain", "It's empty now"]
  answer: 0
  shuffle: false
  feedback: [null, "Click Home again, and look at the heading. Is it the same as before?", "Click Home, before Built, above the page."]
  explain: "Your whole site shares one look, so both pages changed. A later lesson shows how."
```

So far your pages look plain. That's quick to change.

1. Press **Style**.
2. Under **Style** on the right, choose **Editorial**.
3. Click **Home**, the page you typed. What happened to it?

Want more colour? Scroll down to **Colours** and try **Night**. Keep the look you like.

## Make it yours

```step
tool:
  name: site-builder
  done: "I'm happy with my page, and I've saved it."
stage: make
insight: "The free choice comes once there's a page to change and adding things is quick, so nobody is stuck at a blank one."
hint:
  - "Not sure what to add? Another heading with a sentence under it works for any topic."
  - "To move something, drag it on the page."
check: { type: reflect, text: "I'm happy with my page, and I've saved it." }
```

What else would your reader like to know? Your page can have more than the four parts you typed.

- Add one more thing to **Built** for them.
- Move anything that would be better somewhere else.
- Press **Preview** to see it as a visitor.
- Press **Save** when you're happy with it.
