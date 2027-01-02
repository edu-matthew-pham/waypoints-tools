// Unit tests for standalone .html export, re-open safety net, and player-shell.html (ROADMAP §17)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildStandaloneHtml, extractProjectFromHtml, inlineProjectMedia, resolveEmbedHtmlMap } from '../src/standalone-export.js';
import { readEventText } from '../src/core/event-text-read.js';

const shellHtml = readFileSync(new URL('../player-shell.html', import.meta.url), 'utf8');

test('player-shell.html is built cleanly with exactly one <script> tag and no editor bundle bloat', () => {
  assert.equal((shellHtml.match(/<script/gi) || []).length, 1);
  assert.equal((shellHtml.match(/<\/script/gi) || []).length, 1);
  assert.ok(shellHtml.includes('/*__AB_PROJECT__*/null'));
  // 440 KB since 2.39.0, as signing in to a Supabase project (about 25 KB) has to be in an exported app.
  // 465 KB since 2.46.0: about 20 KB for copying a prompt, checking an answer, and many pictures at once
  // 495 KB since 2.48.0: about 30 KB for the map, speech, opening files and data from websites
  // 510 KB since 2.50.0: about 12 KB for code parts and the sealed place they run in. Python itself (10 MB) isn't in the file
  // 550 KB since 2.53.0: about 28 KB for the Code box and its web pages, 12 of them for saying Python's slips in plain words
  // 560 KB since 2.57.0: about 6 KB for printing an invoice or a report
  // 620 KB since 2.58.0: about 45 KB for the calendar, formatted text, QR codes and the Scanner. What reads a code (135 KB) goes in only with a Scanner
  // 635 KB since 2.59.0: about 13 KB for the micro:bit and Phone sensors. The micro:bit's own program (1.2 MB) isn't in it
  // 650 KB since 2.63.0: about 8 KB for Rearrange on phones, which has to be in an exported app to work there
  // 660 KB since 2.70.0: about 3 KB for sums with dates and removing every row that matches, which exported apps work out themselves
  // 680 KB since 2.75.0: about 15 KB for computed values, which every app works out as it runs
  // 690 KB since 2.78.0: about 11 KB for one row on a form (OpensForm, SavesForm, RemovesRow)
  // 700 KB since 2.79.0: about 8 KB for a Table people can sort, search and change
  // 715 KB since 2.81.0: about 14 KB for typing in a Dropdown to find one, and pop-up panels
  // 725 KB since 2.85.0: about 9 KB for a Text that keeps itself up to date, a Table's headings and its summary row
  // 735 KB since 2.89.0: about 6 KB for where filters, filter controls, Cards search and Tick list buttons
  // 770 KB for PDFs Step 1: pdf-view.js, core/pdf.js, and PDF toolbar/overlay CSS (PDF.js itself stays lazy-loaded in pdf/1/)
  // 775 KB since 2.93.0: about 4 KB for words that fit in a Container, and a Text's style
  // 800 KB since 2.97.0: about 6 KB for Has blanks, then 15 KB for tables with an organiser, rows that lock, rows that belong to a row, and their setup text
  // 810 KB since 2.98.0: about 9 KB for pictures in Supabase tables, to send, fetch and tidy the files, and their setup text
  // 830 KB since 2.105.0: about 13 KB for printing a Container and its Printed page behaviour, which exported apps lay out themselves
  assert.ok(shellHtml.length < 830_000, `player-shell.html should stay lightweight, got ${shellHtml.length} bytes`);
});

test('buildStandaloneHtml escapes </script> inside Embed HTML and round-trips through extractProjectFromHtml', () => {
  const { project, errors } = readEventText('# App Script <Test>\n\n# Screen Home\n\n- Btn: button "Go"\n');
  assert.equal(errors.length, 0);
  project.pages = [{
    name: 'Widget',
    data: 'data:text/html;charset=utf-8,' + encodeURIComponent('<script>alert("</script>")</script>'),
  }];

  const html = buildStandaloneHtml(project, shellHtml);
  assert.match(html, /<title>Script &lt;Test&gt;<\/title>/);
  assert.equal((html.match(/<script/gi) || []).length, 1);
  assert.equal((html.match(/<\/script/gi) || []).length, 1);

  const reopened = extractProjectFromHtml(html);
  assert.ok(reopened);
  assert.equal(reopened.name, 'Script <Test>');
  assert.equal(reopened.pages[0].name, 'Widget');
  assert.ok(reopened.appBuilder);
});

test('inlineProjectMedia and resolveEmbedHtmlMap resolve media: refs cleanly', async () => {
  const proj = {
    name: 'Media App',
    assets: [{ name: 'pic', data: 'media:1111aaaa' }],
    pages: [{ name: 'sim', data: 'media:2222bbbb' }],
    screens: [],
  };
  const fakeFiles = {
    'media:1111aaaa': { type: 'image/png', blob: new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }) },
    'media:2222bbbb': { type: 'text/html;charset=utf-8', blob: new Blob(['<h1>Sim</h1>'], { type: 'text/html' }) },
  };
  const getFile = async (ref) => fakeFiles[ref] || null;

  const { project: inlined, missing } = await inlineProjectMedia(proj, getFile);
  assert.equal(missing, 0);
  assert.ok(inlined.assets[0].data.startsWith('data:image/png;base64,'));
  assert.ok(inlined.pages[0].data.startsWith('data:text/html;base64,'));

  const embeds = await resolveEmbedHtmlMap(proj, getFile);
  assert.equal(embeds.sim, '<h1>Sim</h1>');
});

test('app-player.js can be written inside a page (Site Builder does), so it has no <script or </script', () => {
  const js = readFileSync(new URL('../app-player.js', import.meta.url), 'utf8');
  assert.equal(/<\/?script/i.test(js), false);
});
