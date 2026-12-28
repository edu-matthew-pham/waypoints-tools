# A form that works, with a Google Form and its sheet

> People fill in the form on the website. The answers arrive in the maker's own Google Sheet, which visitors can't see.

## Where it's up to
**28 Dec 2026** · **Built as 0.72.0.** On 28 Dec Matthew asked for work to carry on without supervision, and said it can merge as long as no existing functionality is lost.
**Waiting for Matthew:** the real ready-made form, and a copy made from a school account (**Next test**). That adds the easiest setup, **Help me make one**. Nothing else needs it.
**Not tested yet:** the built version with a real Google Form (its page sends the same way as the test page that worked), collected emails, Limit to 1 response, a school account's form, a school network, Safari and iPads.

**What was built, and where it differs from the mock-up** (small choices, all easy to change)
- **The first question is what visitors should see:** a button that opens the Google Form, or the boxes on the page. The mock-up asked **Help me make one** or **I already have a Google Form**, but there's nothing to copy yet. When there is, it goes first.
- **Nothing changes until the window is finished.** Choosing A Google Form opens the window, and closing it leaves Nowhere. The mock-up had a "not connected yet" state in between, which was one more thing to explain.
- **The settings link to the Google Form,** so anyone can check whose it is. Opening a copy from a link also says the form still sends to the first maker's.
- **With a button, Send becomes "Fill in the form"** unless the maker had changed it. The boxes are kept, in case they go back.
- **As text:** `@answers go to: <link>` under the Form line. The pre-filled link already says which question is which, so one line is enough. *Turned down:* a number beside each box, which nobody could read.
- **Removing a field and adding another** can't mix two questions, as a new field starts with no question.
- A typed page's form turns into the Form part whether it was written by this version or an older one.

**Direction (Matthew, 25 Dec)** · Google Forms and Sheets come first. Only the person who made the site can see the sheet. He has something working with Vercel too,
which may be a later option.

## Decided
- **25 Dec 2026 · A finished website's form with nothing connected pretends, and says so:** "This form isn't connected yet, so nothing was sent." *Why:* no answers end up in the page's address, and it's honest
  with visitors. *Turned down:* leaving it as it is now, and adding a "your own address" choice now.

## Why
Site Builder's **Form** part looks real but doesn't send anywhere. On an exported site, Send reloads the page with the answers in its address, such as `?your-name=Zed&email=…`
(fault 1 in `site-builder-test-report-4.md`). `publish.html` tells people to use a button that opens a Google Form instead, so the form they designed can't be used.

## How it could work (suggested, to be tested)
1. The maker makes a Google Form with matching questions, and links it to a sheet.
2. In the Form part's settings, they paste the form's pre-filled link. Site Builder matches its questions to the form's fields.
3. The exported page has an ordinary HTML form: `method="post"`, Google's address in `action`, and Google's question names (`entry.123`) on the boxes. No JavaScript.
4. The visitor presses Send and sees Google's own confirmation page.

**The sheet stays private.** Visitors only ever get the form, so nothing in the site links to the sheet, and the maker never pastes its address. That's different from the shared rows
test, where the app has to read its sheet.

## Brief for the chat (orchestrator, 25 Dec 2026)
**For** Claude, in a new chat. Read `app-builder/plans/shared-prototype-plan.md` first, and `app-builder/experiments/shared-rows/` on the branch `app-builder-shared-rows-test`.
It already reads a pre-filled link and sends to a form, so reuse what fits.

**1. Test it with real Google, before designing anything.**
- Make one bare page with a plain HTML form in `site-builder/experiments/google-form/`, with a made-up site around it.
- Matthew makes the Google Form and its sheet, as an assistant shouldn't use his account. Give him short steps, and ask once for everything you need.
- Find out: does a plain form post arrive, and what does the visitor see? What happens with a missing required answer, a wrong email and an odd choice? Does it work from a real website and from
  a file opened on the computer? Do short answer, paragraph, email, dropdown, tick boxes and choices all work?
- Check that someone with only the website can't open the sheet or see the form's summary of answers. Say which Google settings that depends on.
- Find out what happens if the form asks people to sign in, collects emails, or belongs to a school account.
- **This way of sending is widely used but isn't an official Google feature.** Check Google's current help pages, and say so plainly in the plan.

**2. Mock up the settings and the setup.** At 1366 × 768, with the real Site Builder around it:
- **Where answers go**, in the Form part's settings. *Suggested:* **Nowhere (pretend)** and **A Google Form**.
- Pasting the link and matching the questions, including one that doesn't match and a field added later.
- What Preview and a shared link do. *Suggested:* they stay pretend, and say where the real form will send answers.
- What an exported form does when nothing is connected. Pretend, with nothing in the address (see **Decided**).

**3. Say how App Builder could use the same thing,** such as an action that sends answers to a Google Form. Suggest which parts belong in `shared/`. Don't design it in full.

**Keep to these**
- No server, no accounts of ours, and no passwords or keys in the page.
- **Real people's details.** The setup says who can see the sheet, suggests asking only for what's needed, and suggests that a teacher owns the form when students are making the site.
- Typed HTML stays as it was written.
- Use made-up answers in every test and screenshot. The repo is public, so don't commit Matthew's form link.
- Don't change `src/`. The Behaviour chat is changing how pages save, preview and export, so this is built after that merges.

**How to work.** Branch `site-builder-google-form`, from `main`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
Stop when Matthew has the test results, the mock-up and only the choices that are really his, one at a time, each with your suggestion.

## Setting up the test
Matthew makes these, and no address goes in the repo. Menus can move, so the names may differ a little.

**1. The main form,** in a personal Google account
1. Make a blank form with six questions:
   - `Your name`: Short answer, **Required** on
   - `Email`: Short answer, then its three dots → **Response validation** → **Text** → **Email**
   - `Message`: Paragraph
   - `Which day`: Dropdown, with Thursday and Friday
   - `What will you bring`: Checkboxes, with Seeds, Gloves and Snacks
   - `How did you hear`: Multiple choice, with Poster and Friend
2. **Settings:** don't collect email addresses, and leave **Limit to 1 response** and **View results summary** off.
3. **Publish,** with **Anyone with the link** able to respond.
4. **Responses → Link to Sheets,** a new spreadsheet. Don't share the spreadsheet.
5. Three dots → **Pre-fill form.** Type each question's own name as its answer, pick anything in the last three, then **Get link** and **Copy link.** If Google won't take `Email` as an
   email, type `email@example.com` and say so: it decides how matching can work.

**2. Three copies of it** (three dots → **Make a copy**). Change one setting in each, then publish it to anyone with the link
- **Signed-in emails:** Collect email addresses → **Verified**
- **Typed emails:** Collect email addresses → **Responder input**, and turn on **View results summary**
- **One each:** **Limit to 1 response** on

**3. If it's allowed, a form from a school account,** with one Short answer question. Leave its settings as they come, as those are what's being tested.

**Why the shared books form can't be used here:** its sheet has to be open to anyone, and this test checks that the sheet stays private.

**Running it:** `node make.mjs <public link>` writes the page into `out/`, which git ignores. `node try.mjs <public link>` then sends made-up answers and says what a visitor sees.

## Results so far (25 Dec 2026)
One real form, open to anyone, with nothing required yet. The visitor wasn't signed in. "Accepted" means Google said "Your response has been recorded".
**Matthew's sheet had all six accepted answers,** each in the right column and within the same few seconds. Line breaks and curly quotes arrived whole, and two ticks share a cell as `Seeds, Gloves`. The two
refused ones left no row.

| Sent | What happened |
|---|---|
| Everything filled in, from a website address (a made-up one, `pine-club.example`) | Accepted |
| The same, from a file opened on the computer | Accepted |
| Nothing filled in, as nothing was required | Accepted, as an empty answer |
| `not an email` in Email, with no check set on the question | Accepted. The form only checks an email if the maker sets that up |
| A required name left out | **Not saved** (error 400). Google's own form shows "This is a required question" |
| `not an email`, once the email check is on | **Not saved** (error 400). Google's own form shows "Must be a valid email" |
| A dropdown or tick box choice the form doesn't have | **Not saved** (error 400). The visitor lands on Google's own form, which says "The question has changed. Please review your response." |
| An extra question the form doesn't have | Accepted. The visitor isn't told anything was extra |
| The answers summary, asked for signed out | Refused |
| The sheet, opened signed out by its normal address and four ways to read or download it | Refused every time (error 401) |
| The form's editing address, opened signed out | Sent to the public form instead |

**After a mistake,** Google's page carries the visitor's answers with it, so its boxes should be filled in. Not seen yet: Google's styles and scripts were blocked where this ran.

**The pre-filled link gives everything matching needs.** All six ids were right. Typing each question's name works for typed questions. Dropdowns, tick boxes and choices only give back the option
picked, such as `Thursday`, so those need matching by option or by order. The Email question had no check on it, so whether `Email` is accepted there is still open.

**A mistake people will make:** the first link Matthew pasted was the pre-fill page's own address, ending in `/prefill`. The setup should recognise it and say to press **Get link**, then **Copy link**.

## What's known before the test (24 Dec 2026)
- **Not official.** Google's help covers sharing the form's link, emailing it and embedding it ([Publish & share your form](https://support.google.com/docs/answer/2839588?hl=en)). In the pages
  read, nothing mentions sending answers from a form of your own, so Google could change it without notice.
- **The sheet has its own sharing.** The form's collaborators get access when it's made, and later changes to the form's sharing don't carry over
  ([Choose where to save form responses](https://support.google.com/docs/answer/2917686?hl=en)).
- **View results summary** lets anyone who can respond see the answers, so it has to be off. On one of our own forms, someone signed out who asked for the summary was refused.
- **Matching needs the pre-filled link.** Test tools can read a form's questions from its public page, but a website isn't allowed to.

## The mock-up (25 Dec 2026)
In `google-form-mockup/`: the real Site Builder, with the new settings put in as it's built. Nothing in `src/` changed. Everything here is suggested, except picture 7, which is agreed.
`node plans/google-form-mockup/build.mjs <page.html>` makes it, and `shots.mjs` clicks through it, checks it and takes the pictures.

**Version 2, after Matthew's feedback:** the first setup window showed everything at once. It made sense to him as a developer, but "many students and adults might find that page daunting". Now there's one small
step at a time, and the old window is only for people who ask for it.

| Picture | What it shows |
|---|---|
| [1](google-form-mockup/1-nowhere.jpg) | **Where answers go**, starting at **Nowhere (pretend)** |
| [2](google-form-mockup/2-choose.jpg) | Two choices: **Help me make one**, or **I already have a Google Form** |
| [3](google-form-mockup/small-steps.jpg) | **Help me make one,** in 4 steps: copy our ready-made form, publish it, paste its ordinary link, try it. Each has a sketch of where to press. A wrong link says what to do |
| [4](google-form-mockup/4-connected.jpg) | Connected, with a field added later. It goes in a spare question, so there's nothing more to set up |
| [5](google-form-mockup/5-my-own-form.jpg) | **I already have a Google Form:** paste any link to it, and the form on the page [becomes a button](google-form-mockup/5-my-own-form-button.jpg) that opens it |
| [6](google-form-mockup/6-preview.jpg) | Preview pretends, and says what Google would get and what the visitor would see |
| [7](google-form-mockup/7-not-connected.jpg) | A finished website with nothing connected (agreed) |
| [8](google-form-mockup/8-shared-link.jpg) | A shared link pretends too, and says the finished website uses a Google Form |
| [9](google-form-mockup/9-match-your-own.jpg) | The first window, now behind a small link in 5: keep your own boxes and match them by the pre-filled link |

### Next test: make the real ready-made form
Not tried yet. The sharing steps come from the [guide in Google's help community](https://support.google.com/docs/community-guide/386997430/how-to-share-a-google-form-so-that-others-can-make-a-copy-of-it?hl=en).

**Which account:** Matthew chooses. *Suggested:* a personal one he'll keep, not a school one, as a school may block sharing outside. People who copy the form may see the owner's name.

**1. Share a folder.** In Google Drive, make a folder, such as `Site Builder forms`. Right-click → **Share** → General access → **Anyone with the link**, as **Viewer**.

**2. Make the form inside that folder** (New → Google Forms → **Create and share**). Call it `Contact form`, with these ten questions in this order:

| Question | Kind |
|---|---|
| `Your name` | Short answer |
| `Email` | Short answer |
| `Message` | Paragraph |
| `Extra 1` to `Extra 7` | Paragraph, seven of them |

- **Required** off for all ten, and no response validation. An unused spare question that's Required would stop every answer from saving.
- In **Settings**: Collect email addresses **Do not collect**, Limit to 1 response **off**, View results summary **off**.
- Don't add a sheet, and don't publish it. The copies get published, not this one.

**3. Get the copy link.** In the form's address, change everything after the long id, from `/edit` on, to `/template/preview`.

**4. Copy it from a school account.** In a private window, sign in to the school account and open that link. Press **Use template**, then **Publish** the copy, letting **Anyone with the link** answer. Copy its link.

**What to write down:** did the link open? Was there a **Use template** button? Could **Anyone with the link** be chosen? Did anything offer to change the original?

**Then the assistant checks:** the original can't be opened for editing signed out, the copy has the same question numbers, and answers reach it without a sign-in.

**Once this form is used, don't delete and remake its questions.** New ones get new numbers, and connected sites would lose those answers.

### The ready-made form
**The idea:** we make one Google Form with `Your name`, `Email`, `Message` and seven spare questions, `Extra 1` to `Extra 7`, none required and with the right settings. People copy it. Every copy keeps the same question
numbers, so Site Builder already knows them and only needs the copy's ordinary link. Visitors never see the spare questions. The maker can rename `Extra 1` to `Phone` in Google.

| Question | Answer so far |
|---|---|
| Does a copy keep its question numbers? | **Yes.** Matthew copied the test form with **Make a copy**. All six numbers, every choice, Required and the email check were the same. The page made for the first form, with only the address changed, sent an answer to the copy, and Google said it was recorded. One copy, in the same account |
| Can people copy a form without being able to change ours? | Yes, says a [guide in Google's help community](https://support.google.com/docs/community-guide/386997430/how-to-share-a-google-form-so-that-others-can-make-a-copy-of-it?hl=en): keep the form in a Drive folder shared as **Viewer**, and end its address with `/template/preview`, which shows **Use template**. Not tried |
| Do the settings and published state come across? | A copy has to be [published again](https://formnx.com/google-forms/copy-a-form), and doesn't bring a linked sheet. Question settings came across. No sign-in was asked for once it was published |
| Can a school account copy a form from outside the school? | Not known |
| Does renaming a question keep its number? | Yes, says [one guide](https://zunoform.com/google-forms/prefilled-link). Not tried |

**If Google ever changes that,** the easy way becomes the button (picture 5), and keeping your own boxes needs the pre-filled link, one step at a time.

**Why it's like this**
- **No sheet in the setup.** Answers are already in the form under **Responses**. Making a sheet is one press there, for anyone who wants it.
- **The last step is a real check.** Site Builder can't see a form's settings or read its reply, so the maker sends a made-up answer and looks. **It isn't there** covers the likely reasons.
- **The short `forms.gle` link can't be used to send to,** and a web page can't look up where it goes. The button can use it.
- **The teacher's part is said in step 1,** where it matters, not in a list of warnings.
- **A field is tied to its question by Google's number,** so renaming it on the page doesn't break anything. A field with no question has no `name` in the code, so the browser leaves it out.
- **Nothing connected:** `method="dialog"` makes Send do nothing, so no answers go in the address even with scripts off. One short `onsubmit` shows the message. Tried in Chromium only.

**For whoever builds it**
- The sketches are drawn from Google's help and guides, not from the real screens. Check each against Google, and think about real screenshots.
- If a field is deleted and another added, the new one can take the same spare question, which mixes two kinds of answer in one column. *To design.*
- With the button, the outline still says `form.site-form`, and the fields' settings still show. *To design.*
- Opening a file or a shared link drops any setting it doesn't know, so `cleanFormProps` in `src/core/tree.js` must let these through. Accept only a form id and `entry.` numbers, never a whole address,
  so a file can't send answers somewhere else. That needs a new saved format version.
- **A copy of a connected site still sends to the first maker's form.** That's right for a teacher's starter, but a surprise for anyone else, so say it when a copy is opened. *To design.*
- The settings' **Classes** line shows the whole `<form …>` tag, which gets long.

## How App Builder could use it (suggested, not designed)
- **An action:** *Send answers to a Google Form*, with a field chosen for each question. Off by default and for adults, like Online data.
- **The difference:** an app stays on its own screen, so it sends in the background and can't read Google's reply. It can say "Sent", never "Saved". The shared rows test has the same limit. A site's form
  leaves the page, so the visitor sees Google's real answer.
- **For `shared/`:** reading the pre-filled link with its messages, matching names to questions, the check on ids, and the address to send to. That's `google-link.js` here, and `rows.js` in the shared rows test has a
  similar reader. The windows stay separate, as each tool has its own.

## Later, not now
- **Another place to send answers,** such as a small Vercel function that sends an email. It needs a server and a secret kept there, so the maker has to look after it.
- **Showing the answers on the page,** which would mean making the sheet readable. That's the shared rows idea.
