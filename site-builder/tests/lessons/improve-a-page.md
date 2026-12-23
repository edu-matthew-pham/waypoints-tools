---
order: 4
unit: structure
moveId: improve-a-page
recipes: [div-span, link]
title: Improve a page
summary: Look at a club's page as a visitor, find what's missing, then improve it so a new student gets what they need.
language: html
hook: "Builders make it easy to add parts. The harder job is deciding what a visitor needs first, and putting it where they'll actually look."
---
A good page helps someone do something. Bush Club has a page, but new students can't find what they need. You'll find out why, then improve it.

## Where would you look?

```step
stage: predict
insight: "Everyone has looked for information on a website. Guessing where a visitor looks first makes the Bush Club layout problem obvious straight away."
check:
  type: predict
  q: "You're new at school and want to join Bush Club. Where on their page would you look first to find when and where it meets?"
  options: ["The banner at the top", "The cards in the middle", "The footer at the bottom"]
  fault: logic
  misconception: any-order
  actual: "Most visitors look at the banner at the top first. On Bush Club's page, the time is in the banner, but the place is right at the bottom."
```

You're new at school, and you want to join Bush Club. Where on their page would you look first to find **when and where** it meets?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/improve-a-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). It has Bush Club's page ready for you. Your own site stays as you left it.

## Be the visitor

```step
tool:
  name: site-builder
  level: 2
  starter: bush-club
  plan:
    - { ask: "Who is it for?", answer: "New students who might join", goes: "Helps you choose everything else" }
    - { ask: "What do they need to know first?", answer: "Thursday lunch, at the back gate", goes: "The banner's sentence" }
    - { ask: "What should they do next?", answer: "Find out how to join", goes: "The banner's button" }
    - { ask: "What do we do now?", answer: "We're building nest boxes for birds", goes: "The first card" }
    - { ask: "What should they bring?", answer: "A hat, water and walking shoes", goes: "A new list" }
  ask: 1
stage: investigate
insight: "The place is on the page, but at the very bottom. Looking as a visitor shows that having the information isn't enough."
hint: "Scroll all the way down the page."
check:
  type: question
  q: "Which part says where the club meets?"
  options: ["The big banner", "One of the cards", "The line at the bottom"]
  answer: 2
  shuffle: false
  feedback: ["The banner says when. Does it say where?", "The cards say what the club does. Keep scrolling.", null]
  fault: logic
  misconception: any-order
  explain: "The banner says when, but the place is right at the bottom. A new student could easily miss it."
```

This is Bush Club's page. You're new at school, and you want to join.

1. Read the page from top to bottom. Which part says **where** the club meets?

## What's missing?

```step
tool:
  name: site-builder
  ask: 1
stage: investigate
insight: "Some things are hard to find, and some aren't there at all. Finding both before seeing the plan gives the plan a reason."
hint: "Look for each question on the page. Which one can't you answer?"
check:
  type: question
  q: "Which question does the page not answer?"
  options: ["What does the club do?", "What day is it on?", "What should I bring?"]
  answer: 2
  shuffle: false
  feedback: ["Look at the three cards. What do they say?", "Read the banner again. Is there a day?", null]
  fault: logic
  misconception: any-order
  explain: "Nothing on the page says what to bring. A new student would have to ask, or might turn up without water."
```

One thing was hard to find. Is anything not there at all?

1. Read the page once more. Which question does it **not** answer?

## Fix the banner

```step
tool:
  name: site-builder
  from-plan: [2, 3]
  check:
    page: built
    needs:
      - { part: 1, changed: p, inside: section, say: "Change the sentence under the banner's heading." }
      - { part: 2, changed: a, inside: section, say: "Change the words on the banner's button." }
  guide:
    - { part: 1, page: built, at: Banner sentence on the page, label: "Double-click, then type", until: done }
    - { part: 2, page: built, at: Banner button on the page, label: "Double-click, then type", until: done }
stage: modify
insight: "The sentence and the button are changed together, because a visitor reads them together: what it is, then what to do."
hint: "Double-click the words, type yours, then press **Escape**."
check: { type: reflect, text: "The banner says when and where, and what to do next." }
```

The club has a plan to fix this. Start with the banner, as people read it first.

1. Change the sentence under the heading. Say **when and where** the club meets.
2. Change the button's words. It takes people down the page to find out more.

## Update a card

```step
tool:
  name: site-builder
  from-plan: [4]
  check:
    page: built
    needs:
      - { part: 1, changed: h2, inside: article, say: "Change the heading on the first card, Grow." }
      - { part: 2, changed: p, inside: article, say: "Change the sentence on the first card." }
  guide:
    - { part: 1, page: built, at: Card heading on the page, label: "Double-click, then type", until: done }
    - { part: 2, page: built, at: Card sentence on the page, label: "Double-click, then type", until: done }
stage: modify
insight: "Cards suit a few things of the same kind, each with a picture, a name and a sentence. Changing one shows they're the same ordinary parts as a hero."
hint: "Scroll down to the cards. The first one has a picture of trees."
check: { type: reflect, text: "The first card says what the club is doing now." }
```

The cards say what the club does. Cards are good for a few things of the same kind.

One is out of date, as the club has finished planting.

1. Scroll down to the cards. Change the first one's heading, **Grow**, to `Build`.
2. Change its sentence to say what they're building.

## Add a list

```step
tool:
  name: site-builder
  from-plan: [5]
  check:
    page: built
    needs:
      - { part: 1, did: card row, say: "In Outline, click Card row." }
      - { part: 2, has: [h2, h3], outside: [section, article], own: true, say: "Press Heading, then type its words." }
      - { part: 3, has: li, inside: ul, own: true, count: 2, say: "Press List, then type at least two things to bring." }
  guide:
    - { part: 1, page: built, at: [Card row in the outline, Outline tab], label: "Click Card row in Outline", until: done }
    - { part: 2, page: built, at: Add Heading, label: "Press Heading", until: [{ has: [h2, h3], outside: [section, article] }] }
    - { part: 2, page: built, at: Heading on the page, label: "Type its words", until: done }
    - { part: 3, page: built, at: Add List, label: "Press List", until: [{ has: li, inside: ul }] }
    - { part: 3, page: built, at: List item on the page, label: "Type the first thing, then press Enter", until: done }
stage: modify
insight: "A list suits short things to check off. The part is chosen by the question it answers."
hint:
  - "Click **Card row** first, so your heading goes under the cards and not inside one."
  - "Press **Enter** after each thing in the list. Press **Delete** to take out one you don't need."
check: { type: reflect, text: "The page has a list of what to bring." }
```

Nothing on the page says what to bring. A list is good for short things to check off.

1. In **Outline**, click **Card row**. What you add next goes under it.
2. Press **Heading**. Type `What to bring`.
3. Press **List**. Type the things from your plan, one on each line.

## Be the visitor again

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, did: preview, say: "Press Preview, above the page." }
      - { part: 3, did: save, say: "Press Save, at the top." }
  guide:
    - { part: 1, page: built, at: Preview, label: "Press Preview", until: done }
    - { part: 3, page: built, at: Save, label: "Press Save", until: done }
stage: investigate
insight: "Going back to the first question shows that the plan worked: the place is now where a visitor looks."
hint: "If the place still isn't in the banner, go back to *Fix the banner* and add it to the sentence."
check:
  type: question
  q: "Where do you find out where the club meets now?"
  options: ["In the banner, straight away", "Only right at the bottom", "It isn't on the page"]
  answer: 0
  shuffle: false
  feedback: [null, "Then a new student could still miss it. Go back to Fix the banner and add the place.", "Look in the banner's sentence. If the place isn't there, go back to Fix the banner and add it."]
  fault: logic
  misconception: any-order
  explain: "The place is now where a visitor looks first."
```

You're the new student again. Does the page help you now?

1. Press **Preview** to see it as a visitor.
2. Look for **where** the club meets. Which part tells you?
3. Press **Save** to keep it.

## Plan your own first

```step
stage: info
insight: "Planning is a job of its own, and doesn't need the tool. The same questions work on paper for any page."
check: { type: reflect, text: "I know the questions to answer before I build a page." }
```

You looked at a page, found what was missing, and used a plan to improve it. You can do the same for your own page. Answer these **on paper** first:

1. Who is it for?
2. What do they need to know first?
3. What should they do next?
4. What else would they ask?

Then keep your plan beside you while you build.
