---
order: 0.5
unit: structure
moveId: page-from-parts
title: Make your first page
summary: Start with an empty page in Site Builder and make a web page about something you like, from a heading, a sentence, a picture and a list.
language: html
hook: "Every website started as an empty page. Start yours, and make it about something you like."
---
You'll make a real web page about something you like: a pet, a game, a team, a recipe. You'll need it again in the next lesson.

## Choose your topic

```step
stage: info
insight: "Choosing first means the page is theirs from the first heading, and there's no example to copy."
check: { type: reflect, text: "I've chosen something I like for my page." }
```

What could you tell someone about? Choose one thing. Here are some ideas:

- a pet, or an animal you like
- a game, sport or team
- a food you can make
- a place, book or hobby

Keep private things off your page, such as your full name, address or phone number.

Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/your-first-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Follow the steps in its lesson panel, on the right. They tick as you go.

## Start your page

```step
tool:
  name: site-builder
  check:
    page: built
    needs:
      - { part: 1, has: [h1, h2, h3], say: "Your page needs a heading." }
      - { part: 1, has: [h1, h2, h3], own: true, say: "Type your own words in the heading." }
      - { part: 2, has: p, say: "Next, a sentence." }
      - { part: 2, has: p, own: true, say: "Type your own sentence." }
      - { part: 3, has: img, say: "Next, a picture." }
  guide:
    - { part: 1, page: built, at: Add Heading, label: "Press Heading", until: [{ has: [h1, h2, h3] }] }
    - { part: 1, page: built, at: Heading on the page, label: "Type what your page is about", until: [{ has: [h1, h2, h3], own: true }] }
    - { part: 2, page: built, at: Add Paragraph, label: "Press Paragraph", until: [{ has: p }] }
    - { part: 2, page: built, at: Paragraph on the page, label: "Type your own sentence", until: [{ has: p, own: true }] }
    - { part: 3, page: built, at: Add Image, label: "Press Image", until: [{ has: img }] }
stage: run
insight: "Three parts already make a page. Typing over each one's starting words straight away makes it theirs."
hint:
  - "To change words later, double-click them on the page."
  - "Added something you don't want? Press **Undo** at the top."
check: { type: reflect, text: "My page has my own heading and sentence, and a picture." }
```

Your page is empty. Pick something you like, and make the page about it.

1. Press **Heading**. Type what your page is about.
2. Press **Paragraph**. Type one sentence about it.
3. Press **Image**. Choose a picture on the right, or upload your own.

## Add a list

```step
tool:
  name: site-builder
  check:
    page: built
    needs:
      - { part: 1, has: ul, say: "Your page needs a list." }
      - { part: 1, has: li, inside: ul, own: true, say: "Type your first thing over First item." }
      - { part: 2, has: li, inside: ul, own: true, count: 3, say: "{count} of 3 things in your list so far." }
  guide:
    - { part: 1, page: built, at: Add List, label: "Press List", until: [{ has: ul }] }
    - { part: 1, page: built, at: List item on the page, label: "Type your first thing", until: [{ has: li, inside: ul, own: true }] }
    - { part: 2, page: built, at: List item on the page, label: "Press Enter, then type the next one", until: [{ has: li, inside: ul, own: true, count: 3 }] }
stage: run
insight: "A list holds its items. Pressing Enter to make the next one shows that before the word 'inside' is needed."
hint: "Clicked away from your list? Double-click the last thing in it, then press **Enter**."
check: { type: reflect, text: "My list has three things in it." }
```

What are three things people should know about it?

1. Press **List**. Type your first thing.
2. Press **Enter** and type the next one, until you have three.

## Make it yours

```step
tool:
  name: site-builder
  done: "I'm happy with my page."
stage: make
insight: "The free choice comes once there's a page to change, so nobody is stuck at a blank one."
hint:
  - "To move something, drag it on the page."
  - "Not sure what to add? Another heading with a sentence under it works for any topic."
check: { type: reflect, text: "I'm happy with my page." }
```

The rest is up to you.

- Press **Style** to choose how it looks.
- Add anything else you want, or move things around.

## See it as a visitor

```step
tool:
  name: site-builder
  done: "I looked at my page as a visitor, then saved it."
stage: investigate
insight: "Preview is the first look at the page without the tool round it. Saving matters, as the next lesson starts from this page."
check: { type: reflect, text: "I looked at my page as a visitor, then saved it." }
```

This is how your page looks to someone else.

1. Press **Preview**. Would they know what it's about?
2. Press **Back to editing** if you want to change anything.
3. Press **Save** and keep the file. You'll use this page in the next lesson.
