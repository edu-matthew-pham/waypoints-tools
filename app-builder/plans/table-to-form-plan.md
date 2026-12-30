# A form from a table, and three ways to edit a screen

## Where it's up to (31 December 2026, Sydney time)
**Approved.** Matthew on version 5: "I think that's ok but make a form to this table button I assume is shared rather than only one tab?" It was taken as a yes to building and to the wording, with that button in every view.

1. **Make a form from a table:** live, App Builder 2.86.0.
2. **Text view:** pull request 119, 2.87.0. Finished on its branch, waiting for its tests.
3. **Objects view:** next. Check pull request 119's branch first, in case it has been started.

Mock-up: `table-to-form-mockup/index.html` (open it in a browser). Older versions are in `earlier/`.

## What he asked for, in order
- "Should there be a table to form workflow too?", "like configuring w google form with table view ti setup at first".
- A text view toggle, with the form in sight, or a toggle on a phone. The form should "just be automatically" made in Design.
- Objects should "just be a view like design view", not only for a table or a form.
- "better still daunting for non devs though".
- "you seem to be flip flopping between ideas instead of combining". So version 5 keeps them all.
- In Text view, highlight the parts people are expected to fill in or change.

## The design
- **The simple way first.** The form is made straight onto the screen, and asks one plain question at a time on the box itself. A box shows two or three settings, with the rest under More.
- **Design, Objects and Text view work on any screen,** and what's selected stays selected. The screen sits beside the others on a laptop, and is one tap away on a phone.
- **Objects** has a line for each object on the screen, with the settings they share. Narrow it to one kind to see that kind's own settings. **Change all** changes a setting on every line shown. It's optional, and starts as what each thing says.
- **Text view:** underlined is yours to change, a dashed box still needs filling in, and tapping one offers what fits. Sizes and positions are hidden unless asked for.
- **Make a form to change this table, and Make a table from them, are in all three views.**

**Wording in that yes:** Objects, More, All settings, Kind, a Label for a Dropdown, the questions on the boxes, and the two lines that explain the highlights. *Grid* and *Box* are already parts in App Builder, so don't use them for a view.

## Matching boxes to columns: built
Its mock-up is `table-to-form-mockup/matching-boxes-built.html`. It went live as 2.83.0 (matching boxes, a missing column, a table from a form), 2.84.0 (showing the records) and 2.85.0 (a Text that works out its own values, and a Summary row). He agreed the names **Label** and **Summary row**. He wanted the records shown any way people like, "not a single format".

Not tried yet: by Matthew, on a real phone, or by an AI writing an app.
