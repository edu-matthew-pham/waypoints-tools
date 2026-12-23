---
order: 5
unit: structure
moveId: improve-your-own-site
recipes: [link, div-span]
title: Improve your own site
summary: Go back to your own site, plan on paper what your reader needs, then finish the page you started.
language: html
hook: "You've improved someone else's page. Yours has a reader too."
---
You've been building a site of your own. Now improve it, the way you improved Bush Club's.

## Plan it on paper

```step
stage: info
insight: "Planning is a job of its own, and doesn't need the tool. They've seen the same questions answered for Bush Club."
check: { type: reflect, text: "I've answered the four questions on paper." }
```

You started a page with a big banner in *What's inside a component?* Think about someone who might read it. Answer these **on paper**. A few words each is enough.

| Question | Bush Club's answer |
|---|---|
| 1. Who is it for? | New students who might join |
| 2. What do they need to know first? | Thursday lunch, at the back gate |
| 3. What should they do next? | Find out how to join |
| 4. What else would they ask? | What should I bring? |

Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/improve-your-own-site" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Your own site is there again. Keep your answers beside you.

## Finish the banner

```step
tool:
  name: site-builder
  level: 2
  starter: page.html#example
  from: whats-inside-a-component
  stand-in: Bush Club
  check:
    page: built
    with: last page
    needs:
      - { part: 1, did: last page, say: "Open the last page in the row of tabs." }
      - { part: 1, has: section, class: hero, say: "This page needs a banner. Press Hero." }
      - { part: 2, has: p, inside: section, own: true, say: "Type your answer to question 2 in the sentence." }
      - { part: 3, has: a, inside: section, own: true, say: "Type your answer to question 3 on the button." }
      - { part: 4, has: a, inside: section, linked: true, say: "Choose where the button goes, under Goes to." }
  guide:
    - { part: 1, page: built, at: Last page tab, label: "Open this page", until: last page }
stage: make
insight: "The button was left with its first words in an earlier lesson. Now there's a reader and a reason, the sentence and the button are finished together."
hint:
  - "No page with a banner? Press **+ Page**, then **Hero**."
  - "Double-click words to change them. For the button's link, click the button once, then look for **Goes to** on the right."
check: { type: reflect, text: "My banner says what my reader needs first, and what to do next." }
```

Your reader sees the banner first, so start there.

1. Open the page with your banner. It's the last one you added.
2. Read the sentence under the heading. If it doesn't answer **question 2**, change it.
3. Change the button's words to your answer to **question 3**.
4. Click the button once. Under **Goes to**, on the right, choose where it takes them. **Home** is a good place.

## Answer another question

```step
tool:
  name: site-builder
  example: example.html#more
  check:
    page: built
    with: last page
    needs:
      - { part: 1, did: page picked, say: "In Outline, click Page, at the top." }
      - { part: 2, has: [div, ul, ol, h2, h3, p, table], outside: section, say: "Add a part under your banner." }
      - { part: 3, has: [h2, h3, p, li, td], outside: section, own: true, say: "Type your own words in the new part." }
      - { part: 3, finished: page, say: "Something still has the words it came with. Change it or delete it." }
  guide:
    - { part: 1, page: built, at: [Page in the outline, Outline tab], label: "Click Page in Outline", until: done }
stage: make
insight: "The part is chosen by the question it answers. Each kind was used once on Bush Club's page, so the choice is open but not new."
hint:
  - "Not sure? A **Heading** with a **Paragraph** under it can answer any question."
  - "To take something out, click it in **Outline**, then press **Delete**."
check: { type: reflect, text: "My page answers another question my reader would ask." }
```

Now add a part that answers **question 4**. Choose the one that suits your answer:

| Your answer is | Use |
|---|---|
| A few things of the same kind | **Card row** |
| Short things to check off | **List** |
| Something to explain | **Heading** and **Paragraph** |

1. In **Outline**, click **Page**. What you add next goes at the bottom.
2. Add your part.
3. Type your own words. Delete anything you don't need.

## Try it on someone

```step
tool:
  name: site-builder
  check:
    page: built
    needs:
      - { part: 1, did: preview, say: "Press Preview, above the page." }
      - { part: 3, did: save, say: "Press Save, at the top." }
  ask: 2
  guide:
    - { part: 1, page: built, at: Preview, label: "Press Preview", until: done }
    - { part: 3, page: built, at: Save, label: "Press Save", until: done }
stage: make
insight: "The author knows where everything is. Someone else shows whether the page says it."
hint: "Don't explain your page while they look. If they need help to find something, that's what to change."
check:
  type: question
  q: "Could they say what to do next, without your help?"
  options: ["Yes, straight away", "Yes, after looking for it", "No"]
  answer: 0
  shuffle: false
  feedback: [null, "Then make it easier to find. Try the banner's sentence or the button, and ask again.", "Change the button's words so they say what to do, then ask again."]
  explain: "Your page works for someone who isn't you."
```

You know where everything is on your page. Does someone else?

1. Press **Preview**.
2. Show someone your page, and ask what they'd do next. Could they say?
3. Press **Save** to keep it.
