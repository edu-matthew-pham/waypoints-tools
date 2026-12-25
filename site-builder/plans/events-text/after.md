# Plan: `After` under another event

**Where it's up to:** built on 26 Dec 2026, on Matthew's go-ahead, as App Builder 2.17.0. **Waiting for Matthew:** a try, and a yes to merge. The idea and the word `After` are agreed. The details below are *suggested*, and are how it works on the branch.

**What it's for:** doing something a set time after a click, such as turning a card back over. Today that takes a variable that counts down.

```
## Card clicked
- Card.face = "up"
### After 2 seconds
- Card.face = "down"
```

## The form
**`After` is the one word that says "wait".** What follows says what it waits for.

| Line | Waits for | When |
|---|---|---|
| `### After 2 seconds` | A time | **This release** |
| `### After Songs loaded` | Something finishing | **Reserved.** Not built yet |
| `### After Songs failed` | Something going wrong | **Reserved,** with the one above |

**This replaces a bare `### Songs loaded` underneath.** It's better, for three reasons:
- You can see that the lines wait, without knowing which words are triggers.
- `After` means once. A bare trigger underneath could mean once, or every time from then on.
- Nothing else uses the form. App Builder's reader refuses `After Songs loaded` today, so no old text changes meaning.

**How it fits the standard:** `After 2 seconds` is already one of the timing lines. For the reserved form, `After` goes in front of a whole trigger, the way `Once while` goes in front of a check. No new shape is needed.

**At the top level** nothing changes. `## After 2 seconds` still counts from when the screen starts, and `## Songs loaded` stays as it is. `## After Songs loaded` would say the same thing twice, so it's refused.

## The rules
1. **It starts counting when the event above it runs,** after that event's own actions. Nothing above it pauses.
2. **It runs once for each time that event runs.** Three clicks are three waits.
3. **It keeps what the event above picked:** the clicked copy, and the row or item of a loop. A copy that has been destroyed since is skipped.
4. **Values are read when the time is up.** So are any checks: `### After 2 seconds and score > 3` looks at the score then.
5. **Changing screen cancels it,** and so does stopping the app.
6. **Two under one event both count from that event.** One under another counts from when the first one finishes.
7. **The number can be 0 underneath,** and can use a loop's `index`, so `### After index seconds` does one more each second.
8. **It can only go under something that happens once:** a trigger, or `Once while`, at any level above it.

### What it refuses, and what it says
| Written | Message |
|---|---|
| Under a plain check or `Every tick` | This would start a new wait many times a second. Put it under a trigger, or start the check with `Once while` |
| `### Every 2 seconds` | `Every` goes in an event of its own. Under a click, each click would add another that never stops |
| In a function | A function can't wait. Put `After` under the event that calls it |
| `### Else` straight after it | Else follows a check, not a wait |
| `### After Songs loaded`, and a bare `### Songs loaded` | Not ready yet. Use `## Songs loaded` as an event of its own |

## What changes
- **`event-core/events.js`:** allow a timer underneath, with the limits above.
- **`event-core/runtime.js`:** a list of waits, each with its event, its picks and when it's due. App time only moves while there's a timer, so waits have to count as one. Changing screen clears them.
- **App Builder's editor:** **After … seconds** can be added to a sub-event, only where it's allowed. The reader already read the line. It was the check that refused it.
- **`event-core/LANGUAGE.md`:** the rule, the two reserved forms, and `After`'s purpose: "One time, this long after the event it's under, or after the screen starts". `- Wait 2` stops being reserved.
- **The guide and the AI instructions:** one example, the card.
- **Version:** App Builder 2.17.0. Text stays at `- event text: 3`, as older text means the same.
- **Site Builder:** no change to Behaviour, which has no timers. It's rebuilt, because it carries the shared code.

## Testing
**Passed on 26 Dec, in unit tests and Chromium:** everything below except the last line. A phone hasn't been tried.

- Two cards clicked a second apart each turn back in their own time.
- The card is destroyed, or the screen changes, before the time is up.
- Two side by side, and one inside another.
- Under `Once while`, inside `For each`, and each refusal above.
- Text to blocks and back, saving and opening, and an older project with timers.
- An app exported as a file, and on a phone.

## Left for later
| | What it needs first |
|---|---|
| **`After Songs loaded`** | The engine has to know which event asked for the load, or any load of Songs would set it off |
| **`After Songs failed`** | A failed load has to tell the events. It doesn't today. When one of the two happens, the other stops waiting |
| **Long chains** | Each step nests one level deeper, and functions can't wait |
| **Several things at once** | No form yet |
| **Cancelling a wait early** | Leave it out until an app needs it. A check when the time is up does the same job |
