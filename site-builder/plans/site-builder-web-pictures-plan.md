# Site Builder: pictures from the web — plan (23 Dec 2026)

## Where it's up to (23 Dec 2026)
- **Built and merged to `main` as `0.40.0`.**
- Future attribution shortcuts (auto-fill site name from URL + smart citation paste) recorded below for a later pass.

---

## Decisions (with reasons and what was turned down)

1. **No search inside Site Builder.** Choose image (and Settings on built pages) gets **Find a picture online**, which lists safe sites and opens them in a new tab. Students come back and upload the picture or paste its address.
2. **Site list: Pics4Learning and Openverse.**
   - **Pics4Learning** (`pics4learning.com`): human-curated for schools, no account, built-in citations, small/older library.
   - **Openverse** (`openverse.org`): large Creative Commons library, sensitive results filtered out by default, no account, one-click copyable credit.
   - *Turned down:* **Photos for Class** (returns 404); **Pixabay** (login wall for full-size downloads, sponsored Shutterstock ads, hotlinking banned in Terms of Service); **Wikimedia Commons** (no safe filter for beginners).
3. **Uploading is the main way; pasting a web address is second.** Links can break, don't work offline in exported zips, and most school-safe sites expect downloads rather than hotlinking.
4. **Always ask for description and credit for web pictures.**
   - Pasting a web link requires **Description** (or *Just decoration*) plus **Made by** and **Where it's from** before **Use this picture** enables.
   - The credit shows on the page using plain, standard HTML (`<figure class="picture-credit">` + `<img>` + `<figcaption>`). Pictures without a credit stay plain `<img>` (no change to existing sites or Lesson 1).
   - Uploaded pictures also get optional **Made by** and **Where it's from** fields in Settings, with a gentle hint (*"If you found this online, say who made it and where it's from"*).
5. **Outline marks linked pictures as "from the web".**
6. **Teacher setting: `Off` / `Approved sites` / `Any link`.**
   - **Philosophy:** teach copyright, don't police — don't over-disable ordinary web features by default.
   - **Default in free-use Site Builder:** **`Any link`**. We still endorse Pics4Learning and Openverse in *Find a picture online*, lead with upload, and require credit.
   - **Default in guided lessons (`?lesson=…`):** **`Off`** unless the lesson opts in via `webPictures: any` or `approved`, so Lessons 1–4 stay uncluttered.
   - **How teachers set it:** URL parameter (`?web-pictures=off` | `approved` | `any`), lesson frontmatter (`webPictures:`), and a dropdown in **Share → Classroom starter link**.
   - **Meaning of `Off`:** hides both *Find a picture online* and pasting web links, and keeps Preview strictly `img-src data: blob:`. (*Turned down:* hiding only pasting links while keeping the finder visible, as "Off" was ambiguous.)
   - **`Approved sites` host list** (when a teacher opts in): `pics4learning.com` (and `www.pics4learning.com`), `upload.wikimedia.org`, `live.staticflickr.com` (and `*.staticflickr.com`). Links to other hosts are declined with a nudge to download and upload instead.
   - Changing the setting never deletes an existing linked picture in a saved file.
7. **Sharing by link (`#view=` in 0.38.0): opt-in with a trust warning.**
   - `#view=` starts safe (blocks outside fetches; web pictures show a calm placeholder with their `alt` text and credit).
   - When a shared site contains web pictures, a slim warning bar appears under the `#view=` top bar: *"This site has pictures from other websites that haven't been checked. Only show them if you know and trust who made this link."* with a **Show web pictures** button.
   - Clicking **Show web pictures** reloads the `#view=` iframe with `img-src data: blob: https:` (still `default-src 'none'`, no scripts or forms).
   - The **Share by link** dialog notes that viewers will be asked before web pictures load.
   - *Turned down:* auto-loading external URLs in `#view=` without asking (privacy/safety risk on serverless links); placeholder-only (inconvenient for teachers marking student work); blocking Share by link entirely (loses link sharing for any site with one web picture).

---

## Mock-ups

### Choose image dialog (typed pages)
```text
┌─ Choose image ──────────────────────────────────────────┐
│                                 [ + Upload picture ]    │
│                                                         │
│ ▸ Find a picture online                                 │
│   Download a picture, then upload it here.              │
│   • Pics4Learning ↗  — curated for schools              │
│   • Openverse ↗      — big library, copy the credit     │
│                                                         │
│ Yours                                                   │
│ [ thumb ] [ thumb ]                                     │
│                                                         │
│ Ready to use                                            │
│ [ river ] [ forest ] [ coast ] …                        │
│                                                         │
│ ▸ Or paste a web address (links can break)              │
│   Picture address: [ https://…                      ]   │
│   [ live thumbnail preview, or plain error message ]    │
│   Description:     [ What does it show?             ]   │
│   [ ] Just decoration                                   │
│   Made by:         [ e.g. Jane Doe                  ]   │
│   Where it's from: [ e.g. Openverse                 ]   │
│                                                         │
│                               [ Cancel ] [Use picture]  │
└─────────────────────────────────────────────────────────┘
```
*(Built pages: Settings shows **Find a picture online** and **Or paste a web address** right alongside **Your pictures** + **+ Upload**, with **Made by** and **Where it's from** under Description.)*

### On the page & in the Outline
```text
Page:                                  Outline:
┌───────────────────────────┐          ▸ [thumb] Image  alt Kookaburra… · from the web   img
│                           │
│       (kookaburra)        │
│                           │
└───────────────────────────┘
Photo by Jane Doe, Openverse
```

### Generated HTML & CSS (only when credit is present)
```html
<figure class="picture-credit">
  <img src="https://…" alt="A kookaburra on a branch">
  <figcaption>Photo by Jane Doe, Openverse</figcaption>
</figure>
```
```css
/* Image credit */
.picture-credit {
  margin: 0;
}

.picture-credit figcaption {
  margin-top: 0.35rem;
  font-size: 0.85rem;
  opacity: 0.75;
}
```
*(Written to `style.css` only when the site has at least one picture with a credit.)*

### Teacher setting in Share → Classroom starter link
```text
▾ Editable copy / classroom starter link
  Parts: [ Everything ▾ ]   Web pictures: [ Any link ▾ ]
  [ ] Lock parts & templates
  [ https://tools.learningwaypoints.com/site-builder/?web-pictures=approved#open=… ]
```

### Shared view (`#view=`) when the site has web pictures
```text
┌──────────────────────────────────────────────────────────────────────┐
│ Bush Club · Made with Site Builder          [ Open a copy in Site Builder ] │
├──────────────────────────────────────────────────────────────────────┤
│ This site has pictures from other websites that haven't been checked.│
│ Only show them if you know and trust who made this link.             │
│                                                  [ Show web pictures ]│
├──────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────┐                              │
│  │ Picture from the web (hidden)      │                              │
│  │ A kookaburra on a branch           │                              │
│  └────────────────────────────────────┘                              │
│  Photo by Jane Doe, Openverse                                        │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Edge cases & behaviour

1. **Pasting a page's address instead of a picture's** (e.g. `openverse.org/image/…`, `pics4learning.com/details.php?img=…`):
   - Reject non-`https://` schemes (`file:`, `javascript:`, `data:`; offer to upgrade `http://` or warn).
   - Test-load the URL in a hidden `new Image()` (`referrerPolicy = 'no-referrer'`) and show a live thumbnail in the dialog before **Use picture** enables.
   - If it fails and looks like a web page (no image extension, or `/image/`, `/photos/`, `details.php`, `.html`), say: *"That looks like a web page, not a picture file. Right-click the picture and choose **Copy image address**, or download it and upload it instead."*
2. **When a picture won't load** (broken link, offline, blocked by school filter):
   - **While adding:** stays blocked with a plain message nudging them to download and upload instead.
   - **Later in Preview (and `#view=` after opt-in):** `onerror` replaces the broken image with a calm placeholder box showing the `alt` text + *"This web picture couldn't load — the link may be broken or offline."* The part stays clickable in the editor so they can replace it.
3. **Preview CSP (`src/ui/preview.js`):**
   - `Off`: `img-src data: blob:` (unchanged).
   - `Approved sites`: `img-src data: blob:` plus the approved host origins only.
   - `Any link`: `img-src data: blob: https:`.
   - `default-src 'none'` stays in place — still no scripts, forms, or other fetches.
4. **Typed pages & Custom HTML blocks:**
   - **Choose image…** inserts `<figure class="picture-credit">…<figcaption>…</figcaption></figure>` with the student's description and credit.
   - Hand-typed `<img src="https://…">` in `check.js`:
     - Allowed under current setting: shows in preview (replaces the current *"don't show in the preview yet"* notice).
     - Blocked by `Off`: *"Web pictures are turned off here. Upload the picture instead, or ask your teacher."*
     - Blocked by `Approved sites`: *"Pictures from that site aren't allowed here. Download and upload it instead, or use Pics4Learning or Openverse."*
5. **Exported site (`.zip`):**
   - Linked web pictures stay as `src="https://…"` with their `<figcaption>` credit (not fetched into `images/`).
   - Export confirmation adds a note when web pictures are present: *"This site links to X picture(s) on the web, so they need the internet to show."*
   - `savesAsZip` stays `false` for sites with only web pictures (`.site.json` stays small and shareable by link).
6. **Saved project format:**
   - Bump `VERSION` from `10` to `11` in `src/core/tree.js` when adding web picture URLs (`url:https://…`) and `creditBy` / `creditFrom` props on `image` nodes, keeping full backwards compatibility with v1–v10 files.

---

## Expected files to change (when approved)
- Core (Node-testable, no DOM): `src/core/pictures.js`, `src/core/types.js`, `src/core/tree.js`, `src/core/generate.js`, `src/core/check.js`, `src/core/put-picture.js`, `src/core/levels.js` (or new `src/core/web-pictures.js`), `src/core/share-link.js`
- UI & state: `src/state.js`, `src/media.js`, `src/ui/choose-picture.js`, `src/ui/props.js`, `src/ui/outline.js`, `src/ui/preview.js`, `src/ui/share.js`, `src/view-page.js`, `src/style.css`, `src/app.js`
- Docs & build: `site-builder/index.html` (rebuilt), `site-builder/HANDOFF.md`, `site-builder/ROADMAP.md`, `site-builder/NOW.md`
- Tests: new core unit tests + browser tests (including `#view=` opt-in, CSP enforcement, typed pages, and error states).

## Future enhancements (agreed to keep for later, 23 Dec 2026)
1. **Auto-fill "Where it's from" from the URL:** When a student pastes a direct image URL from a known host (e.g. `pics4learning.com` → `Pics4Learning`, `upload.wikimedia.org` → `Wikimedia Commons`, `*.staticflickr.com` → `Flickr`), pre-fill **Where it's from** automatically so they only need to type **Made by**.
2. **Smart paste for copied citations (Pics4Learning & Openverse, plus uploads):** Both Pics4Learning (`Smith, Jane. "Bald Eagle." Pics4Learning…`) and Openverse (`"Bald Eagle" by Jane Doe is licensed under CC BY 2.0`) provide a ready-made citation line to copy. Parsing a pasted citation into **Made by** and **Where it's from** automatically (falling back cleanly to manual typing if the format doesn't match) reduces friction without needing a backend or external API calls.

## Not tested yet
- Live-clicking **Pics4Learning** and **Openverse** in a real browser (their policies were checked via web search; Matthew confirmed Photos for Class returns 404 and Pics4Learning works).
