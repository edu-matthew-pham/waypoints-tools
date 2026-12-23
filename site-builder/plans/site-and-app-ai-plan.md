# One AI workflow for a site with an app inside it: report and plan (23 Dec 2026)

**Agreed by Matthew:** one prompt that makes both, starting in Site Builder; no messages between the site and the app for now.
**Suggested, not settled:** everything else here, including the order of work.

## Where it's up to (23 Dec 2026)
- **Part 1, App Builder's AI window:** the prompt, error messages and `[object Object]` fix are merged (2.8.9). So is trying the app before **Ready** (2.9.0), and finding an empty Else and buttons nobody can reach (2.9.1).
- **Part 2, Site Builder's reader and prompt:** merged by another chat (0.36.1).
- **Tried:** ChatGPT with the 2.8.9 prompt (one idea): every line read first time, but removing a sponsor failed, and its repair removed the wrong one. That led to 2.9.1. Claude Haiku with the 2.9.1 prompt (four ideas, one reply each): all four right first time.
- ChatGPT with the 2.9.1 prompt and a new idea (a book swap): the reply stopped before its last function, claimed the wrong book from a filtered list, and only found exact titles. The last two came from the prompt; 2.9.3 fixes them.
- **Not tried yet:** the 2.9.3 prompt with any AI chat, and chats other than ChatGPT and Claude Haiku.
- **Next:** part 4's tests, then part 3. Part 3 can use the same check: `tryApp(project)` in `app-builder/src/core/try-app.js` has no screen code.

## In short
1. **One prompt can make both.** Both replies came back as two separate halves. Matching names and the app's place on the page were right too.
2. **The app half isn't reliable yet.** Neither app worked as it came. Once the lines App Builder couldn't read were fixed, both said "Ready", and both had a fault that only showed when the app was used.
3. **So fix App Builder's own AI window first.** That helps people using it today. The combined window comes last.

---

# Report

## How it was tested
- **Today's way:** run in a browser. The replies were written by Claude from the two prompts.
- **The combined prompt:** Matthew pasted it into ChatGPT, in new incognito chats, with its quick model. A slower model may do better, so read these as closer to the worst case than the best.
- **Checking:** each half was read by its tool's own reader. The two were then put together by hand and used in Site Builder's Preview.
- **Small sample:** two ideas, one AI, one reply each, plus one round of repairs.

## Today's way, and where it's awkward (worst first)
1. **The site can't name the app.** `- App: Tool finder` is refused, so the app has to be added afterwards and moved into place.
2. **Changing the app is a dead end.** Choosing the changed file adds a second copy (`tool-finder-2`). There's no way to get an app back out of a site.
3. **You describe the idea twice,** so names and rules can disagree.
4. **Files in the middle:** save the app to the computer, then find it again.
5. **They don't match:** a green site with a lavender box behind the app.

## What ChatGPT got wrong
| | Tool library (one page) | Charity walk (two pages, after the prompt was improved) |
|---|---|---|
| **Site lines not read** | None, except the App line | 2: `Navbar: <words>` and `Image: hills: <words>` |
| **App lines not read** | 4, one cause: `ToolCards.shows = GardenTools` | 1: `For each row in Sponsors` as an action, not a heading |
| **Read, but didn't work** | After its repair, the borrow list showed `[object Object]` | "Sponsor added." and nothing was added |
| **Once fixed by hand** | Works | Works |

**The causes in the app half**
- **Typed text used as a number.** `round(AmountInput.text)` fails; it needs `float()` or `int()` first.
- **Words joined with `+`.** App Builder uses `"Sponsors: {count(Sponsors)}"`.
- **A whole row used as words.** When cards show a table, `clickedItem` is the row; it needs `clickedItem.name`.
- **Changing what an object shows.** The prompt says never to, but not what to do instead.
- **A loop written as an action.** It has to be a heading.
- **Filter's column name without quotes.** Claude's reply did this; the prompt doesn't say it needs them.

**Smaller things**
- A button went to a page called Sponsorship Calculator, but the calculator was on Home. Every link was valid, so nothing was flagged.
- Two footers on each page, one shared and one its own.
- "Remove a tool", with no way to remove one.
- Buttons off the bottom of the app, though the second prompt asked for everything to fit.
- Text boxes with no label, and 4.800000000000001 in a table.

## What worked
- Two code blocks in one paste: each tool's reader finds its own half already.
- Asking for only the broken half: ChatGPT sent back just the app, with every listed line fixed (tried once).
- Saying the right way in the error message, not only what's wrong.
- App Builder's checker, told to type and press **Add sponsor**, reported the hidden errors in plain words. It didn't catch `[object Object]`.

---

# Plan

Each part is useful without the next. Parts 1 and 2 don't need each other.

## Part 1: App Builder's AI window
**Done when:** an app that says "Ready" has been used, not only read.

1. **The prompt** (`app-builder/src/core/ai-prompt.js`): cover the six causes above. Show them in the prompt's short example where possible (a typed number, `{ }` in words, a loop, `clickedItem.name`, a filter), because App Builder's prompt tests found examples help more than extra rules (`app-builder/ROADMAP.md` §17).
2. **Error messages:** `X.shows = …` says to use Filter or change the list. A loop written as an action says to make it a heading.
3. **Try it before "Ready":** fill in the boxes, press each button and choose an item, a step at a time, using the engine the checker already uses. List any errors with their lines, in **Copy errors for AI**.
   - *To work out:* which values to type, how to avoid false alarms, and how to say a pass doesn't prove the app is right.
4. **`[object Object]`:** showing a whole row as words gives a clear message. Students can hit this without AI.

## Part 2: Site Builder's reader and prompt (small)
1. Read `Image: hills: words` as it was meant.
2. **Navbar with words:** correct the message. It says to put a paragraph inside, which a navbar can't hold.
3. Point out a page with its own footer as well as the shared one. A note, not a mistake.
4. **Prompt:** Navbar has no words after it, and a page's name says what's on it.

## Part 3: the combined window
**Where:** Site Builder › **Create with text / AI**, with a tick box, **Include an app**, and "What should the app do?". The site holds the app, and the window already shows pages before they're made.

**The reply**
- Bullets, then a `text` block that starts `# Site`, then a `markdown` block that starts `# App`.
- The site says where the app goes: `- App tool-finder: Find a tool to borrow`. The name matches `# App Tool finder`; the words are its title for screen readers.
- One app to a site at first.

**Errors**
- Two lists, **The site** and **The app**, each with its own line numbers.
- **Copy errors for AI** asks for only the broken half. A reply with one half keeps the other.
- If the names don't match, or one half is missing, it says so.

**Before Make the site:** try the app in the window, not only look at a picture. Part 1's check runs here too.

**Changing the app later (needed in the first version):** the App part's settings get **Edit in App Builder** and **Replace this app**. Without them, an app made this way is stuck in the site. App Builder can already open a copy from a link (`#open=`), except for apps with uploads.

**Not in the first version:** messages between the two, more than one app, editing a site and app with AI, and matching colours beyond light or dark.

## Part 4: test again
App Builder already has prompt tests: six app ideas, and a runner that marks the replies (`app-builder/tests/evals/`). They read each app and run it for one second, but press nothing, so they'd miss both hidden faults here. ChatGPT wasn't one of the chats tried. Add these two ideas, and have the runner use each app with the check from part 1.

Then, after part 1 and again after part 3: at least three ideas by hand, on a quick and a slower ChatGPT model and one other AI. For each, count lines not read, apps that work without repair, and repairs needed. Keep the replies as test files, with nothing personal in them.

**If the app half still needs repairs most of the time,** fall back to two steps in the same window: site first, then the app, with the site's text in the second prompt.

## What else it touches
- **App Builder:** the tutorials site runs its own copy, so part 1 reaches lessons only when that's updated.
- **`site-builder/src/ui/props.js`** (Edit and Replace, part 3): check Lesson 1's branch first, and Tips, which also changes Settings.
- **`src/app.js` and the top bar:** no change expected. Sharing by link will use both.
- **Size:** reading app text adds roughly 95 KB to Site Builder's page (about 420 KB now). *Suggested:* load it only when the window opens.

## Not tried
Other AI chats, slower models, an app on a phone-sized page, a tablet, Safari, and anyone other than Matthew using it.
