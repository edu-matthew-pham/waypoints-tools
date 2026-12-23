# Site Builder: share a site by link — plan (23 Dec 2026)

**Agreed by Matthew (23 Dec 2026):** a **Share** menu in the top bar (matching App Builder), allowing typed HTML and Custom HTML blocks in links (sandboxed with no scripts), including the collapsed classroom starter fold (`#open=` with optional `?level=` and `&lock=1`), warning from 8,000 characters, hard cutoff at 20,000 characters, and stripping random node/page IDs before compressing.

## Where it's up to (23 Dec 2026)
- **Plan and mock-ups agreed.** No code written yet.
- **Depends on:** top bar (`0.34.0`, already on `main`). Check `NOW.md` before building, as `site-builder-ai` also touches `src/app.js`, `src/state.js` and `src/style.css`.

---

## Starting from App Builder: same and different

App Builder's sharing lives in `app-builder/src/core/share-link.js`, `app-builder/src/ui/share-dialog.js` and `app-builder/src/play-page.js`.

| Area | Same as App Builder | Different in Site Builder |
|---|---|---|
| **How it travels** | No server and nothing uploaded: the site JSON travels after `#`, compressed with `deflate-raw` + `base64url` (`z.…`, fallback `j.…`). | Random node and page `id`s are stripped before compressing (20–32% shorter); `readProject()` makes fresh IDs on load. `components[].id` is kept so My components stay linked. |
| **Two link modes** | A view-only link (`#view=…`, like App Builder's `#play=…`) and an editable copy link (`#open=…`), plus optional `?level=` and `&lock=1` for classroom starters. | `#view=…` renders the finished static site in Site Builder's sandboxed preview iframe (with working links between its pages), rather than an interactive app runtime. No "remember between visits" storage is needed. |
| **Uploads** | Sites with uploaded pictures, sounds or embedded apps (`savesAsZip()`) can't go in a link; the dialog nudges to save/share the file instead. | Offers both **Export website** (`.zip` to view) and **Save the file** (`.site.zip` to edit a copy). |
| **HTML in links** | — | App Builder blocks Embed pages from links because they run with scripts enabled. Site Builder's `#view=` iframe has **no `allow-scripts`** and CSP `default-src 'none'`, so typed pages and Custom HTML blocks can travel safely in a link. |
| **Top bar** | A **Share** menu at the end of the bar (`Options \| Create \| Share`), so knowing one tool carries over to the other. | Contains **Share by link…** and **Export website** (replacing the standalone Export website button, so the bar stays on one line at 1280/1366 px). No separate "Web app (.html)" or "Spec (.md)" tabs. |
| **Same-tab paste** | Listening for `hashchange` on `#(view\|open)=` reloads cleanly. | Same. |

---

## Link lengths for the built-in templates

Measured with `deflate-raw` + `base64url` on `packed(project)` with base URL `https://tools.learningwaypoints.com/site-builder/#view=`:

| Template | Pages | Raw JSON | Link (with IDs) | Link (node/page IDs stripped) |
|---|---:|---:|---:|---:|
| Bush Club (example) | 1 | 2,016 | 1,081 | 857 |
| App page (`app-launch`) | 1 | 2,713 | 1,391 | 1,091 |
| Club (`club`) | 1 | 3,145 | 1,520 | 1,167 |
| School event (`school-event`) | 1 | 2,893 | 1,388 | 1,056 |
| Explain a topic (`topic-explainer`) | 1 | 3,565 | 1,759 | 1,411 |
| Small business (`small-business`) | 3 | 8,886 | 3,332 | 2,288 |
| Portfolio (`portfolio`) | 5 | 11,397 | 3,965 | 2,700 |

### When a link is too long
- **Under 8,000 characters:** normal link, no warning. Even the largest 5-page template (Portfolio) is 2,700 characters.
- **8,000 to 20,000 characters:** link still works, with App Builder's gentle note: *"A long link (Xk characters). Email or a class page is safest; some chat apps cut long links short."*
- **Over 20,000 characters (hard cutoff):** don't offer a link that will likely be truncated in chat, email or LMS paste boxes. Show the file-sharing dialog instead, with **Export website** and **Save the file**.

---

## What someone sees when they open a link (and their own site)

### Opening `#view=…` (the default shared link)
- Full-height sandboxed preview of the finished site, with multi-page navigation working between the site's own pages and no editor chrome.
- A slim top bar shows the site's name, *"Made with Site Builder"*, and **Open a copy in Site Builder** (links to `#open=…`).
- **Existing site protection:** `#view=` never writes to `localStorage` and never touches Recent. Any site the viewer already has open or autosaved in Site Builder is completely untouched.
- **Broken or truncated link:** plain error screen (*"This link doesn't open a site. It may have been cut short when it was copied. Ask for the link again."*) with a button to **Open Site Builder**.

### Opening `#open=…` (editable copy or classroom starter)
- Opens in the full Site Builder editor as the viewer's own copy, and removes `#open=…` from the address bar via `history.replaceState` so refreshing doesn't re-import over their edits.
- **Existing site protection:** opens through `swap()` in `src/state.js`. If they had real work open (`theirs(had)`), it is saved into **Recent** (in the **File** menu), and **Undo** brings it straight back.
- Status message: *"This is your own copy of [Site name]. The site you had is in Recent, in the File menu."* (or without the second sentence if their previous site was empty/unchanged).
- **In a lesson:** `#open=` links strip `?lesson=` so a shared site always opens in the viewer's own workspace, never inside a lesson's saved slot.

---

## Mock-ups

### Top bar (right side)
```text
…  [ Options ▾ ]  [ Create ▾ ]  [ Share ▾ ]
                                 ├─ Share by link…
                                 └─ Export website
```

### Share by link dialog (when the site fits in a link)
```text
┌─ Share by link ─────────────────────────────────────────┐
│                                                         │
│ Anyone with this link can view your site, and open      │
│ their own copy in Site Builder. Your site stays as it   │
│ is; if you change it later, share a new link.           │
│                                                         │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ https://tools.learningwaypoints.com/site-builder/#v…│ │
│ └─────────────────────────────────────────────────────┘ │
│ (If > 8k chars: "A long link (11k characters). Email or  │
│  a class page is safest; some chat apps cut it short.") │
│                                                         │
│ Nothing is uploaded: the site is inside the link.       │
│                                                         │
│ ▸ Editable copy / classroom starter link                │
│   [ Parts: Everything ▾ ]  [ ] Lock parts & templates   │
│   [ https://…#open=… ]  [ Copy editable link ]          │
│                                                         │
│                     [ Close ] [ Try the link ] [Copy link]
└─────────────────────────────────────────────────────────┘
```

### Share dialog (when the site has uploads, or is over 20k chars)
```text
┌─ Share ─────────────────────────────────────────────────┐
│                                                         │
│ This site has uploaded pictures, sounds or apps, so it  │
│ can't fit in a link.                                    │
│ (Or: "This site is too large for a link.")              │
│                                                         │
│ • To let someone view it: Export website (.zip).        │
│ • To let someone edit a copy: Save the file, and they   │
│   can open it with File → Open in Site Builder.         │
│                                                         │
│           [ Close ] [ Export website ] [ Save the file ]│
└─────────────────────────────────────────────────────────┘
```

### View-only page (`#view=…`)
```text
┌─────────────────────────────────────────────────────────┐
│ Hill Road Honey · Made with Site Builder                │
│                            [ Open a copy in Site Builder]
├─────────────────────────────────────────────────────────┤
│                                                         │
│         (Sandboxed finished website, full height,       │
│          clicking links switches between its pages)     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Decided, and what was turned down

| Decided | Why | Turned down |
|---|---|---|
| **Share** menu (`Share by link…` + `Export website`) | Matches App Builder's top bar plan (`Options \| Create \| Share`) and avoids widening the bar at 1280/1366 px with Easier reading. | Adding a separate Share button beside Export website. |
| Allow typed HTML and Custom HTML blocks in links | `#view=` runs in Site Builder's no-script, no-fetch sandboxed iframe (`default-src 'none'`), so pasted HTML can't run JS or fetch external resources, and beginners can share typed pages from early lessons. | Blocking typed HTML / Custom HTML as file-only. |
| Include classroom starter fold (`#open=` + `?level=` + `&lock=1`) in v1 | Matches App Builder and stays out of beginners' way inside a closed `<details>` fold. | Deferring starter links to a later version. |
| Strip random node/page IDs (keeping `components[].id`); warn at 8k, cut off at 20k | Keeps links 20–32% shorter (all templates under 3k chars) and stops generating links that chat/email/LMS tools silently truncate. | Leaving random IDs in, or allowing unbounded URLs. |

---

## Building it (when scheduled)
1. **Core (`src/core/share-link.js`):** `canShareByLink(project)`, `stripShareIds(project)`, `encodeSite(project)`, `decodeSite(text)` (or move the tiny `deflate-raw`/`base64url` helper to `../shared/share-codec.js` and run App Builder's tests too). Core unit tests in Node covering round-trips, all 6 templates + Bush Club, My components preservation, uploads/sounds/apps rejection, and truncated/invalid input.
2. **Viewer (`src/view-page.js`):** `#view=…` full-height sandboxed iframe using `siteFiles(project)` with internal page navigation, slim header bar, **Open a copy in Site Builder** (`#open=…`), and broken-link screen.
3. **Share menu & dialog (`src/ui/share.js`, `src/app.js`):** replace standalone Export website button with the **Share** menu (`Share by link…`, `Export website`, keeping `data-do="export"`), handle `#view=` / `#open=` on boot and `hashchange`, and strip `?lesson=` when opening `#open=`.
4. **Tests:** browser tests for Share by link (fits, uploads fallback, >20k fallback, classroom starter fold), `#view=` multi-page navigation + untouched localStorage, `#open=` moving prior work to Recent + Undo, broken link screen, and top-bar height at 1280/1366 px with Easier reading.
5. **Lesson / test check:** update any browser test or lesson reference that clicks `Export website` directly (use the `top-bar.mjs` helper).
