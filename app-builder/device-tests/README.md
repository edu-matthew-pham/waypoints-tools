# Real-device tests for App Builder

**A script now does most of these, with a video of each.** Nobody has to work through this page to know a change is safe. Watch the videos at https://tools.learningwaypoints.com/app-builder/audit/checks/ (unlisted).

- **When:** on every pull request and push to `main` that touches App Builder. Also each Monday, and by hand (Actions, then **App Builder: hand checks**). On a pull request, a real website being down shows on the page but doesn't block it.
- **How:** the steps are in `checks.mjs`, run by `../tools/hand-checks.mjs` at iPhone and iPad sizes in Safari's engine, and at Android and laptop sizes in Chrome's. Supabase checks use Supabase's own software on GitHub's computer, never a real project.
- **For a pull request:** open its **App Builder: hand checks** run and download `hand-checks-page`.

### What's left for a person

| Check | Why a script can't |
|---|---|
| G1 to G6, D1 to D4 with a real account | The script uses stand-ins for Google's sign-in, Sheets and Drive. Nothing would notice a change Google makes. No script does G2 or G6 |
| S1 to S7 on your own project | The script can't see your project's settings. **Check it**, inside App Builder, looks at those. No script does S3 |
| P3, P8, P13, L3 on a real device | A real camera, voice, motion sensor or micro:bit |
| P1, P10, P14 on a real phone | The on-screen keyboard |
| R1 to R5 with VoiceOver or NVDA | The script checks names, order and announcements, not what's read out |
| L4, L5 | Recording yourself, and whether the AI voice sounds right |
| L6 | Paper, and printing from an iPad |
| L7 | Whether the tools are easy to find is an opinion |
| L8 | Paper, and printing from an iPad |
| A1 to A5 | Real AI chats cost money and need Matthew's yes |

One try on a real iPhone before a class or a customer relies on an app is still worth it.

---

The full checklist follows, written 31 December 2026 for App Builder 2.90.0. **No person has done any of it yet.**

**For AI assistants:** in Results, record only what a person says they did; the script's results are on its page. When a new feature needs a check, add it to `checks.mjs` first, and here too only if a person is needed. A check no script does goes in `BY_HAND` in `checks.mjs`. Never make a check pass by loosening it.

## Results

| Date | Check | Device and browser | Passed? | What happened |
|---|---|---|---|---|

## Before you start

**Test apps.** Several checks use two small apps with made-up data. Open each link on the device you're testing:

- [Records test](https://tools.learningwaypoints.com/app-builder/#play=z.1Vjdbts2FH4VgVftoAWy7PxU2E3TIOvWNQ2SYDetLyjx2GZMkRpJWVaCPNCeYy82kNQPFceevRQDdtOaInV4vu9850d5RCuQigqOkjhEHOeAEnQDmZBEBRqURiEisKKZeV5BikI0A6xLCQolj4jBChhKJk8hWmFJccrM86-PraUCRMEAhUibLfPGjAIjgzP2vxDpujArDWuNnsJuV5VpKdPn-1N7ISvBN_QZyzr4sACOwva1BP3MIAXf4K9C_fVn8J6tsIQH_-QVVFpU3D97IxTkxupHzJh_9hyzHNPB2VucBzdAiX_spiaDu6-EkMH7B_qw08M7nAdX87IeAnG2pt65BTVR2MmtFoJt53ZJOdm-W4BUgvf7jPKlWYk-rt5pgmvVn-VlnoIcWJNGQzsOZMKKbbgfokzkRamBWHzNPcEPgTP35DtQbqhoqBLLhYlThUIHPUHXorK3NFiHGrKQTFq4y5JRFNpbEhRH8emPUfxjNLIIGssXklqVbLPtKcSZHvWmjzdMj33Tv2FCrLHG9vssA6V84760nPVxZz3edPzYt34nQWmbplvNDzTp7E86-5vOn6GnaYgk5GDDmGhZgnmiMgnAnUSpuUlFk2XMTX534k-tJyK9h0yrYX5T_hl42fuZuxXlSmOewe9Ymhem_RPvJoozvs5PjUaMOBKEQrSiitrcMf7ZEmaq2pPnpznFhFiiBKXYBGCNkihEtf23QslZFIVogZLJmYEHK5D1rX23wezlPlTnpdY2oxr303a9H4BjxXJ13wO4giowNWAXkEwwIR2MNUriiXX9xPk-Oml8PzG-p7DAKypK6V0pCuDqUsgctZSgBH2kEq4xBzasRndCY3ZnPOvwabfaDx2VqzrLenTWXhI8YvVZcKjfqDJ_YyteGHyzxeIbevv26QDsIxe3Uwd-3ARuHA1QGHCtBFsUzXI_GNFYaTzbU2WilJlfyTPBytzKzmRmGLj0CwOTcGHQVEgDq5SXptY7-0pIkyjOugIss0W7AkLNVludewmMYkfD6aShIY6-hwj6xx19meAaU26r134UriNczUVP4cd_0DjDtSi1vcrQh0I0x4Ur1wUmhPK5wRsizOjc-K60BJ0tUIjuS6XprLbPsDTkVtK8OsNMgUUrGOuWnp5SIUlb10JUiKIs2oXRVkPqxGjMcD520jt7ljCCnYt1zxTlRbl_vmDyrl6O9hMawymw5kpkXTs5CZHCK1B3otXfUTMsFFgC14NAVCiJ48gvftvEkpdKn8MlZQzILyYUOSiF5wbvUCnXVtrXNFv6fY1IURAzhO3Lwju6Gt0X-7EgCk2Fza4v9lcwCoPmV9z9GqNuZuiOIS9Vu4l21iRgM74O8w4zJfzhtQ3AdTtTbQlBN3PtGQSP0IsSXqGmMaHR6Z48tmAuSghSnNmhEC_B1RkN29G5Ee1waLd4Ba_snSLmFdQ9PmNyz95hO-Q2t0fHe6VFtoBs2RbRiuoF5TYjwnYMMkw1280434_3C1txUYgwIaqdpfyvFMjFdyDoPj576AlyRv9DiqS9UN2IagcHT9NmzOJ2NJz2BBbLk8mDN0d-kW5gfmGOtFuvmFTe4Qey9iaVC4nnAQ7mkhaBFkG2wHwOgV5AYLvEUXBJpdJJ8GjRfI2mttIeMroMxrbTlycXi-oDlkT1sCQUgPUBrTeaqT_G0b-cXjTVDNq5pGkmqSB1-6gvbjQzf0HwRpiNmabr6Uq7CpMJ5j7G2kLbNGVvpIkcP5OWn8kOrdnIqB16oqLWHHo9XVKmzRsvKuoT5cTln0e-ptmSUXWAribzNE4Pq8Gf3Cd839oMVQuhTLqYe7ogeR3L-6TpfN5QWTvDmHF51mBvWbAqO7IwX-jp7swrejoQWZ2cHdrTvb6NtuJ-Jp6mTTv8VjceAY2MTCPbaN8vM9IIfMCJt_-KvCxJwcfr_0VeOne8tDx-XrbMegHSuChFdWT_ovNTMNlMxqmJELttv8UfB4mKZiXPmuAb2rBSoFWnek6a38VCcOg-j0pORNNC_wY)
- [Buttons and data test](https://tools.learningwaypoints.com/app-builder/#play=z.pVlrj-MoFv0riA-jKslTsvNOpJF2-rHbK03N9ii12zOa1Adik5gEgwtwnsp_XwF2jFOJK4k_dHUM13Du8eVwL-zhCgtJOIOjlgcZSjAcwU-ZUpxJgFgEIqQQUFgq6MEIr0ioDdKYMww9OMNIZQJLONpDileYwlHn4MEVEgRNqW7_e18MSgnDEnpQ6R79woxgGlVM1jHS06htqp8U3ih48I69bxliiqhtacGyZIqFaxNyqd73vxpMNMNmMjPLCP6GpjwT0CvH1QyYAUZBz9eD5pafDWLXMPALy3ZXj156gJGKsah3M0IKX3aT8nWdhzGZx3X9crk9Hdt13wWbUhR-9EnMfxexCjzXoXOxP-QZU-JqQG8ZWn4EyIC-PKMkO1xHzznuL8GJOSUR2n4AqP5r1vO3jrG4Gk7CGd7WYwkzITAL3xHufLEK2mb8rAmNKJnhJhG0JCy63PsxmlcPylBgzOycJNIxIMJZmmgSqnoGPcinCxyqCr5nRNgzZhn0LJgRTOwTYVIhFuL_IaFfeC1bnLnIWkS9cKhBanQjCD24IpIYOpTIsFFDLZAHB6m2opwv4QhOkVaLDRz5Htyav2s4ag99D8Zw1BloB_EKi-3YvGvHdBj6miBCrX-lA9Pi-ToXOuEsnbZLF8yYdX6EnHJhvdjAUcsi7-fQuxZ6168I42dEm8LkUXuwwCVMPeTNKIN2tw7mC96ohjCHQboiDpt6SJBgKdEc3wy35dey-l0Q1hTvXHTTnhPAZkygYgwIW3ES3gG6V8vxbzoReMn31Byzyh-vpHg4nKvdlWuOZyJ084-Q0ywpFqHGn4l_atGyDZILLQ8zRCX2oMRIhPHxEUdEyVNv2ycRpXOH13zZMuXAxptpxDoz6EFMJT4OGnKWC2Yuc5x9piRcYqOLSMyxOlnnenAUKsJZ9b0Us2LpKg5HcAIlSv6BNyhJKX4KeTLRyHmav7mHMjNyaEz_yLjC4CeQChJiY1jErO79RsAYJd5kwv6tAJFAYBRtnyYQHjSYMCY0Elqd7P5g3aXT4TBh97nryEWNt7kC5M76nWEAun0fBN2eRnYR2Gbdm7aS-4A5AlEDTFtdBFb5BC7J_2Eg2YI12oKfAMNI0K1ehgLX0zxP41BF93nj6scFd1JtMo75mrkvVtaw444iilpnXtCmEBDQN17PBE9sF5YKfKU4VIKEiE4m7NdPvwPfB375z7yR8zdGCfhqo3gyYUHxG4yVwFgZS5MojCCSX5DCDxPY8lv9n_3gZ787gY9ms53rsb6T0NQrT1KZbdemVHoOnc3ncypEpWn71_hlBPZIPmurh2D41H08TCbsRVs4Ha2gY3r024wr6_53ipHEIEVbsCYqJgwEHaCTybMfs_ycMg5EnAzK3OULUuh84vLD1hoN5b-_W62xKrX0x7GCuU30e3ajCvp55tKpblSm1GgIddGJs4Vwdqqifrka6TVQ_zBFSEOoU9XrtGZOSoWEio_lzY0pS9Cpw_str1KakusvOnNeIv5WFj830vsBXrNoGoLtoc0ALUuwz3lpdCOxvUEd0B95edMQa5j4fV86C6ysmm4l9gO8duXme0-RWNmn66Du1HS3RO-0YAT2ZPZgavmH_IDjEfzyC_A9MNGKB7ZahfXDvmp0AIKvpQf2ecPf_uuTVupDpUWfaFRb5HJ7mMDHw-2ZZ7s-XTaC0YCgQV_Jt7dTBXL5sWcq9fTkNkd27LN2XOM8VFrsCcudbAxq83ArdA3YCOmGBvKsyLmU2JZ6SnKbIyX22cQC2el4KRsMN_cR0u7UhkcheQ0ombeDQT98r6IuH8WxUj0jR6sjJ0WLs4rcJhM799EyrI0TI64NOEnSBQ_7J2LtEmKysHo2rMmRCvOonS4OvA5Omz7iuo-ITrc2PgrlbsDFcNFN0rf3m0FFYvO2DzS2sCpFNm9pFgxd_0wwnKtms7Ad9Lb31R3V1PVC5UGSlAuV57_5AaNzwO5UHcfKIu81qbg9KNatnxClSKCiUtjq7L5bV1LFtCff_DtLKjfTvcWz42n8Ocds52W_apxByWLZxfc5U8mFb3HmmOqecwaX-4T7Sfp1XrTmUWe3us-Lkwz5Fj-cK4BznhTdE3uWZC87dMev_zVNW4z0AtPVaJ1zIiLtLLvPOTedvsWz4jbhnFumz_pUXChYp77Uh5qadhbkzqOIk2z7Jk0oM-qzopB337J6nII8mSo-35QF-RgzycWFy4Tv-mL0mSviFgzmtlQeX7sy1VzO17FzjFwn5KnACuupbMdGlwpupdvuDoyWt_yT025CVYPNDLVQazG4DmJ1r8nhtQZVfJ2TOwOepEg2ScdYS3G8boCw3a5FOOYZixrgy3qdVdxtgq-ewXGMlk3SlW1AAjfD_50rIPWYTOcjN6PtnGPzXG7xRlN_9rGQmIuxFxIuL8mFxEV8lwe4Zcznt4j6RJJQNQJ7oT_ng7OGnxSh6s_HA6B4poDiQJB5rLxLln89HsBMcGZMpyhcam3x6tBUQ7wElLefxRRjFBE2NyeO9aO74VmObVrPjix1ix338kZMdzt0zV5lYq9yaOyK4_UfzI1hxwkbhUiBvSIJfjiP2kQXonRcXLzuy1jT98izjB0xaEspscp_Gy7y33ijMJO5HcQbvQdBD67xNLI7USHudja-fiZhflP7fw)

Their event text is beside this page, in `records-test.md` and `buttons-and-data-test.md`. If you change one, make its link again with **Share**.

**If a template opens in the editor on a phone,** scroll down to find Run.

**Keep it safe.** Use made-up names and rows. Type passwords only into Google's, Microsoft's or your own project's sign-in. This repo is public, so keep account names, sheet links and private details out of Results.

**If a check fails,** write down the device, the browser, the time and the exact message.

### If you only have an hour

These could lose someone's work, show private rows or stop an app from working at all, so do them first. The order is an assistant's suggestion.

1. **S1** and **S2:** private rows stay private in Supabase. Ask Matthew first.
2. **D1:** two devices change the same record in My apps.
3. **G1:** form answers from a sheet that already existed.
4. **P1** and **P2:** the form, pop-up panel and Undo on an iPhone.
5. **P3**, **P4** and **P5:** scanning, quizzes and email buttons on an iPhone and iPad.
6. **L1:** the six data websites.

## Phone and iPad

Do these in Safari on an iPhone, then in Safari on an iPad, then in Chrome on an Android phone if you have one. Note any device that differs.

- [ ] **P1. Form, pop-up panel and list you type in.** Open Records test and tap New hire. Tap Save with nothing filled in. Then type a tool, type `gle` under Person, choose Noor Aziz and tap Save.
  - Expect: the panel stays in view above the keyboard. The empty Save says "Fill this in." Typing `gle` offers Mary Chen and Noor Aziz. The new hire appears in the table.
- [ ] **P2. Remove, then Undo.** Tap Saw in the table, tap Remove, then tap Undo within 8 seconds.
  - Expect: Saw goes and the total drops. Undo brings back both.
- [ ] **P3. Scanner with the real camera.** On a laptop, open the [Hire Desk template](https://tools.learningwaypoints.com/app-builder/#template=hire-desk), press Run and go to Tools. On the phone, open the same link, press Run, go to Scan and allow the camera. Point it at a code on the laptop, then at the barcode on a packet.
  - Expect: the laptop code opens that tool's page. The packet's number is read, and the app says no tool has that code.
- [ ] **P4. Quizzes.** Open the [Reading Evidence template](https://tools.learningwaypoints.com/app-builder/#template=reading-analysis) and press Run. Choose a sentence, press Check answer, then Try another answer. Repeat with [Image Hotspots](https://tools.learningwaypoints.com/app-builder/#template=image-hotspots) and [Text Identification](https://tools.learningwaypoints.com/app-builder/#template=text-identification).
  - Expect: a result shows and the page doesn't freeze. These froze in Safari's engine before 2.69.0.
- [ ] **P5. Email, call and text buttons.** Open Buttons and data test. Tap Email, Call and Text message. Don't send anything or place the call: the number and address are made up.
  - Expect: each opens the right app with the address or number filled in. The email subject is "Quote & price" and its message is on two lines. No blank tab is left behind.
- [ ] **P6. Drag to reorder.** In Records test, open Order. Drag Trestle to the top by its grip, then scroll the page with a finger away from the grips.
  - Expect: the row follows your finger and the line above says "First: Trestle". Scrolling doesn't move a row.
- [ ] **P7. Location.** Open the [Fieldwork Log template](https://tools.learningwaypoints.com/app-builder/#template=fieldwork-log) and press Run. Tap Where am I? and allow it. Then turn location off for the site and tap it again.
  - Expect: the map moves to where you are. When refused, the app says your location wasn't shared and still works.
- [ ] **P8. Speech, both ways.** In Fieldwork Log, tap a pin, then Read it aloud, and use Pause, Carry on and Stop. On Add, tap Say your notes and speak a sentence.
  - Expect: the sound plays and all three controls work. Your words appear in Notes, or the app says plainly that this browser can't do it.
- [ ] **P9. Rearrange on phones.** In Records test, look at all three screens, type half a hire into the panel, then turn the phone sideways and back.
  - Expect: things sit one under another at a readable size, with nothing cut off. What you typed is still there.
- [ ] **P10. Table: sort, search and change a cell.** In Records test, tap the tool heading three times. Search for `saw` and clear it. Change Saw's days to 5.
  - Expect: the order goes up, down, then back. Search leaves one row. The keyboard shows numbers, Saw's cost becomes 50 and the total goes up by 30.
- [ ] **P11. Filters (2.89.0).** In Records test, open Filters. Tap Power, choose a person, then tap Clear all.
  - Expect: the cards and the "Showing" count change together, and Clear all brings every card back.
- [ ] **P12. Python on a phone.** On Wi-Fi, open the [Café Stocktake template](https://tools.learningwaypoints.com/app-builder/#template=cafe-stocktake), press Run and tap Work out the order. Time it, then go back and do it again. Also press Run in [Code Practice](https://tools.learningwaypoints.com/app-builder/#template=code-practice).
  - Expect: an order appears. The first run is slower, as Python is about 10 MB, and the second is quick. The page doesn't reload itself.
- [ ] **P13. The phone's own sensors.** In Buttons and data test, open Sensors, tap Start sensors and allow what it asks for. Tilt, turn and shake the phone, then clap.
  - Expect: tilt, compass and sound change, and the time of the shake shows.
- [ ] **P14. Design, Objects and Text view.** In Records test, tap Open a copy in App Builder and scroll down to the Design tab. Switch to Objects and change the New hire label. Switch to Text view, tap an underlined part and change it. Go back to Design.
  - Expect: both changes show in Design. The keyboard doesn't hide the line you're typing on.
- [ ] **P15. A form from a table.** In that copy, find the people table under Tables and tap Make a form. Then press Run and save a person.
  - Expect: a new People screen has Name, Suburb and Save, and the saved person is in the table.
- [ ] **P16. Update my site.** In [Site Builder](https://tools.learningwaypoints.com/site-builder/), add an App part and choose an app file you saved from App Builder. Tap Edit in App Builder, change a label, then tap Update my site. Return to Site Builder and tap Undo.
  - Expect: the site shows the changed app, and one Undo brings the old one back.
- [ ] **P17. Rules & How it works (2.90.0).** In your copy of Records test, open Events. Look at Rules, open How it works, then use Open HireTable from a rule.
  - Expect: both can be read without scrolling sideways, and the link goes to the table in Design.
- [ ] **P18. Change an answer (2.106.0).** Open the Request and Decide template, Run it as an organiser, open Paint for the open day and tap Change this answer. Accept without a reason.
  - It asks for a reason. Give one, tap Don't accept and open it again: the new answer is on top, with both earlier ones under it.

- [ ] **P18. Document Checklist (2.104.0).** Open the [template](https://tools.learningwaypoints.com/app-builder/#template=document-checklist) and press Run. Tap a document that's still to come, paste a link from your own drive, tap It's arrived, then Open the file. Go back and tap Ask for what's missing on another one. The link opens in a new tab, and your email app opens with the list in it. Don't send it.
- [ ] **P19. Rental Condition Record (2.107.0).** Open the [template](https://tools.learningwaypoints.com/app-builder/#template=rental-condition) and press Run. Add a room, then add photos with the camera and from your photos. Print the move-in record. Save a copy, and open it on another device.
  - Expect: every photo is the right way up, in the report and in the opened copy.
- [ ] **P20. Development Record (2.108.0).** Open the [template](https://tools.learningwaypoints.com/app-builder/#template=development-record) and press Run. Add an activity with today's date, tick two standards, and save. Open Report and print the log with what you learned.
  - Expect: the activity is in the list and the totals, and every word on the printed page can be read.

## Google account

Sign in yourself, in Google's own window. Use made-up rows and answers, never real people's.

- [ ] **G1. A form joined to a sheet that already existed.** Take a Google Sheet that already has a tab with something in it. In Google Forms, link the form's answers to that sheet. Send one made-up answer. In the [Messages from Your Website template](https://tools.learningwaypoints.com/app-builder/#template=website-messages), press Run, then Get new messages, and pick the sheet.
  - Expect: the answer comes in once. This is the riskiest Google check, because App Builder reads only the sheet's first tab. If it says there's no Timestamp column, note which tab is first, move the answers tab to the front and try again.
- [ ] **G2. Form answers again, another day.** The next day, send one more made-up answer and press Get new messages.
  - Expect: Google may ask you to sign in again. Only the new answer comes in, with no repeats, and you don't have to pick the sheet again.
- [ ] **G3. Form answers on a phone.** Do G1 on a phone, using a sheet made by the form itself.
  - Expect: Google's sign-in and sheet windows open, fit the screen and close again. The answer comes in.
- [ ] **G4. Your own Google Sheet in an app.** Make a sheet with the headings song, key, capo, notes and link, add a few rows and share it as Anyone with the link, Viewer. Open the [Band Song List template](https://tools.learningwaypoints.com/app-builder/#template=band-songs). Under the songs table choose A Google Sheet, then Set up, and paste the link. Press Run. Change a cell in the sheet and press Refresh in the app.
  - Expect: your songs replace the made-up ones, and the change shows within a minute or so.
- [ ] **G5. The same sheet, no longer shared.** Set the sheet back to Restricted. In the browser where you're signed in to Google, press Refresh, then try the set-up again.
  - Expect: the app keeps the last copy and says it may be out of date. Set-up says it couldn't open the sheet. If the sheet opens, stop and report it.
- [ ] **G6. The sheet on an iPad and at school.** Share the sheet again and share the app as a link. Open it in Safari on an iPad, then on a school network.
  - Expect: the songs load in both. If school blocks Google Sheets, write down the message.

## Your own drive, on two devices

Use a laptop and a phone with the same account. Do the group once with Google Drive and once with OneDrive. If Google refuses the sign-in, the account may need adding to App Builder's list of test users.

- [ ] **D1. The same thing changed on both.** Do D2 first, so the app is open in [My apps](https://tools.learningwaypoints.com/app-builder/my-apps.html) on both devices. Turn the phone's internet off and change Saw's days there. Change Saw's days to a different number on the laptop. Turn the phone's internet back on.
  - Expect: it asks which one to keep, and puts the other in a "records copy" file in your drive. Losing a change without a word is the worst result here, so report it first.
- [ ] **D2. Save on one device, use on the other.** On the laptop, open a copy of Records test, choose File, then Save to…, and pick your drive. Open My apps on the laptop and add a hire. Open My apps on the phone.
  - Expect: the app is listed on the phone and the new hire is there. A hire added on the phone reaches the laptop when you return to it.
- [ ] **D3. A sign-in that runs out.** Leave My apps open for over an hour, then change something.
  - Expect: the change stays on the page, the page says it isn't saved yet, and signing in again saves it. Closing the page before then asks first.
- [ ] **D4. A new version keeps the records.** In App Builder, change a label and save over the same app. Open it again in My apps.
  - Expect: the new label shows, and every hire you added is still there.

## Supabase

**Ask Matthew before running anything on his project.** Use two made-up people, such as ana@example.com and ben@example.com, that the project's owner has added in Supabase.

- [ ] **S1. Try to break the rules.** In App Builder, open Options, then Extensions, and turn on Supabase. Connect the project and keep one table there as Private. Press Check it, open Try to break the rules and sign in as the two people. Repeat with a table set to Shared, edit your own.
  - Expect: for the private table, all five tries are stopped. For the shared one, only reading is allowed. If a private row can be read, stop and tell Matthew.
- [ ] **S2. A shared table on two devices.** Export the app from Share, then Web app, and put it on a website. Sign in as Ana on a laptop and Ben on a phone. Ana adds a row, Ben presses Refresh, then Ben tries to change Ana's row.
  - Expect: Ben sees the row. With Shared, edit your own, his change is put back and the app says why. With Shared, edit each other's, it stays, and Ana sees it after Refresh.
- [ ] **S3. Undo after removing.** With Undo after removing ticked in the app's Properties, Ana removes her own row and presses Undo. Ben presses Refresh.
  - Expect: the row comes back once, for both people.

**S4 to S7** (organisers, rows that lock, rows that belong to a row, and pictures) and **L8** (several things on one page) are done only by the script.

## Laptop, micro:bit and printer

Use Chrome or Edge on the open internet, not a school network, unless a check says otherwise.

- [ ] **L1. The six data websites.** Open Buttons and data test, go to Data and press all six buttons.
  - Expect: each "not yet" becomes a row count with a sensible first row. Weather has 5 rows starting today, and Holidays are Australia's for 2027. Write down the message for any that fail.
- [ ] **L2. Real map pictures.** Open the [Fieldwork Log template](https://tools.learningwaypoints.com/app-builder/#template=fieldwork-log) and press Run. Move and zoom the map.
  - Expect: streets and the lake are drawn behind the pins, with the OpenStreetMap credit showing.
- [ ] **L3. A real micro:bit V2.** Open the [Cool Room Log template](https://tools.learningwaypoints.com/app-builder/#template=cool-room), press Run, plug in the micro:bit and press Connect micro:bit. If nothing comes from it, use Get App Builder's program and drag it onto the MICROBIT drive. Press button A, shake it, then unplug it and plug it back in.
  - Expect: the temperature shows, and the lights show a tick or a cross. Button A and the shake each add a line under Records. It carries on after being plugged back in.
- [ ] **L4. Record a how-to.** Open a copy of Records test. Choose Create, then How-to, press Use the app once and add a hire. Press Play, then Record a video, and choose This tab. Repeat with My own voice.
  - Expect: the video downloads and plays, and shows only the app and its captions. Your voice is clear and in step.
- [ ] **L5. The real AI voice.** In How-to, choose An AI voice and press Make the voice. The first time, it downloads about 115 MB. Press Play, then record it.
  - Expect: a natural voice reads every caption, in step with the steps, and it's in the video too. Note how long it took to make. Nobody has heard this voice yet.
- [ ] **L6. Print an invoice.** In Buttons and data test, press Print the invoice. Print it on paper and save it as a PDF. Try it on an iPad as well.
  - Expect: one page with the star logo, both addresses, $160.00 and $35.00, GST $19.50, Total $214.50 and the note. Nothing is cut off.
- [ ] **L7. Matthew tries the newest editing tools.** Open a copy of Records test, then:
  1. Change the screen in Design, Objects and Text view.
  2. Press Make a form under the people table.
  3. Choose HireTable and turn sorting, search and changing a column off and on in Properties.
  4. Choose PersonPicker and find People type to find one.
  5. Choose HirePanel and find Pop-up panel.
  6. Click an empty part of the screen and find Undo after removing.
  7. Choose FilterCards and find Filter and People can filter by.
  8. On Events, read Rules and How it works.
  9. Press Run and add, change, remove and undo a hire.
  - Expect: each setting is easy to find, its words make sense, and Run does what it says. Write down anything you had to hunt for.

## Screen reader

Use VoiceOver on an iPhone or Mac, or NVDA on Windows. Look away from the screen, and use only the keyboard on a computer.

- [ ] **R1. The form and pop-up panel.** In Records test, open New hire, press Save while it's empty, fill it in, save it, then open it again and close it with Escape.
  - Expect: you hear the panel's name and each box's label. The "Fill this in" message is read out. Nothing behind the panel can be reached, and closing it returns you to where you were.
- [ ] **R2. The list you type in.** In the Person box, type `gle`, then use the down arrow and Enter.
  - Expect: you hear how many choices are left, which one you're on and what you chose.
- [ ] **R3. Table, filters, order and Undo.** Sort by a heading, search, change a cell, use a filter button, move a row on Order with the arrow keys, then remove a hire and press Undo.
  - Expect: you hear the sort direction, the number of rows showing, whether a filter is on, where the row moved to, and that something was removed. You can reach Undo before it goes.
- [ ] **R4. Objects and Text view.** In App Builder, change a label in Objects, then change an underlined part in Text view.
  - Expect: each box says what it's for, and you can tell which view is on. In Text view you can find what can be changed without seeing the underline.
- [ ] **R5. The rest of an app.** Move through the menu in Records test, a quiz in the Reading Evidence template, and the scanner's Type the code box in Hire Desk.
  - Expect: every button and box has a name, and changing screens is clear.

## Real AI chat

**Ask Matthew before each of these.** Paste only made-up information into the chat, and note which AI you used.

- [ ] **A1. A finished app from a plan.** Choose Create, then Create with text / AI. Describe a small app and press Plan it first. Paste the prompt into your chat, agree the plan, and paste it back. Press Make these screens. On the Map, use Add the logic with my AI, one job at a time.
  - Expect: the finished app opens, the list of what's missing from the plan is empty, and Watch it being used plays every step. Count how many times you had to send errors back.
- [ ] **A2. Computed values.** Press Just build it and ask for a tool hire app that works out days late and the late fee. Then change a date in the app.
  - Expect: the days and fee are computed columns, marked fx, and change without a button. Check one sum by hand.
- [ ] **A3. The newest parts, made by an AI.** Ask for a customer list with a form in a pop-up panel for one row, a table people can sort, search and change, a customer box you type in to search, and Undo after removing.
  - Expect: the app opens and uses those built-in parts, without long events that do the same job.
- [ ] **A4. One screen's text.** In Text view, press Copy for an AI chat. Ask the AI to add a phone number box, then paste its answer over the text.
  - Expect: the box appears, and nothing else on the screen changes.
- [ ] **A5. Reading receipts.** Open the [Receipts to Expenses template](https://tools.learningwaypoints.com/app-builder/#template=receipts), press Run and follow A, B and C on the first screen. Use its five made-up receipts.
  - Expect: five rows come in. Check each against its photo, above all the handwritten one and the one with a mark over its total. Pasting the answer again doesn't change a receipt you've confirmed.

## What each check covers

| Untested item in `NOW.md` | Checks |
|---|---|
| Google Sheets with Matthew's own sheet | G4, G5, G6 |
| Google Form answers: another day, on a phone, joined to an existing sheet | G1, G2, G3 |
| My apps with a real Google Drive or OneDrive, on two devices | D1 to D4 |
| Supabase: shared table on two devices, Try to break the rules | S1, S2, S3 |
| A finished app built from a plan | A1 |
| Reading receipts | A5 |
| AI instructions for computed values | A2 |
| Dragging to reorder | P6 |
| Location | P7 |
| Speech | P8 |
| Rearrange on phones | P9 |
| Update my site | P16 |
| Code on a phone, including Python's first download | P12 |
| Scanner with a real camera | P3 |
| Real micro:bit V2 | L3 |
| A phone's own sensors | P13 |
| Recording a how-to on a laptop | L4 |
| The real AI voice | L5 |
| Printing an invoice | L6 |
| Printing several things on one page | L8 |
| Email, call and text buttons | P5 |
| Quizzes on real iPhones and iPads | P4 |
| A screen reader | R1 to R5 |
| Real map pictures | L2 |
| The six data websites | L1 |
| Design, Objects and Text view | P14, L7, R4, A4 |
| A form from a table, and a Label on Dropdowns | P1, P15, L7 |
| A form for one row of a table | P1, L7, A3 |
| Undo after removing | P2, L7, A3 |
| Pop-up panels | P1, L7, A3 |
| A Dropdown people type in | P1, L7, A3 |
| A Table people can sort, search and change | P10, L7, A3 |

P11 and P17 cover Filters (2.89.0) and Rules & How it works (2.90.0), which `../../AGENTS.md` says nobody has tried on a real phone. G5 and G6 come from the open questions in `../plans/online-data-plan.md`.
