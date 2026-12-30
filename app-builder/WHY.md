# Why App Builder works the way it does

The ideas behind the design, and which ones are settled. Written 30 December 2026, Sydney time.
For what's live, read `NOW.md`. For plans feature by feature, read `ROADMAP.md`. If this page and the code disagree, trust the code.

## Two uses, two aims
App Builder is one tool with two different jobs. A choice that's right for one can be wrong for the other, so ask which one a feature is for.

| | An adult making a prototype | A student learning |
|---|---|---|
| **What they're after** | A working app they can try, show people and build on | Understanding how apps work, by making one |
| **The fiddly parts** | Hide them. They're in the way | Show how they work, without making students do every one by hand. A few are the lesson itself, such as going through a table row by row |
| **AI** | Plans and builds it with you, one job at a time | Not in lessons for now |
| **Order** | Start with the plan, then fill in the detail | Start with something concrete, then the bigger idea |
| **Computed values** | Use them wherever something is always true | Best once someone has done it the long way and seen why it's a chore (a suggestion, not decided) |
| **It worked if** | The app does the job, and its owner can follow and change it | The student can explain it, and do it again without help |

Both need an app you can read. **The rest of this page is about the adult use,** unless it says otherwise. The student choices are in `HANDOFF.md` › Decisions to keep, such as building a filter with *For each* because that's the idea being taught. Levels help one tool do both jobs: computed values only appear at Level 4.

## The aim, for prototypes
**You say what your app should do, App Builder does the fiddly parts, and you can still read all of it.**

How the pieces got here:
1. **The event sheet made the plumbing easier to read,** but not much easier to write. You can follow every step, but every step still has to be there.
2. **Computed values make it easier to write.** That's the part of web frameworks such as Vue worth borrowing: say what's true once, and it stays true. You don't have to remember every place that needs updating.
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

## Beside Airtable (agreed 31 December 2026)
Both keep records in tables with kinds of column and computed columns. The difference is where you start.

- **Airtable starts from the data.** The table is the main thing, the screens are built around it, and it lives on their service.
- **App Builder starts from the app.** You design the screens, and the table sits behind them. You can read how it all works as text, and take the whole app with you.

So App Builder borrows good ideas for tables without trying to become Airtable. **The test for a new table feature: does it help someone make an app, or only manage data?** A summary row passes, for example, because people using the app would see it.

What that gives up is what Airtable does well: many people sharing live data, backups and permissions. App Builder hands those to a service made for them, such as Supabase, instead of building its own.

## What each part is for

| Part | What it's good for |
|---|---|
| **Plan** | What the app is for, and what people do on each screen |
| **Behaviour** | A ready-made ability you switch on, such as *Must be filled in* |
| **Computed value** | Something that's always true, such as a late fee |
| **Event** | Something that happens step by step, such as clocking on with a PIN |
| **Function** | A sum or a job used in several places |
| **Comment** | Why something is there, when that isn't obvious |

Events suit *when this happens, do that*. They're long-winded for *this is always true*, because you have to work out the answer again, save it and show it after every change. Miss one place and the screen shows an old number.

## Computed values (live since 2.75.0)
How they work is in `README.md` › Computed values. These are the reasons. A table column or a variable can be **computed**: you say how to work it out, and it keeps itself up to date.

- **One rule for the whole column.** A spreadsheet lets every cell be different, because it's made for flexibility. In an app, every row should follow the same rule. So the formula is shown once, under the column's name, with the answers in the rows.
- **One line or a few steps.** Spreadsheet formulas get hard to read when everything is squeezed into one line:

  ```text
  max(0, daysBetween(dueBack, if(returnedOn == "", countUpTo, returnedOn)))
  ```

  In steps, that's: choose the day to count to, count the days, and never go below 0.
- **The steps only work out an answer.** They can't change other data or open a screen. That's a job for events.
- **A gentle hint, not a ban,** when a formula has others packed inside it. Short nested ones are fine. The AI instructions ask for steps too.
- **The name is "computed values".** "Worked out" was turned down as just as much jargon. A spreadsheet is a handy comparison for keeping itself right, but not for how to write one.

The idea is well proven: spreadsheets do it, and so do web frameworks such as Vue and React. What's different here is that the formula sits in plain view beside its answers, and you only use it where it helps.

**On their own, they don't make an app shorter.** The tool hire app went from 81 lines of events to 70, and gained 18 lines of formulas and steps. What they save is having to remember to work everything out again after each change. The 70 lines left were:

| Lines | What they do | What would shorten them |
|---|---|---|
| 36 | Fill in, save and remove a hire, and move between screens | The form behaviours, live since 2.78.0 |
| 16 | Put new totals on the screen, and choose which rows each list shows | Words that update themselves, and lists that show certain rows (ideas below) |
| 7 | Work out the days late | Nothing: this is the rule itself |
| 11 | Mostly the "count up to" date | Nothing planned |

Two things to keep in mind about that count:
- **Some of the extra lines are there on purpose.** The days late sum was squeezed into one line, and is now a function of seven. Squeezed again it would take two, and the app would be about 83 lines, not 88.
- **A function used in several places does much of the same job.** The old app already had one, `UpdateHires()`, that worked everything out, and it only had to be run in two places. The new app still uses a function for days late, because the form needs it too. What a computed value adds is that nobody has to remember to run it. That matters more in an app where the same data changes in many places, and not much in a small tidy one like this.

An early estimate said this app could drop from 79 lines to 9. That was too hopeful. It needed every idea on this page, and it left out the lines you write in place of the events.

**The form behaviours saved more, but mostly in apps that are mostly forms.** They took the tool hire app's 70 lines down to 42, counting their own lines. Café costs went from 248 to 215, and bakery hours from 70 to 63 (`README.md` › A form for one row). So with both, the tool hire app is 60 lines, formulas included, where it started at 81.

## Ideas, not agreed
- **Words on screen that update themselves.**
- **A list that shows only certain rows,** as a setting on the list.
- **An order to try things in:** can a value be computed? If not, is there a behaviour? If not, write an event.

## Parked
- **A Rules page:** a middle level between the plan and the events, showing the whole app's logic in one place, linked to the parts that run. The need is real, but the page isn't clear yet. Is it for reading or for changing things? What would it show for a long event? Is it different enough from **Comments only**? Next step: open a real app that uses computed values and see what's still hard to follow.
- **Rules that write the events for you,** from blanks you fill in, with no AI. A rough trial replaced 34 of the tool hire app's 79 event lines, and the app still passed its checks. It's parked because values that keep themselves right leave fewer events to write.
