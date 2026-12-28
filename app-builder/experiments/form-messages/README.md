# Get new messages: a test

One button in the pottery owner's app that brings in new answers from their website's Google Form. It's a test of whether this works well enough to build into App Builder. **App Builder itself isn't changed.**

Try it: https://tools.learningwaypoints.com/app-builder/experiments/form-messages/ (made-up messages), then **Try it with a real Google Form**. Google's sign-in works only at registered addresses: that one and `http://localhost:8765`.

**Where it's up to (29 Dec 2026):** works with made-up messages, and with a stand-in for Google in the tests. **Not tried with real Google yet.** Matthew has to turn on the Google Picker API first.

## How it works
- The owner signs in with App Builder's own Google sign-in, with the permission it already asks for (`drive.file`), and picks the sheet in Google's file picker. After that the app can open that sheet, and still no other.
- The sheet is read with the Drive API's CSV export, not the Sheets API. App Builder has the Drive API on already, so **only one new service is needed, not two** as the plan said. It gives the first tab only, and at most 10 MB.
- Only messages the app doesn't have are added. What the owner has changed is never written over.
- An answer to a question the app has no column for goes under "Also said", so nothing a customer wrote goes missing.
- The sheet's id stays in this browser. No sheet or form address is in the repo.

## To find out with real Google
1. Does the picker open without an API key? Google's guides list one. If it's needed, there's a box for it under **Something not working?**
2. Is the form's sheet in the picker, and can the app read it once it's picked?
3. After an hour, or the next day, is it one press again, or does Google ask more?
4. App Builder's Google sign-in is in Testing, where Google says an OK lasts seven days. Does the sheet have to be picked again after that?
5. A form's answers have to be the first tab of the sheet. Are they, if the form was joined to a sheet that already existed?

## If it's built in
- A message the owner deletes would come back, as only the messages still in the app are looked at. It would need to remember what it has already brought in.
- Messages are matched by Google's Timestamp heading and its written time. A Google account in another language has another heading, and changing the sheet's date style would bring every message in again.
- App Builder's own `Import CSV … match = "timestamp"` stops with a problem when two people send in the same second, or when the owner has typed a line of their own into the sheet. `messages.js` handles both.
- `privacy.html` says App Builder only uses files it made. It would have to mention a sheet the person picks.

## Files
`messages.js` finds the new messages. `google.js` is Google, `pretend.js` a pretend one. `app.md` is the app (from `site-builder/plans/website-to-app/`, with Messages first); after changing it, run `node experiments/form-messages/make-app.mjs`.

Tests: `node --test experiments/form-messages/messages.test.js experiments/form-messages/page.test.mjs`
