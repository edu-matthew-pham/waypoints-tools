// The hand checks in README.md, done by a script: the same steps, on a phone, an iPad or a laptop screen, with a video of each.
// Run by tools/hand-checks.mjs, which also says how to run one here.
//
//   id, title   as in README.md
//   on          the devices it's done on (DEVICES in tools/hand-checks.mjs)
//   does        the steps: t.step('what is done', 'what should happen', async () => { ... throws if it doesn't happen ... })
//   borrows     or instead, a browser test that already does it: { file, test } with the test's name as a regular expression
//   waits       its feature isn't on main yet, so having no test isn't a failure. Take this away once it is
//   needs       'internet' or 'supabase': left out of a run that doesn't have it
//   standsIn    what was pretended, in words for the page
//   left        what this can't show, so a person still might
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PHONES = ['iphone', 'ipad', 'android'], KEYBOARD = 'The real on-screen keyboard.';

export const CHECKS = [
  { id: 'P1', title: 'Form, pop-up panel and list you type in', on: PHONES, left: KEYBOARD, does: async (t) => {
    await t.records();
    await t.step('Tap New hire', 'The panel opens and is all in view', async () => { await t.button('NewButton'); await t.inView('HirePanel'); });
    await t.step('Tap Save with nothing filled in', 'It says “Fill this in.”', async () => { await t.button('SaveButton'); await t.sees('ToolBox', 'Fill this in.'); });
    await t.step('Type a tool, then “gle” under Person', 'Only Mary Chen and Noor Aziz are offered', async () => {
      await t.w('ToolBox').locator('input').fill('Mixer'); await t.w('PersonPicker').locator('input').fill('gle');
      await t.p.getByRole('option', { name: 'Noor Aziz' }).waitFor();
      assert.deepEqual(await t.p.locator('.pick-list.open .pick-name').allTextContents(), ['Mary Chen', 'Noor Aziz']);
    });
    await t.step('Choose Noor Aziz and tap Save', 'The panel closes and the new hire is in the table', async () => {
      await t.press(t.p.getByRole('option', { name: 'Noor Aziz' })); await t.button('SaveButton');
      await t.w('HirePanel').waitFor({ state: 'hidden' }); await t.row('Mixer').getByText('Noor Aziz').waitFor();
    });
  } },
  { id: 'P2', title: 'Remove, then Undo', on: PHONES, does: async (t) => {
    await t.records(); await t.sees('TotalText', '$115.00');
    await t.step('Tap Saw in the table, then Remove', 'Saw goes and the total drops to $95.00', async () => {
      await t.press(t.row('Saw').getByText('Saw')); await t.button('RemoveButton'); await t.row('Saw').waitFor({ state: 'detached' }); await t.sees('TotalText', '$95.00');
    });
    await t.step('Tap Undo', 'Saw and the total are both back', async () => { await t.press(t.p.getByRole('button', { name: 'Undo' })); await t.row('Saw').waitFor(); await t.sees('TotalText', '$115.00'); });
  } },
  ...[['tool', 'the code on a tool', 'TOOL-002'], ['packet', 'a packet’s barcode', '9300675024235']].map(([camera, of, code]) => ({
    id: 'P3', title: `Scanner: ${of}`, on: ['android'], camera: { [camera]: code }, standsIn: 'The camera’s picture is a drawn code. The browser’s camera and App Builder’s reader are the real ones.', left: 'A real camera: focus, glare and a shaky hand. Scanning in Safari.',
    does: async (t) => {
      await t.template('hire-desk', { allowCamera: true });
      await t.step(`Go to Scan, press Scan a code and point the camera at ${of}`, camera === 'tool' ? 'That tool’s page opens' : 'The number is read, and the app says no tool has it', async () => {
        await t.menu('Scan'); await t.press(t.w('ToolScanner').getByRole('button', { name: 'Scan a code' }));
        if (camera === 'tool') await t.sees('ToolName', 'Post hole digger'); else await t.sees('ScanText', `No tool has the code ${code}.`);
      });
    } })),
  ...[['reading-analysis', 'reading-analysis', 'optional reading template'], ['image-hotspots', 'identification', 'image-hotspots uses result'], ['text-identification', 'identification', 'text-identification uses result']].map(([id, file, test]) => ({
    id: 'P4', title: `Quiz: ${id.replace('-', ' ')}`, on: ['iphone'], borrows: { file, test }, left: 'These run in Safari’s engine on a computer, at laptop size.' })),
  { id: 'P5', title: 'Email, call and text buttons', on: PHONES, left: 'The email, phone and messages apps themselves.', does: async (t) => {
    await t.buttons();
    await t.p.evaluate(() => { window.__links = []; HTMLAnchorElement.prototype.click = function () { window.__links.push(this.href); }; }); // noted, not followed: there's no email app here
    const tabs = t.p.context().pages().length;
    for (const [name, says, link] of [['EmailButton', 'Opening your email app', 'mailto:sam@example.com?subject=Quote%20%26%20price&body=Hi%20Sam%2C%0D%0AIt%20is%20ready.'], ['CallButton', 'Opening your phone app', 'tel:0491570156'], ['TextButton', 'Opening your messages app', 'sms:0491570156?body=On%20my%20way%20%26%20nearly%20there']]) {
      await t.step(`Tap ${name.replace('Button', '')}`, `It says “${says}”, with the address or number and the words filled in`, async () => {
        await t.button(name); await t.p.getByText(says, { exact: true }).first().waitFor(); assert.equal(await t.p.evaluate(() => window.__links.at(-1)), link);
      });
    }
    await t.step('Look for anything left behind', 'No blank tab', async () => assert.equal(t.p.context().pages().length, tabs));
  } },
  { id: 'P6', title: 'Drag to reorder', on: PHONES, left: 'How dragging feels under a real finger.', does: async (t) => {
    await t.records(); await t.menu('Order'); await t.sees('OrderText', 'First: Saw');
    await t.step('Drag Trestle to the top by its grip', 'The line above says “First: Trestle”', async () => {
      const grip = await t.w('OrderCards').getByRole('button', { name: 'Move Trestle' }).boundingBox(), first = await t.w('OrderCards').locator('.card-item').first().boundingBox();
      await t.drag([grip.x + grip.width / 2, grip.y + grip.height / 2], [grip.x + grip.width / 2, first.y + 4]); await t.sees('OrderText', 'First: Trestle');
    });
    const order = () => t.w('OrderCards').locator('.card-title').allTextContents(), before = await order();
    await t.step('Move a finger up the cards, away from the grips', 'No row moves', async () => {
      const b = await t.w('OrderCards').boundingBox(); await t.drag([b.x + 60, b.y + 200], [b.x + 60, b.y + 60]); assert.deepEqual(await order(), before);
    });
  } },
  { id: 'P7', title: 'Location', on: PHONES, standsIn: 'The place is made up: the browser says it’s in Ballarat.', left: 'How close a real phone’s GPS gets.', does: async (t) => {
    const here = { latitude: -37.549, longitude: 143.83, accuracy: 9 };
    await t.p.context().grantPermissions(['geolocation']); await t.p.context().setGeolocation(here);
    await t.template('fieldwork-log');
    await t.step('Tap Where am I? and allow it', 'The map marks where you are', async () => { await t.button('WhereButton'); await t.w('FindsMap').locator('.map-here').waitFor(); });
    await t.step('Turn location off for the site and tap it again', 'The app says it wasn’t shared, and still works', async () => {
      await t.p.evaluate(() => { navigator.geolocation.getCurrentPosition = (ok, no) => setTimeout(() => no({ code: 1, PERMISSION_DENIED: 1, message: 'User denied Geolocation' }), 50); });
      await t.button('WhereButton'); await t.p.locator('.ab-toast').getByText(/location wasn’t shared/i).waitFor(); await t.press(t.w('FindsMap').locator('.map-pin i').first()); await t.w('FindTitle').getByText(/\w/).first().waitFor();
    });
  } },
  { id: 'P8', title: 'Speech: reading aloud', on: ['iphone', 'android'], borrows: { file: 'outside-world', test: 'reading aloud can be paused' }, standsIn: 'The phone’s voice.', left: 'The sound itself.' },
  { id: 'P8', title: 'Speech: saying your notes', on: ['iphone', 'android'], borrows: { file: 'outside-world', test: 'adding a find: spoken notes' }, standsIn: 'The phone’s ear: the words it hears are made up.', left: 'How well it hears a real voice.' },
  { id: 'P9', title: 'Rearrange on phones', on: ['iphone', 'android'], does: async (t) => {
    await t.records(); const [w, h] = t.view;
    for (const screen of ['Table', 'Order', 'Filters']) await t.step(`Look at ${screen}`, 'Nothing is cut off at the side', async () => { await t.menu(screen); await t.fits(); });
    await t.step('Type half a hire, then turn the phone sideways and back', 'What was typed is still there', async () => {
      await t.menu('Table'); await t.button('NewButton'); await t.w('ToolBox').locator('input').fill('Half a hi');
      for (const size of [[h, w], [w, h]]) { await t.p.setViewportSize({ width: size[0], height: size[1] }); await t.p.waitForTimeout(700); assert.equal(await t.w('ToolBox').locator('input').inputValue(), 'Half a hi'); }
      await t.inView('HirePanel');
    });
  } },
  { id: 'P10', title: 'Table: sort, search and change a cell', on: PHONES, left: KEYBOARD, does: async (t) => {
    await t.records(); const tools = () => t.w('HireTable').locator('tbody tr td:first-child').allTextContents(), same = async (want) => { await t.p.waitForTimeout(200); assert.deepEqual(await tools(), want); };
    await t.step('Tap the tool heading three times', 'The order goes up, down, then back', async () => {
      const head = t.w('HireTable').getByRole('button', { name: 'tool' });
      for (const want of [['Drill', 'Ladder', 'Saw', 'Trestle'], ['Trestle', 'Saw', 'Ladder', 'Drill'], ['Saw', 'Drill', 'Ladder', 'Trestle']]) { await t.press(head); await same(want); }
    });
    await t.step('Search for “saw”, then clear it', 'One row is left, then all four', async () => { const find = t.w('HireTable').getByRole('searchbox'); await find.fill('saw'); await same(['Saw']); await find.fill(''); await same(['Saw', 'Drill', 'Ladder', 'Trestle']); });
    await t.step('Change Saw’s days to 5', 'A number keyboard is asked for, Saw costs 50 and the total is $145.00', async () => {
      const cell = t.w('HireTable').getByLabel('days, Saw'); assert.equal(await cell.getAttribute('inputmode'), 'decimal');
      await cell.fill('5'); await cell.press('Enter'); await t.row('Saw').getByText('50', { exact: true }).waitFor(); await t.sees('TotalText', '$145.00');
    });
  } },
  { id: 'P11', title: 'Filters', on: PHONES, does: async (t) => {
    await t.records(); await t.menu('Filters'); const cards = t.w('FilterCards'), shows = async (names, said) => { await cards.getByText(said).waitFor(); assert.deepEqual(await cards.locator('.card-title').allTextContents(), names); };
    await shows(['Saw', 'Drill', 'Ladder'], 'Showing 3 of 3');
    await t.step('Tap Power', 'The cards and the count change together', async () => { await t.press(t.w('KindButtons').getByRole('button', { name: 'Power' })); await shows(['Saw', 'Drill'], 'Showing 2 of 3'); });
    await t.step('Choose Sam Reid', 'Only the drill is left', async () => { await t.w('PersonFilter').locator('select').selectOption('Sam Reid'); await shows(['Drill'], 'Showing 1 of 3'); });
    await t.step('Tap Clear all', 'Every card is back', async () => { await t.press(cards.getByRole('button', { name: 'Clear all' })); await shows(['Saw', 'Drill', 'Ladder'], 'Showing 3 of 3'); });
  } },
  { id: 'P12', title: 'Python on a phone', on: ['iphone', 'android'], left: 'A real phone’s speed and memory, and the 10 MB download on its own connection.', does: async (t) => {
    await t.template('cafe-stocktake'); t.p.setDefaultTimeout(60000);
    await t.step('Tap Work out the order', 'An order appears', async () => { await t.button('OrderButton'); await t.sees('OrderText', 'Things to order: 3'); });
    await t.step('Go back and do it again', 'It’s quick this time, and the page hasn’t reloaded', async () => { await t.button('BackButton'); const from = Date.now(); await t.button('OrderButton'); await t.sees('OrderText', 'Things to order: 3'); assert.ok(Date.now() - from < 5000, 'the second run took over 5 seconds'); });
  } },
  { id: 'P13', title: 'The phone’s own sensors', on: ['android'], hears: true, standsIn: 'The tilt, the turn and the shake are sent by the script, and the microphone hears a made-up tone.', left: 'A real phone’s sensors, and the iPhone’s question before it shares them.', does: async (t) => {
    await t.p.context().grantPermissions(['microphone', 'accelerometer', 'gyroscope', 'magnetometer']);
    await t.buttons(); await t.menu('Sensors');
    await t.step('Tap Start sensors, then tilt and turn the phone', 'Tilt and compass change', async () => {
      await t.p.evaluate(() => { setInterval(() => dispatchEvent(Object.assign(new Event('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation'), { alpha: 90, beta: 41.6, gamma: -12, absolute: true })), 50); });
      const start = t.w('PhoneMotion').getByRole('button', { name: 'Start sensors' }); await t.press(start); await t.p.waitForTimeout(2500); if (await start.isVisible()) await t.press(start); // a browser with no sensors says so the first time
      await t.sees('TiltText', '-12 left to right, 42 front to back'); await t.sees('CompassText', '270');
    });
    await t.step('Make a sound', 'Sound goes up', async () => { await t.sees('SoundText', /Sound: [1-9]/); });
    await t.step('Shake it', 'The time of the shake shows', async () => {
      await t.p.evaluate(async () => { for (let n = 0; n < 4; n++) { dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x: 40, y: 0, z: 0 } })); await new Promise((ok) => setTimeout(ok, 120)); } }); await t.sees('ShakeText', 'Shaken at');
    });
  } },
  { id: 'P14', title: 'Design, Objects and Text view', on: ['iphone', 'ipad', 'android'], left: KEYBOARD, does: async (t) => {
    await t.copy();
    await t.step('Switch to Objects and change the New hire label', 'The button on the screen changes', async () => { await t.press(t.ab('as:objects')); await t.press(t.ab('ol-open:NewButton')); await t.ab('ol:NewButton:words').fill('Add a hire'); await t.project((o) => o.text === 'Add a hire', 'NewButton'); });
    await t.step('Switch to Text view and change the same words', 'The screen takes that too', async () => {
      await t.press(t.ab('as:text')); await t.press(t.p.locator('.screen-text .cm-line', { hasText: 'NewButton' }).locator('.st-mine', { hasText: 'Add a hire' }).first());
      await t.p.keyboard.press('End'); await t.p.keyboard.press('ArrowLeft'); await t.p.keyboard.type('!'); await t.project((o) => /Add a hire.*!|!.*Add a hire/.test(JSON.stringify(o)) || /!/.test(o.text), 'NewButton');
    });
    await t.step('Go back to Design', 'The change shows there', async () => { await t.press(t.ab('as:design')); await t.p.locator('.stage.design [data-ab="widget:NewButton"]').getByText('!').waitFor(); });
  } },
  { id: 'P15', title: 'A form from a table', on: ['iphone', 'android'], does: async (t) => {
    await t.copy();
    await t.step('Find the people table and tap Make a form', 'A new screen has Name, Suburb and Save', async () => { await t.press(t.ab('make-form:people')); while (await t.ab('form-no').isVisible().catch(() => false)) await t.press(t.ab('form-no')); });
    await t.step('Press Run and save a person', 'App Builder says the person was added to the people table', async () => {
      await t.press(t.ab('tab:run')); const run = t.p.locator('.stage:not(.design)').last();
      if (!await run.getByLabel('Name', { exact: true }).isVisible().catch(() => false)) await t.press(run.locator('.mn-link', { hasText: /People/ }));
      const add = run.getByRole('button', { name: /New/ }); if (!await run.getByLabel('Name', { exact: true }).isVisible().catch(() => false) && await add.count()) await t.press(add.first());
      await run.getByLabel('Name', { exact: true }).fill('Ana Silva'); await run.getByLabel('Suburb').fill('Ryde'); await t.press(run.getByRole('button', { name: 'Save', exact: true }));
      await t.p.getByText(/Added to people: Ana Silva \(now 7 rows\)/).first().waitFor();
    });
  } },
  { id: 'P16', title: 'Update my site', on: ['iphone'], borrows: { at: '../site-builder', file: 'app-return', test: 'a changed app goes straight back' }, left: 'Two tabs on a real phone. This runs in Safari’s engine at laptop size, and has no video.' },
  { id: 'P18', title: 'Document Checklist', on: ['iphone', 'android'], borrows: { file: 'document-checklist', test: 'a usual list, a link, a check and a message' }, standsIn: 'The new tab and the email app: the script notes what would open.', left: 'The on-screen keyboard, and your own drive and email app opening.' },
  { id: 'P19', title: 'Rental Condition Record', on: ['iphone', 'android'], borrows: { file: 'rental-condition', test: 'a room, photos in and out' }, standsIn: 'Made-up photos in place of the camera’s.', left: 'The phone’s own camera and photo picker, the on-screen keyboard, and printing from a phone.' },
  { id: 'P20', title: 'Development Record', on: ['iphone', 'android'], borrows: { file: 'development-record', test: 'an activity, what was learned' }, left: 'The on-screen keyboard, and printing from a phone.' },
  { id: 'P17', title: 'Rules & How it works', on: ['iphone', 'android'], does: async (t) => {
    await t.copy();
    await t.step('Open Events and look at Rules', 'It can be read without scrolling sideways', async () => { await t.press(t.ab('tab:events')); await t.ab('rules-pane').waitFor(); await t.fits('[data-ab="rules-pane"]'); });
    await t.step('Open How it works', 'That can too', async () => { await t.press(t.ab('view:how')); await t.ab('how-pane').waitFor(); await t.fits('[data-ab="how-pane"]'); });
    await t.step('Go back to Rules, open a rule about HireTable and use Open HireTable', 'It goes to the table in Design', async () => {
      await t.press(t.ab('view:blocks')); const go = t.p.locator('[data-ab="rule-open:HireTable"]').first();
      for (const more of await t.ab('rules-pane').locator('.rule-more').all()) { if (await go.count()) break; await t.press(more); }
      await t.press(go); await t.p.locator('.stage.design [data-ab="widget:HireTable"]').waitFor(); });
  } },
  { id: 'P18', title: 'Change an answer, and keep the one before', on: PHONES, left: KEYBOARD, does: async (t) => {
    await t.template('request-and-decide'); await t.press(t.p.locator('[data-ab="side-organiser"]'));
    await t.step('As an organiser, open Paint for the open day and tap Change this answer', 'Both earlier answers are there, and it says to give a reason', async () => {
      await t.press(t.w('ProgressFilter').getByText('Waiting', { exact: true })); await t.press(t.w('RequestCards').getByText('Paint for the open day', { exact: true })); await t.sees('AnswerText', 'Sent back. Please add the receipt'); await t.button('ReopenButton'); await t.sees('AnswerHelp', 'Say why the answer is changing');
    });
    await t.step('Type a name and tap Accept with no reason', 'It isn’t saved', async () => { await t.w('DeciderInput').locator('input').fill('Lee'); await t.button('AcceptButton'); await t.p.getByText('Say why the answer is changing.', { exact: true }).waitFor(); });
    await t.step('Type a reason, tap Don’t accept and open it again', 'The new answer is at the top, and both earlier ones are under it', async () => {
      await t.w('ReasonInput').locator('textarea').first().fill('The budget was cut.'); await t.button('NoButton'); await t.press(t.w('ProgressFilter').getByText('Waiting', { exact: true })); await t.press(t.w('RequestCards').getByText('Paint for the open day', { exact: true }));
      await t.w('AnswerText').getByText(/Lee: Not accepted\. The budget was cut\.\s+21 February 2027, Lee \(example\): Accepted\.\s+20 February/).waitFor();
    });
  } },

  ...[['G1', 'Form answers: signing in, picking the sheet, each answer once', 'form-answers', 'in App Builder: signing in', 'Google'], ['G3', 'Form answers: the sheet picked on one device is known on the next', 'form-answers', 'in My apps: the sheet picked', 'Google'],
    ['G4', 'Your own Google Sheet in an app', 'online-data', 'Band Song List: example songs', 'The sheet'], ['G5', 'A sheet that is no longer shared', 'online-data', 'each problem says what to do', 'The sheet'],
    ['D1', 'The same thing changed on both', 'my-apps', 'the same thing changed on two devices', 'Google Drive'], ['D2', 'Save on one device, use on the other', 'my-apps', 'records go with the owner', 'Google Drive'],
    ['D3', 'A sign-in that runs out', 'my-apps', 'no internet, then a sign-in', 'Google Drive'], ['D4', 'A new version keeps the records', 'my-apps', 'a new version of the app keeps', 'Google Drive'],
  ].map(([id, title, file, test, who]) => ({ id, title, on: ['laptop'], borrows: { file, test }, standsIn: `${who} is a stand-in that answers the way the real one does.`, left: 'A real account. Nothing here would notice a change Google makes.' })),

  // the pictures first: their tests start from an empty database, and the others leave locked rows behind
  ...[['S7', 'Pictures in a private table', 'pictures in a private table', 'supabase-photos'], ['S7', 'Pictures with an organiser and a lock, on three devices', 'pictures go by an organiser', 'supabase-photos'],
    ['S1', 'Private rows: set up, try to break the rules, two people', 'set up, sign in as two people'], ['S2', 'A shared table, two people', 'a shared table'], ['S2', 'A shared table, two devices at once', 'two devices at once'],
    ['S4', 'An organiser sees everyone’s rows, and nobody else does', 'an organiser sees everyone'], ['S5', 'Rows lock once they’re sent', 'rows lock once'], ['S5', 'An organiser can’t see a row until it’s sent', 'an organiser can’t see'], ['S6', 'Rows that go with another table', 'rows that go with another'],
  ].map(([id, title, test, file = 'supabase']) => ({ id, title, on: ['laptop'], needs: 'supabase',
     borrows: { file, test }, standsIn: 'Supabase’s own database and sign-in programs, on GitHub’s computer, with made-up people.', left: 'The settings of your own hosted project. Check it, inside App Builder, looks at those.' })),

  { id: 'L1', title: 'The six data websites', on: ['laptop'], needs: 'internet', left: 'Whether a school network lets them through.', does: async (t) => {
    await t.buttons(); await t.menu('Data');
    for (const [name, want] of [['Weather', /5 rows, \d{4}-\d\d-\d\d -?\d/], ['Places', /\d+ rows, Ballarat/], ['Quakes', /\d+ rows, [\d.]+ \S/], ['Holidays', /\d+ rows, 2027-\d\d-\d\d \S/], ['Money', /\d+ rows, [A-Z]{3} [\d.]+/], ['Wildlife', /\d+ rows, \S/]]) {
      await t.step(`Press ${name}`, 'Rows come in, with a sensible first one', async () => { await t.button(name + 'Button');
        // GitHub's computers share their addresses, so a website may say they have asked too often: wait, then ask again
        const busy = t.p.getByText('too many questions for now'), rows = t.w(name + 'Text').getByText(want);
        for (let i = 0; i < 2; i++) { await rows.or(busy).first().waitFor({ timeout: 30000 }).catch(() => {}); if (await rows.count() || !await busy.count()) break; await t.p.waitForTimeout(65000); await t.button(name + 'Button'); await t.p.waitForTimeout(1000); }
        await t.w(name + 'Text').getByText(want).waitFor({ timeout: 30000 }).catch(async () => { throw new Error(`The app showed “${await t.w(name + 'Text').innerText()}”. ${(await t.p.locator('.ab-toast').allInnerTexts()).join(' ')}`); }); });
    }
  } },
  { id: 'L2', title: 'Real map pictures', on: ['laptop'], needs: 'internet', does: async (t) => {
    await t.template('fieldwork-log'); const map = t.w('FindsMap');
    const drawn = () => t.p.waitForFunction(() => { const pics = [...document.querySelectorAll('.stage:not(.design) [data-ab="widget:FindsMap"] img')]; return pics.length > 1 && pics.every((i) => i.complete && i.naturalWidth > 1); }, null, { timeout: 30000 });
    await t.step('Look at the map', 'Streets are drawn behind the pins, with the OpenStreetMap credit', async () => { await drawn(); await map.getByText('© OpenStreetMap contributors').waitFor(); });
    await t.step('Zoom in', 'The closer pictures arrive', async () => { await t.press(map.getByRole('button', { name: 'Zoom in' })); await t.p.waitForTimeout(500); await drawn(); });
  } },
  { id: 'L3', title: 'A micro:bit V2', on: ['laptop'], borrows: { file: 'sensors', test: 'a USB micro:bit' }, standsIn: 'The micro:bit: the script sends what one sends.', left: 'A real one, and putting the program on it.' },
  { id: 'L4', title: 'Record a how-to', on: ['laptop'], borrows: { file: 'howto', test: 'it records only the app and its caption' }, standsIn: 'What the tab looks like: a test browser can’t film its own tab, so a small grey picture stands in.', left: 'A real recording, with your own voice. Chrome asks a person what to share.' },
  { id: 'L5', title: 'The real AI voice', on: ['laptop'], needs: 'internet', standsIn: 'The picture in the recording is grey, as a test browser can’t film its own tab. The voice is the real one.', left: 'Whether the voice sounds right: listen to the recording here.', does: async (t) => {
    await t.p.addInitScript(() => {
      window.CropTarget = { fromElement: async () => ({}) };
      if (navigator.mediaDevices) navigator.mediaDevices.getDisplayMedia = async () => { const c = Object.assign(document.createElement('canvas'), { width: 320, height: 200 }), g = c.getContext('2d'); let n = 0; setInterval(() => { g.fillStyle = n++ % 2 ? '#ccc' : '#bbb'; g.fillRect(0, 0, 320, 200); }, 50); const s = c.captureStream(30); s.getVideoTracks()[0].cropTo = async () => {}; return s; };
    });
    await t.copy(); await t.howto('Video: Add a hire\n\nSay: Press New hire to start.\n- Click NewButton\nSay: Then type the name of the tool.\n- Type "Mixer" in ToolBox');
    await t.step('Choose an AI voice and press Make the voice', 'It downloads and says it’s ready', async () => {
      await t.ab('howto-voice').selectOption('bf_emma'); await t.press(t.ab('howto-voice-make')); await t.p.waitForFunction(() => /is ready|couldn’t|stopped/i.test(document.querySelector('[data-ab="howto-note"]').textContent), null, { timeout: 300000 });
      assert.match(await t.ab('howto-note').textContent(), /is ready/);
    });
    await t.step('Record it', 'The video has the voice in it', async () => { await t.press(t.ab('howto-record')); await t.film('howto-voice.mp4', { sound: true }); });
  } },
  { id: 'L6', title: 'Print an invoice', on: ['laptop'], left: 'Paper, and printing from an iPad.', does: async (t) => {
    await t.p.context().addInitScript(() => { window.print = () => { window.__printed = true; }; }); await t.buttons();
    await t.step('Press Print the invoice', 'One page: both addresses, $160.00, $35.00, GST $19.50, Total $214.50 and the note', async () => {
      const [paper] = await Promise.all([t.p.context().waitForEvent('page'), t.button('PrintButton')]); await paper.waitForFunction(() => window.__printed);
      assert.match((await paper.locator('body').innerText()).replace(/\s+/g, ' '), /Test Electrical ABN.*Tax invoice 7.*Sam Example 1 Example Street.*\$160\.00.*\$35\.00.*GST \$19\.50.*Total \$214\.50.*Please pay within 14 days/); assert.ok(await paper.locator('.logo').evaluate((i) => i.naturalWidth > 0), 'the logo is missing');
      const pdf = await paper.pdf({ format: 'A4' }), pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length; writeFileSync(join(t.files, 'invoice.pdf'), pdf); t.made('invoice.pdf'); assert.equal(pages, 1);
    });
  } },

  { id: 'L8', title: 'Print several things on one page', on: ['laptop'], borrows: { file: 'print-page', test: 'Print a Container' }, left: 'Paper, and printing from an iPad.' },

  { id: 'R1', title: 'The form and pop-up panel, by keyboard and by name', on: ['laptop'], left: 'How VoiceOver or NVDA reads it out.', does: async (t) => {
    await t.records();
    await t.step('Open New hire with Enter', 'The panel has a name, and the keyboard is inside it', async () => { await t.w('NewButton').locator('button').focus(); await t.p.keyboard.press('Enter'); await t.p.getByRole('dialog', { name: 'Hire' }).waitFor(); await t.p.waitForTimeout(300); assert.ok(await t.focusIn('HirePanel')); });
    await t.step('Look at each box', 'Every one has a name', async () => { for (const n of ['Tool', 'Person', 'Due back']) await t.p.getByRole('dialog').getByLabel(n, { exact: true }).waitFor(); });
    await t.step('Save while it’s empty', '“Fill this in.” is tied to its box', async () => { await t.w('SaveButton').locator('button').press('Enter'); await t.sees('ToolBox', 'Fill this in.'); const box = t.w('ToolBox').locator('input'); assert.equal(await box.getAttribute('aria-invalid'), 'true'); assert.match(await t.p.locator('#' + await box.getAttribute('aria-describedby')).innerText(), /Fill this in/); });
    await t.step('Press Tab twelve times', 'The keyboard never reaches what’s behind the panel', async () => {
      for (let i = 0; i < 12; i++) { await t.p.keyboard.press('Tab'); const on = await t.p.evaluate(() => { const e = document.activeElement; return e.closest('.stage [data-ab^="widget:"]') && !e.closest('[data-ab="widget:HirePanel"]') ? e.closest('[data-ab]').dataset.ab : ''; }); assert.equal(on, '', `Tab ${i + 1} went behind the panel`); }
      await t.w('ToolBox').locator('input').focus();
    });
    await t.step('Press Escape', 'It closes, and the keyboard is back on New hire', async () => { await t.p.keyboard.press('Escape'); await t.w('HirePanel').waitFor({ state: 'hidden' }); await t.p.waitForTimeout(200); assert.ok(await t.focusIn('NewButton')); });
  } },
  { id: 'R2', title: 'The list you type in, by keyboard and by name', on: ['laptop'], left: 'How VoiceOver or NVDA reads it out.', does: async (t) => {
    await t.records(); await t.button('NewButton'); const box = t.w('PersonPicker').getByRole('combobox', { name: 'Person' });
    await t.step('Type “gle”', 'The number of choices is announced', async () => { await box.pressSequentially('gle'); await t.w('PersonPicker').locator('[role="status"]').getByText(/2/).waitFor({ state: 'attached' }); assert.equal(await box.getAttribute('aria-expanded'), 'true'); });
    await t.step('Press the down arrow, then Enter', 'The list says which one it’s on, and Noor Aziz is chosen', async () => { await box.press('ArrowDown'); const on = await box.getAttribute('aria-activedescendant'); assert.match(await t.p.locator('#' + on).innerText(), /Noor Aziz/); await box.press('Enter'); assert.equal(await box.inputValue(), 'Noor Aziz'); });
  } },
  { id: 'R3', title: 'Table, filters, order and Undo, by keyboard and by name', on: ['laptop'], left: 'How VoiceOver or NVDA reads it out, and whether Undo can be reached in time.', does: async (t) => {
    await t.records(); const table = t.w('HireTable');
    await t.step('Sort with Enter', 'The heading says which way', async () => { await table.getByRole('button', { name: 'tool' }).press('Enter'); await table.locator('th[aria-sort="ascending"]').waitFor(); });
    await t.step('Search', 'The number of rows is announced', async () => { await table.getByRole('searchbox').fill('saw'); await table.locator('[role="status"]').getByText('Showing 1 of 4').waitFor(); });
    await table.getByRole('searchbox').fill('');
    await t.step('Use a filter button', 'It says it’s on', async () => { await t.menu('Filters'); const power = t.w('KindButtons').getByRole('button', { name: 'Power' }); await power.press('Enter'); await t.w('KindButtons').locator('[aria-pressed="true"]', { hasText: 'Power' }).waitFor(); });
    await t.step('Move a row with the arrow keys', 'It moves', async () => { await t.menu('Order'); await t.w('OrderCards').getByRole('button', { name: 'Move Saw' }).press('ArrowDown'); await t.sees('OrderText', 'First: Drill'); });
    await t.step('Remove a hire', 'That’s announced, with an Undo that Enter works', async () => { await t.menu('Table'); await t.press(t.row('Ladder').getByText('Ladder')); await t.button('RemoveButton'); await t.p.locator('[role="status"]', { hasText: 'Removed' }).waitFor(); await t.p.getByRole('button', { name: 'Undo' }).press('Enter'); await t.row('Ladder').waitFor(); });
  } },
  { id: 'R5', title: 'Every button and box has a name', on: ['laptop'], left: 'How VoiceOver or NVDA reads it out.', does: async (t) => {
    const nameless = () => t.p.evaluate(() => [...document.querySelectorAll('.stage:not(.design) button, .stage:not(.design) input, .stage:not(.design) select, .stage:not(.design) textarea, .stage:not(.design) a')].filter((e) => e.offsetWidth && !(e.getAttribute('aria-label') || e.labels?.length || e.textContent.trim() || e.title || e.getAttribute('aria-labelledby') || (e.type === 'submit' && e.value))).map((e) => e.outerHTML.slice(0, 120)));
    for (const [from, open] of [['Records test', () => t.records()], ['Hire Desk', () => t.template('hire-desk')]]) {
      await open(); const menu = t.p.locator('.stage:not(.design) .mn-link');
      for (const screen of await menu.allInnerTexts()) await t.step(`${from}: open ${screen}`, 'Nothing is without a name, and the menu says where you are', async () => { await t.menu(screen); await t.p.locator('.stage:not(.design) .mn-link[aria-current="page"]').getByText(screen, { exact: true }).waitFor(); assert.deepEqual(await nameless(), []); });
    }
  } },
];

// In README.md, and not done here at all
export const BY_HAND = [
  ['G2', 'Form answers again, another day', 'It needs a real Google account and a day’s wait.'],
  ['G6', 'The sheet at school', 'It needs a school’s network.'],
  ['S3', 'Undo after removing, in a shared table', 'No test does this yet.'],
  ['L7', 'The newest editing tools', 'Whether each is easy to find and its words make sense is your opinion.'],
  ['R4', 'Objects and Text view with a screen reader', 'It needs VoiceOver or NVDA.'],
  ['A1 to A5', 'Real AI chats', 'Each costs money and needs your yes.'],
];
