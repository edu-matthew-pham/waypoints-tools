# A form that works, with a Google Form and its sheet

> People fill in the form on the website. The answers arrive in the maker's own Google Sheet, which visitors can't see.

## Where it's up to
**25 Dec 2026** · Started. Building the test page and reading Google's help pages. Planning, a small test and a mock-up only. **No build is approved.**

**Direction (Matthew, 25 Dec)** · Google Forms and Sheets come first. Only the person who made the site can see the sheet. He has something working with Vercel too,
which may be a later option.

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
- What an exported form does when nothing is connected. *Suggested:* pretend, with nothing in the address. **Matthew hasn't decided this yet.**

**3. Say how App Builder could use the same thing,** such as an action that sends answers to a Google Form. Suggest which parts belong in `shared/`. Don't design it in full.

**Keep to these**
- No server, no accounts of ours, and no passwords or keys in the page.
- **Real people's details.** The setup says who can see the sheet, suggests asking only for what's needed, and suggests that a teacher owns the form when students are making the site.
- Typed HTML stays as it was written.
- Use made-up answers in every test and screenshot. The repo is public, so don't commit Matthew's form link.
- Don't change `src/`. The Behaviour chat is changing how pages save, preview and export, so this is built after that merges.

**How to work.** Branch `site-builder-google-form`, from `main`. Push when you start, after each piece, and when you stop to ask something. Keep "Where it's up to" current.
Stop when Matthew has the test results, the mock-up and only the choices that are really his, one at a time, each with your suggestion.

## Later, not now
- **Another place to send answers,** such as a small Vercel function that sends an email. It needs a server and a secret kept there, so the maker has to look after it.
- **Showing the answers on the page,** which would mean making the sheet readable. That's the shared rows idea.
