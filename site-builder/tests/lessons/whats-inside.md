---
order: 3
unit: structure
moveId: component-is-elements
introduces: [class]
recipes: [semantic, link]
title: "What's inside a component?"
summary: Add a banner and cards to your own site, open them up, then make a banner by hand. Every component is ordinary HTML in a box with a class.
language: html
hook: "Site builders give you ready-made banners and cards. Open one up and you'll find the exact same HTML tags you already know."
---
Site Builder has ready-made parts called components. What are they really made of? You'll add some to your own site to find out.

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
  actual: "Ordinary parts in one box: a heading, a paragraph and a button inside a <section>. Its class gives it the banner look."
```

A **hero** is the big banner at the top of a page. What do you think it's made of?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/whats-inside-a-component" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Your site from the last lesson comes with you.

## Add a hero

```step
tool:
  name: site-builder
  level: 2
  starter: page.html#example
  from: same-page-two-ways
  check:
    page: built
    needs:
      - { part: 1, made: new page, say: "Press + Page, above your page." }
      - { part: 2, has: section, class: hero, say: "Your new page needs its hero." }
      - { part: 3, has: [h1, h2, h3], inside: section, own: true, say: "Type your own words over the hero's heading." }
  guide:
    - { part: 1, page: built, at: + Page, label: "Press + Page", until: [{ made: new page }] }
    - { part: 2, page: built, at: Add Hero, label: "Press Hero", until: [{ has: section, class: hero }] }
    - { part: 3, page: built, at: Heading on the page, label: "Double-click, then type", until: done }
stage: run
insight: "One press makes a whole banner. Making it about their topic first means the part they open up is their own."
hint: "Double-click the big words in the hero. Type yours, then press **Escape**."
check: { type: reflect, text: "My new page has a hero about my topic." }
```

Most sites have more than one page. Give yours another, with a big banner at the top.

1. Press **+ Page**. Name it anything you like.
2. Press **Hero**.
3. Change its heading to something about your topic.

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

1. Find **Hero** in **Outline**. What's inside it?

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
insight: "The box is an ordinary element. The class is the only thing that makes it a hero, and it's the new idea in this lesson."
hint: "Look at the first line of the hero's code, just under its grey comment."
check:
  type: question
  q: "Which line is the hero's box?"
  options: ['<section class="hero">', "<h1>Your words</h1>", '<a class="button">']
  answer: 0
  shuffle: false
  feedback: [null, "That's the heading, inside the box. Which line comes before it?", "That's the button, inside the box. Which line starts the whole thing?"]
  fault: logic
  misconception: component-is-special
  explain: "The box is an ordinary <section>. Its class, hero, is a name. style.css has the rules for that name, and they give it the banner look."
```

What makes it look like a banner?

1. In **Outline**, click **Hero**. Then open **Code**.
2. Find the line that starts the hero. Which one is it?

## Make one by hand

```step
tool:
  name: site-builder
  end-tags: typed
  uses:
    - { has: h1, step: Add a hero, say: "Your Home page needs a heading first. Type one on Home, like <h1>My topic</h1>." }
  check:
    page: typed
    needs:
      - { part: 1, has: section, class: hero, say: 'Click Home. Above your heading, type <section class="hero">.' }
      - { part: 2, has: section, class: hero, closed: true, say: "Now end the box with </section>, on a new line under your sentence." }
      - { part: 2, has: h1, inside: section, say: "Your heading needs to be inside the box." }
  guide:
    - { part: 1, page: typed, at: Home tab, label: "Click Home", until: home }
    - { part: 1, page: typed, at: Above the heading in the code, label: "The box starts here", until: done }
    - { part: 2, page: typed, at: After the sentence in the code, label: "The box ends here", until: done }
stage: modify
insight: "Two lines turn the page they typed in Lesson 1 into one with a banner. The class has to be exact, because the rules in style.css go by that name."
hint:
  - "Put the first line on its own, just above `<h1>`."
  - "Your code should look like this: `<section class=\"hero\">`, then your heading and your sentence, then `</section>`."
check: { type: reflect, text: "My Home page has a hero I typed myself." }
```

If a hero is only a box with a class, you can make one. Go back to the page you typed.

1. Click **Home**. On a new line **above** your heading, type:

   ```html
   <section class="hero">
   ```

2. On a new line **under** your sentence, end the box:

   ```html
   </section>
   ```

What happens to your heading and sentence?

## Spell it wrong

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: section, class: hero, step: Make one by hand, say: "This step needs the hero you typed on Home." }
  check:
    page: typed
    in-order:
      - { part: 1, has: section, not-class: hero, say: "On Home, change hero to heroo." }
      - { part: 3, has: section, class: hero, say: "Change it back to hero." }
stage: investigate
insight: "A class connects an element to its rules in style.css. Spelt wrong, the HTML still works but the look goes, and no message says so."
hint: "The class should be `class=\"hero\"`, with both quote marks and one `o`."
check:
  type: question
  q: "What changed on your page?"
  options: ["Nothing changed on the page", "The words disappeared too", "The words stayed, the look went"]
  answer: 2
  shuffle: false
  feedback: ["Look at the box round your words. Is its colour still there?", "Look at the top of the page. Can you still read your heading?", null]
  fault: syntax
  misconception: class-is-a-label
  explain: "style.css has rules for .hero but none for .heroo, so the box loses its look. The HTML still works, so your words stay and there's no message."
```

A class has to match exactly. What if it doesn't?

1. On **Home**, change `hero` to `heroo`.
2. Look at your page. What changed?
3. Change it back to `hero`.

## Add some cards

```step
tool:
  name: site-builder
  ask: 3
  uses:
    - { made: new page, step: Add a hero, say: "This step needs your new page." }
  check:
    page: built
    needs:
      - { part: 1, has: div, class: card-row, say: "Click your new page, then press Card row." }
      - { part: 2, has: [h1, h2, h3], inside: article, own: true, say: "Type your own heading on one of the cards." }
stage: run
insight: "A card row is a component made of other components. Counting only what's directly inside is what the outline is for."
hint:
  - "Your new page is a tab above the page, beside **Home** and **+ Page**."
  - "In **Outline**, click the small arrow beside **Card row**. Count only the rows one step in."
check:
  type: question
  q: "What's directly inside the card row?"
  options: ["Three cards", "Nine things", "One picture"]
  answer: 0
  shuffle: false
  feedback: [null, "That counts what's inside the cards as well. Look only one step in from Card row.", "Pictures are inside the cards. What are the pictures inside?"]
  fault: logic
  misconception: every-line-a-thing
  explain: "Three cards are directly inside. Each card then has its own picture, heading and paragraph. Components can hold other components."
```

1. Click your new page, then press **Card row**.
2. Change one card's heading to something about your topic.
3. Look at **Card row** in **Outline**. What's directly inside it?

## Add one more card

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: div, class: card-row, step: Add some cards, say: "This step needs your card row." }
  check:
    page: built
    needs:
      - { part: 1, has: article, inside: div, count: 4, say: "In Outline, click a card, then press Copy." }
  guide:
    - { part: 1, page: built, at: [Copy a card, Card in the outline], label: "Click a card, then Copy", until: done }
stage: modify
insight: "Every card shares the class card, so another one adds nothing to style.css. That's the point of a class."
hint: "In **Outline**, click a **Card** and press **Copy**. Then read the message at the bottom of the screen."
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

Does another card need more CSS?

1. In **Outline**, click one **Card** and press **Copy**.
2. Read the message at the bottom. What changed in `style.css`?

Press **Preview** to see your cards side by side. Then come back and press **Save**, so you can keep going with your site.
