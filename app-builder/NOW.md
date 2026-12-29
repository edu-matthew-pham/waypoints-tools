# App Builder now

Updated 29 December 2026, Sydney time. Check each PR's state on GitHub first, since this page can be out of date.

## Live (App Builder 2.67.0)

Everything up to 2.37.0 (ready-made components), then on 28 December: labels and kinds for a Text input (2.38.0, PR 53), Duplicate copies what's inside a container (2.38.1), and rows in the maker's own Supabase project, private or shared (2.39.0, PR 55, off by default). For Supabase, still to try: two devices, and the Try to break the rules window.

## Also live, merged 28 December

On 28 December Matthew said finished work may merge while he is away, as long as no existing functionality is lost. Each merge takes in main first, takes the next free version number, rebuilds both tools, and passes the full GitHub run on its last commit.

- **Forms: Must be filled in, Checks form and Tick list** (2.40.0, PR 57).
- **Event text for the ready-made parts' settings** (2.41.0, PR 58).
- **On every screen, Menu and Go back** (2.42.0, PR 59).
- **Progress bar and Photo gallery** (2.43.0, PR 60).
- **Cards you design** (2.44.0, PR 61): anything put inside a Cards object is on every row's card.
- **Can be reordered** (2.45.0, PR 62). That finishes Lists and menus: **stop here for Matthew to try it.**

- **AI chat, and many pictures at once** (2.46.0): Copy prompt, Paste answer, Import pictures, Export pictures. Its example is the Receipts to Expenses template (2.51.0), which replaced Mark a Class Set: Matthew wasn't sure about marking (student privacy, school AI rules). Old links to that template open the new one, and apps made from it still work.
- **A 3D viewer and seven more ready-made components** (2.47.0): all eleven parts in waypoints-components 0.11.0 are in Add an object → Ready-made. Not tested: Safari, Firefox, a real phone or iPad, a screen reader, a 3D file near the 10 MB limit.
- **The outside world** (2.48.0): maps and location, reading aloud and speaking, opening a CSV or text file, data from websites, and the Fieldwork Log template. Matthew tried it on 29 December: "works", and asked for controls on the reading, which are 2.54.0. **Stop here for Matthew to try AI chat and this.**
- **How-to** (2.49.0, PR 67), step 1 of 3: a text script that plays in the app, and written steps. Step 2, **Record a video** with captions and your own voice, is 2.52.0. Step 3, an **AI voice**, is 2.55.0. Not tried on a real laptop, and the real voice hasn't been heard. Plan: `plans/how-to-videos.md`.
- **Code parts** (2.50.0): the maker writes one function in Python or JavaScript, and events run it and use its answer. The Code extension, `# Code OrderList` in event text, an editor with Try it, and the Café Stocktake template. First of four steps in `plans/code-plan.md`.
- **Code box** (2.53.0): people using an app write and run Python, JavaScript or a web page in it, checked against a table. Code Practice and Web Page Practice templates. That finishes `plans/code-plan.md`, apart from the ideas for later: SQL, `input()`, more Python packages. To try: Safari, Firefox, a phone and an iPad.
- **Calendar, Formatted text, QR code and Scanner** (2.58.0): with the Hire Desk template. What reads the codes is one file, `scanner/1/reader.js`, fetched only when an app has a Scanner, and carried inside a downloaded app that has one.
- **Sensors** (2.59.0): the micro:bit and Phone sensors objects, and the Cool Room Log template. That finishes the list Matthew chose from the coverage map.

- **My apps** (2.61.0, PR 85): `my-apps.html`, a private home for someone's own app and its records, in their own drive. Matthew chose this on 29 December. Plan: `plans/private-home-plan.md`.
- **Update my site** (2.64.0, with Site Builder 0.74.0): an app opened with Edit in App Builder in Site Builder goes straight back into the site, with no file. To try: Safari on an iPad, where the other tab may be asleep.
- **Rearrange on phones** (2.63.0): a tick in Properties. A laptop-sized app opened on a phone puts its things one under another instead of shrinking. Off unless ticked. README, *Rearrange on phones*. To try: a real phone (iPhone and Android), and Safari. Not covered: an app in a small frame on a web page.

- **Plan it first** (2.65.0, and 2.67.0 after trying two real AI chats): in Create with text / AI, the AI plans the screens with the person, App Builder draws the plan and makes real starter screens, then the AI adds the logic and the app is checked against the plan. Matthew chose this on 29 December. The plan also has the steps people will take, which play on the starter screens and are tried in the finished app. The logic can come one job at a time. A plan starts with what the app does for the person, and its answers are checked in the finished app. For adults making prototypes for now: Matthew decided on 29 December that a student version comes later, if at all. A finished app built by a real AI from a plan is still to try. Plan: `plans/design-first-plan.md`
- **Google Form answers** (2.62.0): a button that brings in what people send with a Google Form, with the Messages from Your Website template. Cards grow for long words. The experiment it came from worked with a real form.
- **Google Sheets** (2.66.0): Online data, renamed and easier to find. An AI can use it in a new app, `Open sheet for songs` opens the sheet, and Band Song List is its template. Matthew asked for this for his band's shared song list. Not tried with his own sheet yet.

## Not tested yet

- Google Form answers, as built in, with a real Google account: signing in again another day, on a phone, and a form joined to a sheet that already existed.

- My apps with a real Google Drive or OneDrive, on two real devices.

- A real micro:bit V2: the tests stand in for the USB cable, and its program has only run against a pretend board. Matthew has one to try. Real phone sensors too.
- The Scanner with a real camera, on a phone or iPad. The tests feed a drawn code to a pretend camera.
- Code parts and the Code box in Safari, Firefox, and on a phone or iPad. Python is about 10 MB the first time.

- A real phone, iPad or Safari (above all, dragging to reorder, location and speech), and a real screen reader.
- Reading receipts with a real AI chat.
- The real map pictures and the six data websites: the tests answer for them, because the build machine can't reach them.

## Next, after Matthew has tried those

Movement or People, from the coverage map. Neither is agreed yet.

## Ideas, not agreed

- Try App Builder on an iPad and in Safari.
- A flashcards or memory game lesson.
- Then the behaviours Marks where you are and Appears on scroll.
