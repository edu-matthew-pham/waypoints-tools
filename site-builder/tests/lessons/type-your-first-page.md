---
order: 1
unit: structure
moveId: tags-say-what
introduces: [heading, paragraph, image, attribute, list]
title: Type your first page
summary: Start with an empty page and type a web page in HTML about something you like, with a heading, a sentence, a picture and a list.
language: html
hook: "Underneath every website is HTML. You only need four kinds of tag to make your first page."
---
Every web page is written in HTML. You'll type a real one, from an empty page, about something you like. You'll carry on with it in the next lesson.

## Choose your topic

```step
stage: info
insight: "Choosing first means the page is theirs from the first tag. Thinking of a reader gives them something to say in the sentence and the list."
check: { type: reflect, text: "I've chosen my topic, and I know who might read about it." }
```

What could you tell someone about? Choose one thing. Here are some ideas:

- a pet, or an animal you like
- a game, sport or team
- a food you can make
- a place, book or hobby

Now think of someone who might read your page, such as a friend who's never tried it. What would they want to know?

Keep private things off your page, such as your full name, address or phone number.

Then open <a href="https://tools.learningwaypoints.com/site-builder/?lesson=code/site-builder/type-your-first-page" target="_blank" rel="noopener">this lesson in Site Builder</a> (it opens in a new tab). Follow the steps in its lesson panel, beside the code. They tick as you go.

## Type a heading

```step
tool:
  name: site-builder
  level: 1
  starter: typed
  end-tags: typed
  check:
    page: typed
    needs:
      - { has: h1, say: "Type your heading in the code box." }
      - { has: h1, closed: true, say: "Now close your heading with </h1>." }
  guide:
    - { page: typed, at: Code box, label: "Type your heading here", until: done }
stage: run
insight: "The first tag is given in full, so the only new thing is what a tag does. Typing it with the page beside it shows that the tags don't appear."
hint: "Check the end tag. It needs a slash: `</h1>`."
check: { type: reflect, text: "My heading shows on the page." }
```

HTML uses **tags** to say what each thing is. `h1` means the main heading. One tag starts it, and one with a slash ends it.

Type this, with your own topic in the middle:

```html
<h1>Your topic</h1>
```

Look at the page as you type. The tags don't show there, only your words.

## Add a sentence

```step
tool:
  name: site-builder
  end-tags: typed
  check:
    page: typed
    needs:
      - { has: p, say: "Your page needs a paragraph. Its tag is p." }
      - { has: p, closed: true, say: "Your paragraph needs its end tag." }
  guide:
    - { page: typed, at: [Under the heading in the code, Code box], label: "Your sentence goes on a new line", until: done }
stage: run
insight: "Only the tag's name is given. Using the heading's pattern again is the first thing they do without being shown."
hint:
  - "It works just like your heading, with `p` in place of `h1`."
  - "The whole line looks like this: `<p>Your sentence</p>`"
check: { type: reflect, text: "My sentence shows under my heading." }
```

A paragraph's tag is `p`. It works the same way as your heading.

On a new line, write a sentence that tells your reader what your topic is.

## Add a picture

```step
tool:
  name: site-builder
  check:
    page: typed
    needs:
      - { has: img, say: "Type the picture's line under your sentence." }
      - { has: img, described: true, say: "Say what your picture shows, in the words after alt=." }
  guide:
    - { page: typed, at: [Under the sentence in the code, Under the heading in the code, Code box], label: "Your picture goes on a new line", until: done }
stage: run
insight: "A picture is a new kind of tag, with nothing to close, so the whole line is given again."
hint: "Check that each quote mark has a partner, and that the file name is one from the list."
check: { type: reflect, text: "My picture shows on the page." }
```

A picture is different. It has no end tag, and it needs the name of a file.

On a new line, type this:

```html
<img src="images/plant.svg" alt="A plant in a pot">
```

Then make it fit your topic:

- Change `plant` to `river`, `forest`, `city`, `desk`, `tools`, `court`, `bowl`, `book` or `planet`.
- Change the words after `alt=`. They're read aloud to people who can't see the picture.

## Add a list

```step
tool:
  name: site-builder
  example: example.html#finished
  check:
    page: typed
    needs:
      - { part: 1, has: li, inside: ul, say: "Type the list under your picture." }
      - { part: 1, has: ul, closed: true, say: "Your list needs its end tag, </ul>." }
      - { part: 2, has: li, closed: true, say: "Each thing in your list needs its end tag, </li>." }
      - { part: 2, has: li, inside: ul, count: 3, say: "{count} of 3 things in your list so far." }
  guide:
    - { part: 1, page: typed, at: [Under the picture in the code, Under the sentence in the code, Under the heading in the code, Code box], label: "Your list goes on a new line", until: done }
    - { part: 2, page: typed, at: End of the list in the code, label: "The next one goes here", until: done }
stage: run
insight: "Things inside things is the one new idea. They see one item inside the list, then write the rest."
hint:
  - "Press **Enter** after each thing for a new line. Keep them all above `</ul>`."
  - "Copy your first `<li>` line, paste it underneath, then change its words."
check: { type: reflect, text: "My list has three things in it." }
```

What are three things your reader would want to know? A list has its items **inside** it.

From here, Site Builder adds each end tag for you.

1. Type this on a new line, with your own words:

   ```html
   <ul>
     <li>Your first thing</li>
   </ul>
   ```

2. Add two more things inside your list.

## Lose a closing tag

```step
tool:
  name: site-builder
  ask: 2
  uses:
    - { has: h1, step: Type a heading, say: "This step needs your heading." }
    - { has: [p, img, ul], step: Add a sentence, say: "This step needs a sentence under your heading." }
  check:
    page: typed
    in-order:
      - { part: 1, open: h1, say: "Delete the </h1> at the end of your heading." }
      - { part: 3, has: h1, closed: true, say: "Read the message under your code. What does it say is missing?" }
  guide:
    - { part: 1, page: typed, at: The heading's end tag in the code, label: "Delete this", until: done }
stage: investigate
insight: "Losing a tag on purpose shows what it was doing. They look at the page before the message, so the message explains something they've already seen."
hint: "Your heading's line should end with `</h1>` again."
check:
  type: question
  q: "What changed on your page?"
  options: ["Everything went big and bold", "Only the heading changed", "The heading disappeared"]
  answer: 0
  shuffle: false
  feedback: [null, "Look under your heading too. Is it the same as before?", "Look at the top of the page. Your heading is still there."]
  fault: syntax
  misconception: line-ends-tag
  explain: "The heading was never closed, so everything after it is part of the heading. A tag ends at its closing tag, not at the end of the line."
```

Why does a heading need an end tag? Take yours away and find out.

1. Delete the `</h1>` at the end of your heading.
2. Look at your page. What changed?
3. Read the message under your code, and use it to fix your page.

## See it as a visitor

```step
tool:
  name: site-builder
  check:
    page: typed
    needs:
      - { part: 1, did: preview, say: "Press Preview, above your page." }
      - { part: 2, did: back, say: "Press Back to editing when you've looked." }
      - { part: 3, did: save, say: "Press Save, at the top, and keep the file." }
  guide:
    - { part: 1, page: typed, at: Preview, label: "Press Preview", until: done }
    - { part: 2, page: typed, at: Preview, label: "Press Back to editing", until: done }
    - { part: 3, page: typed, at: Save, label: "Press Save", until: done }
stage: make
insight: "Preview is their first look at the page without the code beside it. The next lesson starts from this page, so the saved file is a safety net."
check: { type: reflect, text: "I looked at my page as a visitor, then saved it." }
```

You've made a web page. This is how someone else would see it.

1. Press **Preview**, and read your page as if you'd never seen it.
2. Press **Back to editing**.
3. Press **Save** and keep the file. You'll use this page in the next lesson.
