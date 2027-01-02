# App Builder now

Updated 31 December 2026, Sydney time, against `main`. What's half done, and on which branch, is at the top of `../AGENTS.md`. Check each pull request's state on GitHub first, since this page can be out of date.

**Live: App Builder 2.109.0.** `README.md` › Versions says what each version added. The lessons have their own copy, 2.70.0.

**Merging.** On 28 December Matthew said finished work may merge while he is away, as long as no existing functionality is lost. It's tied to the holidays, so ask again once they end.
Each merge takes in `main` first, takes the next free version number, rebuilds both tools, and passes the full GitHub run on its last commit.

## Finished on 28 and 29 December

- **Forms:** kinds of text box, Tick list, Must be filled in, Checks form (2.38.0, 2.40.0).
- **Lists and menus:** On every screen, Menu, Go back, Progress bar, Photo gallery, Cards you design, Can be reordered (2.42.0 to 2.45.0).
- **Ready-made parts:** all eleven, with a 3D viewer (2.37.0, 2.41.0, 2.47.0).
- **AI chat,** by copy and paste, with Receipts to Expenses (2.46.0, 2.51.0).
- **The outside world:** maps, speech, opening a file, data from websites, with Fieldwork Log (2.48.0, 2.54.0). Matthew tried it: "works".
- **How-to:** a script that plays, a recorded video, an AI voice (2.49.0, 2.52.0, 2.55.0). `plans/how-to-videos.md`
- **Code** in an app, and a Code box for people to write it (2.50.0, 2.53.0). `plans/code-plan.md`
- **For businesses:** contact buttons, money and dates in words, invoices and quotes (2.56.0, 2.57.0).
- **Calendar, Formatted text, QR code and Scanner,** with Hire Desk (2.58.0), and **sensors,** with Cool Room Log (2.59.0). That finishes the list Matthew chose from the coverage map.
- **My apps,** a private home for an owner's app and its records (2.61.0). `plans/private-home-plan.md`
- **Google Form answers** come into an app (2.62.0). An earlier test page worked with Matthew's real form.
- **Rearrange on phones** (2.63.0), a tick in Properties, off by default.
- **Update my site** sends a changed app back to Site Builder (2.64.0).
- **Plan it first** in Create with text / AI (2.65.0, 2.67.0, 2.68.0). For adults making prototypes for now: Matthew decided on 29 December that a student version comes later, if at all. `plans/design-first-plan.md`
- **Google Sheets,** the new name for Online data, with Band Song List (2.66.0).
- **Faults found by using it,** at phone and laptop sizes and in Safari's and Firefox's engines (2.69.0). Real iPhones and iPads still need a try: quizzes, scanning, and email buttons.
- **Small slips put right** when an AI's app is pasted, each one shown, and silent faults pointed out (2.72.0). `README.md` › Small slips put right
- **Supabase** for private or shared rows (2.39.0). Off by default. `plans/supabase-plan.md`
- **Computed values,** columns and variables that keep themselves up to date (2.75.0), with conditions picked from lists (2.76.0). Functions name values the same way (2.77.0). `README.md` › Computed values
- **Design, Objects and Text view:** three ways to edit one screen (Text view 2.87.0, Objects 2.88.0). Everything in the agreed mock-up is built, except that the plain questions about a new form are above the screen and not on the box. Not yet tried by Matthew, on a real phone, with a screen reader, or by an AI. `README.md` › Text view, beside Design, and Objects, a screen as a list
- **A form from a table** in one press, and a Label on Dropdowns (2.86.0). Not yet tried by Matthew, or on a real phone. `README.md` › A form from a table
- **A form for one row of a table:** opens, fills in, saves and removes, with no events to write (2.78.0). Not yet tried by Matthew, or by an AI. `README.md` › A form for one row
- **Undo after removing,** an app setting (2.82.0). Not yet tried by Matthew, on a real phone, or by an AI. `README.md` › Undo after removing
- **Pop-up panels:** a Container that opens over the screen, for a form or details (2.81.0). Not yet tried by Matthew, on a real phone, or by an AI. `README.md` › Pop-up panels
- **A Dropdown people type in** to find one in a long list, such as customers (2.80.0). Not yet tried by Matthew, on a real phone, or by an AI. `README.md` › A Dropdown people type in
- **A Table people can sort, search and change** where it is, by ticking boxes in Properties (2.79.0). Not yet tried by Matthew, on a real phone, or by an AI. `README.md` › A Table that does more

- **What just happened, and one running app** (2.92.0): a plain sentence about the last thing you did, the history behind it, and an app that carries on between Events and Run. Tried in the browser by the person who asked for it, before Events and Run were joined. Not yet tried on a real phone, or with a real AI chat. `README.md` › What just happened
- **Words that fit in a Container, a Text's Style, and buttons that do nothing are named** (2.93.0). Merged with Codeswitch's go-ahead. Not yet tried on a real phone, in Safari, or with a screen reader. `README.md` › Versions
- **Has blanks** (2.96.0): [square brackets] in a Text input become boxes to fill in, with two templates. Not yet tried on a real phone, in Safari, with a screen reader, or by an AI. `README.md` › Has blanks
- **Due dates in working days** (2.101.0): `addWorkingDays(row.sent, 10, daysOff, "date")` skips weekends and the dates in a table. Merged with Codeswitch's go-ahead, which also settled the name. Not yet tried on a real phone, or by an AI. `../event-core/LANGUAGE.md` › Working days

- **Entries and pictures that could be lost** (2.93.1): imported pictures stay in a shared link's app, and a full browser says so. Merged with Codeswitch's go-ahead. Not yet tried on a real phone or in Safari. `README.md` › Versions

- **Two templates and a Records & Work group** (2.95.0). Codeswitch said yes to putting it live. Not yet tried on a real phone or in Safari. `README.md` › Versions
- **Supabase tables with an organiser, rows that lock once sent, and rows that belong to a row** (2.97.0). Tried in Supabase's own software with three people signed in. Codeswitch set it up in a real project. Not yet tried on a real phone or in Safari. `plans/roles-plan.md`
- **Pictures in Supabase tables** (2.98.0). Tried in Supabase's own software with three people signed in. Not yet tried on a real phone or in Safari. `plans/photos-plan.md`
- **Money in a Table** (2.99.0): a tick for each number column, ticked already when it's clear. Merged with Codeswitch's go-ahead. Not yet tried on a real phone, in Safari, or with a real AI chat. `README.md` › Versions

- **Request and Decide,** a template for expenses, excursions and repairs (2.102.0). Merged with Codeswitch's go-ahead. Tried with three people signed in to Supabase's own software. Not yet tried on a real project, a real phone or in Safari. `README.md` › Versions
- **Document Checklist,** a template for the documents people still owe you, with links to files in the person's own drive (2.104.0). Not yet tried on a real phone or in Safari. `README.md` › Versions

- **Print several things on one page** (2.105.0): `Print` with a Container's name, and its Printed page behaviour with a preview. Calendars and maps too, from 2.108.0. Not yet tried on paper, on a real phone or iPad, or by an AI. `README.md` › Versions
- **A history of changes** (2.106.0): each change needs its own reason, and Request and Decide keeps every answer. Tried with three people signed in to Supabase's own software. Not yet tried on a real project, a real phone or in Safari. `README.md` › Versions
- **Rental Condition Record,** a template for a rental's rooms, notes and photos at move-in and move-out, and **backups with their pictures in them** (2.107.0). Not yet tried on a real phone or in Safari. `README.md` › Versions
- **Development Record,** a template for anyone who logs professional learning, such as a teacher or an engineer (2.109.0). Not yet tried on a real phone or in Safari. `README.md` › Versions

## Not tested yet

The automatic tests pass for all of these. What's missing is the real thing.

**A script now does most of these on every pull request, with a video of each:** https://tools.learningwaypoints.com/app-builder/audit/checks/. It runs at phone and iPad sizes in Safari's engine, and uses Supabase's own software. `device-tests/README.md` says what that can't show, which is what this list is about. No person has done any of them yet. Keep that page and this list in step.

**Needs an account**
- Google Sheets with Matthew's own sheet.
- Google Form answers, as built in: signing in again another day, on a phone, and a form joined to a sheet that already existed.
- My apps with a real Google Drive or OneDrive, on two real devices.
- Supabase: signing in to a shared table on two devices, and the Try to break the rules window. **Ask Matthew before running anything on his project.**

**Needs a real AI chat**
- A finished app built from a plan. Two real chats have made plans, but neither has built the app.
- Reading receipts.
- The AI instructions for computed values (2.75.0). Ask Matthew before running any.

**Needs a real device**
- A phone, an iPad and Safari: dragging to reorder, location, speech, Rearrange on phones, Update my site, and code (Python is about 10 MB the first time).
- The Scanner with a real camera.
- A real micro:bit V2, which Matthew has, and a phone's own sensors.
- Recording a how-to on a laptop, and the real AI voice, which nobody has heard.
- Printing an invoice, and the buttons that start an email, a call or a text message.
- A screen reader.

**Needs the open internet:** the real map pictures and the six data websites. The build machine can't reach them.

## Next

Nothing is agreed. On the coverage map, the batches left are **Movement** and **People**. Plan it first for Site Builder is next in its own plan.

## Ideas, not agreed

- **PDFs:** Step 1 is live (2.91.0), and not yet tried on a real phone or iPad, in Safari, or with real PDFs. Steps 2 to 4 are only a plan: `plans/pdf-plan.md`

- A flashcards or memory game lesson.
- The behaviours Marks where you are (a Menu already marks the current screen) and Appears on scroll.
- Browser extensions made from App Builder (Matthew, 29 December). Suggested start: an app as a side panel.
