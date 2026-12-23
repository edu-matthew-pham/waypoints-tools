---
order: 4
unit: structure
moveId: plan-for-a-visitor
recipes: [div-span]
title: Your page
summary: Decide what a visitor needs first, build a page of your own site around it, and try it on someone.
language: html
hook: "Builders make it easy to add parts. The harder job is deciding what a visitor needs first, and putting it where they'll actually look."
---
A good page helps someone do something. You'll look at one as a visitor, then plan and build your own.

## Where would you look?

```step
stage: predict
insight: "Everyone has looked for information on a website. Guessing where a visitor looks first makes the Bush Club layout problem obvious straight away."
check:
  type: predict
  q: "You're new at school and want to know when and where Bush Club meets. Where on their page would you look first?"
  options: ["The banner at the top", "The cards in the middle", "The footer at the bottom"]
  fault: logic
  misconception: any-order
  actual: "Most visitors look at the banner at the top first. On Bush Club's page, the time is in the banner, but the place is buried in the footer at the very bottom."
```

You're new at school. You want to know **when and where** Bush Club meets. Where on their page would you look first?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/your-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Your site from the last lesson comes with you.

## Be the visitor

```step
tool:
  name: site-builder
  level: 2
  starter: page.html#example
  from: whats-inside-a-component
  shows: example.html#bush-club
  ask: 1
stage: investigate
insight: "The place is on the page, but at the very bottom. Looking as a visitor shows that having the information isn't enough."
hint: "Press the picture to make it bigger, then scroll all the way down."
check:
  type: question
  q: "Where does the page say the club meets?"
  options: ["In the big banner", "On one of the cards", "Right at the bottom"]
  answer: 2
  shuffle: false
  feedback: ["The banner says when. Does it say where?", "The cards say what the club does. Keep looking.", null]
  fault: logic
  misconception: any-order
  explain: "The banner says when, but the place is right at the bottom. A new student could easily miss it. What a visitor needs most goes near the top."
```

You're new at school. This is Bush Club's page.

1. Press the picture to open it. Find **when** and **where** the club meets. Where does it say the place?

## Plan for your visitor

```step
tool: { name: site-builder, done: "I know who my page is for and what they need first." }
stage: investigate
insight: "Three plain questions decide what belongs on a page, and in what order, before any building."
hint: "Stuck on question 2? Think of someone who knows nothing about your topic. What would they ask you first?"
check: { type: reflect, text: "I know who my page is for and what they need first." }
```

Your new page has a banner and not much else. Who's it for? Write down your answers, on paper is fine:

| Question | For Bush Club |
|---|---|
| **Who** is it for? | Students who might join |
| What do they need **first**? | When and where it meets |
| What should they do **next**? | Come along on Thursday |

Keep private things off your page, such as your full name, address or phone number.

## Put the main thing first

```step
tool:
  name: site-builder
  check:
    page: built
    with: { has: section, class: hero }
    needs:
      - { part: 1, has: section, class: hero, say: "Open the page with your hero. If there isn't one, press + Page, then Hero." }
      - { part: 2, has: p, inside: section, own: true, say: "Type your visitor's answer over the sentence in your hero." }
stage: make
insight: "The most important answer goes in the first thing a visitor sees. They already know how to change a hero's words, so there's no guiding."
hint: "Double-click the sentence under the hero's heading. Type yours, then press **Escape**."
check: { type: reflect, text: "My hero says what my visitor needs first." }
```

What did you write for question 2? That goes at the top.

1. Open the page with your **Hero**.
2. Change the sentence under its heading to what your visitor needs **first**.

## Add what else they need

```step
tool:
  name: site-builder
  example: example.html#more
  uses:
    - { has: section, class: hero, step: Put the main thing first, say: "This step needs the page with your hero." }
  check:
    page: built
    with: { has: section, class: hero }
    needs:
      - { part: 1, has: [div, ul, ol, h1, h2, h3, p, img, table], outside: section, say: "Add something under your hero." }
      - { part: 2, has: [h1, h2, h3, li, p], outside: section, own: true, say: "Type your own words in it." }
stage: make
insight: "Choosing a part by what it's for, not how it looks, is the planning in action. Cards appear here because a page needs them, not as something to study."
hint: "Click **Page** in **Outline** first, so your new part goes under the hero and not inside something."
check: { type: reflect, text: "My page answers my visitor's other questions." }
```

What would your visitor ask next? Choose a part that answers it.

- **Card row**: a few things of the same kind, each in its own box
- **List**: steps, times or things to bring
- **Heading** and **Paragraph**: anything that needs explaining

1. Add one under your hero.
2. Type your own words in it. Change or delete the ones it came with.

Add more if your visitor needs them. Is everything on the page there for a reason?

## Say what to do next

```step
tool:
  name: site-builder
  uses:
    - { has: section, class: hero, step: Put the main thing first, say: "This step needs the page with your hero." }
  check:
    page: built
    with: { has: section, class: hero }
    needs:
      - { part: 1, has: a, inside: section, own: true, say: "Type your own words on your hero's button." }
stage: make
insight: "A button is a promise about where it goes. Naming the action, not 'Click here', answers the third question."
hint:
  - "Click the button on your page. On the right, change **Text**, then choose a page under **Goes to**."
  - "Say what happens: **See our photos** is clearer than **Click here**."
check: { type: reflect, text: "My button says what to do next, and goes somewhere useful." }
```

What did you write for question 3? Your hero's button can say it.

1. Change the button's words to what your visitor should do next.

Then choose where it goes: click the button and look under **Goes to**, on the right. Your **Home** page is a good place.

## Type one part yourself

```step
tool:
  name: site-builder
  check:
    page: typed
    needs:
      - { part: 1, has: h2, own: true, say: "On Home, type a smaller heading. Its tag is h2." }
      - { part: 1, has: h2, closed: true, say: "Your h2 needs its end tag." }
      - { part: 2, has: p, after: h2, say: "Now a sentence under that heading." }
      - { part: 2, has: p, closed: true, say: "Your sentence needs its end tag." }
stage: practise
insight: "They typed a heading and a sentence once, in Lesson 1. Doing it again with no model shows whether the tags have stuck."
hint:
  - "It works like the `h1` and `p` you typed in your first lesson."
  - "It looks like this, with your own words: `<h2>Your heading</h2>`, then `<p>Your sentence</p>` on the next line."
check: { type: reflect, text: "I typed a heading and a sentence without copying them." }
```

**Home** is the page you typed. Does it need anything for your visitor? Add one more part by hand, and see what you remember.

1. At the end of **Home**, type a smaller heading. Its tag is `h2`.
2. Under it, type a sentence.

## Try it on someone

```step
tool:
  name: site-builder
  done: "Someone tried my page, and I changed one thing."
stage: make
insight: "Watching someone else look for something shows what's clear and what's hidden, better than asking if they like it."
hint: "Don't explain your page while they look. If they need help to find something, that's what to change."
check: { type: reflect, text: "Someone tried my page, and I changed one thing." }
```

You know where everything is on your page. Does anyone else?

- Press **Preview**, then ask someone to look. Can they say who it's for, and what to do next?
- Change **one** thing that would make it easier for them.
- Happy with the words? Now press **Style** to choose how it looks.
- Press **Save**.
