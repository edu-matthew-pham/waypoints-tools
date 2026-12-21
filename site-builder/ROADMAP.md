# Site Builder roadmap

The full design is the Project doc `claude/site-builder-proposal.md`. These are plans, not promises.

## Done
- **0.1.0** Outline with keyboard moves and dragging; hero, card row and footer; heading, paragraph, image, list, link and
  button; code view in step with the outline; undo; kept in the browser; zip export.

## Next (v1)
- Pages and links between them; navbar, gallery, text section, table, form
- Containers and the layout picker; preview widths; box-model panel
- More themes and starter templates; picture uploads, the library and web links
- Save and Open a project file; share by link; learning and clean export; levels
- App Builder apps in a page (`../app-builder/app-player.js`)

## Later
- Behaviour tab on `../event-core/`, extensions, accessibility tips, custom HTML, CSS and JS, design text

## To decide
- `<main>`: pages have no `<main>` element yet. Add it when navbar and pages arrive, as something shown in the outline?
- Embedded apps: write each app into its own `apps/<name>/index.html`, as browsers block loading `app.json` when a site is
  opened from a folder. Agreed in principle, not built.
