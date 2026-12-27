# Shared rows for a prototype: direction (24 Dec 2026)

## Where it's up to
**On hold (Matthew, 28 Dec 2026).** The test worked, but shared rows sit between two better-fitting things: a Google Sheet that everyone reads, and Supabase, which is
being planned separately. The test page and this plan stay, and nothing gets built into App Builder. The checks left below aren't needed while it's on hold.

**The small test is done, and Matthew asked for it to be merged (28 Dec 2026).** It's a bare page in `experiments/shared-rows/`, with nothing added to App Builder.
**It works with a real Google Form (28 Dec 2026).** All 50 lines sent to count losses arrived,
and another browser showed a change in 4 to 7 seconds. Still to try with the real sheet: changing it by hand. Then a school network, Safari and an iPad.
See **The test**, near the end.

Direction agreed by Matthew. Nothing is approved to build into App Builder. This is for made-up data only. Supabase, for real data,
is being planned separately. Matthew is leaning towards it, but it isn't approved to build.

## The idea, in one line
**Think of a Google Sheet that anyone with the link can edit.** Everyone sees the same rows, and anyone can add, change or delete them. A Google Form and its sheet do the work. It's for made-up data,
to show how an app would work.

People already know what that kind of sheet is and isn't for, so use the comparison in the setup, the warning and the guide.

**Agreed**
- Open on purpose, with made-up data only, and clearly marked as a prototype.
- App Builder still runs no server, holds no data and adds no accounts of its own.
- Sign-in and private data aren't part of this. They belong to Supabase, which is being planned separately and isn't approved to build.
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

**Supabase is a separate piece of work,** for real data that a form and sheet can't keep private. It's being planned, and isn't approved to build.

**The risk that stays:** people may type real names anyway. The warning helps but doesn't stop it, so classes stay on stage A.

## The guide: when your app outgrows App Builder
After the trial. It covers the signs (real names, sign-in, private rows), what someone takes on by looking after other people's data, and how to give App Builder's
**spec** export to an AI coding tool or a developer. *To test first:* whether an Embed, with someone's own page inside it, could talk to a service such as Supabase.

## The test (24 Dec 2026)
`experiments/shared-rows/`: `index.html` and `page.js` are the page, and `rows.js` decides which line wins. The form's and sheet's addresses are pasted into
the page and kept in its address after the `#`, never in these files. Made-up books only.

**How it works:** the form has four Short answer questions: `Title`, `Author`, `Claimed by` and `App note`. The app fills in **App note**: the book's id, this
line's id, the line it was changing, and add, change or delete. The newest **Timestamp** wins, wherever the line sits in the sheet.

### What to find out first: answers so far
*Stand-in* means our own copy of how Google is known to behave. *Real* means Matthew's form, on 28 Dec 2026, in Chromium.

| Question | Answer | How sure |
|---|---|---|
| Could Google stop it? | Yes. People widely send to a form this way, but Google doesn't document it. If it stops, nothing new saves, and the rows already there can still be read | Can't be tested |
| How does the app know a row was saved? | It can't read the form's reply. Each line has its own id, so the app reads the sheet again until it finds that id, usually within 1 to 2 seconds. After a minute without it, it says "probably wasn't saved" and offers **Try again**. Trying again can't make a second book | Real, except Try again: stand-in |
| How long until someone else sees it? | A line is in the sheet about 0.7 seconds after sending (1.1 at most, over 20). Thirty sent at once took 1.6 seconds at most. With a check every 5 seconds, the other browser showed changes after 4 to 7 seconds | Real, two browsers on one computer |
| Two people change one book at once? | Google's later line wins, on every device. In the same second, a fixed rule picks one, so devices still agree. The other person is told theirs was replaced. The whole line wins, so if one changed the title and the other claimed it, only one of those survives | Real, once, in the same second. Both agreed, and one was told |
| The sheet only grows | The test reads the newest 5,000 lines, about 1 MB each time. **A book nobody has touched for 5,000 lines would disappear,** so a real version must warn well before then, or start a new sheet | Size worked out, not measured with Google |
| Sign-in and collected emails | A form that wants a sign-in refuses every line. Google answers 401, but the page can't read that, so it only says "probably wasn't saved" after a minute. Matthew's form did this until its sign-in setting was turned off. App Builder should send one test line during setup, and name the settings to check | Real. A school account is still to test |
| Matching questions to fields | Works from one pre-filled link, where each answer is its question's own name. A missing or misspelt one is named | Real |

**Also found**
- **Titles such as `1984`, `0412`, `3/4` and `=1+1`** came back exactly as sent. The form stores them as words, not numbers, dates or sums. A number typed into the sheet by hand may still come back blank.
- **Put the made-up books back** sends one line for each book, not one for the lot, so it takes a few seconds and could half finish.

### Setting up the form
1. In Google Forms, make a blank form. Add four **Short answer** questions, named exactly `Title`, `Author`, `Claimed by` and `App note`. Leave **Required** off.
2. In **Settings**, turn off collecting email addresses and **Limit to 1 response**.
3. **Publish** it, and under **Manage** let **anyone with the link** respond.
4. In **Responses**, choose **Link to Sheets** and make a new spreadsheet. In that sheet, **Share** it with **Anyone with the link**, as **Viewer**.
5. Back in the form, open the three dots, then **Pre-fill form**. Type each question's own name as its answer: `Title` in Title, and so on. Choose **Get link**, then **Copy link**.
6. Open the test page: `https://tools.learningwaypoints.com/app-builder/experiments/shared-rows/`. Nothing links to it. Paste the pre-filled link and the sheet's link, then **Connect**. (Google refuses a page opened from a folder.)

### What to try with two devices
Open the test page's whole address on both. Call one **Sam** and the other **Alex**.
1. **Put the made-up books back.** Do all four show on both? Read the times under **What happened**.
2. Sam claims a book. How long until Alex sees it?
3. Turn off **Check every 5 seconds** on both. Both claim the same book, then both press **Refresh**. They should agree, and one should be told.
4. Turn off Wi-Fi and claim a book. It should say it couldn't send, and **Try again** should work once you're back.
5. Add a book called `1984`. Does its title come back?
6. In the form, stop accepting responses, then add a book. After a minute it should say it probably wasn't saved.

### Changing the sheet by hand
*Checked with the stand-in. What Google does with its next answer after a sort or a delete still needs the real sheet.*

| You do this | What happens in the app |
|---|---|
| **Sort** the lines | Nothing. The time decides, not the order. Sort whole lines, never one column on its own |
| **Edit** a book's newest line | The edit shows |
| **Edit** one of its older lines | Nothing, because the newest line wins |
| **Delete** its newest line | That change is undone, and the line before it shows |
| **Delete** a line that says `delete` | The book comes back |
| **Delete** every line of a book | The book is gone for good |
| **Type in** a new line | It's left out, and the page says so. Add books in the app |
| Change **App note** or **Timestamp** | Don't. A changed note hides the line, and a cleared time makes it the oldest |
| Rename a **heading** | The app stops reading and names the missing heading |

**For the maker, in short**
- Change things in the app when you can. It's the same as anyone else changing them.
- To fix a word in the sheet, first find the book's **newest** line. Sorting by Timestamp, Z to A, puts newest lines at the top.
- To remove something for good, delete **every** line that has it. Right-click and choose **Delete row**: [clearing the cells instead leaves blank lines](https://it.stonybrook.edu/help/kb/google-form-responses-spreadsheet-has-blank-rows-or-no-data).
  The form keeps its own copy of every answer, so delete it in the form's **Responses** too.
- Leave **App note**, **Timestamp** and the headings alone.

### Is it good enough to build in?
**Yes, for made-up prototypes** (*suggested;* Matthew decides). It met all three marks set before the test: changes showed within 10 seconds, none of 50 lines went missing,
and `1984` worked. It needs these from the start:
- A test line during setup, because a form that asks for a sign-in fails without a reason.
- **Try again,** and the message for the person whose change lost.
- A warning well before the sheet reaches 5,000 lines.

It still depends on something Google doesn't document, so it could stop one day.

**What using it would be like:** you press **Claim**, and the book says "Sending your change…" until the sheet has it. The other person sees it at their next
check. It suits taking turns, such as a book swap, a sign-up list or a shared list. It doesn't suit a game, a chat, or anything where two people grab the same thing at once.
