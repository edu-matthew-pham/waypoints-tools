# Notes for coding agents (any assistant)

Small classroom web tools, live at https://tools.learningwaypoints.com/ straight from `main`. Owner: Matthew, a teacher
and an experienced developer. Each tool has its own folder and README; the root `README.md` lists them.

## Picking this up now (31 December 2026, Sydney time)
Matthew is moving work between AI assistants, so everything needed is in these repos. Check GitHub's open pull requests first: this list can be hours old.

**Live:** App Builder 2.95.0 and Site Builder 0.77.0. The lessons run their own copy, App Builder 2.70.0. Newest are two templates, My Case Timeline and Changes Log, in a Records & Work group (2.95.0), entries and pictures that no longer go missing (2.93.1), words that fit in a Container, Text styles and naming buttons that do nothing (2.93.0), What just happened, with Events and Run sharing one running app (2.92.0), PDFs with pins and boxes linked to table rows (2.91.0), Rules & How it works in the event sheet (2.90.0), Filters for Cards and Tables (`lists:`, `where`, filter controls, 2.89.0), Text view and Objects beside Design, and Site Builder's Visual controls for CSS. Matthew hasn't tried them yet, and nobody has on a real phone.

**Half done, on branches**

| What | Where | What's left |
|---|---|---|
| **An organiser for apps with Supabase** | `claude/project-thread-3v9imr` | Pull request 128. Step 1 is built. **Don't merge.** It needs a try with a real project. Step 2, locking, has an agreed mock-up and waits for that. `app-builder/plans/roles-plan.md` |
| **Needed only when,** a box that must be filled in only when something else is so | `claude/project-thread-ctchrs` | Pull request 138. Built as App Builder 2.100.0 (2.97.0 to 2.99.0 are taken by pull requests 128, 132 and 131). **Don't merge** until Codeswitch says yes, which also settles two names: `when` and `changed`. `app-builder/README.md` › Needed only when |

**Next:** Has blanks (2.96.0), Words that fit (2.93.0), What just happened (2.92.0), PDFs Step 1 (2.91.0; Steps 2 to 4 of `app-builder/plans/pdf-plan.md` aren't approved), Filters (2.89.0) and Rules & How it works (2.90.0) are merged and live; Visual CSS PR 1 (0.76.0) and PR 2 (0.77.0) are merged and live. Ask Matthew what's next.

**Always ask Matthew first**
- Publishing the tutorials site. Each yes he gave was for one publish.
- Running anything on his Supabase project.
- Running AI models to test the instructions. It costs a lot, and each yes was for one test.
- A new name for a setting, type or part.
- Merging, once the school holidays end. Until then, finished and tested work can merge if no existing functionality is lost (28 December).

**Then read, by tool**

| Tool | Read |
|---|---|
| App Builder | `app-builder/NOW.md` for what's live, untested and next, and `app-builder/device-tests/README.md` for the checks a person does on real devices. `app-builder/HANDOFF.md`, then its `README.md` (how it works, every version) and `ROADMAP.md` (plans and why) |
| Site Builder | `site-builder/HANDOFF.md` first, then its `README.md` (how it works), `ROADMAP.md` (every version) and `plans/` (levels, guided tutorials, layout, the third test report). `WEBKIT-REPORT.md` has problems found in Safari's engine |
| Shared engine | `event-core/README.md`. Both builders depend on it: run both tools' tests after any change |
| The words of an event, in either builder | `event-core/LANGUAGE.md`, the standard both follow. **New wording goes there first,** then in the tool |
| Jam Pad | `jam-pad/HANDOFF.md` |

The lessons are in another repo, `edu-matthew-pham/waypoints-tutorials`. Read its `AGENTS.md` before changing anything there.

**Notes that aren't in the repo.** Where a doc says "Project doc" or gives a path starting `claude/`, it means a document
in Matthew's Claude Project. You can't open those. Ask him for one if you need it.

**Keeping track of several chats for Matthew?** Read `ORCHESTRATING.md`.

## How Matthew likes to work
These are defaults with reasons, not blanket rules.
- **Talk first, build second.** Agree a short plan, one decision at a time. For anything students will see, show a mock-up.
- **A question is often thinking aloud,** not a request for a change. Check what he means before acting.
- **Look for a "both" option** (a switch, a filter, an optional layer) before an either/or. Give the reason and the cost of each option, and of waiting.
- **"Not now" usually means later,** not never.
- **His ideas add up.** When a design goes through several rounds, keep every earlier idea in the next version, and say so if one has to go.
- **If a job grows or changes, stop and talk** rather than carrying on under an earlier yes.
- **Plain, short language** in replies and docs. Text students read should sound like a teacher.
- **Use the usual word for a setting, a type or a part, and one word for one thing everywhere.** Ask Matthew before making up a term or
  swapping a standard one for a plainer one. "Plain language" is for explanations, not for names people already know. (31 Dec 2026: a box
  said Words where a table's column said Text. Nobody had asked him.)
- **Check a claim in the code before making it,** and say plainly what hasn't been tested.
- An assistant's advice on licences, money or priorities is advice, not a decision. Label it that way in docs.

## Say how it's going
Matthew runs several chats at once and can't see progress while one is busy. Bundling work so the slow tests run once is fine;
going quiet isn't.
- **At the start:** what you're doing, roughly how long, and which part is slow.
- **Partway through a longer job:** one line at each milestone, such as "the lesson is written" or "testing now".
- **If it runs over, or grows:** say so and why, before he has to ask.
- **At the end:** what changed, what wasn't tested, and the one thing you need from him, last.
- **One complete message to paste,** if something has to go to another chat. Don't follow it with a correction.

## Working in this repo
- **`main` is live.** Work on a branch, run the tests, wait for the full GitHub test run on the branch's final commit to pass, show Matthew the result and get his go-ahead, then merge. He prefers finished work to go live as it's done, not saved up in a batch.
  Changes to Site Builder's notes and plans alone don't start its tests, so there's no result to wait for. Its browser tests show as four results, and all four have to pass.
- **Other assistants may be working at the same time.** Pull before you start and before every push. Never force-push `main`.
- **For Site Builder, read `site-builder/NOW.md`** before you start a job, show a mock-up or merge. It says what's untested, waiting and next, and any job
  others need to know about. Pull first, as it changes.
- **This repo is public.** Keep private matters out: ownership talks, money, school business and anything about students.
- **Built files** (such as each builder's `index.html`) are never edited or merged by hand. Rebuild them and commit them with the `src/` change.

## Keep the repo up to date
Any AI should be able to take over at any point.
- Push your branch after each working piece.
- **Update *Picking this up now*, at the top of this file, whenever work starts, merges, stops or gets a yes from Matthew.** Do it in the same pull request as the work.
- **Put plans, decisions and mock-ups in the repo,** not only in a chat or an assistant's own memory. Label a mock-up that isn't approved.
- **When you start, and whenever you stop to ask Matthew something,** push your branch with "Where it's up to" saying so: "started", or
  "waiting for Matthew: [the question]". Do this even if there's no code yet. The orchestrator can't read every chat, so this is how it knows.
  Put it in your own plan or report, not `NOW.md`.
- Keep "Where it's up to" at the top of the plan you're working from.
- Record each decision with its reason and what was turned down.
