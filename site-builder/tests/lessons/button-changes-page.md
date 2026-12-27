---
order: 7
unit: events
moveId: event-adds-class
assumes: [class]
recipes: [css-rule, class-selector, text-colour]
title: A button that changes the page
summary: Press a button that highlights part of a page, find the class and the CSS behind it, then make a button of your own.
language: html
hook: "Some buttons change the page you're on: a menu opens, or an answer lights up. Often, all the button did was add a class."
---
You know that a class gives a part its look. A button can add a class **while someone is using the page**.

## What does the click change?

```step
stage: predict
insight: "Students often think the click makes the colour, or writes new CSS. Predicting first sets up the surprise: the rule was there all along, and the click only added a class name."
check:
  type: predict
  q: "You click the button, and the heading turns gold. What did the click change?"
  options: ["It wrote a new rule in the CSS", "It gave the heading a class", "It swapped in a gold heading"]
  fault: logic
  misconception: click-writes-css
  actual: "It gave the heading a class. The CSS rule was already there, waiting for something with that class."
```

A page about a club walk has this heading:

```html
<h3>What to bring</h3>
```

Its CSS has this rule, but nothing on the page has the class yet:

```css
.highlight {
  background: gold;
}
```

There's also a button called **Highlight what to bring**. You click it, and the heading turns gold. What did the click change?

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/a-button-that-changes-the-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). It has Bush Club's page ready for you. Your own site stays as you left it.

## Press the button

```step
tool:
  name: site-builder
  level: 3
  events: true
  starter: starter.site.json
  ask: 3
  check:
    page: built
    needs:
      - { part: 1, did: events, say: "Open Events, at the top left." }
      - { part: 2, did: event run, say: "On the page, press Highlight what to bring." }
  guide:
    - { part: 1, page: built, at: Events tab, label: "Open Events", until: done }
    - { part: 2, page: built, at: Action button on the page, label: "Press this button", until: done }
stage: run
insight: "They see the result first, then read the one event that caused it: when this is clicked, do this."
hint: "Event 1 has two boxes. The yellow one says what starts it. The blue one says what it does. Read the blue one."
check:
  type: question
  q: "What does Event 1 do when the button is clicked?"
  options: ["Turns the heading gold", "Adds the class highlight", "Adds a new heading"]
  answer: 1
  shuffle: false
  feedback: ["That's what you see on the page. Read the action in Event 1. Does it say gold?", null, "Look at the page. Is there a new heading, or does one look different?"]
  fault: logic
  misconception: click-writes-css
  explain: "The event only adds a class called highlight to What to bring. It doesn't say anything about gold."
```

This is Bush Club's page for people coming on their first walk. A button highlights what to bring, so they can find it fast.

1. Open **Events**, at the top left. An event says what happens, and when.
2. On the page, press **Highlight what to bring**.
3. Read **Event 1**. What does it do when the button is clicked?

## Find where the gold comes from

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, did: class card, say: "In Events, press highlight, beside Classes." }
  guide:
    - { part: 1, page: built, at: [Class in Events, Events tab], label: "Press highlight", until: done }
stage: investigate
insight: "Watching the count go from 0 to 1 while the CSS stays the same separates the two jobs: the event changes who has the class, the CSS says how the class looks."
hint: "**Restart** puts the page back to how it was before any clicks. Look beside **On the page now**, then press the button on the page and look again."
check:
  type: question
  q: "What changes when you press the button again?"
  options: ["The CSS beside Looks like", "How many parts have the class", "Nothing in this box"]
  answer: 1
  shuffle: false
  feedback: ["Press Restart and try again. Read the lines beside Looks like before and after.", null, "Press Restart, then the button. Watch the line beside On the page now."]
  fault: logic
  misconception: click-writes-css
  explain: "The CSS stays the same. Before the click, no part has the class. After it, one does, so that part gets the look."
```

The event doesn't mention gold, so it must be somewhere else.

1. In **Events**, press **highlight**, beside **Classes**. Under it is the CSS for that class.
2. Press **Restart**, then press **Highlight what to bring** again. What changes in the box about **highlight**?

## Change the look

```step
tool:
  name: site-builder
  ask: 2
  check:
    page: built
    needs:
      - { part: 1, changed: css, class: highlight, say: "In Your CSS, change gold to another colour." }
      - { part: 3, did: event run, say: "Open Events, then press Highlight what to bring." }
  guide:
    - { part: 1, page: built, at: [Your CSS, CSS of the class, Class in Events, Events tab], label: "Find gold here", until: done }
    - { part: 3, page: built, at: [Events tab, Action button on the page], label: "Now try the button", until: done }
stage: modify
insight: "In Design no one has clicked, so nothing has the class and the new colour doesn't show. That's the idea of the lesson, seen from the other side."
hint:
  - "Change only the word `gold`. Keep the `:` before it and the `;` after it."
  - "`background: lightgreen;` works. So do `pink`, `orange` and `skyblue`."
check:
  type: question
  q: "The page hasn't changed yet. Why not?"
  options: ["The colour is spelt wrong", "The event still says gold", "Nothing has the class yet"]
  answer: 2
  shuffle: false
  feedback: ["Site Builder says under the CSS if something is wrong there. Think about what has to happen before the heading gets its look.", "Think back to Event 1. Did it mention a colour?", null]
  fault: logic
  misconception: click-writes-css
  explain: "The rule is ready, but no part has the class until someone clicks the button."
```

You can change how the highlight looks without touching the event.

1. In the box about **highlight**, press **Your CSS · line 1**. Change `gold` to another colour, such as `lightgreen`.
2. Look at the page. The heading hasn't changed. Why not?
3. Open **Events** and press **Highlight what to bring** to see your colour.

## Make your own button

```step
tool:
  name: site-builder
  ask: 5
  check:
    page: built
    needs:
      - { part: 1, event: add, class: highlight, to: heading, count: 2, say: "Press + Add event. Fill in parts 1 to 3, then press Add." }
      - { part: 2, event: add, class: highlight, to: heading, count: 2, say: "Press the box under What to change, then pick Where to meet." }
      - { part: 3, event: add, class: highlight, to: heading, count: 2, say: "Choose Add class, type highlight, then press Add." }
      - { part: 4, did: event run, say: "Press your new button on the page." }
  guide:
    - { part: 1, page: built, at: [+ Add event, Events tab], label: "Add an event", until: done }
stage: modify
insight: "Same class, new target. Reusing highlight shows that a second button needs a new event but no new CSS."
hint:
  - "Can't find the heading? Press the box under **What to change**. Headings have an **H** and the word Heading."
  - "The class has to be spelt the same way as in the CSS: `highlight`, with no dot."
check:
  type: question
  q: "Did your button need any new CSS?"
  options: ["No, both headings share one rule", "Yes, each button needs its own rule", "Yes, each heading needs its own rule"]
  answer: 0
  shuffle: false
  feedback: [null, "Press highlight, beside Classes, and read the CSS. How many rules are there?", "Press highlight, beside Classes, and read the CSS. How many rules are there?"]
  fault: logic
  misconception: copy-adds-style
  explain: "One rule, .highlight, gives its look to anything with that class. Your event only had to add the class."
```

New walkers also ask where to go. Make a button that helps them find it. Its words should say what it does.

1. In **Events**, press **+ Add event**. Under **Words on the button**, type `Highlight where to meet`.
2. Press the box under **What to change**, then pick **Where to meet**.
3. Under **Action**, choose **Add class**. Under **Class**, type `highlight`. Press **Add**.
4. Press your new button on the page.
5. Both headings can light up now. Did your button need any new CSS?

## Give a class its own look

```step
tool:
  name: site-builder
  done: "My third button adds my own class, and I chose its look."
stage: make
insight: "A new class starts with no look at all, so students have to do both jobs: name it in the event and describe it in CSS."
hint:
  - "It's the same as your last button: **+ Add event**, the words on the button, what to change, then **Add class**."
  - "Once you've typed a new class, the window shows how it looks. Press **+ background** to start, then change the value."
check: { type: reflect, text: "My third button adds my own class, and I chose its look." }
```

Now make one with less help. Walkers want to know when the walk finishes.

1. Add a button that adds a class to **When we finish**. Give it words that say what it does. This time, make up a new class name, such as `finish`.
2. In the same window, choose how your class looks. Some people can't see a colour change, so add an outline or bold too.
3. Press **Add**, then try all three buttons.

Press **Save** if you want to keep your page.

## Event or CSS?

```step
stage: practise
insight: "Sorting changes into event or CSS checks whether students can separate when and where a class is added from how it looks."
hint: "Ask yourself: is this about when it happens and to which part, or about how it looks?"
check:
  type: sort
  q: "For each change, would you edit the event or the CSS?"
  options: ["The event", "The CSS"]
  items:
    - ["Make the highlight blue", "The CSS", "How a class looks is in its CSS rule."]
    - ["Highlight a different heading", "The event", "The event says which part gets the class."]
    - ["Give the highlight a thicker outline", "The CSS", "An outline is part of how the class looks."]
    - ["Use a different button to start it", "The event", "The event says what has to be clicked."]
  explain: "The event says when a class is added, and to which part. The CSS says how anything with that class looks."
```

Two jobs work together to make one highlight. For each change below, choose where you'd make it.

## The button that does nothing

```step
stage: investigate
insight: "The event runs and the class is added, but no rule matches its name. Tracing the name from the event to the CSS is how people really find this bug."
hint: "Read the class in the event one letter at a time, then the class in the CSS."
check:
  type: question
  q: "Why does nothing seem to happen?"
  options: ["The click didn't start the event", "The class in the CSS is spelt differently", "The colour gold needs an event of its own"]
  answer: 1
  feedback: ["The event did run: Site Builder says so. Compare the names next.", null, "Events don't need to mention colours. Compare the class names."]
  fault: syntax
  misconception: class-is-a-label
  explain: "The event adds highlight, but the rule is for higlight, with an h missing. The heading gets its class, and no rule matches it."
```

Sam makes a button that should highlight a heading. Site Builder says the event ran, but the heading looks the same.

Sam's event says:

```text
Add class highlight to What to bring
```

Sam's CSS says:

```css
.higlight {
  background: gold;
}
```

Why does nothing seem to happen?
