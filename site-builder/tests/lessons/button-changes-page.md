---
order: 7
unit: events
moveId: event-adds-class
assumes: [class]
recipes: [css-rule, class-selector, text-colour]
title: A button that changes the page
summary: Click a button and a heading lights up. Find out how it works, then make buttons of your own.
language: html
hook: "You click a button on a website, and a menu opens or an answer lights up. What did your click do?"
---
You've seen that a class is a name that connects something on the page to its CSS. A button can add a class too, **when someone clicks it**.

## What does the click change?

```step
stage: predict
insight: "Students often think the click makes the colour, or writes new CSS. Predicting first sets up the surprise: the rule was there all along, and the click only added a class name."
check:
  type: predict
  q: "You click the button, and the heading turns gold. What did the click change?"
  options: ["It wrote some new CSS", "It gave the heading a class", "It swapped the heading for a gold one"]
  fault: logic
  misconception: click-writes-css
  actual: "It gave the heading a class. The CSS was already there, ready for anything with that class."
```

A page about a bushwalk has this heading:

```html
<h3>What to bring</h3>
```

The page's CSS says that anything with the class `highlight` gets a gold background. Nothing on the page has that class yet.

```css
.highlight {
  background: gold;
}
```

The page also has a button called **Highlight what to bring**. When you click it, the heading turns gold.

Answer the question below first. Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/a-button-that-changes-the-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). You'll work on Bush Club's page, so your own site won't change.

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
hint: "Event 1 has two boxes. The yellow box says what starts the event. The blue box says what the event does. Read the blue one."
check:
  type: question
  q: "What does Event 1 do when someone clicks the button?"
  options: ["Turns the heading gold", "Adds the class highlight", "Adds a new heading"]
  answer: 1
  shuffle: false
  feedback: ["That's what you see on the page. Now read the blue box in Event 1. Does it say gold?", null, "Look at the page. Is there a new heading, or does one look different?"]
  fault: logic
  misconception: click-writes-css
  explain: "The event adds the class highlight to the heading What to bring. It doesn't say anything about gold."
```

Bush Club made this page for people going on their first walk. The button helps them find what to bring.

1. Open **Events**, at the top left. An **event** tells the page what to do, and when to do it.
2. On the page, press **Highlight what to bring**.
3. Read **Event 1**. What does it do when someone clicks the button?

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
hint: "**Restart** undoes every click. Look beside **On the page now**, then press the button on the page and look again."
check:
  type: question
  q: "What changes under highlight when you press the button?"
  options: ["The CSS beside Looks like", "How many parts have the class", "Nothing changes"]
  answer: 1
  shuffle: false
  feedback: ["Press Restart and try again. Read the lines beside Looks like before and after.", null, "Press Restart, then the button. Watch the line beside On the page now."]
  fault: logic
  misconception: click-writes-css
  explain: "The CSS stays the same. Before the click, no part has the class. After the click, the heading has it, so the heading turns gold."
```

The event didn't say anything about gold. So where does the gold come from?

1. In **Events**, press **highlight**, beside **Classes**. The CSS for that class shows underneath.
2. Press **Restart** to undo your click. Then press **Highlight what to bring** again, and watch the lines under **highlight**. What changes?

## Change the colour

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
  q: "Why isn't the heading your new colour yet?"
  options: ["The colour is spelt wrong", "The event still says gold", "Nothing has the class yet"]
  answer: 2
  shuffle: false
  feedback: ["Site Builder says under the CSS if something is wrong there. Think about what makes the heading light up.", "Think back to Event 1. Did it mention a colour?", null]
  fault: logic
  misconception: click-writes-css
  explain: "Your CSS is ready, but the heading doesn't have the class until someone clicks the button."
```

The gold comes from the CSS. So you can change the colour there and leave the event alone.

1. Under **highlight**, press **Your CSS · line 1**. Change `gold` to another colour, such as `lightgreen`.
2. Look at the heading on the page. It isn't your new colour yet. Why not?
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
  - "Spell the class the same way as the CSS does: `highlight`. Leave out the dot."
check:
  type: question
  q: "Did you need any new CSS for your button?"
  options: ["No, both headings use the same CSS", "Yes, each button needs its own CSS", "Yes, each heading needs its own CSS"]
  answer: 0
  shuffle: false
  feedback: [null, "Press highlight, beside Classes, and read the CSS. Is there any for your new button?", "Press highlight, beside Classes, and read the CSS. Is there any for your new button?"]
  fault: logic
  misconception: copy-adds-style
  explain: "The CSS for .highlight works on anything with that class. Your event only had to add the class."
```

New walkers also need to know where to meet. Make a button that highlights it for them.

1. In **Events**, press **+ Add event**. Under **Words on the button**, type `Highlight where to meet`.
2. Press the box under **What to change**, then pick **Where to meet**.
3. Under **Action**, choose **Add class**. Under **Class**, type `highlight`. Press **Add**.
4. Press your new button on the page.
5. Now there are two buttons, and each one lights up a heading. Did you need any new CSS?

## Make your own class

```step
tool:
  name: site-builder
  done: "My third button adds my own class, and I chose how it looks."
stage: make
insight: "A new class starts with no look at all, so students have to do both jobs: name it in the event and describe it in CSS."
hint:
  - "It's the same as your last button: **+ Add event**, the words on the button, what to change, then **Add class**."
  - "Once you've typed a new class, the window shows how it looks. Press **+ background** to start, then change the value."
check: { type: reflect, text: "My third button adds my own class, and I chose how it looks." }
```

Now make a third button, with less help. This one shows walkers when the walk finishes.

1. Add a button that lights up **When we finish**. Choose words for the button that tell people what it does.
2. Don't use `highlight` this time. Make up your own class name, such as `finish`.
3. In the same window, choose how your class looks. Some people can't see the colour change, so add an outline or bold too.
4. Press **Add**, then try all three buttons.

Press **Save** if you want to keep your page.

## Event or CSS?

```step
stage: practise
insight: "Sorting changes into event or CSS checks whether students can separate when and where a class is added from how it looks."
hint: "Is the change about what gets clicked and what lights up? Or is it about how it looks?"
check:
  type: sort
  q: "Which would you change: the event or the CSS?"
  options: ["The event", "The CSS"]
  items:
    - ["Make the highlight blue", "The CSS", "The CSS says how the class looks."]
    - ["Highlight a different heading", "The event", "The event says which heading gets the class."]
    - ["Give the highlight a thicker outline", "The CSS", "An outline is part of how the class looks."]
    - ["Make a different button do it", "The event", "The event says which button to click."]
  explain: "The event says when to add a class, and what to add it to. The CSS says how anything with that class looks."
```

The event and the CSS have different jobs. If you wanted to make each change below, where would you go?

## The button that does nothing

```step
stage: investigate
insight: "The event runs and the class is added, but no rule matches its name. Tracing the name from the event to the CSS is how people really find this bug."
hint: "Read the class in the event one letter at a time, then the class in the CSS."
check:
  type: question
  q: "Why does the heading look the same?"
  options: ["The click didn't start the event", "The class in the CSS is spelt differently", "The colour gold needs an event of its own"]
  answer: 1
  feedback: ["Site Builder says the event did run. Compare the class names next.", null, "Events don't need to mention colours. Compare the class names."]
  fault: syntax
  misconception: class-is-a-label
  explain: "The event adds highlight, but the CSS says higlight, with an h missing. The heading gets the class, but there's no CSS for it."
```

Sam made a button to highlight a heading. When Sam clicks it, Site Builder says the event ran, but the heading looks the same.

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
