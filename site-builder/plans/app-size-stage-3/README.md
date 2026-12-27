# Stage 3: Learn Twinkle with a fitted piano

`piano.app.json` has **Fit to what's in it** on, and `learn-twinkle.site.json` is stage 2's page with that piano. Open the
site in Site Builder 0.54.0 and press Preview: the piano is a strip, with no empty space or second scrollbar under it.

Stage 2's page had `height: 480px; aspect-ratio: auto` typed on the app, which would override the fitted shape, so this one
doesn't.

`make-example.mjs` builds both from the earlier stages' examples.
