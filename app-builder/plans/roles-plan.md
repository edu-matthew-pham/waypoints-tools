# An organiser for apps with Supabase: plan

**Read from commit** `920f50b` (31 Dec 2026, App Builder 2.90.0). It fills in layers 3 and 4 of `supabase-plan.md`.

## Where it's up to
**Step 1 was chosen on 31 Dec 2026. It's built on this branch, in pull request 128, and not merged.** **Step 2, locking, was approved on 1 Jan 2027** ("Build locking") and is built here too. So is **step 3, rows that belong to a row**, approved the same day ("Can we do linked rows now?"). Step 4 isn't approved.
**Step 2 follows its mock-up,** `roles/lock-mockup.html`.

Built: the fourth choice, **Private, with an organiser**; its setup text; Check it, which also checks the list of organisers; **Choose an organiser** under People; a third person in **Try to break the rules**; the sign-in box's words; and the AI instructions.
In the code it's `source.share = 'organiser'`. `sameKind` in `core/supabase.js` says which kinds may change into each other.

**Left before it merges**
1. Try it with a real project, on two devices. Ask first.
2. Take in `main`, the next free version number, and its README entry.

**Also fixed here:** an app that used Supabase and no Google Sheet sent nothing about Supabase to an AI chat, because the instructions looked only for a sheet.

## What it's for
An app where many people send something in, and one person decides. A submitter sees only their own requests. The assessor sees everyone's, and answers them.

Today no kind of table does this. **Private** hides a request from the assessor too. Both **Shared** kinds show every submitter's requests to every other submitter.
A menu in the app that says "Acting as" is only a switch: anyone can flip it, and Supabase never hears about it.

## Steps
Each one is useful alone, and each builds on the one before.

| Step | What it adds | What it still can't do |
|---|---|---|
| **1. An organiser** | A fourth choice under **Who can use them**: people see their own rows, and an organiser sees and changes everyone's. The app knows whether the person signed in is an organiser | A submitter could still write in the decision, or change a request after sending it |
| **2. Lock and decide** | "People can change their rows while `status` is Draft." Fields that only an organiser can change, such as `decision` | Rows in a second table that belong to a request aren't locked with it |
| **3. Rows that belong to a row** | A request's lines and notes follow its owner and its lock | One sign-in for each submitting business |
| **4. Groups** | Several people in one business see the same requests | |

Pictures in Supabase tables (`photos-plan.md`) and rows that update by themselves are separate jobs. Neither is needed for steps 1 to 4.

## Step 1 in detail
**In Supabase**
- One small list of who the organisers are, `waypoints_organisers`. Only the maker can change it, in Supabase. A signed-in person can ask only about themselves.
- The rules for reading, changing and deleting become "it's your row, or you're an organiser". Adding stays "in your own name".
- Nobody, including an organiser, can change who a row belongs to.
- It's always a new table. A private table never becomes this kind, because people saved private rows thinking nobody else in the app would see them.

**In App Builder**
- The new choice in the table's window, with its setup text explained part by part, and Check it. Check it has to look at the organisers' list as well as the table.
- In Supabase's Properties, under People: a line to paste that makes someone an organiser, and one that stops it.
- A way for events and conditions to ask if the person signed in is an organiser, to show the right screen or button. **Hiding a button isn't the protection. The rules in Supabase are.**
- The sign-in box says that an organiser can see what people save.
- **Try to break the rules** gets a third made-up person, the organiser, and tries to make the second one an organiser.
- With the example rows (Run without signing in, Tests, play links), the maker can switch between the two to see both sides. It's clearly marked as pretend.

**Why the list is in the database and not in the person's account details:** people can edit some of their own account details in Supabase, so a role there could be faked. Its protected kind works, but a change waits for the next sign-in or renewal, and the maker can't see everyone's in one place.

## User.organiser (step 1)
**The name was chosen on 31 Dec 2026** ("User.organiser seems better"), over `Person.organiser` and `Person.role`.

`User.organiser` is true when whoever is signed in is an organiser. It works wherever an event uses a value: `### User.organiser = true`. It only changes what's shown. The rules in Supabase protect the rows.
- The app asks Supabase after sign-in and before it starts, so **Screen starts** already knows. The **Refresh** button beside a table asks again.
- If it can't ask (offline), it starts as for anyone else.
- With the example rows, a line under the app offers **Anyone** or **An organiser**, so a maker can see both sides. It never reaches Supabase.
- An app that already has something called `User` keeps it, and can't use this one.
- Not yet: the Tests tab always runs as someone who isn't an organiser, and a computed value can't read it.

## Step 2 in detail (built)
A tick under **Private, with an organiser**: **Lock rows once they're sent**. Off, the table works as in step 1. The mock-up has the settings beside a pretend app to try them in.

- **The maker picks** the field that says where a row is up to, the word that means it can still be changed (Draft), and the word that sends it (Submitted). A blank counts as Draft, so an app that forgets to fill it in still works.
- **Only an organiser** can set any other word, or fill in the fields the maker ticks. Changing the word back to Draft sends the row back.
- **People can take a sent row back** (suggested, and a tick in the settings), until an organiser changes its status. They fix the same row and send it again. A second copy would count twice in any total.
- **Nobody approves something they haven't seen.** A locked table counts each row's changes, in `_row_version`. The app sends the count it loaded, and if the row has moved on, nothing is saved and it says to press **Refresh**. This part is the app being careful, not a rule: the count can be left out by someone who writes to Supabase directly.
- **What an organiser can change** in someone's row: only those fields (suggested), or everything.
- **An organiser follows the same rules as anyone else in their own rows,** so they can't approve their own.
- **An organiser can't remove other people's rows,** so there's a record. A setting allows it, off to start with (chosen 31 Dec 2026). It covers unsent rows too, or an organiser could send one back and then remove it. The maker can always remove a row in Supabase.
- **Rows can be private until they're sent** (added 1 Jan 2027, off to start with). Then an organiser can't see a row before it's sent, or while its owner has taken it back. It's in the three rules for reading, changing and deleting, so what belongs to the row is hidden too.
  - **Sending back needs a word of its own,** such as Sent back. If an organiser changed the status to Draft, the row would vanish from them halfway through, and anything they write about it would be refused. Its owner changes Sent back to Draft, and it's private again.
  - **It can be turned on later, and not off.** People wrote their drafts knowing an organiser couldn't see them. The word for a draft and the status field have to stay too.
  - In the code it's `lock.hide`, which holds that word.
- **Refused changes say why:** "This has been sent, so it can't be changed."
- **In Supabase** it's a trigger, `waypoints_lock`, because a rule can't compare a row before and after a change. Check it compares it, word for word, with the one App Builder writes for these settings (`lockBody` in `core/supabase.js`), so any change to that text means everyone with a locked table has to run it again.
- **It can be turned on later** for a table that already has an organiser. The rows stay.

- **Capital letters matter** in the two words, and the status has to be a text field.

In the code it's `source.lock`, and the settings are in `ui/supabase-lock.js`. **Tested on 1 Jan 2027:** `tests/supabase-rules.test.js` goes through who can do what in a real Postgres, with other settings too. `tests/browser/supabase.test.mjs` sets it up, tries to break it, and uses it on two devices. Both passed, the second one against Supabase's own software as well. Not on a real project.
**Not yet:** the example rows don't lock, so a maker sees it only after signing in.

## Step 3 in detail (built)
A fifth choice, **Goes with another table**, for lines, notes or a history. Each row belongs to a row in a table that's **Private, with an organiser**.

- **The maker picks** the other table, the field here that says which row, and the field there that it matches. App Builder guesses all three (a link field, or a name like `requestNo`).
- **Who sees what:** whoever can see the row can see what belongs to it.
- **Locking:** the rows lock when their row does, by its settings. The maker ticks the fields only an organiser fills in, such as `checked`.
- **Only add to it:** for notes or a history. The person and an organiser can add at any time, even after it's sent. Nobody changes or removes a row.
- **Removing a row removes what belongs to it,** in Supabase and on the screen.
- **A row can't move** to another one, or be added to one the person can't see.
- **Numbers that clash are solved here.** Supabase keeps its own row id, not the app's number. If an organiser sees two number 1s, the later one shows as another number, or as "PC-01 (2)", on that screen only, and its lines stay with it.
- **Saving in order:** a new row is saved, then what belongs to it, and only then is it sent, because sending locks it. If something in it is refused, it isn't sent, and the app says so. Rows of a log are saved last, and left out if the change they're about was refused, so a log never says something that didn't happen.
- **If the other table's lock changes,** its text to paste rewrites the rules of the tables that go with it.
- **Not yet:** rows that belong to a row that itself belongs to another. The example rows don't lock here either.

In the code it's `source.share = 'linked'` and `source.follow`. The settings are in `ui/supabase-linked.js`, the rules in `core/supabase.js`, and the saving in `TogetherRows` (`own-rows.js`). **Tested on 1 Jan 2027** in a real Postgres, and with three people signed in against Supabase's own software. The stand-in for Supabase in the browser tests keeps only one table, so there that test stops after the settings.

## Found while checking the code
- **Row numbers will clash.** An app that numbers its own rows (`id` 1, 2, 3) gives two submitters the same number, because neither can see the other's rows. The organiser then sees two number 2s, and lines joined by that number go to both. Step 3 solves this for tables that go with another. Joining any other tables by such a number still clashes.
- **The rules check is strict on purpose.** `rulesProblem` accepts exactly four known rules, so each new kind has to be added there. `lockedProblem` does the same for step 2's trigger.

## What has to come first
Nothing, for agreeing the design.

**Tried with Supabase's own software (1 Jan 2027):** its database, sign-in and API ran on this computer (`supabase/postgres` 17.6.1.176, `supabase/gotrue` v2.201.0, `postgrest/postgrest` v14.18, from Docker Hub). `tests/browser/supabase.test.mjs` passed against them: the setup text, **Try to break the rules**, and two browsers signed in at once, for all three kinds that share rows. It passed too when new tables start with no access. The address, the web gateway and the key were stand-ins.

**Before step 1 merges:** the same with a real project, on two real devices. A hosted project's gateway, key and settings are what's left to find out.

**Other open work.** Pull requests 107 and 126 don't touch the Supabase files, where most of step 1 goes. They do touch `player.js`, and 126 touches `catalog.js` and `LANGUAGE.md`, where the "is this an organiser?" part goes. So start with the database part, and do that part after they merge.

## What was tested (31 Dec 2026)
Postgres 16 on this computer, with a small stand-in for Supabase's sign-in. **Not a real project, not Supabase's own software, and not from an app.** Two submitters, Ana and Ben, and an organiser. All 23 checks gave the expected answer.
**Since then, for step 1 as built:** `tests/supabase-rules.test.js` runs App Builder's own setup text for all four kinds of table in the same kind of database, and Check it tells them apart and spots four ways of loosening them. It's skipped unless given a database, and the top of the file says how.
`tests/browser/supabase.test.mjs` goes through setup, three people and the app, with a stand-in for Supabase.

| Try | Step 1 | Step 2 |
|---|---|---|
| Ben reads, changes or deletes Ana's request, or adds one in her name | Stopped | |
| Ben makes himself an organiser | Refused | |
| The organiser reads everyone's requests, and answers Ana's | Works | Works |
| The organiser takes Ana's request as their own | Refused | |
| Someone who hasn't signed in reads anything | Refused | |
| Ana writes in her own decision | **Allowed:** this is the gap step 2 closes | Refused |
| Ana marks her own request Approved | Not tried | Refused |
| Ana changes, deletes or reopens a request she has sent | Not tried | Refused |

## To decide
| Question | Suggested | Why, and what it costs |
|---|---|---|
| Is step 1 the first step? | **Yes, chosen 31 Dec 2026** | It's the smallest one that keeps submitters apart. Real decisions need step 2 as well |
| One organiser role, or roles the maker names? | One | Two sides cover most apps. Named roles need a rule for each role and table, which is much harder to check |
| What is the role called? | Organiser | `supabase-plan.md` already uses it. Admin is the more usual word |
| Can an organiser change what someone sent, or only answer it? | Everything in step 1, then a choice in step 2 | Changing someone's figures without their knowing matters for money or marks |
| Does each submitting business share one sign-in? | Yes until step 4 | Simple, but nobody can tell which person in the business did something |
