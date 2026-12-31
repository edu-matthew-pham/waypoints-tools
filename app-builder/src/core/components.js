// Component registry (data only, no DOM). One entry per kind of object a student can add.
// The drawing and icon for each lives in ui/component-ui.js, keyed by the same id.
//
//   id        key used in project JSON ("kind")
//   label     name shown to students
//   hint      one friendly line shown on the picker tile
//   category  picker section (CATEGORIES order)
//   base      default object name (Button, Button2, ...)
//   props     starting text and size when added
//   extra     (optional) more starting properties, e.g. a toggle's on/off
//   exposes   (optional) property names expressions can read, e.g. Toggle.on. 'enabled': an event can turn it off too (setEnabled)
//
// To add a component: add an entry here, add its make/write + icon in ui/component-ui.js, place it in a
// level in edu/features.js, and add its conditions/actions to catalog.js. Tests fail if a step is missed.
export const CATEGORIES = ['Basics', 'Choices', 'Data', 'Media', 'Music', 'Layout'];

// The readable property names formulas accept (Card.width, Title.colour, Pad.penSize), the same names as the
// Properties panel and event text, mapped to where each is kept (w, color, pen). Added 13 Dec 2026 (event text
// step 1); the short names (Card.w) still work. Names that are already the kept name (sound, link) are here so
// formulas may read them. List and Table also have clickedItem / clickedIndex (the runtime gives those).
const PLACE = { width: 'w', height: 'h' };
export const READABLE_PROPS = {
  button: { ...PLACE, colour: 'color' },
  text: { ...PLACE, colour: 'color' },
  shape: { ...PLACE, colour: 'color' },
  image: { ...PLACE, picture: 'image' },
  sound: { ...PLACE, sound: 'sound' },
  video: { ...PLACE, link: 'link' },
  drawing: { ...PLACE, penColour: 'color', penSize: 'pen', background: 'background' },
  list: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex' },
  table: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex' },
  dropdown: { ...PLACE, value: 'value', options: 'options', shows: 'source' },
  ticklist: { ...PLACE, options: 'options', shows: 'source' },
  tabs: { ...PLACE, value: 'value', index: 'index', tabs: 'tabs' },
  container: { ...PLACE, colour: 'color' },
  repeater: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex', shows: 'source' },
  gallery: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex', shows: 'source' },
  map: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex', shows: 'source' },
  calendar: { ...PLACE, clickedItem: 'clickedItem', clickedIndex: 'clickedIndex', shows: 'source' },
  codebox: { ...PLACE, starter: 'starter', shows: 'source' },
  progress: { ...PLACE, colour: 'color' },
  grid: { ...PLACE, clickedItem: 'clickedItem', clickedRow: 'clickedRow', clickedCol: 'clickedCol', shows: 'source', colour: 'color' },
  chart: { ...PLACE, shows: 'source' },
  piano: { ...PLACE, instrument: 'instrument' },
};
// where a property a formula names is kept: storedProp('drawing', 'penSize') is 'pen'
export const storedProp = (kind, name) => (READABLE_PROPS[kind] || PLACE)[name] ?? name;
export const readableProps = (kind) => Object.keys(READABLE_PROPS[kind] || PLACE);

// How a Text looks: '' is Normal, and isn't kept (31 Dec 2026)
export const TEXT_STYLES = { heading: 'Heading', '': 'Normal', caption: 'Caption' };

// A Container with popup on: a panel that opens over the screen, with a bar along its top for its title and ×
export const PANEL_BAR = 44;
export const isPopup = (kind, inst) => kind === 'container' && !!inst?.popup;
export const isContainerKind = (kind) => kind === 'container' || kind === 'tabs' || kind === 'repeater';
// how what's inside is laid out: free, column or row. (A Cards' own layout is how its cards sit; things sit freely on each one)
export const insideLayout = (kind, props) => (kind === 'repeater' ? 'free' : props?.layout || (kind === 'tabs' ? 'free' : 'column'));
export const tabNames = (tabs) => String(tabs ?? '').split(',').map((s) => s.trim()).filter(Boolean);

// The settings that name one column of the table something shows
export const COLUMN_SETTINGS = ['titleField', 'bodyField', 'pictureField', 'colourField', 'latField', 'lonField', 'dateField', 'endField', 'timeField', 'rowField', 'xField', 'yField', 'field'];

// Options shown in a Dropdown: from a bound List or Table column if `source` is set, else comma-separated `options` text.
export function dropdownOptions(props, listItems, fields) {
  if ((props?.source || (props?.filters && !props?.options)) && Array.isArray(listItems)) {
    if (listItems.length && listItems[0] && typeof listItems[0] === 'object' && !Array.isArray(listItems[0])) {
      const f = props.field || fields?.[0] || Object.keys(listItems[0])[0];
      return listItems.map((r) => String(r?.[f] ?? ''));
    }
    return listItems.map((x) => String(x ?? ''));
  }
  return String(props?.options ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}
// The choice a Dropdown is on, which is what people see: one that isn't offered (its options changed, or no starting choice was
// given) counts as the first, or as none yet when it must be filled in, or is one to type in (search). '' is none yet: “Choose one”.
export function dropdownChoice(props, options, mustChoose = false) {
  const value = String(props?.value ?? '');
  return options.includes(value) ? value : value && !mustChoose && !props?.search ? options[0] ?? '' : '';
}

// A Tick list (Forms step 3): options as a Dropdown has them, and .chosen, a list of the ones that are ticked, in the
// options' own order. Set from a list, or from words with commas ("Chess, Art"), which is how a table's cell keeps it.
export function tickedFrom(v, options) {
  const words = Array.isArray(v) ? v.map((x) => String(x ?? '').trim()) : options.includes(String(v ?? '').trim()) ? [String(v).trim()] : String(v ?? '').split(',').map((s) => s.trim());
  const want = new Set(words.filter(Boolean));
  return [...new Set([...options.filter((o) => want.has(o)), ...want])];
}
export const TICK_ROW = 34, TICK_LABEL = 26; // how tall each option is, and the label above them
export const ticksHeight = (label, count) => Math.max(1, count) * TICK_ROW + (label ? TICK_LABEL : 0);

// A Progress bar: { part: 0 to 1, words } for a bar, or { steps: [{ name, is: 'done' | 'now' | 'next' }], words }
export function progressOf(p) {
  const steps = tabNames(p.steps), value = Number(p.value) || 0;
  if (steps.length) {
    const at = Math.max(0, Math.min(steps.length, Math.floor(value)));
    return { steps: steps.map((name, i) => ({ name, is: i < at ? 'done' : i === at ? 'now' : 'next' })), words: at === steps.length ? 'All steps done' : `Step ${at + 1} of ${steps.length}: ${steps[at]}` };
  }
  const max = Number(p.max) > 0 ? Number(p.max) : 1, now = Math.max(0, Math.min(max, value)), short = (n) => String(Math.round(n * 100) / 100);
  return { part: now / max, words: p.says === 'nothing' ? '' : p.says === 'count' ? `${short(now)} of ${short(max)}` : `${Math.floor(now / max * 100)}%` };
}

export const COMPONENTS = {
  button: { id: 'button', label: 'Button',     category: 'Basics', hint: 'Something to tap or click.',            base: 'Button', props: { text: 'Button', w: 150, h: 46 } , extra: { color: '' }, exposes: ['enabled'] },
  text:   { id: 'text',   label: 'Text',       category: 'Basics', hint: 'Words on the screen. Events can change them.', base: 'Text',   props: { text: 'Text',   w: 220, h: 32 } , extra: { color: '' } },
  // text: words with Markdown's marks (core/formatted.js)
  formatted: { id: 'formatted', label: 'Formatted text', category: 'Basics', hint: 'A page of words with headings, bold, lists and links.', base: 'Words', props: { text: '# A heading\nSome words, with **bold** ones.\n\n- One thing\n- Another', w: 342, h: 220 } },
  input:  { id: 'input',  label: 'Text input', category: 'Basics', hint: 'A box where the user types: text, a long answer, a number, a date or a time.',           base: 'Input',  props: { text: '',       w: 220, h: 42 }, exposes: ['enabled'] },
  shape:  { id: 'shape',  label: 'Box',        category: 'Basics', hint: 'A coloured rectangle: bars, backgrounds, dividers.', base: 'Box', props: { text: '', w: 200, h: 24 }, extra: { color: '#2f6fdd' } },
  image:  { id: 'image',  label: 'Image',      category: 'Media', hint: 'A picture: upload one or pick a built-in.', base: 'Image', props: { text: '', w: 120, h: 120 }, extra: { image: 'star' } },
  sound:  { id: 'sound',  label: 'Sound',      category: 'Media', hint: 'Music or a sound effect, with a play button.', base: 'Sound', props: { text: '', w: 260, h: 52 }, extra: { sound: 'calm', player: true }, exposes: ['playing'] },
  video:  { id: 'video',  label: 'Video',      category: 'Media', hint: 'Plays a video from a link, e.g. Wikimedia Commons.', base: 'Video', props: { text: '', w: 320, h: 200 }, extra: { link: '' }, exposes: ['playing'] },
  // made while the app runs: picture is a media reference (core/media.js), '' until there is one
  drawing: { id: 'drawing', label: 'Drawing', category: 'Media', hint: 'A space to draw on with a finger or the mouse.', base: 'Drawing', props: { text: '', w: 300, h: 300 }, extra: { color: '#222222', pen: 4, background: '' }, exposes: ['picture', 'lines'] },
  photo:  { id: 'photo',  label: 'Photo',      category: 'Media', hint: 'The camera: take a photo of something (camera on for this app only).', base: 'Photo', props: { text: '', w: 300, h: 225 }, extra: { shutter: true }, exposes: ['picture', 'ready'] },
  recorder: { id: 'recorder', label: 'Recorder', category: 'Media', hint: 'Record a short sound with the microphone (mic on for this app only).', base: 'Recorder', props: { text: '', w: 300, h: 104 }, exposes: ['sound', 'length', 'recording'] },
  // a web page (a simulation someone made, as one .html file) or a website, sandboxed; page: a name in project.pages or a link
  embed:  { id: 'embed',  label: 'Embed',      category: 'Media', hint: 'A simulation or web page: paste its HTML, upload it, or link a site like PhET.', base: 'Embed', props: { text: '', w: 480, h: 320 }, extra: { page: '', sends: '', listens: '', showBox: true } },
  list:   { id: 'list',   label: 'List',       category: 'Data', hint: 'Shows the items of a list, one per row.', base: 'List', props: { text: '', w: 342, h: 220 }, extra: { source: '' } },
  table:  { id: 'table',  label: 'Table',      category: 'Data', hint: 'Shows a table: a row for each record, a column for each field. People can sort it, search it and change it, if you let them.', base: 'Table', props: { text: '', w: 460, h: 240 }, extra: { source: '', columns: '', colourField: '', sorts: false, search: false, edits: '' } }, // the last three: core/table-view.js
  repeater: { id: 'repeater', label: 'Cards',  category: 'Data', hint: 'Shows each row of a table as a card. Use the plain one, or design your own.', base: 'Cards', props: { text: '', w: 460, h: 300 }, extra: { source: '', titleField: '', bodyField: '', pictureField: '', colourField: '', layout: 'grid', cols: 2, search: false } },
  grid:   { id: 'grid',   label: 'Grid',       category: 'Data', hint: 'Shows a 2D list as a clickable grid of cells (sequencers, keypads, board games).', base: 'Grid', props: { text: '', w: 360, h: 240 }, extra: { source: '', gridStyle: 'text', color: '' } },
  lineargraph: { id: 'lineargraph', label: 'Linear graph', category: 'Data', hint: 'Explore a line y = mx + c (Interactive Graphs extension).', base: 'Graph', props: { text: '', w: 360, h: 300 }, extra: { value: 1, intercept: 1 }, exposes: ['value', 'intercept'] },
  // titleField: the words under a photo. opens: a tap shows it big, with the ones before and after
  gallery: { id: 'gallery', label: 'Photo gallery', category: 'Media', hint: 'Pictures from a table or list. Tap one to see it big.', base: 'Gallery', props: { text: '', w: 460, h: 300 }, extra: { source: '', pictureField: '', titleField: '', cols: 3, opens: true } },
  // latField, lonField: the columns that say where, or '' for ones called lat and lon. zoom 0: wide enough for every pin
  map:    { id: 'map',    label: 'Map',        category: 'Data', hint: 'A street map with a pin for each row of a table (Maps & location extension).', base: 'Map', props: { text: '', w: 460, h: 320 }, extra: { source: '', titleField: '', latField: '', lonField: '', lat: 0, lon: 0, zoom: 0 }, exposes: ['lat', 'lon', 'zoom', 'clickedLat', 'clickedLon'] },
  // text: the code in it. source: the table of checks (core/code-box.js). look: 'full' (with Run and what happened) or 'plain'
  // dateField, titleField: '' for a column with a usual name (core/calendar.js). date: the day it opens at, '' for today.
  // rowField: a week has a row for each thing in that column. rows: the ones to show even when they have nothing on
  calendar: { id: 'calendar', label: 'Calendar', category: 'Data', hint: 'A table\u2019s rows on a month, a week, or a roster with a row for each person.', base: 'Calendar', props: { text: '', w: 460, h: 380 }, extra: { source: '', dateField: '', endField: '', timeField: '', titleField: '', colourField: '', rowField: '', rows: '', view: 'month', date: '', weekStarts: 'Monday', viewButtons: true }, exposes: ['date', 'view', 'clickedDate', 'clickedRow'] },
  qrcode: { id: 'qrcode', label: 'QR code', category: 'Media', hint: 'A square code a phone can scan: a link, or any words (QR codes & barcodes extension).', base: 'QrCode', props: { text: 'https://example.com', w: 160, h: 160 } },
  // code: the last one scanned or typed
  scanner: { id: 'scanner', label: 'Scanner', category: 'Media', hint: 'Reads QR codes and barcodes with the camera (QR codes & barcodes extension).', base: 'Scanner', props: { text: '', w: 342, h: 300 }, exposes: ['code', 'ready'] },
  // file: uploaded PDF name, media: ref, or https:// link. source: table for marks (`marks: jobs`). fills: comma list of columns a box can fill on the selected row.
  pdf:    { id: 'pdf',    label: 'PDF',        category: 'Media', hint: 'Shows a PDF and links pins or boxes to rows of a table (PDFs extension).', base: 'Pdf', props: { text: '', w: 520, h: 460 }, extra: { file: '', source: '', fills: '', allowOpen: true }, exposes: ['page', 'pageCount', 'words', 'filledColumn', 'selectedRow', 'file', 'crop'] },
  // temperature to tiltY: the latest readings (core/sensors.js). text, icon: what its lights show. pretend: offer a pretend one
  microbit: { id: 'microbit', label: 'micro:bit', category: 'Media', hint: 'A micro:bit V2 on a USB cable: temperature, light, sound, tilt and its buttons (Sensors extension).', base: 'Microbit', props: { text: '', w: 342, h: 300 }, extra: { pretend: true }, exposes: ['temperature', 'light', 'sound', 'tiltX', 'tiltY', 'button', 'sentName', 'sentValue', 'icon', 'ready'] },
  phonesensors: { id: 'phonesensors', label: 'Phone sensors', category: 'Media', hint: 'How a phone or tablet is tilted, which way it points, shaking, and how loud it is (Sensors extension).', base: 'PhoneSensors', props: { text: '', w: 342, h: 260 }, extra: { pretend: true }, exposes: ['tiltX', 'tiltY', 'heading', 'sound', 'ready'] },
  codebox: { id: 'codebox', label: 'Code box', category: 'Data', hint: 'People write and run Python, JavaScript or a web page in it, and it can be checked (Code extension).', base: 'CodeBox', props: { text: 'print("Hello!")', w: 460, h: 340 }, extra: { language: 'python', source: '', look: 'full' }, exposes: ['enabled', 'printed', 'passed', 'total', 'wrong', 'problem', 'running', 'results'] },
  chart:  { id: 'chart',  label: 'Chart',      category: 'Data', hint: 'A live bar, line or pie chart from a table (Charts extension).', base: 'Chart', props: { text: '', w: 460, h: 260 }, extra: { source: '', chartType: 'bar', xField: '', yField: '' } },
  // note, noteName: the last key played. runtime.js also keeps keysDown and marked (the highlighted keys), for drawing it
  piano:  { id: 'piano',  label: 'Piano',      category: 'Music', hint: 'Two octaves of keys people can play. It makes its own sound (Music extension).', base: 'Piano', props: { text: '', w: 342, h: 150 }, extra: { instrument: 'Piano', noteNames: true, midiKeyboard: false }, exposes: ['note', 'noteName'] },
  // value of max. says: percent, count ("3 of 8") or nothing. steps: names with commas make it a row of steps, and value is the one people are on
  progress: { id: 'progress', label: 'Progress bar', category: 'Basics', hint: 'How far along something is, as a bar or as steps.', base: 'Progress', props: { text: '', w: 300, h: 44 }, extra: { value: 0, max: 100, says: 'percent', steps: '', color: '' }, exposes: ['value', 'max'] },
  toggle: { id: 'toggle', label: 'Toggle',     category: 'Choices', hint: 'An on/off switch with a label.',        base: 'Toggle', props: { text: 'Switch', w: 180, h: 32 }, extra: { on: false, look: 'switch' }, exposes: ['on', 'enabled'] }, // look: 'switch' or 'tick' (a tick box), the same on/off
  slider: { id: 'slider', label: 'Slider',     category: 'Choices', hint: 'Drag to pick a number.',                base: 'Slider', props: { text: '',       w: 240, h: 32 }, extra: { min: 0, max: 100, value: 50 }, exposes: ['value', 'min', 'max', 'enabled'] },
  dropdown: { id: 'dropdown', label: 'Dropdown', category: 'Choices', hint: 'Pick one option from a list.',        base: 'Dropdown', props: { text: '',     w: 220, h: 42 }, extra: { options: 'Option 1, Option 2, Option 3', value: 'Option 1', source: '', field: '', search: false, also: '' }, exposes: ['value', 'enabled'] },
  // label: the question above them
  ticklist: { id: 'ticklist', label: 'Tick list', category: 'Choices', hint: 'Tick as many as you like from a list.', base: 'TickList', props: { text: '', w: 240, h: 102 }, extra: { label: '', options: 'Option 1, Option 2, Option 3', chosen: [], source: '', field: '', look: 'ticks' }, exposes: ['chosen', 'enabled'] },
  container: { id: 'container', label: 'Container', category: 'Layout', hint: 'Arranges objects in a column, row, or scrollable box.', base: 'Container', props: { text: '', w: 360, h: 180 }, extra: { layout: 'column', gap: 10, padding: 12, align: 'stretch', justify: 'start', wrap: false, scroll: false, color: '', border: true, popup: false } },
  // screens: their names with commas, or '' for all of them. look: 'bar' or 'button' (core/every-screen.js)
  menu:   { id: 'menu',   label: 'Menu',       category: 'Layout', hint: 'Takes people to your screens, and shows which one they’re on.', base: 'Menu', props: { text: '', w: 380, h: 48 }, extra: { screens: '', look: 'bar' } },
  tabs:   { id: 'tabs',   label: 'Tabs',       category: 'Layout', hint: 'Switch between views without resetting the screen.', base: 'Tabs', props: { text: '', w: 380, h: 44 }, extra: { tabs: 'Overview, Details, Settings', value: 'Overview', index: 0, layout: 'free', gap: 10, padding: 12, align: 'stretch', scroll: false }, exposes: ['value', 'index'] },
};
