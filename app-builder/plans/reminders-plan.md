# Optional reminders by email: plan

**Not approved, and nothing is built.** An assistant's suggestion for Codeswitch to agree or change.

## Where it's up to
Codeswitch asked on 2 January 2027 whether paid Supabase or Resend can be "an option but not rely on it". Waiting for a yes, and for the two decisions at the end.

## The rule
Every app works fully with none of this. Each step adds something, and turning it off leaves the app as it was.

| Step | What it adds | What the maker sets up | Cost to start |
|---|---|---|---|
| 1. Nothing | Who to ask today, and a message to send from their own email | Nothing | Free |
| 2. Supabase | One list the office shares | The setup App Builder already has | Free plan. It pauses after about a week of little use |
| 3. Resend | Reminders that send themselves | A web domain and a Resend key, on top of step 2 | Free for about 100 emails a day. Check Resend's own page before saying so in the app |

Step 1 is Document Checklist (2.104.0). Step 2 works for its tables only once someone has tried them: that hasn't been done.

## How step 3 would work
- A **Send reminders** setting on a Supabase table. The maker picks the column with the email address, the column with the due date, how many days between reminders, and the words.
- App Builder writes a small program for Supabase to run once a day, and the text that schedules it. The maker pastes both into Supabase, as they do for table rules now.
- **The Resend key goes only into Supabase's own store for secrets.** App Builder never asks for it, and it's never in the app, its link or its file.
- **Send me a test** sends one email to the maker before anything goes to anyone else.

## What has to be safe
- Only an organiser's rows can cause an email. Otherwise anyone who signs in could use it to send junk.
- A limit on emails a day, and never two to the same person on the same day.
- Each email says who it's from and how to ask them to stop.
- No document names that give away something private, unless the maker chooses to include them.
- If sending fails, the app says so. A reminder that silently stops is worse than none.

## Turned down
- **Sending from the browser.** The key would be in the app, where anyone could copy it.
- **One Resend account run by App Builder for everyone.** It would mean holding other people's addresses, paying for their email, and answering for what they send.

## To decide
1. Is a domain and a key too much to ask? If so, stop at step 2.
2. Should it be tried with Document Checklist first, or be a setting for any table from the start? The suggestion is Document Checklist first.
