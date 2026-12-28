# A private home for an owner's app: plan

## Where it's up to
**Waiting for Matthew (29 Dec 2026): is the owner's own drive the right home?** Matthew said yes to the idea of a private place, not to a design.
Nothing in App Builder has changed. `experiments/my-apps/` is a mock-up: a pretend sign-in and drive, with the real pottery app saving and moving its records.

## The gap
Found with the made-up pottery business (`../../site-builder/plans/website-to-app/README.md`, gap 5). The website has a home. The owner's app has only a link,
its records stay in one browser, and a PIN in an app protects nothing.

## Suggested: My apps
A page beside App Builder. The owner signs in with Google or Microsoft, sees their apps, and opens one to use it, not to edit it.
- **The app and its records are files in the owner's own drive,** in the App Builder folder that Save already uses. The permissions are the ones it asks for now.
- **Records are a file of their own.** Today a drive save holds the app and its rows together, so saving a new version from the editor would put the editor's rows over the owner's.
- **Nothing is left in the browser** when the tab closes, except on purpose later.
- **Learning Waypoints holds nothing,** and there's no cost.

## Ways compared
| Way | Private | On every device | Who looks after it | Suits |
|---|---|---|---|---|
| **The owner's own drive** (suggested) | Yes, by their own account | Yes | Nobody new | One owner |
| Supabase (built, off by default) | Yes, each person signs in | Yes | The maker, who becomes responsible for other people's details | Staff |
| A lock in front of the web page, by the web host | The page, yes | No, records stay in each browser | Whoever runs the site | Hiding a page |
| A password that scrambles the records in this browser | On that computer | No | Nobody, and a forgotten password loses everything | Not enough by itself |

## How records are saved (`experiments/my-apps/home.js`, tested against a pretend drive)
- Each change goes a moment later. Before writing, it asks whether the file has changed since.
- Different lists changed on two devices: both are kept. The same list: the owner chooses, and the other one goes in a copy.
- Coming back to a device brings in what was saved elsewhere, and starts the app again to show it.

## To find out with real drives
- **Google gives no sure way to say "only save if nobody else has".** The check and the save are two steps, so two devices saving in the same second could still lose one. OneDrive may do better (`If-Match`). Not tried.
- **Old versions:** Google [usually keeps them for 30 days, or fewer once there are 100](https://developers.google.com/workspace/drive/api/guides/change-overview). Saving after every change could use up 100 in a day, so keep a dated copy each day as well.
- Google's sign-in lasts about an hour. Changes made after that have to wait for a click, and mustn't be lost.
- Pictures and recordings in the records, a phone, Safari.

## What it needs from Matthew
- **Google:** App Builder is still in [Testing](https://support.google.com/cloud/answer/15549945). Only people on a list there (up to 100) can sign in, and they have to agree again every 7 days. For real owners it has to be published, and Google has to check its name and logo. The permission it uses is [not one of the sensitive ones](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
- **Microsoft:** worked with a personal account on 26 Nov. Work accounts may need their IT person to allow it.

## Limits to say plainly
- One person. Staff with their own sign-ins is where Supabase or a developer takes over.
- An app has one size, so a laptop app is tiny on a phone. The mock-up's phone layout was arranged by hand. That's a separate piece of work, and matters here.

## Steps, if Matthew says yes
1. **My apps** with real drives: list, open, save, clash, sign in again. Tried by Matthew before it's linked from anywhere.
2. **Put it in My apps** in App Builder, and new versions that keep the owner's records.
3. A dated copy each day, and **Go back to an earlier day**.
4. Then, if wanted: **Get new messages** from the website's form (`experiments/form-messages/`), which uses the same Google sign-in.
