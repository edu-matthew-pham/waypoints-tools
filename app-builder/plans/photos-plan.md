# Pictures in Supabase tables: plan

**Read from commit** `b55b9e1` (1 Jan 2027), the tip of pull request 128. It follows `roles-plan.md`, because who sees a picture depends on who sees its row.

## Where it's up to
Matthew asked for it on 31 Dec 2026: "Great can you plan and build photos in supabase". **It's built on `claude/project-thread-rb2h15`, on top of pull request 128, and not merged (pull request 132).** How it works, below, is an assistant's suggestion for him to agree or change.

**Left before it merges**
1. Pull request 128 merges first.
2. Try it with a real project, on a phone and a computer. Ask first.
3. Take in `main`, the next free version number, and its README entry.

## What it's for
An app where the picture is part of the record: a broken tap on a repair request, or the damage on a returned hire item. Until now a table in Supabase refused any column with pictures. **Sounds are still refused.**

## What the maker sees
- A picture column in a Supabase table works like one in any other table. Camera, Choose a photo and the row's form need no changes.
- The table's setup window has one more part, for its pictures. A table already set up gets a short text to run when a picture column is added.
- **Check it** also checks the picture rules, and names anything loosened.
- **Try to break the rules** also tries to open, add and delete the other person's picture. It uses a tiny one and deletes it.

## How it works
- Each table gets one private bucket in Supabase Storage, `<table>_photos`. It takes JPEG, PNG, WebP and GIF, up to 5 MB each. The app makes large photos smaller first.
- The row holds only where the file is: `photo:<row>/<file>.jpg`. Names of built-in pictures, such as `star`, stay names.

| Who can | Rule |
|---|---|
| See a picture | Whoever added it, an organiser if the table has one, and anyone who can see its row |
| Add one | Anyone signed in, as themselves only |
| Change one | Nobody. A new picture is a new file |
| Delete one | Whoever added it or an organiser (anyone signed in, if people edit each other's rows), and only once no row uses it |

- **Locking needs nothing new.** Once a row is locked it can't point at another file, the file can't be changed, and it can't be deleted while the row uses it. So `lockBody` and `followBody` are unchanged, and tables already set up don't need to run them again.
- **Rows that are private until they're sent** (`lock.hide`, `roles-plan.md`) keep their pictures private too. An organiser gets a file only while they can see its row. Turning the setting on later rewrites the picture rules for the table and those linked to it.
- The file is sent before its row. If it's refused, only that change is undone. With no internet it waits, like any other change.
- A picture is fetched when something first shows it, four at a time, and kept only until the person signs out or closes the app.
- A picture that's replaced or removed is deleted from Supabase after the row is saved, and later still if Undo could bring it back.

## Turned down
- **Keeping the picture inside the row.** It needs no new rules, and deleting the row deletes it. But photos would soon fill the free database, which is smaller than the free file space, and a full database stops taking any changes at all.
- **Public links.** Anyone with the link could open the picture.
- **One bucket for every table.** Loosening one table's rules could open them all.

## What it doesn't do
- **Some files can be left behind,** using space with no row: when the maker deletes a person or a table inside Supabase, when the page closes before tidying up, when someone deletes a linked row holding an organiser's picture, and when an organiser removes someone's row from a table whose rows are private until they're sent.
- Anyone signed in to the project could upload files that no row uses. Others can't see them, but they take up space. (In a table where people edit each other's rows, anyone signed in can see every file.)
- Pictures are fetched again on each visit, which counts towards the project's monthly download limit.
- A play link still shows the example rows.

## What was tested
**With Supabase's own software on this computer** (its database, sign-in, API and file storage), never a real project:
- Two people and a private table: set up, checked, tried, a picture taken, seen again after signing back in, and printed. The second person couldn't open, list, link to or delete it.
- Three people and a table with an organiser and a lock, each in their own browser: the organiser sees the picture, the other submitter doesn't, and neither of them can swap it once the row is locked. When the organiser removes the row, its file goes too.
- Straight to Storage: overwriting, a wrong kind of file, one over 5 MB, and no sign-in were all refused.
- The older Supabase tests still pass against the same software.

**In Postgres:** App Builder's own setup text for every kind of table, and loosened rules that Check it has to spot (`tests/supabase-rules.test.js`).

**Not tried:** a real project, a real phone's camera, Safari, a slow connection, or a table with hundreds of pictures.

## Run Supabase's software here
It needs Docker and `psql`. `. tests/supabase-here.sh start` starts it, and the top of that file has the rest. GitHub's run uses the stand-in, so the test with three people is skipped there.

## Where it is in the code
- `core/supabase.js`: the rules, their setup text and their check (`photoPart`, `photosProblem`). `source.photos` lists the columns whose rules are set up.
- `row-photos.js`: fetching, sending and deleting files for one person. `supabase-client.js`: the web requests.
- `own-rows.js`: sending a picture before its row, and tidying up after. `core/media.js`: `bringLater`, for a picture that isn't here yet.
- `rules-trial.js`: `tryPicture`. Tests: `tests/supabase-photos.test.js` and `tests/browser/supabase-photos.test.mjs`.
