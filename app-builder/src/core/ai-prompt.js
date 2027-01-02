// Auto-generated LLM prompts for creating or editing App Builder apps as Event Text (ROADMAP §17).
// Pure core module (no DOM): builds the syntax reference directly from components.js, catalog.js and extensions.js
// so the prompt never drifts from App Builder.
import { COMPONENTS, readableProps } from './components.js';
import { partLines } from './ready-made-text.js';
import { BEHAVIOUR_LIST, behaviourText, newBehaviour } from './behaviours.js';
import { CONDITIONS, ACTIONS, KEYS } from './catalog.js';
import { BUILTIN_IMAGES, BUILTIN_SOUNDS } from './assets.js';
import { INSTRUMENT_NAMES } from './instruments.js';
import { INPUT_KINDS, INPUT_SETTINGS, LABEL_ROOM } from './input-kinds.js';
import { FUNCTION_HELP, FUNCTION_NAMES } from '../../../event-core/expr.js';
import { SERVICES } from './web-data.js';
import { EXTENSIONS, EXTENSION_KINDS, EXTENSION_CONDS, EXTENSION_ACTS, extensionIds } from './extensions.js';
import { EVENT_TEXT_NUMBER, EVENT_TEXT_VERSION, eventText } from './event-text.js';
import { DEVICES, THEMES, FIELD_TYPES } from './project.js';
import { ONCE } from '../../../event-core/event-text.js';
import { isOnline, isSheet } from './online-source.js';
import { isOwn, isShared, hasOrganiser, list, parentOf } from './supabase.js';
import { ideaLines, MISSING, withoutMissing } from './idea-check.js';

// One behaviour: what it's for, its line with an example of each setting, what each setting can be, and its values
const settingWords = (s) => (s.type === 'target' ? `${{ object: 'an object on this screen', group: 'a group', container: 'a container on this screen' }[s.takes] || 'an object or group on this screen'}, or ${s.empty[0]}`
  : s.type === 'table' ? 'one of the tables' : s.type === 'screen' ? ['a screen’s name', ...[s.empty, ...(s.also || [])].map(([w, says]) => `${w}: ${says.toLowerCase()}`)].join('; ')
  : s.type === 'yesno' ? 'yes or no' : s.type === 'number' ? `${s.min} to ${s.max}` : s.type === 'formula' ? 'a formula that’s true or false, can be left out' : s.type === 'words' ? `words in quotes${s.live ? ' that can have { } in them' : ''}, can be left out` : s.type === 'picture' ? 'a picture, such as Pictures.logo, can be left out' : s.type === 'leaves' ? 'names of things inside it, in quotes with commas, can be left out' : s.options.map(([v, w]) => `"${v}": ${w.toLowerCase()}`).join('; '));
function behaviourLine(b) {
  const example = { ...newBehaviour(b.id), ...(b.id === 'draggable' ? { dropOn: 'Bin' } : b.example) };
  return `- ${b.name}: ${b.hint} For: ${b.suits.map((k) => COMPONENTS[k].label.toLowerCase()).join(', ')}. Write \`  - ${behaviourText(example)}\`. Settings: ${b.settings.map((s) => `${s.name} (${settingWords(s)})`).join(', ') || 'none'}. \`Card.${b.name}.enabled = false\` switches it off for that copy, and leaves it attached. Reads: ${[...b.gives.map((g) => `Card.${b.name}.${g}`), ...b.reads].map((r) => `\`${r}\``).join(', ')}. ${b.forAi}`;
}

const PRINT_SAID = ' (you can add `: title = "Tax invoice {number}", from = "Sparky Electrical\\nABN 00 000 000 000", to = "{customer}\\n{address}", date = asDate(today()), columns = "what, cost", money = "cost", totals = "GST: {asMoney(gst)}\\nTotal: {asMoney(total)}", note = "Please pay within 14 days"`, or `logo`)';
function sampleTemplate(entry) {
  if (entry.text === 'Print {table}: {options}') return `Print {table}${PRINT_SAID}`;
  if (entry.text === 'Print {target}: {options}') return 'Print {target} (with the same settings as Print {table})';
  if (entry.once) return `${ONCE} {condition} (in front of a condition, such as \`## ${ONCE} score >= 10\`: runs once each time it becomes true)`;
  return (entry.text ?? entry.label)
    .replace(/^\{visible\} \{target\}$/, 'Show {target} (or `Hide {target}`)')
    .replace(/^(Sort .*)\{dir\}$/, '$1 (add `: order = "down"` for Z to A, biggest first)')
    .replace(/^(\{target\}\.(?:[A-Z]\w+\.)?enabled = )\{enabled\}$/, '$1false (`true` turns it back on)')
    .replace(/: \{options\}$/, () => { const [n, ...more] = entry.params.find((p) => p.names).names; const say = (x) => `${x} = ${{ instrument: '"Piano"', kit: '"Acoustic"', ask: '"Mark each answer"', using: '"questions, answers"', columns: '"code, mark"', match: '"code"', as: '"PDF"', from: '"weather"', place: '"Ballarat"', lat: '-37.56', lon: '143.86', zoom: 12, language: '"fr"', speed: 1, days: 7, country: '"AU"', year: 2027, size: 4.5, currency: '"AUD"', km: 10, name: '"kookaburra"', subject: '"Your quote"', message: '"Hi {NameInput.text}"' }[x] ?? 100}`; return ` (you can add \`: ${[n, ...more].map(say).join(', ')}\`)`; })
    .replace(/\{op\}/g, '==')
    .replace(/\{state\}/g, 'true')
    .replace(/\{prop\}/g, 'width')
    .replace(/\{key\}/g, 'Space')
    .replace(/\{picture\}/g, 'Pictures.star')
    .replace(/\{sound\}/g, 'Sounds.win')
    .replace(/\{fields\}/g, 'field = value')
    .replace(/\{args\}/g, 'arg = value')
    .replace(/^(Open email to )\{to\}/, '$1EmailInput.text').replace(/^(Open (?:call|text) to )\{to\}/, '$1PhoneInput.text')
    .replace(/\{note\}/g, '60')
    .replace(/\{tag\}/g, '"clear"').replace(/\{message\}/g, '"Clear the list?"')
    .replace(/\{tables\}/g, '"songs, scores"')
    .replace(/^(Filter \{target\} by )\{field\}/, '$1"column"')
    .replace(/^(Filter .*)$/, '$1 (or `!=`, `<`, `<=`, `>`, `>=` in place of `==`; `contains` for a search; `contains all`)')
    .trim();
}

// " (extension: charts)" after what belongs to an extension, so the AI knows it's using one
const markOf = (list, id) => { const e = Object.values(EXTENSIONS).find((x) => x[list].includes(id)); return e ? ` (extension: ${e.id})` : ''; };
// An extension's blocks say what they do, from the catalog's own help, so a new one explains itself
const blockLine = (list, id, entry) => `- ${sampleTemplate(entry)}${markOf(list, id)}${markOf(list, id) && entry.help ? ` — ${entry.help}` : ''}`;

// Names a value can be, and what a formula can call. All from the tool's own lists, so a new one is offered without editing this
const OLD_FUNCTIONS = new Set(['item', 'uppercase', 'lowercase']); // still read; an AI only needs the newer way
function valueLines(extensions) {
  return [
    `- Formulas can use ${FUNCTION_NAMES().filter((n) => !OLD_FUNCTIONS.has(n)).map((n) => `\`${FUNCTION_HELP[n]?.[0] ?? n + '()'}\``).join(', ')}.`,
    `- Built-in pictures: ${Object.keys(BUILTIN_IMAGES).map((n) => 'Pictures.' + n).join(', ')}.`,
    `- Built-in sounds: ${Object.entries(BUILTIN_SOUNDS).map(([n, b]) => `Sounds.${n} (${b.title})`).join(', ')}.`,
    `- Keys, for \`Key … pressed\`: ${KEYS.map(([k]) => k).filter((k) => k.length > 1).map((k) => (k === 'any' ? 'Any' : k)).join(', ')}, A to Z and 0 to 9.`,
    ...(extensions.includes('music') ? [`- Instruments: ${INSTRUMENT_NAMES.map((n) => `"${n}"`).join(', ')}, or a General MIDI number from 0 to 127.`] : []),
    ...(extensions.includes('webdata') ? [
      '- `Import data to forecast: from = "weather", place = "Ballarat"` fills a table from a website. Give the table columns with these exact names (any of them), and use only these options with each:',
      ...Object.entries(SERVICES).map(([n, s]) => `  - \`"${n}"\`: ${s.what}. Columns: ${s.columns.join(', ')}. Options: ${s.options.join(', ')}.`),
      '  - No other website can be asked. The rows arrive a moment later, so write what comes next under `## forecast imported`, never on the line after.',
    ] : []),
    ...(extensions.includes('online') ? ['- A table can show a list that lives in a Google Sheet (extension: online): `- table songs: song, key, notes (from a Google Sheet)`. Use it when the person says their list is in a Google Sheet, or when several people look after one list and nothing in it is private, such as a roster, a menu or a band\u2019s songs. Everyone sees the same rows, in the sheet\u2019s order, and changes them in the sheet. The app can sort, search and filter them, but never add, change, remove or reorder them, so build no form or Edit button for that table, and don\u2019t mark it remembered. Instead add a button "Open the sheet" with `Open sheet for songs`. A Table, Cards or Chart that shows it already has its own Refresh, so add none. Anything that needs the rows goes under `## songs loaded`, not `Screen starts`. Give it three to six made-up rows, which show until the sheet is connected. Anyone with the app can read the whole sheet, so keep anything private in an ordinary table. Say in the overview what the person does next: make a Google Sheet with one heading for each column, then choose Set up beside that table in App Builder and paste the sheet\u2019s link. Never write the link in the app, and don\u2019t use `Open form for`.'] : []),
    ...(extensions.includes('formanswers') ? ['- `Import form answers to messages: extra = "notes"` brings in what people sent with the owner\u2019s Google Form, such as the contact form on their website. Put it under a button, like "Get new messages". It signs them in to Google, lets them pick the form\u2019s sheet, and adds each answer once, so build none of that. Use a remembered table with a text column called `timestamp`, a column named after each question (`yourName` for "Your name", `howManyPeople` for "How many people?"), a text column named by `extra` for anything else they write, and any columns of the owner\u2019s own, such as done. If you weren\u2019t given the form\u2019s questions, choose likely ones, and list the questions the form needs in the overview, word for word. `## messages imported` runs when new ones are in. A button like "Reply" can use `Open email`.'] : []),
    ...(extensions.includes('code') ? [
      '- A Code box (extension: code) is where the person using the app writes code: use it only for apps about learning or practising code. Its starting code goes under its line, indented by two, between `~~~python` (or `~~~javascript`, or `~~~html` for a web page with its CSS and JavaScript inside) and `~~~`. `checks: tests` names a table with the text columns try, such as `double(4)`, and expect, such as `8`, both in the box\u2019s own language (text in quotes, True in Python). For a web page, checks are JavaScript with text("h1"), count("li"), style("h1", "color") and click("#go"), and colours read as "rgb(255, 0, 0)". It has its own Run button. `## AnswerBox finished` has AnswerBox.passed, AnswerBox.total, AnswerBox.wrong (the first miss, in words) and AnswerBox.printed; `## AnswerBox failed` has AnswerBox.problem. For many tasks, give both tables a task number, set `AnswerBox.text = tasks[n].start`, and `Filter AnswerBox by "task" == n`.',
      '- Code (extension: code) is one whole function in Python or JavaScript, for work that events do badly: sums over many rows, grouping, scores, text to pick apart. Keep everything else in events. Write it as its own section, between `~~~python` (or `~~~javascript`) and `~~~`, never ```. The function has the section\u2019s own name, and its first line says what it\u2019s given:',
      '', '# Code OrderList', '', '~~~python', 'def OrderList(stock, weeks):', '    return [{"item": s["item"], "need": s["sold"] * weeks} for s in stock if s["left"] < s["sold"] * weeks]', '~~~', '',
      '  - Run it as an action, naming each value: `- OrderList(stock = stock, weeks = WeeksSlider.value)`. A table goes in as a list of rows, each with its columns by name.',
      '  - Its answer comes a moment later, so never use it on the next line. Under `## OrderList finished`, use `OrderList.result`. For rows, put `### For each row in OrderList.result` under that, with `- Add row to orders: item = row.item, need = row.need` (after `- Clear orders`). Always write `## OrderList failed` as well, and say something in the app.',
      '  - It gets values and gives one back: a number, text, true or false, a list, or a list of rows. It can\u2019t see or change the screen, use the internet, ask with input(), or run for more than 5 seconds. Python has its own modules, such as math, datetime and statistics, but not numpy or pandas.',
    ] : []),
    ...(extensions.includes('codes') ? ['- A `QR code` shows its own text as a code: `ItemCode: QR code "{row.code}"; width: 140; height: 140` on a card, or `ItemCode.text = items[chosen].code`. At least 120 wide. A `scanner` reads QR codes and the barcodes on packets: under `## StockScanner scanned`, `StockScanner.code` is the text it read. Look it up with `find(items, "code", StockScanner.code)` or `### For each row in items where row.code == StockScanner.code`, and always say something when no row has it. It has its own camera button and a box for typing a code, so add neither. Keep codes in a text column. Tell the person to turn on Allow camera in the Scanner\u2019s properties.'] : []),
    ...(extensions.includes('export') ? ['- For an invoice, a quote, a receipt or a report, use `Print` with settings, never extra rows for the totals. `Print LinesTable`, with the name of a Table, Cards or List, prints only the rows it is showing, so filter it to one customer first. `Print lines`, with the name of a table, prints every row. For a report with several things on it, such as details, a table of costs, photos and a chart, put them in a Container with the behaviour PrintedPage, which has the title, date, from, to, logo and note, and use `Print ReportPanel`, with the name of the Container and no settings: the page has everything showing in it, in the same order and side by side where they are on the screen, so never print them one at a time. Set `columns` and `money` on its Tables, not on that line. A Container made only for printing can have `hidden: yes`. A Calendar prints as a grid with everything on each day, and a Map with numbered pins and a list of what they are, so add no list for those. Buttons and PDFs are left out, and `leaveOut` names anything else to keep off the page. Put `\\n` between lines. Work out each total first, and write `Name: amount` for each line of `totals`. Money columns go in `money`. Ask people for their business name, ABN and how to pay, and keep them in remembered variables.'] : []),
    ...(extensions.includes('sensors') ? ['- `RoomBit: micro:bit; x: 16; y: 440; width: 342; height: 250` is a micro:bit V2 on a USB cable. `RoomBit.temperature` (degrees C), `light` and `sound` (0 to 100), `tiltX` and `tiltY` (degrees) are always the latest, so read them under `## Every 5 seconds`, inside `### RoomBit.ready == true`. `## RoomBit pressed` with `RoomBit.button == "A"` ("B", "A+B" or "logo"), and `## RoomBit shaken`. `RoomBit.text = "OK"` or `RoomBit.icon = "heart"` shows on its lights. A `phone sensors` object has `tiltX`, `tiltY`, `heading`, `sound` and `shaken` for the phone the app is on. Both have their own Connect button and a pretend one, so add neither. If the app has several screens, put `every screen: yes` on it.'] : []),
    ...(extensions.includes('pdf') ? ['- A `pdf` shows a PDF, and its pins and boxes are rows of a table: `PlanPdf: pdf; x: 16; y: 16; width: 720; height: 640; marks: jobs`, where jobs has the columns `page (number)` and `mark`, and any of `words`, `crop (picture)` and `file` it should fill in by itself. It has its own buttons for opening a PDF, pages, zoom, Pin and Box, so add none. Each new pin or box adds a row, and dragging one changes its row. Leave `mark` for people to make: never write one yourself. `marks: jobs where row.done == "no"` shows only those rows. With `fills: "number, date, total"`, a box puts the words inside it in one of those columns of the chosen row, or of a new row when none is chosen. Under `## PlanPdf.mark added` and `## PlanPdf.mark clicked`, `jobs[PlanPdf.selectedRow]` is its row. Under `## JobTable.item clicked`, `Show mark PlanPdf at JobTable.clickedItem` goes to its mark. It can only read words that are digital text, not a scan or handwriting, so always let people check and correct them.'] : []),
    ...(extensions.includes('maps') ? ['- A `map` shows a pin for each row of its table: `FindsMap: map; x: 24; y: 80; width: 460; height: 320; shows: finds; titleField: "name"`, where finds has the number columns lat and lon. It shows every pin by itself. `## FindsMap clicked` gives `FindsMap.clickedLat` and `FindsMap.clickedLon`, for putting something where someone tapped. `Find location` answers later: use `Location.lat` and `Location.lon` under `## Location found`, and always give another way, as people can say no.'] : []),
  ];
}

function allowedSet(extensions) {
  const on = extensionIds(extensions).map((id) => EXTENSIONS[id]);
  return {
    kinds: new Set(on.flatMap((e) => e.kinds)),
    cond: new Set(on.flatMap((e) => e.cond)),
    act: new Set(on.flatMap((e) => e.act)),
    ids: on.map((e) => e.id),
  };
}

const PROP_TEXT_NAME = {
  color: 'colour', image: 'picture', source: 'shows', showBox: 'show box',
  filterMode: 'match', gridStyle: 'style', shutter: 'take-photo button', pen: 'pen size',
};

// Builds a concise Event Text reference for Core + selected Extensions (+ optional Embed).
export function buildSyntaxReference({ extensions = [], allowEmbed = false } = {}) {
  const allow = allowedSet(extensions);
  const compLines = [];
  for (const c of Object.values(COMPONENTS)) {
    if (c.id === 'embed' && !allowEmbed) continue;
    if (EXTENSION_KINDS.has(c.id) && !allow.kinds.has(c.id)) continue;
    const reads = [...new Set([...readableProps(c.id).filter((n) => n !== 'width' && n !== 'height'), ...(c.exposes || [])])];
    const extra = reads.length ? ` (reads: ${reads.join(', ')})` : '';
    const extraKeys = [...Object.keys(c.extra || {}), ...(c.id === 'input' ? INPUT_SETTINGS : c.id === 'dropdown' ? ['label'] : c.id === 'text' ? ['style'] : [])].map((k) => (c.id === 'drawing' && k === 'color' ? 'pen colour' : (PROP_TEXT_NAME[k] || k)));
    const hints = extraKeys.length ? ` — props: ${extraKeys.join(', ')}` : '';
    compLines.push(`- ${c.label.toLowerCase()}: ${c.hint}${extra}${hints}${markOf('kinds', c.id)}`);
  }

  const condLines = [];
  for (const [id, entry] of Object.entries(CONDITIONS)) {
    if (!allowEmbed && id === 'onEmbedSends') continue;
    if (EXTENSION_CONDS.has(id) && !allow.cond.has(id)) continue;
    condLines.push(blockLine('cond', id, entry));
  }

  const actLines = [];
  for (const [id, entry] of Object.entries(ACTIONS)) {
    if (!allowEmbed && id === 'sendToEmbed') continue;
    if (EXTENSION_ACTS.has(id) && !allow.act.has(id)) continue;
    actLines.push(blockLine('act', id, entry));
  }

  const lines = [
    `## App Builder Event Text syntax (${EVENT_TEXT_VERSION})`,
    '',
    'Structure:',
    `- \`# App <Name>\`, then \`- event text: ${EVENT_TEXT_NUMBER}\` as its first line.`,
    '- After those, the app lines: `- size: web | wide | phone`, `- theme: light | dark | warm | high-contrast`, `- fit: 16` (only for an app that sits inside a web page: it is then only as tall as its lowest object, plus 16), `- rearrange on phones: on` (for a web or wide app that people will also open on a phone: there, things go one under another instead of the whole screen shrinking; leave it out for games and anything dragged or placed on a picture), `- undo after removing: on` (when people can remove rows or items: the app then shows Undo for 8 seconds after a tap that removes something, and puts back everything that tap changed, so don’t write your own undo, and don’t ask Confirm before removing one row), `- extension <id>`, `- variable name = 0`, `- list items = ["a", "b"]`, `- table songs: title, length (number)` (with an indented Markdown table of initial rows), `- group AnswerButtons = [YesButton, NoButton]`. Add `(remembered)` to keep data in localStorage.',
    `- A table's fields are text unless marked: ${FIELD_TYPES.filter(([t]) => t !== 'text').map(([t]) => `\`(${t})\``).join(', ')}, or \`(links to playlists)\` for a row of another table.`,
    '- **Computed values** keep themselves up to date, so no event sets them. Use one for anything worked out from other values, such as a fee, a status or a total. For one answer a row, mark the column `lateFee (computed)` and put its formula on an indented line under the table, before the rows: `  - computed lateFee = daysLate * feePerDay` (the row\'s own columns by name; leave the column out of the rows). For one answer for the whole app: `- computed totalFees = sum(hires, "lateFee")`. A short sum goes on one line. If it needs a formula inside a formula, write it in steps instead, in a section of its own after the `# App` lines:',
    '  ```',
    '  # Computed hires.daysLate',
    '  - until = returnedOn',
    '  ## returnedOn == ""',
    '  - until = countUpTo',
    '  ## Always',
    '  - days = daysBetween(dueBack, until)',
    '  - Return max(0, days)',
    '  ```',
    '  Steps only name values, check conditions (`##`, `## Else`) and `Return` the answer. A whole-app one is `# Computed totalFees`, with `- computed totalFees` among the app lines. Formulas can\'t read what is on a screen: put that in a variable first. When a sum is also needed for something not in the table yet, such as a form being filled in, write a function with `Return` and use it in both: `- computed fee = FeeFor(days)`.',
    '- The camera, the microphone, YouTube and embedding any website are off until the person turns them on, so don\'t write settings for them. If the app needs one, say so in the overview.',
    '- A screen taller than the app size scrolls: put `- height: 1200` first under `# Screen <Name>`.',
    '- An object can have more copies, and variables each copy holds, on indented lines under it: `  - variable hp = 3` and `  - copy "Text"; x: 80; y: 24`. `## Enemy.hp <= 0` then picks the copies that pass.',
    '- Optional `# All screens` and `# Function Name(param1, param2)` sections.',
    '- One `# Screen <Name>` section per screen: objects as `- Name: kind "text"; prop: value; ...`, then events.',
    '- Events are headings (`## <conditions>`), actions are `- <action>` lines, sub-events add `#` (`###`, `####`, never indent sub-events), and `### Else` / `### Else if <cond>` handles branches. One name means one thing, with no spaces. Named settings go after a colon: `Send to Sim: param gravity = 5`. Join multiple conditions with `and` (or `or`, never mixed in one heading). Use `## Always` for every-tick events. To do something a set time after a click or other trigger, put `### After 2 seconds` under it: only the lines under that heading wait. Never put it under a plain condition or in a function. There is no `Wait` action.',
    '- `not` in front of a condition turns that one round: `### not Used contains WordIn.text`. Each condition needs its own, with no brackets. For one comparison use the opposite sign: `score <= 3`, `Done == false`.',
    '- For a quiz or cards in a random order, `Shuffle Questions` once at the start, then count up through `Questions[Place]` so none repeats. To allow one answer each, turn the buttons off until the next question: `A.enabled = false`, for each button. Under `## Answers clicked`, a group or an object with copies means only the one clicked, so to turn them all off, call a function that has `Answers.enabled = false`. `Reset variables` puts variables and lists back to how they started, for a New game button. It leaves tables and `(remembered)` values alone, so shuffle a table again after it.',
    '- Web page messages (optional): declare `- sends to the page: param picked ("C", "G")` and `- gets from the page: param choose ("C", "G")` in App settings. Use `WebPage sends param choose`, `WebPage.choose` and `Send to WebPage: param picked = "G"` in Event Text. WebPage is virtual, not a Design object. The page maker must join the messages in Site Builder’s Events tab.',
    '- Object property booleans use `yes` / `no` (`hidden: yes`, `scroll: yes`, `fill: yes`, `border: yes`); event/expression booleans use `true` / `false` (`dark = true`, `Toggle.on == true`). Screen names in `Go to Home` are unquoted.',
    '- `Toggle.on` can only be set to literal `true` or `false` (not a variable — use `### var == true` / `### Else`). Tables, Lists, Cards, and Charts bound with `shows: TableName` update automatically whenever the data changes (never assign `Table.shows = ...`; to show different things, use one table and Filter, or show one list and change what is in it).',
    '- A `calendar` shows a table that has a column of dates written like `2027-02-13`: `BookingsCalendar: calendar; x: 24; y: 80; width: 640; height: 460; shows: bookings; dateField: "date"; timeField: "time"; titleField: "customer"; colourField: "status"`. `endField` is the last day, for things that last several days. `view: "week"` with `rowField: "person"` makes a roster, and `rows: "Sam, Ada"` keeps people there who have nothing on. It has its own buttons for moving and for Month, Week and List. `## BookingsCalendar.item clicked` gives `BookingsCalendar.clickedItem`. `## BookingsCalendar.day clicked` gives `BookingsCalendar.clickedDate` (and `clickedRow` in a roster), for adding something on that day. Use it whenever an app has bookings, shifts, jobs or due dates.',
    '- `formatted text` is for a page of words: help, an article, a policy, a recipe. Its words go under its line, indented by two, between `~~~` and `~~~`, with Markdown marks: `#` and `##` headings, `**bold**`, `- ` and `1. ` lists, `> ` quotes, `| tables |`, and links as `[words](https://...)`, or `[words](Shop)` for a screen of the app called Shop. No HTML. It scrolls inside its own height. To show a different page, set its text from a table: `PageText.text = pages[chosen].words`. For a few words use `text`.',
    '- A tick list is for choosing any number of things. Give it a `label` and `options`, and leave out its height: `ClubTicks: tick list; label: "Clubs"; options: "Chess, Art, Band"`. `ClubTicks.chosen` is a list of what is ticked, so `ClubTicks.chosen contains "Chess"` and `count(ClubTicks.chosen)` work. A text column keeps it as words with commas, and `ClubTicks.chosen = row.clubs` ticks them again. `ClubTicks.chosen = []` clears it.',
    `- A text input takes one line of words unless it says otherwise: ${INPUT_KINDS.filter((k) => k.id).map((k) => `\`takes: "${k.id}"\``).join(', ')}. Use the one that fits what is asked for. \`from\` and \`to\` are the limits of a number, date or time: \`YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12\`. They guide the box but don't stop someone typing past them, so give the form's button ChecksForm. Always give it a \`label\`, which shows above the box: allow ${42 + LABEL_ROOM} for the height with a label, and 144 for a long answer. Never add a separate text object as its label.`,
    '- A box that takes a number has `.value`, a number ready for maths: `YearInput.value >= 7`. An empty one is blank: `YearInput.value == ""`, and it counts as 0 in sums and beside a number. Every other box has only `.text`; a date is text like `"2027-02-13"`, the same as `today()`, so two dates can be compared. Empty any box with `YearInput.text = ""`.',
    '- What people type in any other box is text, even digits. Turn it into a number before any maths or comparing: `float(PriceIn.text) * 2`, `int(AgeIn.text) >= 12`. `+` only adds numbers: put values into words with `{...}`, never `"Total: " + total`.',
    '- Loops (`For each row in tasks`, `For each item in names`, `Repeat 3 times`) are headings (`### For each row in tasks`), never `- ` lines. A loop\'s own conditions go after `where`, joined with `and` or `or`: `### For each row in tasks where row.done == "no"`. For a trigger with any one of several conditions, use `where` too: `## SaveButton clicked where score > 3 or lives > 0`. Inside a loop, use `row` or `item`, and `index`. What happens after the loop needs its own heading at the same level, such as `### Always`. There is no `If` action either: a condition is always a heading, such as `#### row.done == "yes"`.',
    '- Filters on different columns work together, and each stays until its own column is cleared. Choosing All clears only that one: `Filter TaskCards by "priority" == ""`. A search needs no condition for an empty box: `Filter TaskCards by "title" contains FindInput.text` shows everything when it is empty. What is due today or earlier: `Filter TaskCards by "due" <= today()`, which leaves out rows with no date.',
    '- `\\n` in quotes is a new line. A list pasted into a long text input becomes rows one line at a time, through a list of the app\'s own: `- lines = split(PasteInput.text, "\\n")`, then `### For each item in lines where item != ""`, then `- Add row to tasks: title = item`. To take out every row that is done: `### For each row in tasks where row.done == "yes"`, then `- Remove tasks[index]`.',
    '- If people choose something in a list or cards before pressing a button, write its `.item clicked` event: remember its place in a variable there, and use that in the button\'s event. Every button must do what it says.',
    '- To let people sort, search or change a `table` where it is, use its settings, not buttons and events: `StockTable: table; x: 24; y: 80; width: 640; height: 400; lists: stock; sorts: yes; search: yes; edits: "count, supplier"`. Cards and Tables use `lists:` (older `shows:` still reads) and can carry a fixed filter with `where`: `lists: hires where row.status != "Returned"`. Cards can have `search: yes` too. To let people filter Cards or a Table with no events, put `filters: "HiresCards.type"` on a Tick list (`look: buttons` for pill buttons), Dropdown, Toggle, or Text input (`filters: "HiresCards.dueBack >="` / `"<="` for a range); with no `options`, a Dropdown or Tick list offers the column\'s values automatically. `headings: "dueBack: Due back"` puts your words on a heading, and `dates: "words"` writes dates as 4 January 2027, and `money: "cost, paid"` names the number columns shown as $1,450.00. Use both on every table with dates or money in it; events still use the plain date and number. `summary: "cost: Total, tool: Count"` adds a row of totals (Total, Average, Count, Biggest or Smallest) for the rows showing. `sorts` puts the rows in order when a heading is tapped, `search` adds its own search box, and `edits` names the columns people can type in (not computed, picture or sound ones). A column of dates gets a date box, and a column linked to another table a list of its rows. `## StockTable edited` runs after a change, and `StockTable.clickedItem` is that row with its new value: `stock[indexOf(stock, StockTable.clickedItem)].updated = today()`. For a row with many columns, or on a phone, a form is easier to use.',
    '- When people add, change or remove rows of a table in a form, use the behaviours OpensForm, SavesForm and RemovesRow, with `savesTo` on each box, not events that copy boxes to columns and back. `savesTo: "tasks.title"` goes on the box\'s own line. A box in the form that isn\'t meant to be saved, such as a search, has `savesTo: "nothing"`. Write events only for what they don\'t do. If other tables need the row\'s `id`, give a new one its id after it is saved: under `## SaveButton.SavesForm saved`, `### SaveButton.SavesForm.isNew == true`, then `- tasks[SaveButton.SavesForm.place].id = nextId`.',
    '- When an object shows a table, `TaskCards.clickedItem` is the whole row: use one column, `TaskCards.clickedItem.title`. When it shows a list, `clickedItem` is the item itself. To change, remove or remember the clicked row, use its place in the table: `indexOf(tasks, TaskCards.clickedItem)`. `TaskCards.clickedIndex` counts only the rows showing, so it is wrong once the list is filtered (plain `index` is only for loops).',
    '- A choice inside an Else goes one step deeper, with one more #: `### Else`, then `#### Score > 10` and `#### Else` under it. A heading at the same level as the Else is not inside it, and runs every time. Never leave an Else empty.',
    ...(allow.ids.includes('music') ? ['- `Play note` takes a **MIDI note number** (e.g. `60` = Middle C, `72` = C5), NOT a note name string like `"C5"`.'] : []),
    ...(allowEmbed ? ['- Embed bridge: in App Builder events, read the latest received value as `EmbedName.<messageName>` (e.g. `Sim.period`, never `Sim.value`). Inside the Embed HTML, send values with `parent.postMessage({ name: "period", value: 2.01 }, "*")` and listen with `window.addEventListener("message", e => { if (e.data?.name === "gravity") ... })`.'] : []),
    '- Expressions use `{...}` inside quoted strings (e.g. `"Total: {count(tasks)}"`) and 0-based indexing (`tasks[0].title`). Compare with `==`, `!=`, `<`, `<=`, `>`, `>=`.',
    '- Show money with `asMoney`, which puts the $ in: `"Total: {asMoney(total)}"`, never `"${round(total, 2)}"`. Show a date with `asDate`: `"Due {asDate(row.due)}"`. Only for words people read: keep the plain number and the YYYY-MM-DD date in variables and tables, so they still add up and sort.',
    '- Dates have their own sums: `daysBetween(row.due, today())` is how many days late, and `addDays(today(), 14)` is a due date. Days late is never below 0 with `max(0, daysBetween(...))`. A blank date gives a blank answer.',
    '- For a due date in working days, use `addWorkingDays(row.sent, 10, daysOff, "date")`. It skips Saturdays, Sundays and the dates in that column of a table, such as holidays and days closed, one date to a row. Leave the table out to skip weekends only. It doesn\'t know any holidays itself, so never say it does.',
    '- To remove every row that matches, use one action: `Remove rows from jobs where row.status == "done"`. It takes one condition. For more, use a loop.',
    '- `filter(jobs, "finish", "")` gives every row, as nothing was asked for, not the rows with a blank. To count or find the blanks, use a loop: `### For each row in jobs where row.finish == ""`.',
    '- `Open email to`, `Open call to` and `Open text to` open the person\'s own app, filled in. Nothing goes until they press send or call, so never say it was sent, and a file can\'t be attached. `\\n` starts a new line in a message. Keep phone numbers in a text column, as a number loses the 0 at the start.',
    '- Confirm and Prompt each have a short name in quotes, and so does the event that follows: `Confirm "clear": message = "Clear the list?"`, then `## Dialog "clear" confirmed`. After a `Prompt` dialog is confirmed, `Dialog.value` holds what was typed.',
    '- A function run as an action has its values named: `- AddPoints(amount = 5)`. One that gives a value back with `Return` goes inside a formula, with its values in order and no names: `price = PriceFor(SizePicker.value)`.',
    '- Inside a function, a line such as `- days = daysBetween(due, today())` names a value for the lines below it, as in the steps of a computed value. Nothing outside the function can see it, so don\'t list it under `# App`. Something the app must remember is a variable, and only those go there.',
    '- Work out each rule in one place, so changing it later means changing it once. Something worked out for every row or the whole app is a computed value. To show one, name it in a Text, which keeps itself up to date with no event: `TotalText: text "Total: {asMoney(totalCost)}"`. When two screens need the same sum or check on what is typed, such as a price or a warning, write one function that gives the answer back with `Return`, and use it on both: `CheckText.text = CostCheck(cost, PriceInput.value)`. Put a limit such as 30% in one variable, not marked (remembered), and use that in the sums and in the words people see: `"Over {maxShare}%"`.',
    '- In an object\'s own words, `{...}` is only worked out inside Cards. Anywhere else, start with `text ""` and set the words in an event, such as `## Screen starts`.',
    '- Going to another screen starts that screen again: its boxes, dropdowns, toggles and filters go back to how they began. Keep anything that must last in a variable or a table, and put it back under `## Screen starts`: `WhoPicker.value = who`. Another screen\'s objects can\'t be read, so use a variable for that too.',
    '- A dropdown can have a `label` above it, as a text input does. It starts on its first choice, and its `changed` event only runs when someone chooses. If the screen depends on the choice, do the same work under `## Screen starts` as well: put it in a function.',
    '- For a long list that grows, such as customers or stock, let people type to find one: `CustomerPicker: dropdown; x: 24; y: 80; width: 330; height: 42; shows: customers; field: "name"; search: yes; also: "suburb, phone"`. `also` names more columns to show beside each choice, and to search. It starts with nothing chosen, so its `value` is "" until someone chooses: give it `MustBeFilledIn` in a form, or check for "" first. `value` is only the words in `field`, so for the rest of the row use `find(customers, "name", CustomerPicker.value)`. For fewer than about 15 choices, leave `search` out.',
    '- For a form or details that open over the screen, so people keep their place in a long list, use a pop-up panel: `HirePanel: container "Hire details"; width: 340; popup: yes`, with its things `in: HirePanel`. It is always in the middle, so give it no x or y. It starts closed, has its own title and close button, and `Show HirePanel` and `Hide HirePanel` open and close it. For a form, write its name in OpensForm, `screen: HirePanel`, and leave `then` out of SavesForm: saving closes it. For details, fill in its texts and Show it under `## HireTable.item clicked`. Use `Confirm` for a yes or no question, and a screen for a form with more than about 8 boxes.',
    '- Two rows can have the same name, such as two customers called Sam. Give a table of people, jobs or orders an `id (number)` column, set it when adding a row (`id = nextId`, with `- computed nextId` in steps: under `## count(jobs) == 0`, `- Return 1`, and under `## Else`, `- Return max(jobs, "id") + 1`), and use the id to find, link or open one, never the name.',
    '- What an app remembers stays in one browser on one device, unless a table\'s own mark says otherwise. If the idea needs several people or devices to share it, say in the overview that this version doesn\'t. A PIN or password you make with events keeps nobody out: anyone with the app can open a copy and read it. Say so if the idea asks for one.',
    ...valueLines(allow.ids),
    '',
    'Layout (prefer Container and Tabs over manual pixel math):',
    '- Use `container` (`layout: "column"` or `"row"`; `gap: 10`; `padding: 12`; `align: stretch`; `scroll: yes`) to stack controls cleanly without overlapping.',
    '- Give a screen’s or a section’s title `style: heading`, and small extra words `style: caption`: `TitleText: text "Your jobs"; style: heading`. In a row or column Container, a `text` or `formatted text` gets taller when its words need more room, so put words that change there.',
    '- When people move between screens, use one `menu`, on the first screen: `MainMenu: menu; x: 0; y: 0; width: 390; height: 48; every screen: yes`. It goes to every screen and marks the one people are on, with no events and no button for each screen. `look: button` folds it into one ☰ button, for a phone or more than four screens. Leave its room free at the top of the other screens.',
    '- `every screen: yes` on any object shows it on all of them (`not on: "Welcome"` leaves some out, never the one it is written under). Write it once, and put its events under `# All screens`. `Go back` goes to the screen before.',
    '- To design what each card looks like, or put a button on every row, put objects inside the cards: `Likes: button "♥ {row.likes}"; in: SongCards`. In a card, words use `{row.column}`, and `picture`, `colour`, `on`, `value`, `max` and `hidden` can be a formula with `row`: `picture: row.cover`, `on: row.done`, `hidden: row.stock > 0` (`item` for a list). Leave out x and y to stack them. `Likes.index` is that row\'s place in the table, so `## Likes clicked` then `songs[Likes.index].likes += 1`. A card follows its table, but a toggle doesn\'t change the table by itself: write `## Done switched` and `tasks[Done.index].done = Done.on`. Don\'t put cards in cards.',
    '- To show how far along something is, use a `progress bar`: `DoneBar.value = count(done) / count(tasks) * 100`, or `max: 8; says: "count"` for "3 of 8". `steps: "Basket, Address, Pay"` makes it a row of steps: `value` is the step people are on, from 0. To show pictures from a table, use a `photo gallery` with `shows`, `pictureField` and `titleField` (the words under each); a tap already opens the photo big.',
    '- For Tabs, explicitly set the initial `value` to one of its tab names (e.g. `tabs: "Submit, Summary"; value: "Submit"`). Otherwise the default tab name may not exist in your app and its children will be hidden.',
    '- Place children inside a Container or Tabs with `in: ParentName` (`in: ParentName (copy 2)` for its second copy) (and `fill: yes` to stretch along a row/column, or `tab: "TabName"` for Tabs panels). Children inside a row/column Container only need `width` and `height` (no `x`/`y`).',
    '- For free-placed top-level objects, set `x`, `y`, `width`, `height` inside the chosen screen size.',
    '',
    'Components:',
    ...compLines,
    '',
    'Ready-made parts (objects that already work, so use one when it fits. They need no HTML and no upload, and the app can still be shared by link):',
    ...partLines(),
    '- Write one like any other object, with its settings by these names on its line: `- Line1: number line; x: 24; y: 80; width: 366; height: 240; smallest number: 0; largest number: 20`. Leave a setting out for its usual value.',
    '- Its events: `## Line1 sends param value` runs when it sends that, and `Line1.value` is the latest one it sent. `- Send to Line1: param set_value = 5` changes it. Use only the names listed for that part.',
    '',
    'Behaviours (ready-made abilities, on an indented line under an object; use only these):',
    ...BEHAVIOUR_LIST.map(behaviourLine),
    '',
    'Conditions (triggers, plain conditions & loops):',
    ...condLines,
    '',
    'Actions:',
    ...actLines,
  ];
  return lines.join('\n');
}

// An optional, capability-based workflow: the model may have browser JS, Node, or neither.
function agentTestingInstructions() { return [
  '## Agent testing (optional tools, no built-in AI)',
  '- If you have browser JavaScript execution (e.g. Playwright page.evaluate), open https://tools.learningwaypoints.com/app-builder/?agent=1 or use the agent-enabled tab the user shares. Wait for `window.AppBuilder.agent`. A separate browser does NOT share the user’s current project.',
  '- API reference: https://github.com/edu-matthew-pham/waypoints-tools/blob/main/app-builder/README.md#browser-agent-api',
  '- Use `AppBuilder.agent.validate(reply)`, then `AppBuilder.agent.test({eventText: reply, actions: [{op: "click", target: "AddButton"}]})` inside the page; reply is the full proposed Event Text/reply including named Embed fences. Use actual object names and suitable inputs; e.g. `{op:"type",target:"Name",value:"Sam"}` or `{op:"advance",ms:1000}`. Advance timers in small steps (e.g. repeated 1000 ms); a large jump can skip overdue timer events. Inspect errors, state.vars and state.objects, and compare with expected outcomes. No need to click through menus for routine logic testing.',
  '- Only if the user requests an edit to a shared live tab: read `AppBuilder.agent.getProject()` and propose the validated replacement with `AppBuilder.agent.apply(reply, revision)`. Wait for the human to review; never click Apply changes on their behalf. Otherwise just return the complete Event Text.',
  '- If browser JavaScript is unavailable but you can execute Node.js (20+), download https://tools.learningwaypoints.com/app-builder/checker.mjs or use the attached checker if provided. For example: `curl -fL https://tools.learningwaypoints.com/app-builder/checker.mjs -o checker.mjs`. Save the complete proposed reply to app.md and run `node checker.mjs app.md --json`, then `node checker.mjs app.md --type Name=Sam --click AddButton --advance 1000 --json` with inputs appropriate to the app (repeat --advance in small steps for longer timers). Execute the checker; do not read its bundled source unless troubleshooting the tool itself.',
  '- Fix reported syntax/runtime errors and retest. A PASS means it reads, nothing was found cut off, and what was tested worked, not that all requirements are met. A WARNING names a button that does nothing: give it its event before you finish, unless that job comes later in the plan. Check meaningful outcomes (variables, labels, screen, table counts). Headless tests do not execute real Embed HTML, audio or hardware, or show how the app looks. If neither route is available or the download/API is blocked, return the complete Event Text for manual import and state that you could not run tests. Never claim tests you did not execute.',
  '- Briefly report what you actually tested and the results outside the Event Text block. Keep the requested logic overview and complete paste-ready Event Text.',
].join('\n'); }

// Builds the full copyable prompt for starting a new app or editing the current app.
export function buildCreatePrompt({
  goal = '',
  device = 'web',
  theme = 'light',
  extensions = [],
  allowEmbed = false,
  currentProject = null,
  agentTesting = false,
  answers = {}, // to idea-check.js's questions, for a new app
  version = '',
} = {}) {
  const dev = DEVICES[device] || DEVICES.web;
  const th = THEMES[theme] ? theme : 'light';
  const editing = !!currentProject, online = editing && currentProject.variables.some(isOnline); // a sheet's rows, or Supabase's
  const extIds = extensionIds(extensions).filter((id) => EXTENSIONS[id].ai !== false);
  if (online && currentProject.variables.some(isSheet) && !extIds.includes('online')) extIds.push('online');
  if (online && currentProject.variables.some(isOwn)) extIds.push('supabase');
  const cleanGoal = String(goal || '').trim();

  const header = [
    editing
      ? `You are helping update an existing App Builder app written in Event Text (${EVENT_TEXT_VERSION}).`
      : `You are helping prototype an app in App Builder using Event Text (${EVENT_TEXT_VERSION}).`,
    'Start your reply with a short **Logic overview** in 3–5 bullets of plain language. Explain what triggers the main actions, which values or tables change, and how key decisions affect what the app shows or which screen opens. Describe the app you actually return.',
    ...(version ? [`End the overview with this line, which says which prompt it answers: Prompt: App Builder ${version}`] : []),
    'Put the overview above and outside the code block. Then return the complete Event Text inside one ```markdown code block so it can be pasted into App Builder.',
    `After the last code block, write the line \`${MISSING}\` and list under it each component, behaviour, extension, condition or action this app needed that isn't in these instructions, and what you did instead: one short line each, in plain words, or \`nothing\`. Don't use a code block, or a line that starts with #, in that list.`,
    ...(editing ? ['Keep existing screen, variable, table and object names unless the requested change asks to rename or remove them.',
      'People may have added their own rows to a `(remembered)` table. A column you add is blank in those rows, and the example rows here don\u2019t change them. If a blank would be wrong, fill it in when the app opens, under `## Screen starts` on the first screen: `### For each row in items where row.stock == ""`, then `- items[index].stock = 20`.'] : []),
    `Name ${editing ? 'new ' : ''}things by what they are for, then what they are, with a capital for each word: \`SaveButton\`, \`TotalText\`, \`NameInput\`. Use whole words, so Button, not Btn. What the app remembers starts with a small letter: variables (\`highScore\`), and lists and tables, which are plural (\`scores\`).`,
  ];

  const embedRule = allowEmbed
    ? [
        '- **3-layer priority (Core -> Extensions -> Embed):** Build the app using Core components and the enabled Extensions first. Only use an `embed` object for a specific custom widget or simulation (e.g. a Canvas physics sim or custom SVG visualiser) that Core + Extensions genuinely cannot do. Never dump the whole app into one Embed — keep navigation, state, tables, and controls in App Builder events wired through `sends` / `listens`.',
        '- **If you use an Embed:** BEFORE the code blocks, briefly explain (1) what Core/Extension gap required the Embed, and (2) the trade-offs (the app can no longer use a `#play=` share link — it must be shared as a standalone `.html` export or `.app.zip`, and the embedded widget is HTML/JS rather than Design/Blocks).',
        '- **Embed output format:** Put the App Builder Event Text in the first ```markdown block (naming the page with `- uploaded page MyWidget` and `page: "MyWidget"`), then output each Embed as its own separate self-contained ```html block starting with `<!-- embed: MyWidget -->` on line 1.',
      ]
    : [
        '- **Core & Extensions only (no Embed):** Do NOT use `embed` objects (the ready-made parts below are fine) or uploaded pictures/sounds, so the finished app stays 100% visually editable and shareable as a `#play=` link. If a requested feature genuinely needs a custom HTML/JS Embed, mention that briefly after the code block instead of inventing unsupported syntax.',
      ];

  const rules = [
    '## Rules',
    `- Screen size: \`${device}\` (${dev.w} x ${dev.h} px). Theme: \`${th}\`.`,
    extIds.length
      ? `- Extensions you can use: ${extIds.map((id) => `\`${id}\` (${EXTENSIONS[id].name})`).join(', ')}. What belongs to one is marked with its id below. Use one only when the app idea needs what it does, never as an extra: most apps need none. Include \`- extension <id>\` lines in the \`# App\` section for any extension you use.`
      : '- No extensions enabled (Core components and blocks only).',
    ...embedRule,
    '- Use `container` (row/column) and `tabs` to lay out screens cleanly without overlapping elements.',
    '- Write a short purpose comment as a standalone `// comment` line before the first event in each screen and function that has events, and before each group of related top-level events. In a screen, declare all its objects first, with no `//` line above or among them: every `- ` line after a `//` line is read as an action. Explain why the events are there. Keep comments above whole events, outside sub-events.',
    '- Every variable, list, table, object, and screen referenced in events MUST be declared in the `# App` or `# Screen` section.',
    '- Give every text input a `label`. Only show messages about things the app can do (no "remove one first" without a way to remove one). Give every column Container and Tabs `scroll: yes`, so nothing is cut off when its contents are taller than it is.',
    '- Declare only the variables, lists and tables the events use.',
    ...(online && currentProject.variables.some(isOwn) ? ['- A table marked `(own rows, from Supabase)` holds rows that belong to whoever has signed in, on any device. App Builder draws the sign-in box, so never add one, or anything that asks for a password. Keep its name, that mark and its field names. Its rows here are made-up examples. The app can add, change and remove its rows as usual. Anything that needs the rows goes under `<Table> loaded`, not `Screen starts`.'] : []),
    ...(online && currentProject.variables.some(isShared) ? ['- A table marked `(shared rows, from Supabase)` is the same, but everyone who signs in sees all of its rows, and may only be able to change the ones they added. Never put anything private in it.'] : []),
    ...(online && currentProject.variables.some(hasOrganiser) ? [`- An organiser sees and can change everyone’s rows in ${currentProject.variables.filter(hasOrganiser).map((v) => v.name).join(' and ')}. Everyone else sees only their own, so two people’s rows can have the same number: never use a number the app counts up to tell rows apart or to join two tables, unless one goes with the other in Supabase (it says so below). Supabase decides who is an organiser. \`User.organiser\` is true when the person using the app is one, and works wherever a value does: \`### User.organiser = true\`. Use it to show the right screen or button. It only changes what’s shown: Supabase protects the rows. Never add a menu, password or setting that pretends to choose.`] : []),
    ...(online ? currentProject.variables.filter((v) => hasOrganiser(v) && v.source.lock).map((v) => {
      const l = v.source.lock, field = (c) => `\`${Object.keys(v.source.columns).find((f) => v.source.columns[f] === c) ?? c}\``, state = field(l.column);
      return `- ${v.name} locks rows once they’re sent, in Supabase. ${state} says where a row is up to. People change or remove their own row only while ${state} is "${l.open}" or blank, and send it by setting ${state} to "${l.sent}", exactly like that.${l.back ? ` Until an organiser changes ${state}, they can take it back by setting it to "${l.open}" again.` : ''} Only an organiser can set ${state} to anything else${l.only.length ? ` or fill in ${list(l.only.map(field))}` : ''}, and never in their own row. An organiser can change ${l.all ? 'everything' : `only ${list([state, ...l.only.map(field)])}`} in someone else’s row${l.remove ? '' : ' and can’t remove it'}. ${l.hide ? `An organiser can’t see a row while ${state} is "${l.open}" or blank, and neither its rows in other tables. To send a row back they set ${state} to "${l.hide}", never to "${l.open}". Its owner then sets it to "${l.open}" to change it.` : `Setting ${state} back to "${l.open}" sends it back to the person.`} Anything else is refused and undone, so show each button only when it will work.`;
    }) : []),
    ...(online ? currentProject.variables.filter((v) => parentOf(currentProject, v)).map((v) => {
      const f = v.source.follow, to = parentOf(currentProject, v), field = (t, c) => `\`${Object.keys(t.source.columns).find((x) => t.source.columns[x] === c) ?? c}\``;
      return `- Each row of ${v.name} belongs to a row of ${to.name}, in Supabase: ${field(v, f.column)} holds that row’s ${field(to, f.key)}. Set it when the row is added, and never change it. Whoever can see the row of ${to.name} sees these too. ${f.log ? 'Rows can be added at any time by the person or an organiser, and never changed or removed.' : `They lock when it does.${f.only.length ? ` Only an organiser can fill in ${list(f.only.map((c) => field(v, c)))}.` : ''}`} Removing the row of ${to.name} removes them.`;
    }) : []),
    ...(online && currentProject.variables.some(isSheet) ? ['- A table marked `(from a Google Sheet)` gets its rows from a sheet its maker looks after. Keep its name, that mark and its field names. Its rows here are made-up examples. The app can sort, search and filter it, but never add, change or remove its rows. Anything that needs the real rows goes under `<Table> loaded`, not `Screen starts`.'] : []),
    '- Use ONLY the exact condition and action forms listed below — do not invent new block names or JavaScript syntax.',
  ];

  const task = editing
    ? [
        '## Requested changes',
        cleanGoal || '(Describe the changes you want here)',
        '',
        '## Current app (Event Text)',
        '```markdown',
        eventText(currentProject).trimEnd(),
        '```',
      ]
    : [
        '## App idea',
        cleanGoal || '(Describe the app you want to build here)',
        ...ideaLines(answers),
      ];

  const miniExample = editing
    ? []
    : [
        '',
        '## Short example (its lines are patterns to copy: a labelled number box, words with {...}, a search and a filter, a clicked row\'s column, changing that row in its table, a loop, a computed value, a function, and a choice inside an Else)',
        '```markdown',
        '# App Study Plan',
        '',
        `- event text: ${EVENT_TEXT_NUMBER}`,
        '- size: phone',
        '- table tasks: title, priority, minutes (number) (remembered)',
        '',
        '  | title | priority | minutes |',
        '  |---|---|---|',
        '  | Plan lesson | High | 30 |',
        '  | Tidy desk | Low | 10 |',
        '',
        '- list todayTasks = []',
        '- computed urgent = count(filter(tasks, "priority", "High"))',
        '',
        '---',
        '',
        '# Screen Home',
        '',
        '- Nav: tabs; x: 16; y: 16; width: 358; height: 660; tabs: "Tasks, Add"; value: "Tasks"; layout: "column"; gap: 10; padding: 12; scroll: yes',
        '- Summary: text ""; width: 330; height: 28; in: Nav; tab: "Tasks"',
        '- FindInput: text input; label: "Find a task"; width: 330; height: 66; in: Nav; tab: "Tasks"',
        '- PriorityLabel: text "Priority"; width: 330; height: 24; in: Nav; tab: "Tasks"',
        '- PriorityFilter: dropdown; width: 330; height: 42; options: "All, High, Low"; value: "All"; in: Nav; tab: "Tasks"',
        '- TaskCards: cards; width: 330; height: 200; shows: tasks; titleField: "title"; bodyField: "minutes"; layout: "stack"; in: Nav; tab: "Tasks"',
        '- LongerButton: button "Add 5 minutes to every task"; width: 330; height: 42; in: Nav; tab: "Tasks"',
        '- TodayLabel: text "Tap a task to do it today"; width: 330; height: 28; in: Nav; tab: "Tasks"',
        '- TodayList: list; width: 330; height: 110; shows: todayTasks; in: Nav; tab: "Tasks"',
        '- TitleInput: text input; label: "Task"; width: 330; height: 66; in: Nav; tab: "Add"',
        '  - behaviour MustBeFilledIn',
        '- MinutesInput: text input; label: "Minutes"; takes: "number"; from: 1; width: 330; height: 66; in: Nav; tab: "Add"',
        '  - behaviour MustBeFilledIn',
        '- PriorityPicker: dropdown; width: 330; height: 42; options: "High, Low"; value: "High"; in: Nav; tab: "Add"',
        '- AddButton: button "Add task"; width: 330; height: 46; in: Nav; tab: "Add"',
        '  - behaviour ChecksForm; within: screen',
        '- MessageText: text ""; width: 330; height: 28; in: Nav; tab: "Add"',
        '',
        '// Show the totals as soon as the app opens.',
        '## Screen starts',
        '- ShowTotals()',
        '',
        '// Search as they type. This works together with the priority filter, and an empty box shows everything.',
        '## FindInput.text changed',
        '- Filter TaskCards by "title" contains FindInput.text',
        '',
        '// Show one priority at a time, or every task again.',
        '## PriorityFilter changed',
        '### PriorityFilter.value == "All"',
        '- Filter TaskCards by "priority" == ""',
        '### Else',
        '- Filter TaskCards by "priority" == PriorityFilter.value',
        '',
        '// Keep today\'s list short: task names, with no doubles.',
        '## TaskCards.item clicked',
        '### todayTasks contains TaskCards.clickedItem.title',
        '- Toast "That is already on today\'s list"',
        '### Else',
        '#### count(todayTasks) >= 3',
        '- Toast "Three tasks are plenty for one day"',
        '#### Else',
        '- Add TaskCards.clickedItem.title to todayTasks',
        '- tasks[indexOf(tasks, TaskCards.clickedItem)].priority = "High"',
        '',
        '// Tapping a task in today\'s list takes it off again.',
        '## TodayList.item clicked',
        '- Remove todayTasks[TodayList.clickedIndex]',
        '',
        '// Things take longer than we think.',
        '## LongerButton clicked',
        '### For each row in tasks',
        '- tasks[index].minutes = row.minutes + 5',
        '### Always',
        '- ShowTotals()',
        '',
        '// Only save a task that has a name and a sensible time.',
        '## AddButton clicked',
        '### AddButton.ChecksForm.passed == true',
        '- Add row to tasks: title = TitleInput.text, priority = PriorityPicker.value, minutes = MinutesInput.value',
        '- MessageText.text = "Added {TitleInput.text}"',
        '- TitleInput.text = ""',
        '- MinutesInput.text = ""',
        '- ShowTotals()',
        '',
        '# Function ShowTotals()',
        '',
        '// Every change to the tasks ends here, so the words are always right.',
        '- Summary.text = "{count(tasks)} tasks ({urgent} high), {sum(tasks, "minutes")} minutes"',
        '```',
      ];

  return [
    ...header,
    '',
    ...task,
    '',
    ...rules,
    ...(agentTesting ? ['', agentTestingInstructions()] : []),
    ...miniExample,
    '',
    buildSyntaxReference({ extensions: extIds, allowEmbed }),
  ].join('\n');
}

// Extracts optional named HTML Embed fences (`<!-- embed: PageName -->`) from pasted LLM output,
// returning the cleaned Event Text plus any extracted Embed pages.
export function extractEmbedBlocks(raw) {
  // a code part's own ``` becomes ~~~, so it isn't taken for the end of the app or for a page
  let src = String(raw ?? '').replace(/\r\n?/g, '\n').replace(/^((?:#[ \t]+Code[ \t]+\S+|-[ \t]*\w+[ \t]*:[ \t]*code box\b.*)[ \t]*\n\s*?)```([\w]*)[ \t]*\n([\s\S]*?)\n[ \t]*```[ \t]*$/gmi, '$1~~~$2\n$3\n~~~');
  const embeds = [];
  const fenceRe = /^[ \t]*```([a-zA-Z0-9_-]*)[ \t]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm;
  const matches = [...src.matchAll(fenceRe)];
  if (!matches.length) return { text: withoutMissing(src), embeds };

  let eventBlock = null;
  let nonHtmlFallback = null;
  const keptParts = [];
  let lastIndex = 0;

  for (const m of matches) {
    const lang = (m[1] || '').toLowerCase();
    const body = m[2];
    const embedTag = body.match(/^\s*<!--\s*embed\s*:\s*([^>-]+?)\s*-->\s*\n?/i);
    if (embedTag && (lang === 'html' || lang === 'htm' || lang === '')) {
      const name = embedTag[1].trim();
      const html = body.slice(embedTag[0].length).trim();
      if (name && html) embeds.push({ name, html });
      keptParts.push(src.slice(lastIndex, m.index));
      lastIndex = m.index + m[0].length;
      continue;
    }
    if (!eventBlock && /(^|\n)#\s+(App|Screen)\b/.test(body)) {
      eventBlock = body.trim();
    } else if (!nonHtmlFallback && lang !== 'html' && lang !== 'htm') {
      nonHtmlFallback = body.trim();
    }
    keptParts.push(src.slice(lastIndex, m.index + m[0].length));
    lastIndex = m.index + m[0].length;
  }
  keptParts.push(src.slice(lastIndex));

  if (eventBlock) return { text: eventBlock, embeds };
  src = withoutMissing(src);
  if (embeds.length) {
    const remaining = withoutMissing(keptParts.join('\n')).trim();
    return { text: remaining || nonHtmlFallback || '', embeds };
  }
  return { text: src, embeds };
}

// A reply with no app in it, such as an AI asking about the idea
export const hasNoApp = (text) => !/^\s*#{1,3}\s*(app|(all )?screens?|function|code)\b/im.test(String(text ?? ''));

// Formats readEventText() errors into a concise correction prompt to paste back to an AI chat.
export function formatErrorsForAi(errors = [], notes = [], mended = []) {
  const lines = [
    'App Builder could not read these lines in the Event Text. Please fix them and return the full corrected Event Text:',
    '',
  ];
  for (const e of errors) {
    lines.push(`- Line ${e.line}: \`${String(e.text || '').trim()}\` — ${e.message}`);
  }
  const fixable = (notes || []).filter((n) => n.fix != null);
  if (fixable.length) {
    lines.push('', 'Also update these older-syntax lines:');
    for (const n of fixable) {
      lines.push(`- Line ${n.line}: \`${String(n.text || '').trim()}\` → \`${String(n.fix).trim()}\``);
    }
  }
  return [...lines, ...mendedForAi(mended)].join('\n');
}

// What App Builder put right by itself (core/mend.js), so a new reply doesn't bring the slips back
const mendedForAi = (mended) => (mended.length ? ['', 'I have already put these lines right. Keep them this way:',
  ...mended.map((m) => `- \`${String(m.was).trim()}\` → ${String(m.now).trim() ? `\`${String(m.now).trim()}\`` : 'taken out'}${m.more ? ', and the lines that go with it' : ''} (${m.message})`)] : []);

const short = (text) => { const t = String(text || '').trim(); return t.length > 80 ? t.slice(0, 77) + '…' : t; };

// The same, for what broke when the app was tried (core/try-app.js); each has the line of the event that was running
export function formatProblemsForAi(problems = [], mended = []) {
  return [
    'App Builder could read this app, but something broke when it was used. Please fix it and return the full corrected Event Text:',
    '',
    ...problems.map((p) => `- ${p.line ? `Line ${p.line}: \`${short(p.text)}\` — ` : ''}${p.did ? `${p.line ? 'when' : 'When'} ${p.did}: ` : ''}${p.message}`),
    '',
    'Check the rest of the app for the same mistakes.',
    ...mendedForAi(mended),
  ].join('\n');
}

// Attaches extracted HTML Embed pages onto a parsed project's `pages` array (as data: URLs; prepareMedia moves them to IndexedDB).
export function attachEmbedPages(project, embeds = []) {
  if (!embeds.length) return project;
  project.pages = Array.isArray(project.pages) ? project.pages : [];
  for (const { name, html } of embeds) {
    const data = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
    const existing = project.pages.find((p) => p.name === name);
    if (existing) { existing.data = data; existing.size = html.length; }
    else project.pages.push({ name, data, size: html.length });
  }
  return project;
}

