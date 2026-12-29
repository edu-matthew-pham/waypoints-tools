# Online data for App Builder: plan

**Read from commit** `b49563169a3ba12b9303fb7a1e970ecf6cb094f4` (24 Dec 2026, App Builder 2.10.0).

## Where it's up to
**Merged and live (24 Dec 2026):** stage 1 is App Builder 2.11.0 (`1918e9b`). Site Builder went to 0.48.0, only because its `app-ai.js` was rebuilt.
On the live site, a made-up sheet was set up in App Builder and its rows loaded through a play link, in Chromium.

**Since 2.66.0 (29 Dec 2026)** the extension is called **Google Sheets**, an AI can use it in a new app, and `Open sheet for songs` opens the sheet. Matthew asked for it to be
something people want to use, like his band's shared song list. This changes the first choice below, about a new app's prompt.

**Next:** Matthew tries it. Still to test: a school network, Safari and iPads. Shared rows for made-up prototypes are in `shared-prototype-plan.md`. Stage 3,
Supabase for real data, is being planned separately. Neither is approved to build into App Builder.

**What works**
- The extension **Online data**, and **Rows come from** on each table. Setup is one step for Undo, and adds the form's button if there is one.
- *Fixtures has loaded*, *Refresh Fixtures* and *Open the form for Fixtures*. The blocks that change rows aren't offered for this table.
- Under a Table, Cards or Chart: when the rows were updated, and **Refresh** or **Try again**. The maker sees the exact reason under Problems.
- Renaming or deleting a field keeps the rest matched. A sort is done again when new rows arrive.
- A prototype's form opens only after the app says "Made-up answers only. They're public."
- Share, export, AI text, the spec, backups, problem reports and `privacy.html`, as in **What each way of sharing does**.

**Checked:** for all 170 projects in the lesson fixtures, event text, sheet text, saved JSON and spec are the same, letter for letter, as on `main`.
So are App Builder's prompts for a new app, and Site Builder's combined prompt.

**Choices made while joining it (easy to change)**
- A new app's AI prompt never offers Online data, because an AI can't share a sheet. **Edit this app** explains it when the app already uses it.
- An event can ask Google at most once every 5 seconds, so *Every tick: Refresh* can't flood it. A person pressing **Refresh** always asks.
- *Refresh Fixtures* under *Fixtures has loaded* is refused, because it would never stop.
- An export keeps its example rows, as the brief says. A play link leaves them out.
- Any failure shows the last copy, even when the sheet was deleted or stopped being shared.

**Not done:** the play page's line about who keeps the sheet, and Forget saved data on the play page. Both were only suggested.

## Tested with a real sheet (24 Dec 2026, made-up rows, Chromium)
- **Made-up rows** pasted cleanly. Google turned the dates and times into real ones, and they read back as `2026-12-31` and `9:30`. 6 rows took about a third of a second.
- Search, Refresh and the last copy all worked. An edit came through within a minute or so (not timed closely).
- One "TBC" in a column of times came back blank, and step 2 warned about it.
- **Restricted:** refused with a 401, which a page sees only as "couldn't open". An app already open kept its rows, marked as possibly out of date, so setup now says that.
- **Not tested yet:** Restricted in a browser signed in to the owner's Google account, whether Plain text brings "TBC" back, a school network, Safari and an iPad.

## What to test with a real sheet
Use made-up rows, and App Builder from a web address.

1. **Your own sheet, shared:** a fixtures list with the five headings from the example. Do the rows and names look right in step 2?
2. **The same sheet, set back to Restricted,** in the browser where you're signed in to Google. It should say it couldn't open it. If it opens, stop and say so.
3. **Mixed types:** make Start mostly times, with one `TBC`. Does step 2 say it's blank? Does Plain text, then **Check again**, fix it?
4. **A change:** edit a cell, then press **Refresh**. Roughly how long until it shows?
5. **A renamed heading, then a deleted tab:** the last copy should stay, with a message naming the heading.
6. **A school network and a school account,** then **Safari** and an **iPad** (use the network address `npx serve` gives). If school blocks Google Sheets, stop and talk.

**Agreed** means Matthew chose it. **Suggested** is advice. All names and rows here are made up.

## Brief for whoever builds stage 1 (orchestrator, 24 Dec 2026)
Done, 24 Dec 2026. Kept for its rules.

**Build stage 1, but smaller than the plan below.** Where they differ, this brief wins:
- Read sheets with an ordinary request (`fetch`) only. Leave out the script method and its sealed frame.
- Rows load in App Builder, play links and published websites. An export opened from a folder, and Site Builder's Preview, show the example rows with a short note
  saying so.

**Do these first, then stop and show Matthew:**
1. A short list of what he needs to test with a real sheet.
2. The engine and loader, tested with a stand-in for Google.
3. A screenshot of the setup window and its messages.

**Rules for this job**
- Work on a new branch, `app-builder-online-data`, from `main`. Check that you can push before you start.
- `event-core/` is shared with Site Builder. Keep that change small, and run both tools' tests.
- Apps without online data must work, save and export exactly as they do now.
- Use only made-up data. Don't push or merge to `main` until Matthew says so.

## Where Google Sheets stops
Matthew asked for this to be clear (24 Dec 2026). A sheet is for **a list one person or group looks after and everyone reads**. The setup window says so first.

| Rows come from | Who sees them | Can the app change them? |
|---|---|---|
| **This app**, with Remember | That person, in that browser | Yes, but they don't follow the person to another device |
| **A Google Sheet** | Everyone, the same rows | No. People who can edit the sheet do it in Google Sheets |
| **Supabase with sign-in** (later) | Each person can have their own | Yes, on any device |

- One app can use more than one: fixtures from a sheet, and "my favourite teams" in the app.
- *Suggested* words beside **Rows come from**. This app: "Each person has their own rows, kept in their browser if you turn on Remember."
  A Google Sheet: "Everyone sees the same rows. Your app can read them but not change them."
- *Suggested* for Supabase: start with sign-in and your own rows, not with anyone adding rows. This would change the agreed order in stage 3, and isn't decided.

### A quick prototype from a form's own answers
Matthew, 24 Dec 2026: good for a quick prototype, with a clear warning that it's public. It sits beside the checked route and doesn't replace it.
- Setup still stops at a form's answers. It then offers a tick: "This is a prototype. Every answer is made up, and always will be." Another link needs its own tick.
- A form that collects **email addresses** is refused even then, because those are real.
- Saved as `source.prototype`. The same warning goes in the form's description (the maker pastes it in) and beside the rows in the app.
- **Agreed (24 Dec 2026):** the app shows the warning before it opens the form, because the maker may forget to paste it.
- Answers appear when the app opens or someone presses Refresh, not at once. The app still can't write to the sheet.

### Made-up rows
Matthew's idea, 24 Dec 2026: buttons that fill in dummy data, and a prompt for an AI outside App Builder with a box to paste its answer.
- `src/core/made-up-rows.js` and `src/ui/made-up-dialog.js`. Rows suit each field's name and type; emails and phone numbers can't reach anyone.
- **The AI prompt has the fields' names and types only,** plus what the person types. Never the rows or the sheet's address.
- The rows go into the table, or are copied to paste into a new sheet. Setup's step 1 has a copy button too.
- **Agreed (24 Dec 2026):** a **Made-up rows** button beside **Paste rows** on every table, whether or not Online data is on. Turned down: only with Online data on.

## The idea
A table gets a setting, **Rows come from**: this app (as now), a Google Sheet, or later Supabase. The data stays in the maker's own account.

**Agreed**
- App Builder runs no server, holds no data and adds no accounts of its own.
- Google Sheets first, read only, with a button that can open a Google Form. Supabase later. No Google Apps Script.
- Events, searches and filters work the same way whichever source is used.
- It's an **extension**, "Online data": off by default and hidden in lessons. It's for adults and older students. Years 7 and 8 aren't asked to make accounts.
- **Form answers are checked by an adult**, who copies the good ones into the shared sheet. The form's own sheet stays private.
- If Google can't be reached, the app shows the **last copy, with its time**.
- Rows load when the app opens and when someone presses **Refresh**. A timer can come later.
- The sheet's address and its rows stay **out of AI prompts**.

## The example: Club fixtures
A shared sheet:

| Date | Team | Playing against | Place | Start |
|---|---|---|---|---|
| 2027-02-13 | Blue | Riverbend | Oval 1 | 9:30 |
| 2027-02-13 | Gold | Hilltop | Oval 2 | 11:00 |
| 2027-02-27 | Gold | Riverbend | Oval 1 | TBC |

The app has a `Fixtures` table, a list, a search box, **Refresh** and **Suggest a fixture**. The search is the event App Builder has today, unchanged:

```
## Search.text changes
- Filter FixtureList: "any" contains Search.text
```

## What was checked

| Check | Result |
|---|---|
| Google's public sample sheet, no key, through `gviz/tq` | Works, with queries. About half a second. |
| Ordinary request (`fetch`) from a website | Works |
| `fetch` from a file, or from a sealed frame | **Refused by Google** |
| Script request from a sealed frame, opened from a file or a website | Works |
| A tab that doesn't exist | **Google sends the first tab and says "ok"** |
| A sheet that doesn't exist | A website sees "404". A file sees only "failed". |
| Rows replaced while a search is on | The search still applies. The clicked row is cleared. |

The Google checks ran in Chrome on 24 December 2026. The last row ran on App Builder’s engine in Node. "Sealed frame" means an iframe with `sandbox="allow-scripts"`.

**Still to test**, using `google-sheet-test.html` (given to Matthew with this plan):
- A private sheet. Google is reported to send a sign-in page, which a web page sees only as "failed".
- A column of mixed types. Google's [QUERY help](https://support.google.com/docs/answer/3093343) says the less common type is treated as blank.
- How soon a change to the sheet arrives.
- A school network, Safari and iPads.
- Supabase. Nothing was run against it.

## Stage 1: read a Google Sheet

### Setup, as the maker sees it (suggested wording)
Turn on **Online data** in Options › Extensions. On the table, choose **Rows come from: A Google Sheet**, then **Set up…**

```
Use a Google Sheet                                   Step 1 of 3
 ! Anyone who uses your app can open this whole spreadsheet.
   That includes hidden columns and every other tab.
   Never use the one your Google Form fills in. It holds every
   answer people gave.
 1. In Google Sheets, make a new, separate spreadsheet.
 2. Put headings in row 1, and only what everyone may see below.
 3. Choose Share, then Anyone with the link and Viewer.
 4. Copy the link and paste it here.  [______________________]
 [ ] I've looked at every tab. Nothing in this spreadsheet is private.
                                      [Cancel] [Check the sheet]

Is this the right sheet?                             Step 2 of 3
 Heading in the sheet   Name in your app   Kind    First rows
 Playing against        [against]          [Text]  Riverbend, Hilltop
 Start                  [start]            [Text]  9:30, 11:00
 ! Start is blank in 1 of 3 rows. If it isn't blank in your sheet,
   select the column there, choose Format, Number, Plain text,
   then check again.
                          [Back] [Check again] [Use these rows]

Let people send in new fixtures? (optional)          Step 3 of 3
 Link to the form [__________]   Button [Suggest a fixture]
 Answers land in the form's own private spreadsheet. Read them,
 then copy the good ones into the sheet you shared.
                               [Back] [No form] [Add the button]
```

**Check the sheet** stays greyed out until the box is ticked.

### When something is wrong (suggested)

| What happened | What the maker sees |
|---|---|
| Not a Google Sheet link, or a "Publish to web" link | "That isn't a link to a Google Sheet. Open the sheet, choose Share, Copy link, and paste that." |
| No such sheet (404) | "There's no sheet at that link. Copy it again." |
| Private, offline or blocked. A page can't tell which. | "Couldn't open that sheet. Most often it isn't shared yet. You may also be offline, or this network may block Google Sheets." |
| It looks like a form's answers (a Timestamp or Email address heading) | "This looks like a form's answers. Make a separate spreadsheet with only the columns everyone may see." Setup stops there. |
| A heading was renamed, or the tab was deleted | "Can't find the heading 'Playing against'." The last copy stays until it's matched again. |
| Mixed types | The blank count in step 2. App Builder can't tell a dropped value from an empty cell. |
| More than 1,000 rows | "Only the first 1,000 rows are used." |

The form check is a safety net, not a guarantee: headings can be renamed or in another language.

### Rules for reading (suggested)
- **Match columns by heading,** never by position. Check every heading on every load, because Google swaps in the first tab without warning.
- Ask for `headers=1`, and ignore columns with no heading.
- **Dates become `2027-02-13`** and times become `9:30`, so sorting, `today()` and `weekday()` work.
- **Two ways to read.** Try `fetch` without the reader's Google sign-in. If the page is a file or a sealed frame, use a script request inside a sealed frame, so Google's script can't touch the app or anything saved.
- **Setup accepts `fetch` only.** A script request may carry the maker's own sign-in, so a private sheet could look shared.
- Load all the rows, then search and filter in the app as now. Don't turn events into Google queries.

### While the app runs

| Moment | What people see |
|---|---|
| Loading | "Getting the fixtures…" |
| Loaded | The rows, and "Updated 3:40 pm" |
| No answer in 10 seconds, with a last copy | "These may be out of date", the copy's time, and **Try again** |
| No answer and no copy | "Couldn't get the fixtures", the likely reasons, and **Try again**. The rest of the app works. |

- The 10-second limit and these words are suggested. The Table, Cards and Chart objects show the messages, so makers don't build them.
- **New blocks (suggested):** the trigger *Fixtures has loaded*, and the actions *Refresh Fixtures* and *Open the form for Fixtures*. "Screen starts" runs before the rows arrive, so anything that needs them belongs under *has loaded*.
- **Refresh** keeps the search. If the rows haven't changed, it also keeps the clicked row.
- **Sort** works on what's shown and is applied again after a refresh. Add row, Set field, Remove row and Clear aren't offered for this table. If an old event uses one, Problems says why.
- The rows typed in App Builder become **example rows**, for designing, tests and the headless checker.
- **Remember between visits** is replaced by the last copy. Backup and restore skip this table.
- The last copy can stay on a shared computer after the sheet stops being shared. **Forget saved data** clears it in App Builder. *Suggested:* offer it in the play page and exported page too.

### Privacy
- Sharing a sheet shares **all of it**. Google says viewers can still [get at hidden sheets](https://support.google.com/docs/answer/1218656?hl=en). Choosing only some columns in App Builder hides nothing either.
- So the safe sheet is a **separate spreadsheet**, filled by hand. Don't link it to the private one with `IMPORTRANGE`: that would skip the check that was agreed.
- The warning appears in setup, beside the table's setting, and in Share.
- People using the app connect to Google, which sees the request. `privacy.html` needs a line saying so.
- The maker can change the sheet after a teacher has looked at the app. *Suggested:* the play page says "Rows come from a Google Sheet kept by the app's maker".
- A form may ask people to sign in to Google. Step 3 should say to try it in a private window.

### What each way of sharing does

| | Rows | Sheet's address | To change |
|---|---|---|---|
| **Play link** | Fresh each time | Inside the link | Share now says "Nothing is uploaded". Add: "This also shares your Google Sheet's address. Anyone with the app can open the whole spreadsheet." |
| **Editable copy, Continue link, saved file** | Fresh | Included | Same warning. A copy reads the maker's sheet until its owner changes it. |
| **Web app (.html)** | Fresh, even from a folder | Inside the file | Export now says it runs "completely offline". Say the rows need the internet. |
| **App inside Site Builder** | Fresh, with no need to press Replace | In the website's files | The live preview is a sealed frame: it needs the script way, can't keep a last copy, and won't open the form. The exported site should do all three. |
| **Create with text / AI** | Example rows only | **Left out** | See below |
| **Spec (.md)** | Example rows only | Left out | Says "from a Google Sheet" |
| **Report a problem** | None | Only if the person includes a link to their work | Mention it beside that tick box |

- **Leave example rows out of play links and exports.** Older copies of App Builder ignore the new setting and would show them as real.
- **AI text** says `- table Fixtures: date, team, against, place, start (from a Google Sheet)`. When the reply is pasted back into the open app, a table with the same name keeps its sheet. A new app opens with example rows and a **Set up…** message. The form's link stays out too, which is why it has its own action instead of *Open link*.

### Where it goes in the code (suggested)
- **Saved shape:** `variable.source = { kind: 'google-sheet', id, gid, columns: { against: 'Playing against' }, form }`. No `source` means "this app", so old apps open as before.
- **Engine:** `event-core/runtime.js` gets one way to replace a table's rows and fire *has loaded*. It never uses the network. Both builders share it, so run both sets of tests.
- **Loading:** a new module beside `src/player.js`, used by Run, the play page, the export and Site Builder's player.
- **Also touched:** `core/extensions.js` (an online table counts as using the extension), `core/catalog.js`, `panels/side.js`, `core/event-text.js` and `event-text-read.js`, `core/ai-prompt.js`, `core/spec-export.js`, `core/export.js`, `ui/share-dialog.js`, `ui/component-ui.js`, `privacy.html`, the guide.

### Order of work
1. Finish **Still to test**. If a school blocks Google Sheets, stop and talk.
2. The engine and loader, tested with a stand-in for Google.
3. Setup, its messages, and what the running app shows.
4. Share, export, Site Builder, AI text and the privacy page.
5. The form button.
6. Try it with a real sheet from a website, a folder, a Site Builder site and an iPad.

**Done when** Club fixtures works in all four places, its search needs no special events, and every problem in the table above shows its message.

## Stage 2: after people have used it (suggested)
Only what use shows is needed: a refresh timer, pictures from web addresses, more than 1,000 rows.

## Stage 3: Supabase
**Now has its own plan: `supabase-plan.md` (28 Dec 2026).** Use that one where the two differ. It's planned, not approved to build.

**First order (24 Dec 2026):** everyone reads and adds rows first, then sign-in. *Suggested since:* start with sign-in, where each person has only their own rows.

**What it needs**
- The maker's own Supabase project, its address and its **publishable** key.
- **Refuse secret keys.** Accept only `sb_publishable_…`. Refuse `sb_secret_…` and the older long keys, and never save what was pasted. [Supabase's key guide](https://supabase.com/docs/guides/api/api-keys) says a secret key gets past every access rule, and that the older keys are being retired in early 2027.
- **Access rules on every table.** The publishable key is safe only with them. New tables also need [permission granted](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically) before an app can reach them. App Builder can supply the setup text to paste, but it can't prove the rules are right, so it must say that.
- **Adding rows without sign-in** lets anyone with the app add anything. Limit it to adding, cap the length, and have an adult check.
- **Sign-in** makes the maker responsible for other people's details. Adults only, with its own plan first. It may not work from a file in a folder.
- Free projects can be [paused after about a week of low use](https://supabase.com/docs/guides/platform/free-project-pausing), so the last copy matters here too.

**What stage 1 must do so it doesn't get in the way**
- Keep `kind` in `source`, and one small loader per kind.
- Let the source say whether rows can be added or changed. Don't fix "read only" into tables.
- Leave room for a hidden id on each row and for actions that wait or fail.
- Name blocks after the table (*Refresh Fixtures*), not after Google.

## Turned down
- **Google Apps Script:** Matthew's decision.
- **Showing form answers straight away for real use** (a made-up prototype is allowed, above), or through a sheet that fills itself: nobody would have checked them.
- **Hiding columns or using another tab** as protection: it doesn't protect anything.
- **A blank list when Google can't be reached:** the last copy is more useful.
