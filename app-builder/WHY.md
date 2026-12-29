# Why App Builder works the way it does

The ideas behind the design, and which ones are settled. Written 30 December 2026, Sydney time.
For what's live, read `NOW.md`. For plans feature by feature, read `ROADMAP.md`. If this page and the code disagree, trust the code.

## The aim
**You say what your app should do, App Builder does the fiddly parts, and you can still read all of it.**

How the pieces got here:
1. **The event sheet made the plumbing easier to read,** but not much easier to write. You can follow every step, but every step still has to be there.
2. **Computed values mean there's less of it to write.** That's the part of web frameworks such as Vue worth borrowing: say what's true once, and it stays true.
3. **An AI doesn't need that help. People do.** An AI can write out all the plumbing without minding. Computed values are there so a person and an AI can think about the same short, clear thing.

What follows from that:
- **People and AI build together.** The aim isn't an AI that gets a whole app right in one go. It's a person who can follow each step, disagree, and change it. That's why *Plan it first* goes plan, screens, then one job at a time.
- **Hide the plumbing, not the thinking.** Plumbing is work the app needs but nobody planning it cares about, such as updating a total on screen each time a number changes. "Late tools cost $15 a day" is a real decision, so it should be easy to find and change.
- **You should be able to take in the whole app.** One readable line proves little. What counts is whether someone can follow the overall structure and logic.
- **What you read should be what runs.** A comment can go out of date without anyone noticing. `lateFee = daysLate * 15` can't, because it's both the explanation and the instruction.
- **Short isn't the goal.** Three clear steps beat one clever line.

## Beside plain web code
It isn't one or the other. An AI can write a good web page, and in our small tests it got more right first time than it did in App Builder (`tests/evals/plans/RESULTS.md`, `tests/evals/changes/RESULTS.md`).

An AI could probably write good assembly language too, but few people could read it. App Builder's text is meant to be a level that people can read, discuss with an AI and change by hand. **We haven't tested that with people yet.** The tests so far only had AIs making the changes.

App Builder's format keeps the outline of every app the same. It doesn't make the names, or the way the work is split up, any more alike than in web pages.

## What each part is for

| Part | What it's good for |
|---|---|
| **Plan** | What the app is for, and what people do on each screen |
| **Behaviour** | A ready-made ability you switch on, such as *Must be filled in* |
| **Computed value** (being built) | Something that's always true, such as a late fee |
| **Event** | Something that happens step by step, such as clocking on with a PIN |
| **Function** | A sum or a job used in several places |
| **Comment** | Why something is there, when that isn't obvious |

Events suit *when this happens, do that*. They're long-winded for *this is always true*, because you have to work out the answer again, save it and show it after every change. Miss one place and the screen shows an old number.

## Agreed and being built: computed values
A table column or a variable can be **computed**: you say how to work it out, and it keeps itself up to date.

- **One rule for the whole column.** A spreadsheet lets every cell be different, because it's made for flexibility. In an app, every row should follow the same rule. So the formula is shown once, under the column's name, with the answers in the rows.
- **One line or a few steps.** Spreadsheet formulas get hard to read when everything is squeezed into one line:

  ```text
  max(0, daysBetween(dueBack, if(returnedOn == "", countUpTo, returnedOn)))
  ```

  In steps, that's: choose the day to count to, count the days, and never go below 0.
- **The steps only work out an answer.** They can't change other data or open a screen. That's a job for events.
- **A gentle hint, not a ban,** when a formula has others packed inside it. Short nested ones are fine. The AI instructions will ask for steps too.
- **The name is "computed values".** "Worked out" was turned down as just as much jargon. A spreadsheet is a handy comparison for keeping itself right, but not for how to write one.

The idea is well proven: spreadsheets do it, and so do web frameworks such as Vue and React. What's different here is that the formula sits in plain view beside its answers, and you only use it where it helps.

**How much could it save?** These are estimates, made by reading each event line in three AI-made apps. They cover computed values **together with** the ideas in the next section, so computed values alone will save less.

| App | Event lines now | Could go |
|---|---|---|
| Tool hire | 79 | 70 |
| Café costs | 248 | 172 |
| Bakery hours | 70 | 34 |

The bakery saves least because clocking on and off really is a set of steps. Those events are the app's logic, not plumbing.

## Ideas, not agreed
- **Words on screen that update themselves.**
- **A list that shows only certain rows,** as a setting on the list.
- **Behaviours for standard jobs:** a form that fills in, saves and removes a record, and a button or list that opens a screen.
- **An order to try things in:** can a value be computed? If not, is there a behaviour? If not, write an event.

## Parked
- **A Rules page:** a middle level between the plan and the events, showing the whole app's logic in one place, linked to the parts that run. The need is real, but the page isn't clear yet. Is it for reading or for changing things? What would it show for a long event? Is it different enough from **Comments only**? Next step: once computed values are in, open a real app and see what's still hard to follow.
- **Rules that write the events for you,** from blanks you fill in, with no AI. A rough trial replaced 34 of the tool hire app's 79 event lines, and the app still passed its checks. It's parked because values that keep themselves right leave fewer events to write.

## One thing to watch
In lessons, students work through a table with *For each* on purpose, because that's the idea being taught (`HANDOFF.md` › Decisions to keep). Computed values hide that loop. That suits someone making a prototype, but a lesson should choose which one it's teaching.
