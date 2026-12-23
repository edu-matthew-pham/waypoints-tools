# Show more

## Where it's up to

**Started (24 Dec 2026)** · Matthew approved Basics onwards in Add → Elements, several simple children (paragraphs, images, lists and links), native HTML only. Working on `site-builder-show-more`; no merge until approved. Keep text-reader and prompt changes small, and leave ai-window.js alone.

**First piece built** · Native part, Basics, settings, HTML, text forms and conversion implemented; targeted existing unit tests passed (44). Browser and regression checks next. Version candidate 0.46.0; saved format 13 prevents old tools silently discarding the new part.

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
