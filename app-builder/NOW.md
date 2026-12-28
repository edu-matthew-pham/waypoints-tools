# App Builder now

Paused at 16:30 on 28 December 2026, Sydney time. No one is working on App Builder until Mr Pham restarts it. Check each PR's state on GitHub first, since this page can be out of date.

## Live (App Builder 2.33.0)

Music, the Piano, the fixes to five templates, Flips (PR 45), One chosen in Site Builder, the pretend users template and the behaviours lesson.

## Approved by Mr Pham, not merged

Merge in this order. Each one takes in main after the one before, takes the next free version number, rebuilds both tools, and passes the full GitHub run on its last commit.

1. **PR 48, Suggest an idea** (2.34.0, Site Builder 0.71.0). Its GitHub tests were still running at the pause.
2. **PR 49, Jam Pad uses the Piano** (2.35.0). It also fixes two Piano browser tests that fail on main ("Piano: added from Add object" and "Piano: two fingers play two notes").
3. **PR 50, templates menu by topic, and Make a Tune**. It says 2.34.0 and needs the next number, likely 2.36.0. Left to do:
   - Merge main. It conflicts now, mostly in built files, so rebuild those rather than edit them.
   - `src/templates.js` puts Jam Pad in the music group with `{ ...jamPad, tier: 'music' }`. After PR 49, set the tier in `src/templates/jam-pad.js` instead.
   - The Make a Tune browser test failed on GitHub because it read the tune too early. That is fixed and passes here, but GitHub hasn't run it since.
   - Update or remove this page.

## Built, waiting for Mr Pham to try, not approved to merge

- **PR 51, Duplicate copies what's inside a container** (says 2.33.1, needs a new number). Its GitHub tests were still running at the pause.
- **PR 40, shared rows in the maker's own Supabase project**, with the book club app (draft).

## Ideas, not agreed

- Try App Builder on an iPad and in Safari.
- A flashcards or memory game lesson.
- Then the behaviours Marks where you are, Can be reordered and Appears on scroll.
