# Plan an app with your AI before it's built

**Where it's up to (29 Dec 2026):** he chose "Yes, build it in that order". Steps 1 and 2 of the build order are App Builder 2.65.0; how it works is in the README, *Plan it first*. He also said yes to how-to steps in the plan: App Builder 2.65.0. The logic can come one job at a time: 2.65.0. A plan starts with what the app works out or does for the person: 2.65.0, after he asked whether these apps have enough substance. It's for adults making prototypes for now; a student version may come later. Next is Site Builder. **Tried with two real AI chats** (29 Dec, a café working out what to charge, plans in `tests/plans`): 2.67.0 fixes what they showed. **Not done:** a finished app built by a real AI from a plan.

**His idea:** the AI "jumps straight to a product". Like normal design, it should show mock-ups first, so people can see what's being made and change it before the app is written.

- Mock-up: https://claude.ai/artifact/68XNiAAp2uTgNcGNvHgpS4 (private to Matthew), or `design-first-mockup/index.html` (made by `node build.mjs` from `page.html`)
- **His next thought, 29 Dec:** "step 1, mermaid and app skeleton, then step 2, logic". The steps below follow that, with plain lines in place of Mermaid.

## How it goes
1. **Your idea.** Create with text / AI, as now, with two buttons: **Plan it first** and **Just build it** (today's prompt).
2. **Plan with your AI.** A short prompt, a few hundred words against about 11,000 in today's. The AI asks up to three questions, then gives a plan: what people do on each screen, how they move between them, then what has to be saved.
3. **See it.** Paste the reply into App Builder. It draws rough screens that can be clicked, and what's saved, and points out gaps, such as "There's no way to add to rehearsals yet".
4. **Get real screens.** App Builder makes a starter app from the plan, with no AI: the screens, example rows, and the buttons between screens. It can be changed in Design, or finished by hand.
5. **Add the logic.** The prompt carries the starter app and the plan. The AI sends the app back with its events filled in, and App Builder lists anything in the plan that isn't there.

## Screens first, then logic: is it better than the AI writing the whole app?
**Probably, but no AI has been tried, so this is a judgement.**
- **For it:** people see and change a real app before any logic exists. The names are settled, so the check afterwards can rely on them. Someone learning can stop at the screens and write the events. **Edit this app** already sends an app's text with the changes wanted, so most of the last step exists.
- **Against it:** screens made by a rule are plain, one thing under another.
- **The AI must be free to add things, not only events.** In the example, a song also has to remember which rehearsal it belongs to, and Remove belongs on each song's card. Neither is in the plan. So it sends back the whole app, not a list of events to slot in.

**What it takes**
- **App Builder:** a reader for the plan's lines, something that writes the starter app as event text, and the existing reader to open it. `starter.mjs` is a rough version, about 40 lines.
- **Site Builder:** the same, writing pages with buttons between them. Its reader already opens a two-page site with nothing in it but headings, words and link buttons.
- **Example rows matter.** With empty lists there was nothing to tap, so two of the four screens couldn't be reached. The plan now has two made-up rows for each saved thing.

## Choices, with reasons
- **The plan is a few plain lines, not Mermaid.** One line per thing on a screen: `- Button Save song: saves to songs, goes to Set list`. Mermaid holds boxes and arrows, but not what's on each screen, so it can't make a mock-up. It would also need its drawing library, where these lines need a small reader. App Builder writes Mermaid in the Spec today but can't draw it.
- **App Builder draws the mock-up, so any AI chat will do.** The prompt also asks the AI to draw it in the chat if it can.
- **The screens look rough on purpose,** so people talk about what's there and not the colours.
- **Turned down: the AI writes a web page as the mock-up.** Not every chat shows one, and App Builder couldn't check the finished app against it.
- **Lessons stay as they are.** Students still go from concrete to abstract (HANDOFF.md). This is for people making an app with AI.

## Which AI chats can show a picture (looked up 29 Dec 2026, none tried)
| Chat | Shows a page or a flow chart? |
|---|---|
| Claude | Yes, on the free plan too, once file creation is on in Settings (its help page) |
| Gemini | Canvas is free to everyone. Its page talks of working apps, but doesn't say how a preview looks |
| ChatGPT | Canvas has gone from the current models. A guide by another company says code blocks have a Preview, for web pages and Mermaid. OpenAI's own page couldn't be opened, and free use isn't confirmed |
| Microsoft Copilot | In Pages, with a work or school account or a paid personal plan |

## What was tested
- **Checking an app against a plan works** for screens, ways between them, what's saved, and buttons that add or remove. `first-reply.md` is an example app with two things left out. App Builder's own check today finds nothing wrong with it. The comparison finds both (`facts.mjs`).
- **It can't tell if a sum is right.** The example's total counts songs from every rehearsal, and the comparison misses it.
- **It needs the names to match,** so the build prompt must say to keep the plan's names.
- **A plan can become starter screens with no AI.** `starter.mjs` made one, and it was pasted into the real App Builder. It said Ready, pressed all 6 buttons, and the Map drew all six ways between screens. The three buttons that save or remove still need events.

**Not tested:** the planning prompt with any AI, and so whether an AI keeps to the plan's format, or whether planning first gives better apps.

## Order to build
1. **Plan it first**, **See it** and **Get real screens.**
2. **Add the logic,** with the plan in the prompt and the check afterwards.
3. Site Builder: the same lines with pages in place of screens.

**Before 1 is finished:** try the prompt in two or three real AI chats, one of them free.
