# Show more

## Where it's up to

**Finished, merged and live** · Matthew approved the branch `d5c94aa`. Release 0.46.0 merged as `634f5f9` on 24 Dec 2026. Basics onwards; paragraphs, images, lists and links inside. Native disclosure, no page scripts or events. Saved format 13 prevents older tools silently dropping the new part. The text form and prompt use the existing reader/writer, with no changes to ai-window.js.

**Checked locally** · Targeted unit, conversion, levels, CSS and disclosure browser tests passed. Chromium mouse, emulated touch, Tab/Shift+Tab, Enter/Space in Preview and both link modes; selecting a child reveals it in editing; independent start states, undo/redo, reload, typed page, long disclosure refits Preview, offline HTML with scripts disabled. Find a class and a details/summary CSS rule work. All six 0.45.0 starter exports plus an old typed details page reopened with identical generated files. Real touch hardware, Safari and actual screen reader announcements still need trying. Full GitHub branch run 51456903532 and main run 51463253515 both passed (216 unit and 208 browser tests each). Publish run 51463253674 passed; live HTML exactly matched the release build. In a fresh Chromium session, Basics → Add → Show more → Preview opened and closed without page errors.

[Closed screenshot](show-more-screenshots/closed.png) · [Open screenshot](show-more-screenshots/open.png)

## A learner’s first hint

| Outline | Page · closed | Settings |
|---|---|---|
| **Show more** | ▸ Need a hint? | Label · Need a hint? |
| ↳ Paragraph | | Start open · No |

| Page · after opening |
|---|
| ▾ **Need a hint?** |
| Start by doubling the number of teams. |

Add it on the page or where a paragraph fits. Start with a meaningful editable summary and one paragraph. Allow paragraphs, images, lists and links inside. Keep the summary first, plain text and non-empty. Keep the browser’s marker and focus ring. Selecting a child in Outline reveals it while editing. Only **Start open** writes the boolean `open` attribute. Trying it never changes the saved start.

## Other ways in

- **Typed pages** · Keep the learner’s HTML untouched. Let native disclosures work in Preview and shared views. The current editing cover can intercept clicks. Ensure it lets visitors reach the actual summary in Preview, including by Tab, Enter and Space. No scripted toggle or extra ARIA.
- **Turn into parts** · Convert only a supported details element with one leading plain-text summary, supported children and attributes that round-trip, including `open`. Keep the entire element as Custom HTML with a reason if it uses features such as grouped disclosures, nested details or rich summary markup. Preserve the original typed page.
- **Create with text / AI** · Extend the shared text forms, reader, writer and copied prompt together. Keep existing access restrictions. Suggest this for FAQs and hints. Omit `, open` for closed. Reject missing labels or invalid children with the line number before replacing a site.

Suggested text example for an initially open hint

```text
- Show more, open: Need a hint?
  - Paragraph: Start by doubling the number of teams.
```

**Check before release** · Try both start states, multiple independent hints, keyboard, touch and screen reader announcements. Check undo, save/reopen, conversion fallback, text round trips, both link modes and offline export with scripting disabled. Check that toggling refits Preview and that unchanged sites export as before.
