# Plan an app with your AI before it's built

**Where it's up to (29 Dec 2026):** waiting for Matthew: has he tried the mock-up, and should it be built as shown? Nothing in App Builder or its prompt has changed.

**His idea:** the AI "jumps straight to a product". Like normal design, it should show mock-ups first, so people can see what's being made and change it before the app is written.

- Mock-up: https://claude.ai/artifact/68XNiAAp2uTgNcGNvHgpS4 (private to Matthew), or `design-first-mockup/index.html` (made by `node build.mjs` from `page.html`)
- Everything below is a suggestion until he agrees.

## How it goes
1. **Your idea.** Create with text / AI, as now, with two buttons: **Plan it first** and **Just build it** (today's prompt).
2. **Plan with your AI.** A short prompt, a few hundred words against about 11,000 in today's. The AI asks up to three questions, then gives a plan: what people do on each screen, how they move between them, then what has to be saved.
3. **See it.** Paste the reply into App Builder. It draws rough screens that can be clicked, and what's saved, and points out gaps, such as "There's no way to add to rehearsals yet".
4. **Build and check.** **Looks right, build it** copies today's prompt with the plan inside. When the app comes back, App Builder lists anything in the plan that isn't in the app.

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
- **A plan can become starter screens with no AI.** `starter.mjs` made an app from the plan that App Builder read with no errors, with all six ways between screens working. The three buttons that save or remove still need events. It was read by App Builder's code, not opened in the tool.

**Not tested:** the planning prompt with any AI, and so whether an AI keeps to the plan's format, or whether planning first gives better apps.

## Order to build
1. **Plan it first** and **See it.**
2. The plan inside the build prompt, and the check afterwards.
3. **Start from these screens,** for people who'd rather write the events themselves.
4. Site Builder: the same lines with pages in place of screens. Not tested.

**Before 1 is finished:** try the prompt in two or three real AI chats, one of them free.
