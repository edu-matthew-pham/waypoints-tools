# Show more

## Where it's up to

**Matthew’s choices before a build** · Offer this in Basics or wait for Components? Allow several parts inside or just a paragraph? I suggest Basics and several simple parts so a hint can include a picture or list.

**Agreed** · Plan a standalone Show more part using native HTML `<details>` and `<summary>`. No events or JavaScript required. No build approved.

**Suggested** · Put **Show more** in **Add → Elements**, after Button, from **Basics** onwards. It works independently of Behaviour and custom CSS. Use it when the label sits directly above its content. Use [a page event](events-plan.md) when a separate control acts elsewhere.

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
