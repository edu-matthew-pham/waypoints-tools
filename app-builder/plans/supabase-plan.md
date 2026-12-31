# Supabase for real data: plan

**Read from commit** `7107a5f` (28 Dec 2026, App Builder 2.29.0). It fills in stage 3 of `online-data-plan.md`.

## Where it's up to
**Stage 1 and shared tables are built (2.39.0).** Matthew asked for it on 28 Dec 2026, to try with his own project, after the small test "looks good".
Matthew said on 28 Dec 2026 that it can merge once it's tested, as long as no existing functionality is lost. It's off by default.

**The sharing rules, tried on a real Supabase project (28 Dec 2026).** The setup text for all three kinds of table was run on Matthew's test project, with two made-up people, and then undone.

| Table | The other person can read | change | take it as theirs | add in someone's name | delete | Signed out |
|---|---|---|---|---|---|---|
| Private | no | no | no | no | no | refused |
| Shared, edit your own | yes | no | no | no | no | refused |
| Shared, edit each other's | yes | yes | no | no | yes | refused |

Changing a shared table from one kind to the other and back gave the same answers as a new one. This was inside the database, as each person. **Not tried yet with a real project:** signing in to a shared table from an app on two devices, and the **Try to break the rules** window.
**Next:** what a real project changes. An organiser and several groups wait for an app that needs them.

**After the first try (28 Dec 2026).** Matthew couldn't find where the maker connects the project, and expected "a supabase object or something to configure, and/or supabase extension". So:
- **Supabase is its own extension.** Turning it on puts Supabase in the Project list, and goes straight to it.
- **One place to connect.** Select Supabase, and Properties has the address and key, each table, and the people. Connect tries the address and key, and says if anyone can still sign themselves up.
- **Each table has one short window:** copy the setup text, paste it, check it.
- **The setup text isn't a black box.** Matthew: "too much black box, not all users will understand SQL but they should some way in". Each part sits beside a sentence that says what it does (`setupParts`). The text itself hasn't changed, so tables already made still pass Check it.
- **Try to break the rules.** After Check it, the maker signs in as two made-up people, and App Builder has one try to read, change, delete and forge the other's row, straight to Supabase (`rules-trial.js`). It uses one blank row, deletes it, and keeps no password.
- **What could go wrong,** in the window and in Properties. Checked on 28 Dec 2026: [secret keys skip the rules](https://supabase.com/docs/guides/getting-started/api-keys), [a site read by strangers because its tables had no rules](https://www.wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys), and [AI tools and real data](https://supabase.com/blog/defense-in-depth-mcp). Supabase's [newer page on AI tools](https://supabase.com/docs/guides/ai-tools/mcp) allows real data "only when the task requires" it. Check these again before wording changes.
- **Own rows worked with Matthew's real project** (28 Dec 2026): one made-up person's rows saved, and the other couldn't see them.
- **Why it isn't an object on a screen.** An object belongs to one screen, has a place and a size, and can be copied or deleted with its screen. An app signs in to one project, whichever screen is open. So it looks and selects like an object, but sits beside All screens and Functions. This replaces the four-step window in the mock-up.
- **For the Music extension's pattern:** an extension may also bring one item for the whole app (`item` in `core/extensions.js`). Pattern Trainer's model is the same kind of thing.

**Layers.** Matthew sees more advanced setups as layers that could come later. Suggested order: 1. private rows (stage 1); 2. shared rows, with a choice of who can edit; 3. an organiser; 4. several groups people join.

**Layer 2 is built on the branch, for Matthew to try.** Under **Rows come from**, each table in Supabase has **Who can use them**: Private; Shared, edit your own; or Shared, edit each other's (`source.share`, `SHARES` in `core/supabase.js`).
- Shared, edit your own changes one rule: anyone signed in can read.
- Edit each other's also opens change and delete. Its `grant update` names the app's own fields, or a member could make someone else's row theirs. Check it looks at that too (`can_change`).
- The two shared kinds change into each other with a short text. Private and shared never do, as that would show what people saved privately. It's a new table.
- Supabase says "fine" and does nothing when someone changes a row that isn't theirs, so the app knows who added each row, puts it back, and says so.
- The sign-in box says when an app has shared lists.
- Names beside rows are typed, so they can be faked until there's a list of members (layer 3). There's no way yet for events to ask "is this row mine?".
- Others' changes show when the app opens or someone presses Refresh, not live.

**Built differently from the plan below**
- A change that can't be sent stays on the screen as "Not saved yet" and goes later. Only one that Supabase refuses is undone.
- Sign-in works in Run, an exported page and the maker's own site. Never on a play link: links leave the project out and show the example rows. In a sealed frame (Site Builder's preview), the example rows show too.
- "Remember between visits" is kept for each person who signs in.
- The hidden columns are `_row_id`, `_row_owner` and `_row_added`, so a field can be called `id`.
- Sounds can't be fields in these tables yet. Pictures can on the photos branch: `photos-plan.md`.
- App Builder checks the rules in setup and each time the maker uses Run. An exported page doesn't check them.

**Agreed** means Matthew chose it. Everything else is **suggested**. All names and rows are made up.

- Mock-up: `supabase/supabase-mockup.html`
- Test: `supabase/reading-log-test.html`, with `supabase/reading-log.sql`

## The idea
**Rows come from** gets a third choice: **My Supabase project**. People sign in, and each person sees and changes only their own rows, on any device.

**Agreed (24 Dec 2026)**
- The maker's own account. App Builder runs no server, holds no data and adds no accounts of its own.
- Part of the Online data extension: off by default and hidden in lessons. Years 7 and 8 aren't asked to make accounts.
- Addresses and rows stay out of AI prompts.

**Which one to use**

| Rows | For |
|---|---|
| This app | One person, one browser |
| A Google Sheet | A public list that one person looks after |
| Shared rows through a Google Form | Made-up prototypes only (a test, not in App Builder) |
| **My Supabase project** | Real rows that belong to the person who typed them |

## What changed from the first plan
1. **Sign-in comes first.** The first plan began with everyone reading and adding rows without signing in. That lets anyone add anything, and the Google Form test already covers it for prototypes.
2. **The maker adds each person. Nobody signs themselves up.** Supabase's built-in email [only goes to the project's own team, two an hour](https://supabase.com/docs/guides/auth/auth-smtp). So confirming an address, inviting someone or resetting a password by email needs the maker to connect an email service of their own. Adding people by hand needs no email.
3. **App Builder can check the rules.** The first plan said it couldn't prove them. The setup text now adds a small function that reports the table's rules, and App Builder compares them with the ones it wrote.

## Setup (see the mock-up)
1. **Before you start.** What the maker takes on, and a tick: "I'm an adult, and I'll look after this data."
2. **Connect.** The project's address and its publishable key.
3. **Make the table.** App Builder writes the setup text from the table's fields. The maker pastes it into Supabase's SQL Editor, runs it, then presses **Check the rules**.
4. **Add the people.** Turn off new sign-ups, add each person with a first password, then sign in as two made-up people.

**Keys.** Accept only `sb_publishable_…`. Refuse `sb_secret_…` and the older `eyJ…` keys, clear the box and never save what was pasted. Supabase [says the publishable key is safe in a web page](https://supabase.com/docs/guides/getting-started/api-keys), and is retiring the older keys in early 2027.

**The setup text**
- It makes a new table and stops if one with that name exists. It never drops or replaces a table.
- Each row gets a hidden `id`, `owner` and `added`. App Builder keeps the owner out of the app's fields.
- It grants access itself, as [new tables no longer get it automatically](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically), and only to people who have signed in.
- Four rules, one each for reading, adding, changing and deleting, all "only rows you own".

**A field added later** needs its own line to paste. App Builder can write it, and says "This field isn't in Supabase yet" until it's there. Removing or renaming a field never deletes anything in Supabase.

## While the app runs
- **App Builder draws the sign-in box,** not the maker. A password never reaches the app's boxes, variables, events, tests or saved work.
- The box says: "The person who runs this app can see what you save here." It also names the Supabase address it signs in to.
- **Signed-in people can change their own password.** If they forget it, the maker pastes a line App Builder gives them. Deleting the person and adding them again would delete their rows.
- **Add row, Set field and Remove row stay the same.** The row shows straight away with "Saving…". If it isn't saved, it goes back to how it was and says so.
- **Supabase answers "fine, nothing changed" when a rule stops a change.** App Builder has to treat that as not saved.
- Rows load after sign-in and on **Refresh**. Another device's change shows at the next refresh, and the last save wins.
- **No last copy is kept in the browser,** unlike a Google Sheet, because these rows are private. Offline, the app says it can't get them.
- Staying signed in: until the tab closes, unless the person ticks **Keep me signed in on this device**.
- New words for events: `readingLog failed`, and `(own rows, from Supabase)` on the table's line. They go in `event-core/LANGUAGE.md` first.

## Risks that stay
- **The maker becomes responsible for other people's details.** They can read every row. Privacy law, a request to delete, and a leak are theirs to handle. The setup says so, but can't make sure they do it.
- **The check compares the rules with ours.** It can't see a secret key leaked elsewhere, or other tables in the same project.
- **A sign-in box on our own web address could be misused,** because anyone can share an app that asks for a password. Naming the project's address helps. So these apps sign in only from an exported page or the maker's own site, not from a play link.
- **Free projects** [pause after about a week with little use](https://supabase.com/docs/guides/platform/free-project-pausing). The maker is emailed first and can restart one for up to a year. Free accounts have two active projects.
- **Backups.** App Builder should offer "Save a copy of all rows" as a reminder in the guide, through Supabase's own export.
- Supabase can change its screens, so the setup's steps need checking now and then.

## What was tested (28 Dec 2026)
On this computer, with Supabase's own sign-in program (built from its source code), PostgREST, which Supabase uses for its tables, and Postgres 16. All 31 checks passed. These didn't use a real Supabase project.

| Check | Result |
|---|---|
| Ben reading, changing or deleting Ana's row | Sees nothing, changes nothing |
| Ben adding a row as Ana, or writing over hers by its id | Refused |
| Ana giving her row to Ben | Refused |
| Reading or adding without signing in | Refused |
| Signing up when new sign-ups are off | Refused |
| Changing your own password, and the maker setting a forgotten one | Both work with no email |
| Deleting a person | Their rows go too |
| A secret key, an older key or a wrong address | Refused, and the key's box is cleared |
| Rules turned off, loosened, added to, or opened to people who haven't signed in | The check spots all four |

**With a real project (Matthew, 28 Dec 2026).** He ran the setup text, added two made-up people at `example.com` addresses, and used the test page from a downloaded file. He said it looks good, without going through each step.
- Adding a person first failed with "cannot reach the server". It worked a few minutes later with nothing changed. The cause isn't known. The setup should say: "If Supabase can't add someone, wait a few minutes and try again."

**Stage 1 in App Builder (28 Dec 2026).** `tests/browser/supabase.test.mjs` goes through it all: setup, two people, saving, a refused change, offline, a new password, a new field, and the exported file on a website, on a phone's size of screen and from a folder. It passes with a stand-in and with Supabase's own software on this computer (the top of the file says how). There, Ben still couldn't read, change, delete or overwrite Ana's row, and the forgotten-password line worked.

**Still to test, with a real project**
- All of stage 1. Only the small test page has used a real project so far.
- What a paused project says, and a page on a website.
- The exact words on Supabase's screens, for the setup steps.
- The line for a forgotten password, in Supabase's own SQL Editor.
- A school network, Safari and an iPad.

## Stages
1. **Own rows.** One or more tables, sign-in, the rules check, saving and its messages, export. Try it with a few adults.
2. **Shared inside a group.** Everyone signed in sees the rows, and each person changes only their own. It suits a book swap or bookings. The maker picks this in setup.
3. **Only if people ask:** people signing themselves up, with the maker's own email service. Then pictures, and rows that update by themselves.

**Turned down for now**
- **Supabase's own code library.** The test needed only ordinary web requests, so there's nothing extra to load or keep up to date.
- **Making the table for the maker.** That needs a key that can change the whole project.
- **Reading and adding without sign-in.** See above.

## Where it is in the code
- In a saved app: `project.supabase = { address, key }`, and each table's `source = { kind: 'supabase', table, columns }`.
- `core/supabase.js`: addresses, keys, the setup text, the rules check, and working out what changed. No network.
- `supabase-client.js`: signing in, and web requests. `own-rows.js`: one table while the app runs. `online-loader.js`: joins them to the player.
- `ui/supabase-props.js`: Supabase in Properties. `ui/supabase-setup.js`: a table's window. `ui/sign-in.js`: the sign-in box, the line under the app and the password window. `player.js` shows them.
- `rowsFrom` in `panels/side.js`: the setting. `tests/supabase.test.js`: the unit tests.
