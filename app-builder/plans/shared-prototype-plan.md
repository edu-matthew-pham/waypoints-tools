# Shared rows for a prototype: direction (24 Dec 2026)

## Where it's up to
Direction agreed by Matthew. Nothing is approved to build. This replaces stage 3 (Supabase) in `online-data-plan.md`, which comes on to `main` with the online data work.

## The idea, in one line
**Think of a Google Sheet that anyone with the link can edit.** Everyone sees the same rows, and anyone can add, change or delete them. It's for made-up data,
to show how an app would work.

People already know what that kind of sheet is and isn't for, so use the comparison in the setup, the warning and the guide.

**Agreed**
- Open on purpose, with made-up data only, and clearly marked as a prototype.
- App Builder still runs no server, holds no data and adds no accounts of its own.
- Sign-in and private data are **not** built into App Builder. A guide covers handing the app over to other tools.
- The order is stage A, then stage B.

## Why not a real Google Sheet?
An app can read a shared sheet with no key. It can't write to one that way, even when anyone with the link can edit it: that needs a Google sign-in or a script, and
scripts were turned down. *To check again before building stage B,* in case Google has changed this.

## Stages (details suggested, not settled)
| | How it works | Setup |
|---|---|---|
| **Now** | Add, change and delete rows, kept in that browser | None |
| **A. Two people, pretend** | The app open in two windows of one browser, both showing the same rows | None. No server or account |
| **B. Really shared, fully open** | Everyone with the link sees and changes the same rows | The maker's own Supabase project |

**Stage A** shows an idea such as a book swap: one person claims a book, and the other sees it go. It suits lessons too. Each window needs to be clearly
"Person 1" or "Person 2".

**Stage B** is for adults. From the start it needs:
- A line in the app that can't be hidden: "Prototype. Anyone can see, change or delete this. Don't use real names."
- **Put the made-up rows back,** for when someone deletes everything.
- One table with one set of open rules, which App Builder writes for the maker to paste. There are no choices about who can do what.
- The publishable key only. Refuse a secret key, and never save what was pasted.
- What happens when two people change the same row, and when the project is asleep or can't be reached.
- To say plainly that it can't be made private later.

**The risk that stays:** people may type real names anyway. The warning helps but doesn't stop it, so classes stay on stage A.

## The guide: when your app outgrows App Builder
After the trial. It covers the signs (real names, sign-in, private rows), what someone takes on by looking after other people's data, and how to give App Builder's
**spec** export to an AI coding tool or a developer. *To test first:* whether an Embed, with someone's own page inside it, could talk to a service such as Supabase.
