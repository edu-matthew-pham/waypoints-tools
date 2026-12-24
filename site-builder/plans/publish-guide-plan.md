# Put your site online: plan for one page

## Where it's up to (24 Dec 2026)
**The links are built and waiting for Online data to merge** (branch `site-builder-publish-guide`). Then this brings in `main`, takes the next version number, rebuilds, tests
and merges. 0.47.1 is a stand-in until then.

**Written, and Matthew agreed on 24 December 2026 to put it live.** The page is `site-builder/publish.html`. Matthew asked for
links from both the teachers' page and the **Share** menu, beside **Export website**. Both are in 0.47.1. The menu link is hidden in lessons, as web hosts have age limits.

- **Tried by Matthew, 24 December 2026:** the first upload to Cloudflare works. He dragged in the export zip as it was, and the site opened.
  Changing it works too: he used **New deployment**, at the top right of the project, and the change showed at the same address.
- **Cloudflare's menu has changed.** **Create application** offers **Upload your static files**, which makes a Workers site ending in `.workers.dev`, not a Pages one
  ending in `.pages.dev`. The page now follows that. The Cloudflare Pages notes further down are from before this.
- **What that changes:** the account's own name shows in the address, and a web address of your own has to be managed by Cloudflare, so starting it with `www` no
  longer makes it easier.
- **Upload, not Git:** the guide is for people with no Git. A short section for people who already use GitHub could come later.
- **Not tried:** deleting the site, changing the account's part of the address, and everything else under "Not tried yet" except uploading
  and changing a site on Cloudflare. Matthew found **Settings › Danger zone › Delete Worker** but hasn't pressed it. Each has a label on the page.
- **Embedded App Builder apps:** a small test app, exported in a site, ran and answered a tap in Cloudflare's own local test server (Wrangler). It hasn't been tried on the
  real site.
- **Checked:** the hosts' own websites on 24 December 2026 (some as copies saved earlier in December). The page fits at computer and phone widths in Chromium and
  loads only `teacher-pages.css`.
- **Differs from the older draft:** no picture, and Vercel is one line, so it's one new file.

## Brief for whoever writes it
Make `site-builder/publish.html`, for adults putting a personal, club, school or community site online for the first time, with no coding or Git.

- **Match `teachers.html`,** using `teacher-pages.css`. Load nothing from other websites.
- **About 800 words,** in plain, warm language.
- **Hosts:** Cloudflare Pages is the main one and Netlify the backup. Vercel gets one line, with a link, saying its free plan is for personal, non-commercial sites.
- **Check each host's steps again** on its own website before writing them. Never say something was tried if it wasn't.
- **Business use:** say Cloudflare's terms aren't clear about it, and link to them. Don't say yes or no.
- **Prices:** say roughly what a web address costs, and that it varies. No exact figure.
- Work on a new branch, `site-builder-publish-guide`. Change no other pages. Don't push or merge to `main` until Matthew says so.

**Then show Matthew** a screenshot, and the Cloudflare steps as a short checklist to try, with what he should see each time. Keep "not tried yet" labels on the
page only for the parts he doesn't get to. The links to the page, from the teachers' page and from **Export**, are separate and come later.

## What the page says
1. **Before you start.** Anyone can see your site. Check names, photos, private details and picture credits. For schools: hosts have age limits, so a teacher or
   another adult should do the publishing.
2. **Save, then export.** Keep the saved file and upload the export. Site Builder can't open the export again.
   - Export: `night-sky-club-website.zip`
   - Saved file: `night-sky-club.site.json`, or `.site.zip` if the site has its own pictures, sounds or apps
3. **Cloudflare Pages.** Make an account, create a Pages project, name it, drag in the zip, then check the address on a phone. Choose the name carefully, because
   the free address can't be changed without starting a new project.
4. **Netlify,** in short steps, then the line about Vercel.
5. **Change your site later.** Open the saved file, edit, save, export, then upload to the same project.
6. **Let people get in touch.** A button linking to a Google Form or an email address. Forms made in Site Builder don't send anywhere.
7. **Your own web address (optional).** An address starting with `www` is easier to set up.
8. **Take your site down.** Delete the project on Cloudflare, or disable it on Netlify. Other people may still have copies.
9. **If something's wrong.** Wrong file or folder, old version showing, export already unzipped, missing picture, or site still private.

## What was found about the hosts (24 Dec 2026)
**Cloudflare Pages**
- Takes the export zip as it is, up to 1,000 files of 25 MiB each when dragged in.
- Says visits to ordinary pages and pictures are free and unlimited.
- Points new sites to a newer product, so the upload option may be hard to find.

**Netlify**
- Has said that commercial projects are allowed on its free plan.
- Its instructions disagree about zips, so tell people to unzip first.
- On new accounts, a site is private until you choose **Make public**.
- The free plan has 300 credits a month and each upload uses 15. Visits use some too. If they run out, all your sites pause until the next month.

**Vercel**
- Takes a zip. The free plan is for personal or non-commercial use only.

## Not tried yet
First upload and uploading a change on each host, taking a site down, the Google Form and email buttons on a live site, a web address of your own, the sign-up
links, Safari and a real iPad.
