# Site Builder: Create with text / AI, plan (23 Dec 2026)

**Agreed by Matthew:** who it's for, new sites only at first, the indented list, the AI button and window from App Builder, and where the button
shows. Everything marked *suggested* is advice he hasn't settled.

## Where it's up to (23 Dec 2026)
- **Built:** steps 1 to 3 below, and merged as 0.35.0 (23 Dec 2026).
- **Started:** step 4, replies from real AI chats. One ChatGPT reply (a one-page site) read with no mistakes. Copied without its code block, the AI's last sentence stopped it; that's now left out with a note.
- **Not tried yet:** other AI chats, a real AI reply with several pages, Safari, and a real tablet.
- **Changed while building:** clicking a line's number goes to that line in the box; the learning note goes once a site is ready, to make room for the pages.

## What it is
You describe a site, copy a prompt into any AI chat, and paste the reply back. Site Builder reads it and makes an ordinary site from ordinary
parts. There's **no built-in AI**: no keys, accounts or server.

**Who it's for:** people making a prototype quickly, including teachers. **Not mainly for beginners who are learning.** For someone who would
have an AI make their site anyway, it's a better backup: they get parts they can open up, read and change.

**How it stays out of the way of learning**
- It shows only at Everything, never in a lesson or on a locked link.
- The window opens with App Builder's note: if you're trying to learn, ask the AI to guide you step by step.
- It doesn't leave gaps to fill in. A "Change these first" list on the templates was taken out, as it left people the tedious part and made the
  interesting decisions for them.

## The smallest useful version
**In**
- The **AI** button and the **Create with text / AI** window.
- **1. Copy prompt:** what the site is for, who it's for and what they should find or do, style, colours, Preview prompt.
- **2. Paste & build:** Read it, errors by line, Copy errors for AI, a small picture of each page, Make the site.
- **New sites only,** made from the parts the six templates use: Heading, Paragraph, Image, List, Link, Button, Hero, Card row, Card, Row, Column,
  Navbar and Footer. Also style and colours, several pages, ids, and leaving a page out of the menu.
- Code that writes a site as text, with **no button for it yet.** The tests and the prompt's example need it, so the prompt and the reader can't
  drift apart.

**Not in, and why**
| Later | Why not first |
|---|---|
| **Edit this site** (second version, Matthew) | The text only names uploads and apps, so their files must be carried over from the open site |
| Text section, Gallery, Table, Form | No template uses them. The first two are easy; a table and a form need their own way of being written |
| My components, your own colours, uploads, sounds, apps | Only matter once an existing site is written as text |
| Custom HTML and typed pages | They need separate code blocks (below) |
| Ask for feedback: copy the site as text and ask for questions, not a new site | Useful for learners, who aren't the first audience |
| One reply holding a site and an App Builder app | Each needs to work alone first |

## Compared with App Builder
App Builder's version is in `app-builder/`: `ROADMAP.md` (sections 9 and 17), `src/core/ai-prompt.js`, `src/ui/ai-create-dialog.js` and `src/ui/paste-text.js`.

| | App Builder | Site Builder |
|---|---|---|
| **Same** | AI button, two numbered tabs, copy a prompt, paste the whole reply, Read it, Copy errors for AI, the old one goes into Recent, any unreadable line stops it | The same, with "Make the site" |
| **Same** | The prompt's list of parts comes from the tool's own list | From `types.js`, `looks.js` and `pictures.js` |
| **Different: before making it** | Says how many screens, objects and events | Also draws each page small. Text can read correctly and still be the wrong design |
| **Different: the questions** | "What should the app do?" | Adds who it's for and what they should find or do, as a site is for its visitors |
| **Different: what the AI explains** | A logic overview | Who the page serves, why it's in that order, and **every fact it made up** (names, dates, prices, contacts) |
| **Different: nesting** | More `#` for each level | An indented list |
| **Left out for now** | Edit this app, extensions, embeds, agent testing, the downloadable checker | Not needed to make a first site |

## The text
`#` starts the site, what's on every page, or one page, as `# App` and `# Screen` do in event text. Under a page, an indented list matches the Outline tab.

```
# Site Night Sky Club
- style: Playful
- colours: Night

# Page Home
- title: Night Sky Club
- Hero
  - Heading 1: Look up with Night Sky Club
  - Paragraph: We learn the stars, watch the planets and share a lot of hot chocolate. No telescope needed.
  - Button to #when-and-where: When we meet
- Card row
  - Card
    - Image planet: A planet with a ring
    - Heading 2: Spot planets
    - Paragraph: Find out which planets are up tonight, and how to tell them from stars.
  - Card
    - Image desk: An open notebook, a pencil and a mug on a wooden desk
    - Heading 2: Keep a sky journal
    - Paragraph: Draw the Moon each week and watch its shape change.
  - Card
    - Image forest: Fir trees in the mist
    - Heading 2: Go somewhere dark
    - Paragraph: Once a term we head for the hills, away from the street lights.
- Row, id when-and-where
  - Column
    - Heading 2: When and where
    - List
      - Every second Wednesday, 6:30 to 8 pm
      - Meet at the oval gate
      - If it’s cloudy, we meet in the library
  - Column
    - Heading 2: What to bring
    - List
      - A warm jacket
      - A torch with red paper over the end
      - A friend, if you like
- Footer
  - Paragraph: New members are welcome at any meeting. Ask at the library desk if you have a question.
```

With several pages, part of the Small business template:

```
# Site Hill Road Honey
- style: Editorial
- colours: Solarized

# Every page
- Navbar, site name first
- Footer
  - Paragraph: Hill Road Honey is a made-up business, for practice.

# Page Home
- title: Hill Road Honey: honey from ten hives
- Row, middles
  - Image river: A river winding through green hills, with mountains behind
  - Column
    - Heading 2: Why it tastes different every year
    - Paragraph: Our bees feed along the river, on whatever is in flower.
- Heading 2: Open on Saturdays
- Paragraph: 9 am to noon, at the farm gate. Bring a bag.
- Button to visit.html#find-us: How to find us

# Page Visit
- title: Visit: Hill Road Honey
- Heading 2, id find-us: Find us
- List, numbers
  - Drive to the top of Hill Road.
  - Look for the blue gate, just past the fir trees.
```

### The rules
- **Settings come before the colon, words after.** The first colon followed by a space is the divider, so web addresses, `mailto:` and
  "Next: Trail map" all work without quotes.
- **Names are the ones on screen:** Paragraph, not "text"; Image, not "picture".
- **Under a List, each line is only words.**
- **Usual settings aren't written:** `Hero` is left, `Hero, centred` is the other. The same goes for `Row, middles` and `List, numbers`.
- **Images:** `Image river: description`, or `Image paper, decoration` when there's nothing to describe.
- **Links are written as the code will say them:** `shop.html#honeycomb`. A page's file comes from its name, and the first page is `index.html`.
- **`- not in the menu`** under a page leaves it out of the navbar.
- **Bold, italic and links in a sentence** stay in the Markdown the tool already uses.
- **Spacing:** two spaces for each step in. *Suggested:* accept any steady spacing, tabs, and `*` for `-`, as chats differ.

### What was hard to describe
| Problem | Answer |
|---|---|
| After a row, nothing says "back on the page". With `#` for each level, the next heading lands in the last column with no error. Four of the six templates have parts like this | An indented list |
| Words can hold colons, commas and addresses | Settings before the colon, words after |
| There are 14 built-in pictures, and an AI will invent others | The prompt lists the names. An unknown one is an error that lists them too |
| Links depend on file names and ids on other pages | The prompt explains how names become files. The tool's own link check runs on the result |
| The navbar and shared footer belong to the site, not a page | `# Every page` |
| A code block for custom HTML would close the block the reply is in | Later: separate named blocks after the text, as App Builder does for embeds |

**Cost of the indented list:** if spacing is lost in copying, so is the nesting. The prompt asks for a code block, which keeps it; impossible nesting
is an error; and the page pictures show the rest.

## Reading the reply
**Errors stop it.** Each gives the line, what's wrong and the likely fix:
- a part, setting, style, colour or picture it doesn't know, with "Did you mean…?" when the spelling is close
- a part where it can't go, in the words `whyNot` already uses ("A card only goes in a card row.")
- spacing that doesn't match any line above
- two pages with the same name, or an id used twice on a page
- no `# Page`

**Notes don't stop it:** a link that goes nowhere, an image with no description.

**Nothing may go missing quietly.** Opening a saved site leaves out what it doesn't know. That's right for old files and wrong here, so the reader
checks everything first, and a test compares what was read with what was made.

**Make the site** works like opening a template: the open site goes into Recent, and Undo brings it back.

## The button
- **Where:** in a **Create** menu with Templates, in the top bar (agreed with the top bar, 23 Dec; `site-builder-top-bar-plan.md`). It takes the place of the
  Templates button when AI shows; `menuButton` in `src/ui/menu.js` makes the menu, and `[data-slot=ai]` marks the place.
- **When:** only at Everything, never in a lesson or on a locked link. The levels code already does this.
- **Fit:** tried in Chrome on the levels branch with a site open. The bar stayed on one line at 1280, 1366 and 1920 wide, with standard and larger text.
  Not tried: Safari, GitHub's wider font, or with Save as… showing.

## Building it
1. **Write and read.** New `src/core/site-text.js` and `src/core/site-text-read.js`, no DOM. Test: all six templates go to text and back unchanged.
   Also test a set of bad replies and their messages.
2. **Prompt.** New `src/core/ai-prompt.js`, made from the tool's own lists, with a short example written by step 1.
3. **Window and button.** New `src/ui/ai-window.js`. The small page pictures share `ui/templates.js`'s code. One browser test: paste, error, fix, make, undo.
4. **Try real replies.** As App Builder did: about five ideas, sent to more than one AI chat, checked by the reader, and kept as test files. Improve the
   prompt from what fails.
5. Matthew tries it, then it's merged.

Step 4 is the one that could change the text itself, so do it before anything else depends on the format.

## Decided, and what was turned down
| Decided | Why | Turned down |
|---|---|---|
| For quick prototypes first (Matthew) | People learning should be making the choices themselves | Learners as the main audience |
| "Make a site" only | It's the useful core | Adding Ask for feedback now |
| An indented list (Matthew) | Reads like the page and the Outline tab, with no "back on the page" line. `##` also already means a level 2 heading in Markdown | `#` for each level, as event text does. It survives lost spacing, but goes wrong silently |
| The same button and window as App Builder (Matthew) | Know one tool, know the other | A separate page, or a place inside Templates |
| Shown only at Everything (Matthew) | Matches App Builder, and levels already keep the place | Always showing it |
| Edit this site comes second (Matthew) | Uploads and apps need carrying over | Both at once |

## Still open (*suggested* answers)
- **Read text without the AI?** Paste & build takes any text in this format, so it already works for typing a site by hand. No extra button.
- **Version the format?** Not until text is saved anywhere, such as in lessons. Until then a change breaks nothing.
- **Before Edit this site:** decide how to write a line break inside a paragraph, and what to do with old sites nested deeper than the tool now allows.
