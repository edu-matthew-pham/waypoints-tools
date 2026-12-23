# Custom CSS in Site Builder

## Where it's up to

**Waiting for Matthew** — Should new CSS start in Everything only, or should whole-site rules and classes start in Layout? I suggest Everything first. Plan and mock-up only. No build agreed.

## Agreed in the brief

- **Whole site** is the usual choice. One place for rules at the end of `css/style.css`.
- **This page only** is a CSS block on a page. Export a `<style>` in its `<head>`.
- **One thing** takes declarations in the part’s settings. Export them in its `style` attribute.
- Show what the author wrote, explain conflicts and common slips, protect the editor and allow no external fetches from CSS. Leave room for events to add or remove classes later. Custom JavaScript is out of scope.

Everything below is a suggestion unless marked **Today**. The examples show what a learner would see.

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
| Layout | Keep Box model and the same class information. |
| Everything | Offer new site rules, page blocks, extra classes and inline CSS together, alongside Custom HTML. |

As today, sets filter new work. Existing CSS stays visible, editable, removable and exportable at every set. A locked lesson keeps its set. Typed HTML remains available. CSS does not inherit the AI restriction on lessons. Bringing classes and site rules forward to Layout would let a box-model lesson teach a real rule sooner, at the cost of another control before Custom HTML. Waiting lets us see if that lesson needs it.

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

Use class tokens, not a failed selector match. A hovered element need not be hovered now. Never delete unused rules. Keep incomplete edits as drafts. Show “Showing the last working version” during editing. After reopening, leave an invalid source off with a visible message if there is no working copy. Require repair or an explicit choice to omit a blocked draft before distribution. Never silently ship an older preview.

## Boundaries and recovery

**Today** Preview and the link viewer use separate frame renderers. They can allow web pictures. The picture policy alone cannot promise offline CSS. Custom HTML containment repairs markup boundaries, but a style inside it can still affect the whole page.

- Apply the same locally bundled CSS parser and conservative allowlist before any rendering, including saved files, links, text imports, typed HTML and Custom HTML. Inspect style elements and decoded style attributes before connecting markup to a live document. Cover SVG presentation values and reject unsupported alternate stylesheet sources. Never test pasted CSS by inserting it into the builder.
- Start with ordinary selectors, common visual declarations, safe values and width media queries. Reject imports, font sources, URL values, image-set strings and unrecognised resource-bearing constructs. Check decoded tokens, nested functions, escapes and custom property substitutions. If safety cannot be established, keep the source inert and explain why. No remote parser, fonts, checker or AI calls. Existing explicitly chosen web pictures are separate. CSS gains no access even to approved hosts.
- Keep the script-free page frame with same-origin inspection. Never grant scripts there. Keep embedded apps separate. Use restrictive frame policy as a second barrier. Insert CSS as text, escape attribute values on export and reject HTML style end-tag sequences in page CSS, even in comments. Recheck at export because a downloaded site loses the editor sandbox. The guarantee concerns CSS. Independently supplied HTML, apps and web pictures have their own policies.
- Bound source size, nesting, selector complexity and rendering work. Keep selection, warnings and **Pause my CSS** outside the frame. Pause all authored CSS locally, retaining the text and generated styles. Allow reopening with CSS paused if a page hides everything. Keep this switch out of the project and export.

## One project, every route

| Route | Suggested behaviour |
|---|---|
| Typed pages | Keep the editable HTML body exactly as typed. Whole site works as usual. This page offers the same CSS block without Add. Show the generated head in a separate read-only disclosure in Code, keeping body line numbers intact. Type classes and inline styles in HTML. Jump back to the relevant attribute. Existing body styles stay in source order and get the same checks. |
| Turn into parts | Copy page CSS to the new page. Preserve classes and inline declarations only where the emitted element is equivalent. Otherwise keep Custom HTML and explain. Leave the original untouched. |
| Editing and Preview | Use the same ordered output at all widths. Both frame renderers currently install site CSS separately. Explicitly install page CSS after it, once, and preserve outer attributes when replacing an App with a placeholder. Refresh rules when changing pages, including back to one with no block. |
| Share by link | Validate before rendering both read-only `#view=` and editable `#open=`. Keep the web-picture trust choice separate. CSS text can travel in the existing payload. Keep the 20,000-character check and existing file fallback for media, apps or long links. |
| Export | Generated look, used rules, My components, then authored site CSS in the existing file. Page style follows the stylesheet link. Merge classes and emit a single escaped style attribute. Omit empty additions. Keep safe authored formatting. No extra runtime. |
| Save and reopen | Optional site text, page text, part class list and declaration text in project data. Keep drafts, comments and line breaks through Undo, autosave, JSON and ZIP. Validate on read. Old v11 projects default to empty and should produce unchanged output. Check the current format number before building and version new data so old readers cannot silently discard it. |
| Create with text / AI | Add fenced CSS under Site or Page and indented class and inline settings under a part. Scope follows the parent. Reject ambiguous, duplicate or misplaced fields with line numbers before replacing anything. Round-trip supported text exactly. Never flatten unsupported typed pages or component links silently. Teach the copied prompt to prefer Style, then shared rules, then exceptions. Include CSS only when requested. Keep the current lesson and lock restrictions on AI. |

## App Builder comparison

**Today** App Builder has no general CSS editor for its own screens. Its closest equivalent for arbitrary styling is a whole HTML page inside Embed.

| Decision | App Builder today | Site Builder proposal |
|---|---|---|
| Whole site | App theme and object properties | Same starting point with Style. Add real stylesheet rules. |
| Page | Screens and their objects, no screen stylesheet | A page owns a head block. |
| Part | Properties such as colour and visibility | Keep ordinary settings and add inline declarations. |
| Classes and reuse | Named objects, instances and groups for shared actions | Use real HTML classes, including the existing My components class. |
| Levels and Code | Custom HTML Embed at Level 4. Event Text describes the project. | Similar advanced entry point. Code shows actual exported source and attribution. |
| Feedback and conflicts | Text reader reports mistakes. Events change object properties. No general browser cascade inspector. | Similar line feedback plus CSS checks and an explanation per property. |
| Typed content and Preview | A pasted HTML page runs inside a separate scripts-only sandbox. Run uses the app engine. | Typed bodies are site content. Keep page scripts off and reject CSS fetches independently. |
| Share, Save and export | Uploaded Embed pages travel in ZIP and prevent ordinary link sharing. Standalone export includes a player. | Small CSS can travel by link or JSON. Export ordinary website files. |
| Create with text / AI | Copied prompt, Event Text and optional custom HTML Embed | Same review before applying. CSS is native text and needs no Embed. |
| Later events | Events can target objects and groups and set properties directly. | Prefer changing class membership and leave the look in CSS. |

## Leave room for events

Keep class names stable, case-sensitive and available to a future picker. Distinguish a target such as `.club-banner` from a state such as `.is-open`. Allow a rule for a class with no initial uses. Later count event references separately and keep temporary classes out of the saved starting state. No Behaviour tab or script work here.

## Checks before any future release

Try two pages and three banners from the mock-up. Remove the inline value, switch pages, change Style, rename and detach. Compare computed values in editing, Preview, both link modes and the offline export. Include specificity, importance, inherited colour, shorthand, identical values and a phone-only rule. Test typed conversion, shared parts, hidden parts, restrictive sets, keyboard navigation, narrow panels, undo, old saves, ZIP and text round trips. Intercept requests with web pictures off and enabled. Test escaped imports, image functions, pasted HTML styles and broken delimiters. Require zero CSS-initiated outside requests and unchanged builder controls.

**Evidence for this draft.** Fresh clone at `b42b7ad`. Checked the existing UI in Chromium at 1366 × 650. Read Site Builder’s levels, components, generation, HTML conversion, text reader, Code, Settings, Preview and link viewer, plus App Builder’s project, component UI, text, Embed and sharing documentation. The later Report a problem changes on main do not move these controls. Proposed behaviour has not been built or tested.
