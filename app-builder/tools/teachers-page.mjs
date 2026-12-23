// The For teachers page (teachers.html, beside App Builder; 21 Dec 2026): for teachers new to App Builder, at any school.
// Written by tools/build.mjs from tools/showcase.mjs (the eight cards) and src/templates.js (the full template list),
// so titles and the list never drift. Pictures: tools/teacher-pictures.mjs. Plain, warm voice; claims true to the tool.
import { SHOWCASE } from './showcase.mjs';
import { TEMPLATES, TEMPLATE_TIERS, templateById } from '../src/templates.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TUTORIALS = 'https://tutorials.learningwaypoints.com/code/';

export function teachersPage() {
  for (const s of SHOWCASE) if (!templateById(s.id)) throw new Error(`showcase: no template called ${s.id}`);
  const cards = SHOWCASE.map((s) => {
    const t = templateById(s.id);
    return `<li class="card">
  <img src="teachers/${s.id}.png" alt="${esc(t.title)}, running" loading="lazy">
  <div class="body">
    <h3>${esc(t.title)}</h3>
    <p class="subj">${esc(s.subjects)}</p>
    <p>${esc(s.line)}</p>
    <a class="open" href="./#template=${encodeURIComponent(s.id)}" target="_blank" rel="noopener">Open it</a>
  </div>
</li>`;
  }).join('\n');
  const list = TEMPLATE_TIERS.filter((tier) => tier.id !== 'lessons').map((tier) => {
    const items = TEMPLATES.filter((t) => t.tier === tier.id);
    return `<h3>${esc(tier.label)}</h3>
<ul class="list">
${items.map((t) => `  <li><a href="./#template=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">${esc(t.title)}</a>${t.blurb ? ` <span class="muted">${esc(t.blurb)}</span>` : ''}</li>`).join('\n')}
</ul>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>For teachers · App Builder</title>
<style>
  :root { --ink: #1c2333; --muted: #5b6478; --line: #dfe4ee; --accent: #2563eb; --soft: #eef3fe; }
  body { font: 16px/1.55 system-ui, sans-serif; color: var(--ink); margin: 0; }
  main { max-width: 64rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
  h1 { font-size: 1.7rem; margin: .5rem 0 .4rem; }
  h2 { font-size: 1.25rem; margin-top: 2.2rem; }
  h3 { font-size: 1.05rem; margin: .2rem 0; }
  a { color: var(--accent); }
  .lede { font-size: 1.08rem; max-width: 46rem; }
  .muted { color: var(--muted); }
  .cards { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(14.5rem, 1fr)); gap: 1rem; }
  .card { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; background: #fff; }
  .card img { width: 100%; height: 10.5rem; object-fit: cover; object-position: top; border-bottom: 1px solid var(--line); background: #f6f7fb; }
  .card .body { padding: .7rem .85rem .9rem; display: flex; flex-direction: column; gap: .3rem; flex: 1; }
  .card p { margin: 0; font-size: .95rem; }
  .card .subj { color: var(--muted); font-size: .85rem; font-weight: 600; }
  .card .open { margin-top: auto; align-self: flex-start; background: var(--accent); color: #fff; text-decoration: none; padding: .35rem .9rem; border-radius: 8px; font-weight: 600; font-size: .92rem; }
  .card .open:hover { background: #1d4fd0; }
  .levels { padding-left: 1.2rem; } .levels li { margin: .3rem 0; }
  .list { padding-left: 1.2rem; font-size: .95rem; } .list li { margin: .25rem 0; }
  details { margin-top: .6rem; } summary { cursor: pointer; font-weight: 600; }
  .note { background: var(--soft); border-radius: 10px; padding: .7rem 1rem; }
</style>
</head>
<body>
<main>
<p class="muted"><a href="./">App Builder</a> › For teachers</p>
<h1>App Builder for teachers</h1>
<p class="lede">App Builder is a free tool for making small working apps in the browser. Students lay out a screen, then make it work with an event sheet: <em>when this happens, do that</em>. It is built for Years 7 and 8, with room to grow. There is nothing to install and no account to make.</p>

<h2>Eight apps to start with</h2>
<p>Each one is a working app. <strong>Open it</strong> gives you your own copy to try and change; anything you had open stays in File › Recent.</p>
<ul class="cards">
${cards}
</ul>

<h2>How students learn it</h2>
<p>App Builder has four levels. Each one adds blocks to the menus, so students only see what they are ready for, and nothing they made is lost when the level changes.</p>
<ol class="levels">
  <li><strong>Starter:</strong> buttons and text. When something is clicked, change the text, add to a number, or go to another screen.</li>
  <li><strong>Conditions:</strong> more kinds of objects (inputs, pictures, sounds, sliders), checks with Else, timers and keys.</li>
  <li><strong>Copies &amp; lists:</strong> lists, copies of one object, drawing, photos and recordings, tabs.</li>
  <li><strong>Everything:</strong> tables, functions, extensions such as charts and MIDI, and the events as text.</li>
</ol>
<p>Students can learn it step by step in the free lessons on Learning Waypoints, <a href="${TUTORIALS}apps/">App Builder apps</a> and then <a href="${TUTORIALS}data-apps/">Data apps</a>, or in the guided tutorials inside App Builder (Create › Tutorials in the top bar), which point to what to click. The <a href="guide/">Blocks guide</a> shows every block, with a small app to try for each.</p>

<h2>Privacy</h2>
<p class="note">Apps and what they keep stay in the student's own browser unless they save a file or choose to save to their own OneDrive or Google Drive. The <a href="privacy.html">privacy page</a> has the details.</p>

<h2>All the templates</h2>
<p>There are ${TEMPLATES.filter((t) => t.tier !== 'lessons').length} templates, and each link opens a copy. In App Builder they are under <strong>Create › Templates</strong> in the top bar, with the lessons' starting apps too.</p>
<details>
<summary>Show the full list</summary>
${list}
</details>
</main>
</body>
</html>
`;
}
