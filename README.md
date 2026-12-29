# Waypoints tools

Small browser tools for classroom use. Each tool lives in its own folder with its own `index.html` and README,
plain HTML/JS, with no shared code between tools except `event-core/` and `shared/` below.

| Tool | What it does |
|---|---|
| [`app-builder/`](app-builder/) | App Builder: build simple app screens and drive them with an event sheet (*when this happens, do that*), for lessons from about Year 7, and for trying out a real app before it's built for good. |
| [`jam-pad/`](jam-pad/) | Jam Pad (prototype): a loop grid and a keyboard to play over it (laptop keys, mouse or MIDI), with sounds and a recorder, for the Year 10 web route. |
| [`pico-sim/`](pico-sim/) | Pico simulator (prototype): run real CircuitPython on a pretend Raspberry Pi Pico, with its USB MIDI, for the Build an instrument course. |
| [`site-builder/`](site-builder/) | Site Builder (prototype): build a small website from an outline, with its HTML and CSS always in view, and download it as ordinary files. |
| [`shared/`](shared/) | Not a tool: small helpers more than one tool uses (the zip reader and writer). |
| [`event-core/`](event-core/) | Not a tool: the event-sheet engine App Builder and Site Builder run on, kept here so neither tool owns it. |
| [`progress/`](progress/) | My progress (pilot, not on the homepage): students check in on what they're working on. |
| [`trainer/`](trainer/) | Pattern Trainer: train an image classifier in the browser and download it for the [Python/Gradio starters](https://github.com/edu-matthew-pham/pattern-detector-starters). |

Live at https://tools.learningwaypoints.com/ (GitHub Pages from `main`, root folder; the custom domain is set by the
`CNAME` file and a `tools` CNAME record pointing to `edu-matthew-pham.github.io`).

If a tool ever needs a build step or its own releases, it moves to its own repo.

The tools homepage includes Open Graph and Twitter metadata and `share-preview.jpg` for rich link previews.
These are static previews, not live iframe support.

## Acknowledgements

The Pattern Trainer is inspired by Google's [Teachable Machine](https://teachablemachine.withgoogle.com/) and built on
Google's MediaPipe and TensorFlow.js; see [`trainer/README.md`](trainer/README.md#acknowledgements). Made by Matthew Pham with
help from Claude (Anthropic).

## Licence

Free for teachers, students, schools and other non-commercial use under the
[PolyForm Noncommercial License 1.0.0](LICENSE). Commercial use needs permission: contact
[Matthew Pham on GitHub](https://github.com/edu-matthew-pham).

Copyright 2026 Matthew Pham. Third-party files in `trainer/vendor/` and the models in `trainer/models/` keep their own
Apache-2.0 licences; see `trainer/vendor/README.md`. The Pico simulator's emulator, firmware and libraries are MIT or BSD-3-Clause; see `pico-sim/README.md`.
