# Custom CSS in Site Builder

## Where it's up to

**Release 3 · approved and merged as 0.50.0 on 24 Dec 2026.** Matthew approved indented CSS and the @ settings. Whole-site, page and inline CSS and extra classes share the same parser and safety checks as Your CSS; malformed CSS gives advice, external loads and misplaced settings block creation at their paste line. CSS-off prompt matches 0.49.0 byte for byte in site-only and combined site portions. Review CSS shows source lines and safe page thumbnails; it works even if the checkbox is off. No new save format, App Builder prompt, engine, lesson or workflow changes.

- Fresh AI evaluation: three independent agents given only the exact prompt, one reply each; no repair needed. Exact prompt/reply files and tests under `tests/evals/site-css-ai/` (repo root). Chess: 2 pages, all three CSS scopes, Show more, actual purple/green/teal in thumbnails. Reading challenge: CSS, Show more and book counter, bright orange cards and 24px corners; both halves read and app checks passed. Vague garden: read, no custom CSS (AI used the named look; CSS is permitted rather than forced). No personal data. The two halves repair independently in a separate failing fixture.
- 38 focused core tests passed; 10 AI window browser tests passed, including the fresh reply (the updated test also clicked Add book and Reset), and a further imported-site browser test checked both link modes and the actual exported files. Purple, green and teal match in all routes. The default system Chromium launcher had no binary and Playwright's CDN was blocked; used a temporary Chromium 158 package from npm, not a repo dependency. Screenshots: [Copy prompt](custom-css-evidence/release-3-copy-window.png) and [Review CSS](custom-css-evidence/release-3-review-window.png) at 1366 × 650. Matthew approved commit `1e20619` after full branch run 51522805291 passed (241 unit, 221 browser tests). Main had no intervening changes. Merged as `a8f05da`; main run 51533296644 passed (241 unit, 221 browser tests), and publish run 51533296620 passed. Live HTML, app reader and player matched the merged build byte for byte. Headless Chromium on the downloaded live files checked the CSS checkbox, copy, review, make, purple/green/teal across pages, and the combined orange-card site with a working book counter. No page errors. Safari, real iPad and a real classroom trial not tested.
- Text creation remains for supported parts; writer refuses typed bodies, unsupported parts/settings, components and media instead of dropping them. No visual controls or editing existing sites from AI text.

**Release 2 · merged as 0.49.0 on 24 Dec 2026.** Matthew approved `5d84411` after full GitHub runs 51504493396 (234 unit and 219 browser tests) and 51504493546 (App Builder) passed. The chess club example was checked in both link modes and offline, including switching pages. A saved ZIP reopened with all three scopes. Based on Show more and updated through main `e5241a7`. [Page editor](custom-css-evidence/page-css.png) and [Why purple?](custom-css-evidence/why-purple.png) at 1366 × 650.

- Everything adds one page block, inline declarations and the property explanation. Older saves open. Format v14 keeps drafts, including an empty page block. No AI or visual controls in this release.
- `src/core/css-cascade.js` ranks sources using browser facts supplied by `src/ui/css-why.js`. The browser checks a temporary declaration at the same position and priority in the frame and restores it before paint. Equal colours alone cannot identify a winner. Layers, transitions and unverifiable cases show the computed result and possible sources. The panel covers 12 common properties and follows one variable reference. It makes no prediction about removing a rule.
- Safe inline styles and their classes transfer to equivalent parts in Everything. Unsupported markup or resource-loading styles stay in Custom HTML. Existing class-only conversion is unchanged. No change to the checks on typed HTML or Custom HTML.
- Focused checks passed for the core, both link modes, Preview, conversion, levels and editor controls. GitHub found two regressions on `f674aa0`. The CSS buttons now meet the minimum text size and the inline textarea is created when opened so the folded field does not interfere with Custom HTML. Both original tests passed unchanged with the fixes. Safari and physical iPads remain untested.

**Release 1 · finished and live as 0.45.0 (24 Dec 2026).** Matthew approved `ccca8a8`, full branch run 51448074602 (214 unit, 202 browser tests), and it merged into main as `f93bdea` with only concurrent NOW.md notes brought in. Main full run 51454730185 passed (214 unit, 202 browser tests); publish run 51454730223 succeeded. The live HTML matched the merged build byte-for-byte. Chromium: opened a genuine version-11 Bush Club save downloaded using 0.44.0; added `h1 { color: purple; }`, checked editor and Preview, opened the generated shared link and checked its heading, downloaded the ZIP and opened it offline (rule last in css/style.css). No errors. Safari and real iPads not tested.

**Release 1 decisions and evidence.** Matthew clarified: Your CSS alone is checked. Typed HTML and Custom HTML retain existing preview, link and export behaviour, including the unfinished-style regression test. Unsafe resource attempts in Your CSS are omitted from Preview and blocked from links/export with a line link. Unfinished or misspelt CSS is advice only, still previewed/shared/exported as the last stylesheet section. Valid properties such as transition need no allowlist. css-tree token checks are separate from recoverable syntax parsing. parse5 removed. Generated component names cannot break CSS or HTML comments. Layout editor, class lookup (including generated rule mentions), code links, completion, colour picker and local Pause are connected. 101 focused Node tests passed; 17 targeted Chromium checks passed after bringing in 0.44.0, then 8 passed after the final editor fixes (includes unchanged Custom HTML regression). Browser coverage intercepts requests in Preview and a deliberately crafted shared link with web pictures enabled. Main was brought in again when the page-events plans landed. Built index is 717,126 bytes vs 506,647 on main (+210,479; 191,649 bytes from css-tree and its dependencies according to esbuild). Two screenshots: [Layout](custom-css-evidence/custom-css-layout.png) and [expanded](custom-css-evidence/custom-css-expanded.png). Class use lookup is based on source tags, not the browser-repaired DOM of malformed HTML. Advice covers syntax recovery and common spelling slips, not exhaustive property validation. Full CI run 51447730386 passed 213 unit tests but failed the core layer guard, which assumed no external library at all. Narrow exception for the approved DOM-free css-tree dependency in custom-css.js only; the browser globals guard remains. The subsequent branch and main runs passed as recorded above.


- Release 1: whole-site CSS in Layout, saved rules and extra classes, safety checks, editor, class uses and rule mentions, Preview, links and export. No computed cascade explanation.
- Release 2: This page only and Just this part in Everything, including the full Why purple? explanation.
- Release 3: Create with text / AI.
- Visual controls and advanced layout tools remain later, unscheduled. No merge until Matthew approves after full CI.

Push after each working piece; run focused local tests and leave full tests to GitHub. If a step is substantially harder than planned, stop and report rather than work around it.

## Brief for release 3 (orchestrator, 24 Dec 2026)
Matthew has asked for release 3: custom CSS in **Create with text / AI**. Releases 1 and 2 are live (0.49.0).

**Build "Create with text / AI · proposed contract for step 6", below.** It has the text format, a full example, the window and the tests. Start with a quick mock-up of the
window with the box ticked, and the example prompt text. Show Matthew, then build once he says yes. This brief wins where they differ:

- **The plan is older than the combined prompt.** **Include an app** is now in the same window (0.47.0), and **Show more** is a part (0.46.0). Check that CSS, an app and
  Show more all work in one reply, and that **Copy errors for AI** still asks for only the broken half.
- **The same rules as Your CSS on screen:** CSS that loads something from outside must be fixed before the site is made. Unfinished or misspelt CSS gets advice and
  never blocks. Text in the wrong place, such as CSS under **Every page**, is an error with its line number.
- **Include custom CSS is off by default.** With it off, the prompt must be exactly as it is now, letter for letter.
- **Creating new sites only.** Rewriting an existing site from text stays out, and so do the visual controls.
- Leave App Builder's prompt and `event-core/` alone.

**Check it with real replies before calling it ready.** Give the exact copied prompt to a fresh AI that sees nothing else, for three ideas: one with CSS only, one with CSS
and an app, and one short, vague request. Allow one **Copy errors for AI** each. Report what read first time, what read after one repair, and whether the CSS did what was
asked. Save the replies as tests, with nothing personal in them, beside the ones on `site-builder-app-prompt-evals`.

- Work on a new branch, `site-builder-css-release-3`, from `main`. Push when you start, after each piece, and when you stop to ask something.
- Run only the tests you need yourself, and let GitHub run the full set. Take the next free version number.

**When GitHub's full run passes,** send Matthew two screenshots, the table of replies and three things to try. Don't merge until he says so.

## Brief for release 2 (orchestrator, 24 Dec 2026)
Matthew has agreed that release 2 comes after **Show more** merges. Check that it's on `main` before you start.

**Build release 2 only:** **This page only**, **Just this part**, and the **Why purple?** explanation, all in Everything. Release 3 (AI text) and the visual controls stay out.

- Work on a new branch, `site-builder-css-release-2`, from `main`. Push when you start, after each piece, and when you stop to ask something.
- **Settle "which rule wins" early.** The visual controls will need to ask the same question later, so keep it in `src/core/`, apart from the screen. When it can't
  tell which rule won, it says so and never guesses.
- **The same rules as release 1:** what loads from outside is blocked, and anything unfinished or misspelt gets advice and never blocks. Typed pages and Custom HTML
  keep working exactly as they do now.
- **Leave `ai-window.js` and the AI prompt alone.** Another chat is changing them on `site-builder-app-prompt`.
- Sites that don't use the new places must export exactly as they do now, and older saved sites must still open.
- Run only the tests you need yourself, and let GitHub run the full set. Take the next free version number.

**When GitHub's full run passes,** send Matthew two screenshots and three things to try. Don't merge until he says so.

## Agreed direction after discussion

1. Follow the HTML teaching sequence. Write a small piece of real CSS, see its effect, then learn to reuse it. Existing Style and My components controls stay available throughout their current sets.
2. **Layout** introduces whole-site rules, selectors and user classes. **Everything** adds the page block and inline box. This replaces the initial suggestion to hold all CSS until Everything.
3. Help with property and value completion, colour swatches and a picker, checks and live feedback. The learner can always type the entire rule. No Tailwind, new styling language or compulsory property form.
4. Defer a visual property editor. It could speed up familiar work later. Starting with a two-way visual editor would require handling arbitrary CSS before a learner could try their first rule. Preserve the text now so the option stays open.

**Suggested details** below include exact placement, shortcuts, supported syntax, error handling and implementation order. The three destinations in the brief are settled.

## Agreed in the brief

- **Whole site** is the usual choice. One place for rules at the end of `css/style.css`.
- **This page only** is a CSS block on a page. Export a `<style>` in its `<head>`.
- **One thing** takes declarations in the part’s settings. Export them in its `style` attribute.
- Show what the author wrote, explain conflicts and common slips, protect the editor and allow no external fetches from CSS. Leave room for events to add or remove classes later. Custom JavaScript is out of scope.

Everything below is a suggestion unless marked **Today**. The examples show what a learner would see.

## First lesson in Layout · suggested screen

Start with a page containing a heading. Open **Style → Whole site → Your CSS**. Type a rule for `h1` before introducing a class. Picking a class, saving a component and opening Code are all optional.

**Desktop at 1366 × 650, without the lesson panel.** Existing top bar stays across the window with Parts set to Layout. Read each column from top to bottom. The widths follow the existing grid and are approximate.

| Left · 478 px | Middle · 601 px | Right · 287 px |
|---|---|---|
| Add ▸ | **Home** · + Page · Preview | This page · **Whole site** |
| **Outline** · Code · Full screen when in Code | Outlines · Boxes · **Style** | **Your CSS** ▾ · Expand |
| Page · body | **🟣 Chess club** | Applies to every page. |
| ↳ Heading 1 | Fridays at lunch | **Find a class** |
| ↳ Paragraph | | 1  `h1 {` |
| | | 2 　`color: purple;` |
| | | 3  `}` |
| | | 🟣 **Change colour** · **See in Code** |
| | | Style · Colours · Make it yours ↓ |

The purple dot here represents the heading colour. No dot is added to the page. Maintain the current 35/44/21 proportions, settings minimum in normal editing and existing lesson grid. Use the builder’s fonts, field borders and focus rings. Keep labels outside the text. Start with eight visible lines in the full-width Settings field. Wrap controls onto new lines before shrinking the text. Long lines scroll within the editor. The right panel scrolls independently.

**Empty state** — A blank field with “Try changing the colour of a heading.” Show `h1 { color: purple; }` as a selectable example below. Never insert it on focus or count it as work. If the page has no heading, suggest an element actually present or invite the learner to add one. Closing the disclosure keeps the text.

**Next task** — Add a second heading. Both turn purple. Pick one, add the class `featured` and choose **Write a rule**. Show the new selector with the cursor inside its braces only after that explicit action. Change its colour to teal. Ask which heading changes and why. This is the handover test for Layout. The club example below tests Everything.

### Expanded editor and typed lessons

| Lesson panel · about 301 px | Code · roughly 478 px on a typed lesson | Page · remaining width |
|---|---|---|
| **Keep the existing step visible** | index.html · **css/style.css** | Home · Preview |
| Change the heading colour. | **Your CSS · Whole site** · Done | **Chess club** |
| | 1  `h1 {` | The heading changes as you type. |
| | 2 　`col`▏ | |
| | **Suggestions** · color · column-gap | |
| | **Find a class** · **Pause my CSS** | |

- **Expand** moves the active field to the left workspace temporarily. Keep the page beside it. Hide Add and the normal file contents there until **Done**. Label the scope and destination file. Keep the source in one editable field. Show a return link in Settings if visible. Done returns to the previous tab, focus, selection and scroll. It does not commit a second edit.
- **Today** an open typed lesson can hide the entire Settings panel. Give the CSS file a **Write CSS** action even when no rules exist. Open the expanded field directly. For page CSS offer **This page only** in the HTML file header when allowed. Keep the same route in Full screen. Leave lesson placement, guide and ticks alone.
- Reuse the read-only head already drawn above the typed body. Mark page CSS there. Keep body-relative check locations stable as generated lines change. Refresh file line numbers, outline links and selection offsets even when body text is unchanged.
- At narrow widths or with Easier reading, stack the actions, keep Done reachable and keep the suggestions inside the editor area. Never overlay the lesson, cover the current line or depend on hover. Test the lesson on both sides and folded.

### Typing behaviour

| Cursor or action | Response |
|---|---|
| `col` at the start of a declaration | Offer local property names. Accepting **color** adds a colon and space only if absent. |
| `display: fl` | Suggest **flex**. Replace only the current token. Leave existing punctuation intact. |
| Cursor on `purple` or `#663399` | Show an accessible swatch beside the field with the literal value. Open the picker on request. Preview inside the picker. Confirm changes one token in one Undo step. Cancel preserves spelling. |
| `var(--accent)`, a gradient or an ambiguous value | Preserve the expression. Offer no destructive colour conversion. |
| Missing brace or unresolved class | Show the first issue below the field and offer the remaining count. A line link focuses the exact range. Keep the page visible. |

Use a small bundled vocabulary for common colours, spacing, borders, typography, display, flex and grid. Suggestions are examples, never the validity list. No completion inside comments or strings. Arrow keys move through an open list, Enter accepts an explicitly highlighted item, Escape closes the list before closing the expanded editor. Tab moves focus. Allow touch selection, announce the focused option and avoid interrupting text composition. Plain typing must still work with suggestions dismissed.

**Later visual editor, excluded from the first build** — A selected simple rule could show grouped Spacing, Type and Border controls beside **Edit CSS**. A change would replace only the selected declaration’s value in the source. Preserve comments, order, duplicate fallbacks, units and unsupported rules. When the target is ambiguous, jump to the source. Never maintain a second style model or regenerate a sheet from a form. App Builder already uses property controls and Event Text. Its object properties do not have to round-trip arbitrary CSS.

## Mock-up · a club site

**Today** the left panel has Add above Outline and Code. Style opens Whole site on the right. A saved Hero called Club banner already shows its class and use count. Its Surface, Align and Border controls share a look. Custom HTML gives you a box with feedback in Settings. Keep those conventions.

### 1 · Start with a shared look

| Outline / **Code** | **Home** · Events · Preview | This page / **Whole site** |
|---|---|---|
| index.html · **css/style.css** | **Chess club** | **Your CSS** ▾ |
| Written for you · Style, Hero, My components | Fridays at lunch | Change every club banner on the site. |
| **Written by you** · Whole site | 🟦 Blue border | **Find a class** · `.club-banner` · 3 uses |
| `.club-banner {` | | `.club-banner {` |
|   `border: 3px solid blue;` | |   `border: 3px solid blue;` |
| `}` | | `}` |
| **Edit in Whole site** | | **See in Code** · **Expand** |

Put **Your CSS** near the top of Whole site as a closed row, above Style, Colours and Make it yours. Show a rule count once used. Keep the existing Style button. A short link from the colour controls helps someone who starts there. Expand gives a wider editor for long rules. Both views edit the same text. Changing or resetting Style leaves it intact.

### 2 · Give Events a different border

| **Outline** / Code | Home · **Events** · Preview | **This page** / Whole site |
|---|---|---|
| **CSS · This page only** | **Friday tournament** | **CSS · This page only** |
| Page · body | 🟩 Green border | `.club-banner {` |
| ↳ Hero · Club banner | The Home banner stays blue. |   `border-color: green;` |
| ↳ Hero · Club banner | | `}` |
| | | **See in Code** · **Remove block** |

Offer **Add → CSS · This page only** beside Custom HTML and a shortcut in This page. One block per page, pinned above the body. Adding again opens it. No drop target, nesting, blank space or extra visible element. Body position would imply that only parts below it change. Multiple blocks would need another ordering rule. Copying a page copies its block. Removing it supports Undo.

### 3 · Pick the first banner on Events

| **Code** · events.html | **Events** | **Hero** · Settings |
|---|---|---|
| In the head · **Written by you** | 🟪 **Friday tournament** | **Shared look** · Club banner |
| `<style>` … `</style>` | Purple border | `.club-banner` · 3 uses · **Write a rule** |
| In the body · **Written by you** | 🟩 **Sunday practice** | **Classes** · `.hero` · `.club-banner` · **+ Add class** |
| `style="border-color: purple;"` | Green border | **Just this part** ▾ |
| **Edit in Hero** | | `border-color: purple;` |
| | | **Why purple?** ▾ |

Put **Classes** and **Just this part** before Box model. Show the opening tag and the prompt “Type a property and a value. Leave out the selector and braces.” The inline box starts folded so shared rules are easier to find. Use the part’s outer element, including the table wrapper, credited picture’s figure, Custom HTML wrapper and App frame. Show the actual tag. An App’s contents stay separate. For a shared navbar or footer say “This part appears on several pages” and offer page CSS for a local change.

**Code** keeps the two real files and Full screen. Mark author ranges with a labelled gutter and keyboard-accessible Edit links. Mark just the new class tokens and style attribute on a mixed line. Keep labels out of copied and exported text. Generated lines stay read-only. Selecting a part never switches tabs. **See in Code** explicitly jumps to the right range. Replace blanket “Written for you” and “No CSS of its own” hints when custom rules apply. Keep unapplied drafts in Settings with a reason.

## Who sees it

| Parts set | Suggested starting point |
|---|---|
| Basics | Keep existing controls. |
| Components | Keep My components and its class label and count. Offer Copy class. |
| Layout | Add **Your CSS** for whole-site rules, **Find a class**, extra classes and **Write a rule**. Keep Box model. |
| Everything | Add **This page only** and **Just this part** alongside Custom HTML. Keep all Layout features. |

As today, sets filter new work. Existing CSS stays visible, editable, removable and exportable at every set. A locked lesson keeps its set. Typed HTML remains available. CSS does not inherit the AI restriction on lessons.

## Find the right class

- Pick a part to see its tag, built-in classes and shared component class as read-only chips. **Write a rule** opens Whole site at an existing rule or offers a new rule for that selector. If there are several matches, list them by line. From a page block, **Find a class** stays on that page.
- Group the picker by My components, classes you added and built-in classes. Show uses on this page and across the site, with links to the matching parts or typed lines. Count actual instances, including typed HTML and Custom HTML. Exclude unused starter templates. Label a saved but unused component separately.
- For a plain heading, **+ Add class** accepts a name such as `featured` or reuses one. Show `class="featured"` beside `.featured`. Explain a leading dot, reject spaces in a single name and avoid duplicates or collisions with reserved names. Allow several tokens. Never turn an ordinary class into a component link. Copy extra classes and inline values with the part. Component starters snapshot them once. Later inline edits affect only that copy.
- **Today** Rename recalculates the shared class. **Suggest** keeping the class stable on display-name changes, including existing projects. Show the retained name. This avoids rewriting selectors, comments and typed HTML. Detach removes only the component link and its generated class. Warn before deleting a referenced component. Keep authored rules even at zero uses.

## Why purple?

Show this disclosure beside the affected setting or in the part’s **CSS** details. Use the actual page, viewport and current state. Each source opens at its line.

| Border colour | Source | Why |
|---|---|---|
| **Purple · applies now** | This part · inline | A normal inline declaration wins over both normal rules. |
| ~~Green~~ | Events · line 2 | Same selector as the site rule, later in the document. |
| ~~Blue~~ | Whole site · line 2 | The border shorthand also sets colour. Its width and solid line still apply. |

“Remove purple and this banner will be green.” Show that prediction only when verified. Include generated rules, shared looks, variables and inheritance where relevant. A more specific site selector such as `.hero.club-banner` can beat the later page rule. An important stylesheet declaration can beat normal inline CSS. Never add importance automatically.

Start with ordinary matching selectors and longhands, expanding common shorthands. Check active conditions, importance, specificity and source order against the browser’s computed result. Matching colours alone cannot prove which rule won. For layers, transitions or other cases we cannot trace reliably, show the computed value and possible sources with “We can’t tell which rule set this.” No invented winner.

## Checks while writing

Wait for a short pause like typed HTML. Give a line, highlight the relevant text and offer a jump. Keep typing, Undo and Save available. Parse rules and declarations in their own contexts, respecting strings, escapes and comments.

| Slip | Feedback |
|---|---|
| Missing brace | “The rule on line 2 needs a closing }.” |
| Two declarations run together | “Did you mean to put a semicolon after blue, before padding?” The final semicolon is optional. |
| `colour` | “Browsers use color here. Did you mean color?” Treat unfamiliar properties as advice. Allow custom properties. |
| Unused class | “Nothing on Events uses .featured yet. It’s on Home.” For site rules check all pages. Offer Find or Add to selected part. |
| Full rule in the part box | “Keep just the declarations here, or open Whole site to write a rule.” |

Use class tokens, not a failed selector match. A hovered element need not be hovered now. Never delete unused rules. Keep incomplete edits as drafts with line advice. Preview and distribute the actual source even if unfinished, because it follows generated CSS. Omit only resource-loading drafts from preview, and require repair before distribution.

## Boundaries and recovery

**Today** Preview and the link viewer use separate frame renderers. They can allow web pictures. The picture policy alone cannot promise offline CSS. Custom HTML containment repairs markup boundaries, but a style inside it can still affect the whole page.

- Apply the locally bundled parser and independent resource-token checks to Your CSS before any rendering, including saved files and links. Do not change typed HTML or Custom HTML checks or output in release 1. Never test pasted CSS by inserting it into the builder.
- Suggest ordinary selectors, common visual declarations and width media queries. Block imports, URL values and resource-loading functions, including string-based image sources. Do not reject unfamiliar properties or valid CSS merely because it is not on a list. Check decoded tokens, nested functions, escapes and resource tokens in custom property definitions. Unknown syntax is advice, not grounds to block. No remote parser, fonts, checker or AI calls. Existing explicitly chosen web pictures are separate. CSS gains no access even to approved hosts.
- Keep the script-free page frame with same-origin inspection. Never grant scripts there. Keep embedded apps separate. Use restrictive frame policy as a second barrier. Insert CSS as text, escape attribute values on export and reject HTML style end-tag sequences in page CSS, even in comments. Recheck at export because a downloaded site loses the editor sandbox. The guarantee concerns CSS. Independently supplied HTML, apps and web pictures have their own policies.
- Limit syntax-analysis work on large drafts, but scan all resource tokens; do not block a draft solely for length or syntax. Keep selection, warnings and **Pause my CSS** outside the frame. Pause all authored CSS locally, retaining the text and generated styles. Allow reopening with CSS paused if a page hides everything. Keep this switch out of the project and export.

## One project, every route

| Route | Suggested behaviour |
|---|---|
| Typed pages | Keep the editable HTML body exactly as typed. Whole site works as usual. This page offers the same CSS block without Add. Use the existing generated head in Code. Keep check locations relative to the typed body. Type classes and inline styles in HTML. Jump back to the relevant attribute. Existing body styles stay in source order and retain their existing checks; the new policy applies only to Your CSS. |
| Turn into parts | Copy page CSS to the new page. Preserve classes and inline declarations only where the emitted element is equivalent. Otherwise keep Custom HTML and explain. Leave the original untouched. |
| Editing and Preview | Use the same ordered output at all widths. Both frame renderers currently install site CSS separately. Explicitly install page CSS after it, once, and preserve outer attributes when replacing an App with a placeholder. Refresh rules when changing pages, including back to one with no block. |
| Share by link | Validate before rendering both read-only `#view=` and editable `#open=`. Keep the web-picture trust choice separate. CSS text can travel in the existing payload. Keep the 20,000-character check and existing file fallback for media, apps or long links. |
| Export | Generated look, used rules, My components, then authored site CSS in the existing file. Page style follows the stylesheet link. Merge classes and emit a single escaped style attribute. Omit empty additions. Keep safe authored formatting. No extra runtime. |
| Save and reopen | Optional site text, page text, part class list and declaration text in project data. Keep drafts, comments and line breaks through Undo, autosave, JSON and ZIP. Validate on read. Old v11 projects default to empty and should produce unchanged output. Check the current format number before building and version new data so old readers cannot silently discard it. |
| Create with text / AI | Add indented CSS under Site or Page and @ settings under a part. See step 6 for the single-block format. Scope follows the parent. Reject ambiguous, duplicate or misplaced fields with line numbers before replacing anything. Round-trip supported text exactly. Never flatten unsupported typed pages or component links silently. Teach the copied prompt to prefer Style, then shared rules, then exceptions. Include CSS only when requested. Keep the current lesson and lock restrictions on AI. |

## How the two builders fit together

**Agreed longer-term direction.** Site Builder gives learners fine-grained control over structure, presentation and responsive layout through HTML and CSS. App Builder specialises in interaction, logic and data through objects and events. A learner can write a rule, see its effect and later use visual tools to refine that same rule. Keeping the CSS visible makes it possible to inspect and change a design whether it began with typing, a visual control or an AI draft.

For example, on a club registration page, Site Builder controls the spacing around the embedded app and where it sits on a narrow screen. App Builder controls the fields inside the app, checks entries and responds to the visitor. Site CSS stops at the frame.

## App Builder comparison

**Today** App Builder has no general CSS editor for its own screens. Its closest equivalent for arbitrary styling is a whole HTML page inside Embed.

| Decision | App Builder today | Site Builder proposal |
|---|---|---|
| Whole site | App theme and object properties | Same starting point with Style. Add real stylesheet rules. |
| Page | Screens and their objects, no screen stylesheet | A page owns a head block. |
| Part | Properties such as colour and visibility | Keep ordinary settings and add inline declarations. |
| Classes and reuse | Named objects, instances and groups for shared actions | Use real HTML classes, including the existing My components class. |
| Levels and Code | Custom HTML Embed at Level 4. Event Text describes the project. | Whole-site CSS starts one set earlier. Page and part CSS arrive in Everything. Code shows exported source and attribution. |
| Feedback and conflicts | Text reader reports mistakes. Events change object properties. No general browser cascade inspector. | Similar line feedback plus CSS checks and an explanation per property. |
| Typed content and Preview | A pasted HTML page runs inside a separate scripts-only sandbox. Run uses the app engine. | Typed bodies are site content. Keep page scripts off and reject CSS fetches independently. |
| Share, Save and export | Uploaded Embed pages travel in ZIP and prevent ordinary link sharing. Standalone export includes a player. | Small CSS can travel by link or JSON. Export ordinary website files. |
| Create with text / AI | Copied prompt, Event Text and optional custom HTML Embed | Same review before applying. CSS is native text and needs no Embed. |
| Later events | Events can target objects and groups and set properties directly. | Prefer changing class membership and leave the look in CSS. |

## Visual styling after the first release

**Recommendation for discussion, 24 Dec.** Keep the raw-first decision. Borrow the way other editors identify the target and explain a style immediately. Defer writing through grouped controls until the same source can survive editing and text import. These references describe interactions. They do not imply that either editor can round-trip arbitrary CSS.

| Reference | What to borrow | Limit for Site Builder |
|---|---|---|
| Webflow [custom properties](https://help.webflow.com/hc/en-us/articles/33961265610259-Custom-CSS-properties-and-values) and [style labels](https://help.webflow.com/hc/en-us/articles/33961332425875-Style-labels) | Identify the class or tag being edited. Show where a property came from and let people follow it. | Label sources in words. Keep raw CSS available when there is no control. |
| Webflow [states](https://help.webflow.com/hc/en-us/articles/33961301727251-States) | Make the active state visible while previewing hover or focus. | Later. Changing preview width must never create a media query. Previewing a state must never change saved classes. |
| GrapesJS [Style Manager](https://grapesjs.com/docs/modules/Style-manager.html) | Group related properties in collapsible sections. | Start with a small set learners already recognise. Leave advanced expressions in the text. |

### Suggested later screen · select a shared rule

Use the existing right panel and the same Expand route. A part may match several rules. Pick a specific source rule before enabling edits. Keep the target visible above the scrolling controls.

| Settings · Hero | Example on Events |
|---|---|
| **Editing** | Whole site · `.club-banner` · line 8 |
| **Applies to** | 3 banners on 2 pages · **Show** |
| **CSS** / **Controls** | Same source, two views |
| Type ▸ | Text colour · Font size |
| Spacing ▸ | Padding · Margin |
| Border ▾ | Width **3 px** · Style **Solid** · Colour **Blue** |
| **On this banner** | Purple · This part · **Why?** |
| **Edit CSS** | **Remove this declaration** |

1. **First release** shows class uses and rules mentioning the class, with source jumps. Resolved value and the cascade explanation wait for release 2. Keep the planned swatch and completion. No new visual authoring tab yet.
2. **First visual release** edits existing simple rules. Use explicit longhands for the editable example above. For the original club fixture’s shorthand, show the three resolved values read-only with **Edit border in CSS**. A computed value is never copied back automatically. If the selected rule is overridden, show its value alongside the result on this part.
3. **Write through to CSS.** Resolve the exact rule and declaration against the current text revision. Replace one unambiguous value, show the resulting CSS immediately and group the edit into one Undo. Removing a declaration reveals the next applicable value. Never insert a stronger selector, inline override or important flag to force a visible change. If the text changed meanwhile, reselect the rule. For duplicate declarations, shorthand conflicts, variables, functions or unsupported contexts, offer a source jump instead.
4. **Later if needed** add explicit state and media rule selection. A future variable picker should preserve references. Keep event-driven classes distinct from browser states. Avoid adding a utility framework or exporting editor-specific styling metadata.

### Advanced visual layout tools · future possibilities

**Explore after the simple rule editor.** These ideas are outside the first release and are not scheduled. Each tool would show the selected rule, which elements it affects and the CSS that changes during an edit.

| Tool | What the learner does | What changes in CSS |
|---|---|---|
| Draggable box model | Drag the inner edge for padding or the outer edge for margin. Select a side to type an exact value. | Update the chosen side, such as `padding-left`. Keep the other sides and the original unit intact. |
| Flexbox alignment grid | Pick a position on a grid to align a group of items. Show the main and cross axes for the current direction. | Edit `justify-content` and `align-items` on the container. A column changes which axis each control represents. |
| Interactive Grid editor | Drag a divider between two tracks or enter their sizes. Show the track labels as they change. | Edit the selected tracks in `grid-template-columns` or `grid-template-rows`. For example, two equal columns could become `2fr 1fr`. |

Offer keyboard and numeric controls alongside dragging. Preview the change live and make one gesture one Undo step. If the editor cannot preserve a shorthand, a variable or a track expression such as `repeat()`, show the source instead of flattening the layout into pixel values. Use the same CSS text for Code, export and Create with text / AI. No extra visual layout format is needed.

### What App Builder should share

**Advice only. No App Builder work in this branch.** App Builder already offers visual editing of app themes, object-specific settings, colour pickers and resets for some objects. It has groups for actions and Event Text for project data. See `views/design.js`, `panels/side.js` and `core/event-text.js` under that tool’s source directory. Its objects have fixed stage geometry and runtime properties. A group action can change a colour, but group membership does not itself create a reusable CSS rule.

- **Borrow now in principle** the wording and reset behaviour. In Design identify the theme default or the specific copy’s override. In Run, where trace data exists, show the current value and the last event that set it. Never imply a runtime change rewrote Design.
- **Consider later** a named appearance such as Primary button if users repeatedly style several copies. Prototype one compatible object kind. Test theme fallback, a shared appearance, a copy override, a temporary event change and restart. Require the same result through Event Text, AI, save, player and export before adopting it. Keep existing projects unchanged.
- **Leave out** a general CSS cascade, responsive page layout controls and arbitrary CSS for the app shell. These would require a new contract for positioned objects and the player. Keep site styling outside the embedded app. Reuse interaction patterns first. A shared code module needs a separate decision.

## Leave room for events

Keep class names stable, case-sensitive and available to a future picker. Distinguish a target such as `.club-banner` from a state such as `.is-open`. Allow a rule for a class with no initial uses. Later count event references separately and keep temporary classes out of the saved starting state. No Behaviour tab or script work here.

## Implementation checklist

**Approved release order:** steps 1–4 and the share/export portions of step 6 for whole-site CSS and classes only; step 5 and page/inline data and UI in release 2; text/AI portions of step 6 in release 3. Step 7 applies independently to each release. **Suggested implementation order.** Paths below are relative to `site-builder/src/`. Start each step with a failing example. Each step is a checkpoint on the branch. Release only when all routes agree. No changes to App Builder, lessons, shared engine or workflows are needed for this plan.

| Step | Read or change first | Done when |
|---|---|---|
| 1. Project data | `core/tree.js`, `core/pages.js`, `core/components.js`, `core/file.js`, `site-file.js`, `state.js` | Old projects open. Release 1 site text and extra class tokens survive save, undo, duplication, templates and shared parts; page and inline fields wait for release 2. Existing generated output stays identical without custom CSS. |
| 2. Safety before rendering | New DOM-free CSS analysis in `core/`, existing `core/check.js` and `core/contain.js` for context. Read **Boundaries and recovery**. | Parser returns diagnostics and source ranges. Resource-loading drafts stay inert in Preview and links and block distribution; syntax and spelling advice never block. Prove no outside requests before connecting editors. |
| 3. Generate and display | `core/generate.js`, `ui/preview.js`, `view-page.js`, `ui/templates.js`, `ui/code.js` | Use fixture projects for whole-site CSS in release 1; other scopes wait for release 2. Match actual files, source attribution and computed results. Exercise the thumbnail path before showing imported text. |
| 4. Layout | `core/levels.js`, `ui/props.js`, `ui/panels.js`, `ui/code.js`, `style.css`, `app.js` | Complete both heading tasks above with keyboard and pointer. Include suggestions, swatches, checks, class lookup, expansion and recovery. |
| 5. Everything | `ui/outline.js`, Add menu, `ui/props.js`, `ui/write.js`, `ui/typed-outline.js`, `core/html-to-parts.js` | One page block, inline editing and typed routes work. Complete the club example including “Why purple?” and the honest fallback. |
| 6. Portable projects | `core/share-link.js`, `ui/share.js`, `ui/files.js`, `core/site-text.js`, `core/site-text-read.js`, `core/ai-prompt.js`, `ui/ai-window.js` | Test both links, offline download and the text fixture below. Invalid imports leave current work untouched. Review all generated previews. |
| 7. Handover | Tests, README, HANDOFF, ROADMAP and this plan | Run release checks below. Record evidence, screenshots, remaining gaps and exact branch commit. Wait for authorisation before merging. |

### Data and rendering decisions for the implementer

- Suggested optional fields are `project.customCss` (rules), `page.customCss` (rules), `node.props.classes` (ordered array of extra tokens) and `node.props.inlineCss` (declarations). Absent page field means no block. An empty string keeps a newly added block selectable until removed. Emit no empty style tags. Generated and component classes remain derived. Never store a leading dot in the class list.
- `readProject` rebuilds props for both normal nodes and saved component templates. Cover both paths, typed pages, shared roots and `packed`. Keep raw CSS as plain text, separate from look variables. `state.css` already holds status text. Use `commit()` keyed by project, scope and target for a typing burst. Separate targets and explicit actions must undo separately.
- Derive safe output, issue ranges and class uses from the same snapshot. Map authored spans back to scope, page or node and source offsets. Keep these maps and Pause out of saves. Do not substitute last-good text: preview the actual draft unless it attempts resource loading. Check immediately before sharing or exporting. For the first release prefer blocking distribution of unsafe drafts with **Go to line**. Save remains available.
- Keep the page block outside the body tree. Represent it as a selectable Outline row with no move, indent, copy-part or drop actions. When a block exists, change Add to Open page CSS. Escape each attribute value when building the part’s actual opening tag. Test plain images, credited figures, shared navigation, App placeholders and real frames separately.
- Both link and editing renderers manage their own style elements. Keep builder-only placeholder rules out of source attribution. `pagePicture` also creates documents for AI previews, lesson examples and template thumbnails. Apply the same safety policy there, including safe embedding of site CSS into HTML. A sandbox alone cannot enforce offline CSS.
- Keep CSS options independently gated by set. Avoid a second AI entry point or changing the set when opening a saved project. In a lower set, allow editing existing sources without offering new scopes.

### Create with text / AI · proposed contract for step 6

**Today** the prompt explicitly excludes CSS. The reader expects headings and list items. The writer covers the parts in `FORMS` and a subset of look settings. It does not serialize arbitrary projects. The original nested-fence example failed a direct reader check. With the whole reply wrapped in a longer fence, the first inner fence ended the site early. The same two headings without CSS or extra settings imported as two pages.

**Decision proposed** — Keep one outer text block and use indented CSS inside it. A visual control that changes a declaration changes the same CSS string. The AI only needs the underlying site text. A colour picker, open panel, selected rule, cursor, computed value and paused preview never need text syntax.

#### Example reply body

```text
# Site Chess club
- style: Clean
- colours: Ocean
- css:
  .featured {
    color: purple;
    padding: 8px;
  }
# Page Home
- Heading 1: Chess club
  @classes: featured
# Page Events
- css:
  .featured { color: green; }
- Heading 1: Friday tournament
  @classes: featured
  @inline-css:
    color: teal;
```

**Reader and writer**

- At most one top-level `- css:` under Site and one under each Page, after ordinary settings and before parts. Never under Every page. One `@classes:` line of space-separated tokens and one optional `@inline-css:` per part, indented two spaces immediately under its owner before children. Only declarations in inline CSS. Keep `- style:` for the named site look.
- A block begins on the following line. Prefix each source line with two more spaces than its setting. Strip exactly that prefix on read. End at a nonblank dedent or the end of the reply. Preserve relative whitespace, comments and meaningful blank lines, including the last line. Use a prefixed blank line for an empty page block. Normalise line endings only. Require a body for each CSS setting and report a missing or misindented body at its original line.
- Update `siteLines` before the ordinary list parser. Recognise outer fences by matching delimiter and length. Keep indented CSS together even when pasted without a fence at the end of a reply. Never treat a CSS id selector as a page, cut off a final brace as trailing chat, replace spaces inside strings or count a part setting as a child. Preserve original line mapping for errors. The @ prefix has no list dash. Preserve every dashed line under List as an item, including literal “classes: featured”. Recognise @ settings when locating the last site line.
- Check duplicate scopes, misplaced settings, class names, syntax and offline policy before creating any thumbnail. Keep unsupported or unsafe input in the paste box with a source line and a repair message. Unused classes give notes. Never drop part of a requested design silently. Retain the original site until the user accepts the reviewed result.

**Prompt and review**

| Create with text / AI | Suggested screen |
|---|---|
| Style · Colours | Existing choices |
| ☐ **Include custom CSS** | Off by default. Current AI availability rules still apply. |
| Preview prompt | When enabled, show the supported syntax and a short example generated by the writer. |
| Read it | **2 pages · 1 site rule · 1 page rule · 1 inline style** |
| **Review CSS** ▾ | Whole site · Events · Events / Heading 1, with source lines and safe thumbnails |
| **Copy errors for AI** | Include scope, original line and correction. Keep the same single-block format on retry. |

The checkbox controls what the copied prompt requests. Manually pasted CSS always gets the same review and checks. When enabled, replace the prompt’s CSS prohibition while retaining the HTML and script restrictions. Prefer the named look, then shared classes, then local exceptions. Ask for no external resources. Generate examples and allowed settings from the same definitions as the reader. Keep prompts without CSS short.

**Compatibility gates**

1. Read the example with and without the outer fence. Expect purple on Home, teal on Events and green there after removing inline CSS. Validate identical results in thumbnails, editor, links and export. Confirm existing CSS-free templates still read and write as before.
2. Change only `8px` to `12px` in raw CSS. Later repeat with the visual control. Write site text, read into a fresh project and compare source strings, target, computed padding and unrelated content. Undo restores the previous value. Round-trip comments, duplicate fallbacks and a final inline block with no following list item.
3. Test invalid indentation, duplicate blocks, a cut-off reply, unsafe resources and a selector starting with `#`. Check the repair line, zero CSS requests and no project replacement on error. Never feed an unsafe preview into `pagePicture`.
4. **Bound the promise.** This extends creation from supported parts. Full AI revision of existing sites would also need text representations for My components definitions and links, typed bodies, custom look overrides and unsupported parts or media. A class name alone cannot restore component identity. Until those are covered, identify unsupported content and decline lossy text export. Keep project files as the complete editable record. Do not expand this CSS release into a whole-site AI rewrite.

### Verification after implementation

From `site-builder/`, run `npm test`, then `npm run build` before browser checks. Run focused tests alongside the existing levels, components, panels, typing, HTML conversion, web pictures, embed and sharing tests. Finish with `npm run test:browser`. Use the repo’s current browser setup. Rebuild the generated index from source only. Check the diff and conflict markers, push the branch and verify full GitHub results on that exact commit. Never use these future instructions as authority to publish.

## Checks before any future release

Try two pages and three banners from the mock-up. Remove the inline value, switch pages, change Style, rename and detach. Compare computed values in editing, Preview, both link modes and the offline export. Include specificity, importance, inherited colour, shorthand, identical values and a phone-only rule. Test typed conversion, shared parts, hidden parts, restrictive sets, keyboard navigation, narrow panels, undo, old saves, ZIP and text round trips. Intercept requests with web pictures off and enabled. Test escaped imports, image functions, pasted HTML styles and broken delimiters. Require zero CSS-initiated outside requests and unchanged builder controls.

**Follow-up check.** Ran the earlier AI example through the existing reader with and without an outer fence and compared a CSS-free control. The revised syntax and visual editor are proposed only. No code or product changes.

**Evidence for the original draft.** Fresh clone at `b42b7ad`. Checked the existing UI in Chromium at 1366 × 650. Read Site Builder’s levels, components, generation, HTML conversion, text reader, Code, Settings, Preview and link viewer, plus App Builder’s project, component UI, text, Embed and sharing documentation. The later Report a problem changes on main do not move these controls. Proposed behaviour has not been built or tested.
