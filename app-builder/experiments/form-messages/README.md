# Get new messages: a test

One button in the pottery owner's app that brings in new answers from their website's Google Form. It's a test of whether this works well enough to build into App Builder. **App Builder itself isn't changed.**

**Built into App Builder in 2.62.0** (Google Form answers, `../../README.md`). This page is kept as it was, for trying Google on its own.

Try it: https://tools.learningwaypoints.com/app-builder/experiments/form-messages/ (made-up messages), then **Try it with a real Google Form**. Google's sign-in works only at registered addresses: that one and `http://localhost:8765`.

**Where it's up to (29 Dec 2026):** **it works with real Google.** Matthew turned on the Google Picker API, signed in, picked his form's sheet, and its answer arrived in the app. A second answer came in by itself, without the first one again. Still to see: signing in again another day.

## How it works
- The owner signs in with App Builder's own Google sign-in, with the permission it already asks for (`drive.file`), and picks the sheet in Google's file picker. After that the app can open that sheet, and still no other.
- The sheet is read with the Drive API's CSV export, not the Sheets API. App Builder has the Drive API on already, so **only one new service is needed, not two** as the plan said. It gives the first tab only, and at most 10 MB.
- Only messages the app doesn't have are added. What the owner has changed is never written over.
- An answer to a question the app has no column for goes under "Also said", on its own line, so nothing a customer wrote goes missing.
- The sheet's id stays in this browser. No sheet or form address is in the repo.

## Found out with real Google
- The picker opened, the form's sheet was in it, and the app could read it. No API key is in the code.
- Google shows "Google hasn't verified this app" first, as App Builder's sign-in is in Testing. For business owners not to see it, the app has to be published in Google Cloud and pass Google's brand check.

## Still to find out
1. After an hour, or the next day, is it one press again, or does Google ask more?
2. App Builder's Google sign-in is in Testing, where Google says an OK lasts seven days. Does the sheet have to be picked again after that?
3. A form's answers have to be the first tab of the sheet. Are they, if the form was joined to a sheet that already existed?

## If it's built in
- **Long messages get cut off on a card**, as a card's text has a fixed height. Here there's room for about four lines. App Builder needs text on a card that grows to fit.
- A message the owner deletes would come back, as only the messages still in the app are looked at. It would need to remember what it has already brought in.
- Messages are matched by Google's Timestamp heading and its written time. A Google account in another language has another heading, and changing the sheet's date style would bring every message in again.
- App Builder's own `Import CSV … match = "timestamp"` stops with a problem when two people send in the same second, or when the owner has typed a line of their own into the sheet. `messages.js` handles both.
- `privacy.html` says App Builder only uses files it made. It would have to mention a sheet the person picks.

## Files
`messages.js` finds the new messages. `google.js` is Google, `pretend.js` a pretend one. `app.md` is the app (from `site-builder/plans/website-to-app/`, with Messages first); after changing it, run `node experiments/form-messages/make-app.mjs`.

Tests: `node --test experiments/form-messages/messages.test.js experiments/form-messages/page.test.mjs`
