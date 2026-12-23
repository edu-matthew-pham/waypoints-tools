---
order: 3
unit: structure
moveId: component-is-elements
introduces: [class, semantic]
recipes: [link]
title: "What's inside a component?"
summary: Add a banner to your own site, open it up, then make one by hand. A component is ordinary HTML in a box with a class.
language: html
hook: "Site builders give you ready-made banners and cards. Open one up and you'll find the exact same HTML tags you already know."
---
Site Builder has ready-made parts called components. What are they really made of? You'll add one to your own site to find out.

## Guess what's inside

```step
stage: predict
insight: "Students often treat a component like a hero as a special tag of its own. Guessing before opening it makes the ordinary elements inside stand out."
check:
  type: predict
  q: "A hero is the big banner at the top of a page. What do you think it's made of?"
  options: ["A special <hero> tag", "A picture with words on it", "Ordinary parts in one box"]
  fault: logic
  misconception: component-is-special
  actual: "Ordinary parts in one box: a heading, a paragraph and a button inside a <section>. Its class is a name that connects it to its look, in a file called style.css."
```

A **hero** is the big banner at the top of a page. What do you think it's made of?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/whats-inside-a-component" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Your site from the last lesson comes with you.

## Add a hero

```step
tool:
  name: site-builder
  level: 2
  example: example.html#hero
  starter: page.html#example
  from: same-page-two-ways
  stand-in: Bush Club
  check:
    page: built
    needs:
      - { part: 1, made: new page, say: "Press + Page, above your page." }
      - { part: 1, named: new page, say: "Give your new page a name." }
      - { part: 2, has: section, class: hero, say: "Your new page needs its hero." }
      - { part: 3, has: [h1, h2, h3], inside: section, own: true, say: "Type your own words over the hero's heading." }
      - { part: 4, has: p, inside: section, own: true, say: "Type your own sentence under the hero's heading." }
  guide:
    - { part: 1, page: built, at: + Page, label: "Press + Page", until: [{ made: new page }] }
    - { part: 1, page: built, at: [Page name, This page], label: "Name your page", until: [{ named: new page }] }
    - { part: 2, page: built, at: Add Hero, label: "Press Hero", until: [{ has: section, class: hero }] }
    - { part: 3, page: built, at: Heading on the page, label: "Double-click, then type", until: done }
    - { part: 4, page: built, at: Paragraph on the page, label: "Double-click, then type", until: done }
stage: run
insight: "One press makes a whole banner. Making it about their topic first means the part they open up is their own."
hint: "Double-click the words in the hero. Type yours, then press **Escape**."
check: { type: reflect, text: "My new page has a hero with my own words." }
```

Most sites have more than one page. Yours could have a page with more about **one** of the things in your list. Choose one your reader would like.

1. Press **+ Page**. Name it after the thing you chose.
2. Press **Hero**, for a big banner at the top.
3. Change its heading to say what this page is about.
4. Change the sentence under it to something your reader would want to know. Leave the button for now.

## Open it up

```step
tool:
  name: site-builder
  ask: 1
  uses:
    - { has: section, class: hero, step: Add a hero, say: "This step needs a hero on your new page." }
  check:
    page: built
    needs:
      - { has: section, class: hero, say: "Find your hero in Outline." }
stage: investigate
insight: "The outline shows three ordinary elements inside the hero. Reading it is the skill from the last lesson, so it isn't guided here."
hint: "If you can't see anything set in under **Hero**, click the small arrow beside it."
check:
  type: question
  q: "What's inside the hero?"
  options: ["A heading, a paragraph and a button", "One big picture with words on it", "Another hero"]
  answer: 0
  shuffle: false
  feedback: [null, "Look under Hero in the outline. How many rows are set in?", "Look at the rows set in under Hero. What are they called?"]
  fault: logic
  misconception: component-is-special
  explain: "Three parts you already know. A component is ordinary elements inside one box."
```

Your banner looks like one thing. The outline shows what it's made of.

1. On your new page, open **Outline** and find **Hero**. What's inside it?

## Find its class

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: section, class: hero, step: Add a hero, say: "This step needs a hero on your new page." }
  check:
    page: built
    needs:
      - { part: 1, did: code, say: "Click Hero in the outline, then open the Code tab." }
  guide:
    - { part: 1, page: built, at: [Hero in the outline, Code tab], label: "Click Hero, then Code", until: done }
stage: investigate
insight: "The class is the new idea. Here students only notice it. What it does comes when they add one themselves."
hint: "Look at the first line of the hero's code, just under its grey comment."
check:
  type: question
  q: "What does this section tag have, besides its name?"
  options: ['class="hero"', 'src="hero.svg"', "Nothing else"]
  answer: 0
  shuffle: false
  feedback: [null, "That's how a picture says which file to show. Read the section line again.", "Look between the word section and the >. What's written there?"]
  fault: logic
  misconception: component-is-special
  explain: "A class is a name you give a tag. This one is named hero. You'll soon see what the name is for."
```

The hero is held together by a `<section>`. That's a box that groups things, like `<ul>` groups the things in your list.

1. On your new page, click **Hero** in **Outline**. Then open **Code**.
2. Find the line that starts with `<section`. What else is in that tag?

## Put yours in a box

```step
tool:
  name: site-builder
  end-tags: typed
  ask: 3
  uses:
    - { has: h1, step: Add a hero, say: "Your Home page needs a heading first. Type one on Home, like <h1>My topic</h1>." }
  check:
    page: typed
    needs:
      - { part: 1, has: section, say: "Click Home. Above your heading, type <section>." }
      - { part: 2, has: section, closed: true, say: "Now end the box with </section>, on a new line under your sentence." }
      - { part: 2, has: h1, inside: section, say: "Your heading needs to be inside the box." }
  guide:
    - { part: 1, page: typed, at: Home tab, label: "Click Home", until: home }
    - { part: 1, page: typed, at: Above the heading in the code, label: "The box starts here", until: done }
    - { part: 2, page: typed, at: After the sentence in the code, label: "The box ends here", until: done }
stage: modify
insight: "A section on its own changes nothing you can see. Meeting it without a class keeps its job, grouping things, apart from the look."
hint:
  - "Put `<section>` on its own line, just above `<h1>`."
  - "In **Outline**, look for **Section**. The rows set in under it are inside it."
check:
  type: question
  q: "Open Outline. Where is your heading now?"
  options: ["Inside Section", "Above Section", "It has gone"]
  answer: 0
  shuffle: false
  feedback: [null, "Look at the row under Section. Is it set in?", "Look at the row just under Section."]
  fault: logic
  misconception: every-line-a-thing
  explain: "Your heading and sentence are grouped together now. That's what a section is for."
```

Now make one yourself. Start with only the box, on the page you typed.

1. Click **Home**. On a new line **above** your heading, type:

   ```html
   <section>
   ```

2. On a new line **under** your sentence, end the box:

   ```html
   </section>
   ```

3. Your page looks the same, because a box has no look of its own. Open **Outline**. Where is your heading now?

## Give it a class

```step
tool:
  name: site-builder
  example: example.html#banner
  end-tags: typed
  ask: 2
  uses:
    - { has: section, step: Put yours in a box, say: "This step needs a section on your Home page." }
  check:
    page: typed
    needs:
      - { part: 1, has: section, class: hero, closed: true, say: 'On Home, change <section> to <section class="hero">.' }
  guide:
    - { part: 1, page: typed, at: Home tab, label: "Click Home", until: home }
    - { part: 1, page: typed, at: The section tag in the code, label: "Add the class here", until: done }
stage: modify
insight: "The class is only a name. The look comes from style.css, which has rules for anything named hero. That's why the name has to be exact."
hint: "The class goes inside the first tag, before the `>`: `<section class=\"hero\">`. Check both quote marks."
check:
  type: question
  q: "What happened to your heading and sentence?"
  options: ["They're in a banner now", "Nothing changed", "They moved to another page"]
  answer: 0
  shuffle: false
  feedback: [null, "Look at the space around your heading and sentence. Has it changed?", "Look at Home. Are they still there?"]
  fault: logic
  misconception: class-is-a-label
  explain: "A class is only a name. A file called style.css has a look for anything named hero, so your box gets that look too."
```

Your box has no look yet. Give it the same class as the hero.

1. On **Home**, open **Code** and change `<section>` to:

   ```html
   <section class="hero">
   ```

2. Look at your page. What happened to your heading and sentence?

## Spell it wrong

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: section, class: hero, step: Give it a class, say: "This step needs the hero you typed on Home." }
  check:
    page: typed
    in-order:
      - { part: 1, has: section, class: heroo, closed: true, say: "On Home, change hero to heroo." }
      - { part: 3, has: section, class: hero, say: "Change it back to hero." }
  guide:
    - { part: 1, page: typed, at: Home tab, label: "Click Home", until: home }
    - { part: 1, page: typed, at: "The section's class in the code", label: "Change hero to heroo", until: done }
    - { part: 3, page: typed, at: "The section's class in the code", label: "Change it back to hero", until: done }
stage: investigate
insight: "A class connects an element to its rules in style.css. Spelt wrong, the HTML still works but the look goes, and no message says so."
hint: "The class should be `class=\"hero\"`, with both quote marks and one `o`."
check:
  type: question
  q: "What changed on your page?"
  options: ["Nothing changed on the page", "The words disappeared too", "The words stayed, the look went"]
  answer: 2
  shuffle: false
  feedback: ["Look at the space around your heading and sentence. Has it changed?", "Look at the top of the page. Can you still read your heading?", null]
  fault: syntax
  misconception: class-is-a-label
  explain: "style.css has a look for hero but none for heroo, so the box loses its look. The HTML still works, so your words stay and there's no message."
```

The look comes from `style.css`. For example, `.hero` could set a background colour and add space around the words:

```css
.hero {
  background: lightblue;
  padding: 40px;
}
```

Your style may look different. What if the class name doesn’t match?

1. On **Home**, in **Code**, change `hero` to `heroo`.
2. Look at your page. What changed?
3. Change it back to `hero`.

Press **Save** when you're done, so you can keep going with your site.
