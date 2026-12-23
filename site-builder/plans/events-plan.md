# Page events in Site Builder

## Where it's up to

Waiting for Matthew: should the page reveal an explanation, but leave even a single marked answer to an embedded app? Planning only. Agree the boundary before mock-ups or release design.

## Direction from Matthew

Site Builder owns the page. App Builder handles logic and data. No “every tick”. Export readable JavaScript. Custom JavaScript is a separate job.

**Leaning towards** an optional Behaviour tab, off by default, with App Builder’s event sheet approach and the shared engine in `event-core/`. Pick by id or class. Events add, remove or toggle classes and CSS controls the look. Keep the target (`.club-banner`) distinct from a temporary state (`.is-open`), as in the [CSS plan](https://github.com/edu-matthew-pham/waypoints-tools/blob/site-builder-custom-css/site-builder/plans/custom-css-plan.md#leave-room-for-events).

## Suggested boundary

Can the author point to the content already on the page and show what changes? Keep that in Site Builder. If the tool needs to interpret an answer, calculate a result or keep a record, embed an app. Remembering which panel is open is fine.

| Visitor’s task | Where | Why |
|---|---|---|
| Open the school menu on a narrow screen | Site | These are the page’s own links. They already wrap, so collapsing them is optional. |
| Reveal a hint under a maths problem | Site | The hint is already written. A native HTML disclosure can do this alone. |
| Switch between tabs for Friday and Saturday at a festival | Site | Both programmes are on the page. A tab needs keyboard and focus behaviour as well as a change of colour. |
| Highlight every wheelchair-accessible venue on a guide | Site | One control can highlight several existing cards across the page. The author has already marked the venues. |
| Show “Bring a helmet” beside a cycling sign-up form | Site | Reveal a prepared reminder. Preview only simulates Send. Never claim a booking succeeded without confirmation from a service. |
| Pick an answer and find out whether it is correct | Embedded app | Even one marked question needs an answer key. A “Show answer” button for self-checking stays on the page. |
| Choose tickets and see the family total | Embedded app | Quantities and prices feed a calculation. The price list itself can stay on the page. |

**Recommendation.** Wait for trial evidence before building. Menus and hints alone justify simple accessible parts. A sheet earns its place when learners want one control to change several parts of their own page, or want to learn how events and CSS work together. An embedded app controls its own contents. Moving the whole guide into it just to highlight cards would lose the point of building the page.

App Builder already lets learners pick objects in a live preview and see the matching row light up. That teaching benefit comes with a cost here. Site Builder’s Button goes to a link, Preview blocks page scripts and a class change alone cannot make tabs accessible. These examples describe ownership, not a release list.
