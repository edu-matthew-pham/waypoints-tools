# Shared rows for a prototype: direction (24 Dec 2026)

## Where it's up to
Direction agreed by Matthew. Nothing is approved to build. This replaces stage 3 (Supabase) in `online-data-plan.md`, which comes on to `main` with the online data work.

## The idea, in one line
**Think of a Google Sheet that anyone with the link can edit.** Everyone sees the same rows, and anyone can add, change or delete them. A Google Form and its sheet do the work. It's for made-up data,
to show how an app would work.

People already know what that kind of sheet is and isn't for, so use the comparison in the setup, the warning and the guide.

**Agreed**
- Open on purpose, with made-up data only, and clearly marked as a prototype.
- App Builder still runs no server, holds no data and adds no accounts of its own.
- Sign-in and private data are **not** built into App Builder. A guide covers handing the app over to other tools.
- The order is stage A, then stage B.

## How a form and a sheet can do it (Matthew's idea; details suggested, not built or tried here)
- **Add:** the app sends the row to the maker's Google Form itself, so nobody sees the form.
- **Read:** the app reads the form's answers sheet, shared with anyone with the link. The online data work already does this for a made-up prototype.
- **Change and delete:** the app can't edit the sheet, so it adds another line: "book 12, claimed by Sam" or "book 12, deleted". Each row has a hidden id, and
  the app shows the newest line for each one. In the app it looks like changing the row. The sheet keeps the whole history.

**What to find out first, with a small test**
- Sending to a form this way is widely used, but it isn't an official Google feature, so Google could stop it.
- **The app isn't told whether a row was saved.** It has to read the sheet again to check, and show "Sending…" until then.
- How many seconds a new row takes to show for someone else.
- What happens when two people change the same row at once. The newest line wins, so one of them loses their change.
- The sheet only grows. Online data reads the first 1,000 lines, and this needs the newest ones.
- The form must not ask people to sign in or collect emails. Some school accounts add that by themselves.
- Setup: matching the form's questions to the table's fields. A pre-filled link gives their ids, as Report a problem already does.

## Stages (details suggested, not settled)
| | How it works | Setup |
|---|---|---|
| **Now** | Add, change and delete rows, kept in that browser | None |
| **A. Two people, pretend** | The app open in two windows of one browser, both showing the same rows | None. No account |
| **B. Really shared, fully open** | A Google Form takes the changes, and its sheet shows them to everyone | The maker's Google account, a form and its sheet |

**Stage A** shows an idea such as a book swap: one person claims a book, and the other sees it go. It suits lessons too. Each window needs to be clearly
"Person 1" or "Person 2".

**Stage B** is for adults. From the start it needs:
- A line in the app that can't be hidden: "Prototype. Anyone can see, change or delete this. Don't use real names."
- **Put the made-up rows back,** for when someone deletes everything.
- To say plainly that it can't be made private later, and that the sheet keeps everything anyone sent, even "deleted" rows.

**Supabase isn't part of this.** It's only worth another look if the form and sheet turn out too slow or unreliable. Until then it belongs in the guide below.

**The risk that stays:** people may type real names anyway. The warning helps but doesn't stop it, so classes stay on stage A.

## The guide: when your app outgrows App Builder
After the trial. It covers the signs (real names, sign-in, private rows), what someone takes on by looking after other people's data, and how to give App Builder's
**spec** export to an AI coding tool or a developer. *To test first:* whether an Embed, with someone's own page inside it, could talk to a service such as Supabase.
