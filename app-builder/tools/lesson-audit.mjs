// Lesson audit: a student who does only what the guided tutorial's ring says, through every guided build step of every
// App Builder lesson, each from the lesson's own starter for that step. Reports, per step:
//   built      the ring led all the way
//   checklist  the lesson's clip showed part and the step's text asks for the rest: the ring hands over to the card's
//              "Your turn" (fine, unless the step says guide: locked, which promises the ring leads it all)
//   open       the step says guide: open (no ring unless the student asks): not followed
//   STUCK ...  the ring stopped, repeated itself or ran out of moves: worth a look (App Builder or the lesson's clip)
// plus any card flip-flopping and page errors. Exit code 1 if any step is STUCK, flips while idle or errors.
//
//   node tools/lesson-audit.mjs                       the published lessons (tutorials.learningwaypoints.com)
//   node tools/lesson-audit.mjs --content ../path/to/waypoints-tutorials/content   a local copy of the lessons
//   add a filter word to run only matching lessons, e.g. ... water
//   --video <folder>                                   also record each guided step as a video (one .webm per step,
//                                                      named <course>--<lesson>--<step>.webm), to watch what a student
//                                                      following the ring sees
//   --report <file.json>                               also write the results as JSON (tools/audit-page.mjs reads it)
//   --table <file.md>                                  also write a Markdown table of every build step: its guide: setting
//                                                      and what a student gets (locked all the way, locked then their
//                                                      turn, open, or no clip)
//   --slips                                            also run each step three more times, each with one typical
//                                                      slip halfway (a typo, a click on another tab, Undo), and report
//                                                      whether the guide gets the student back on track (recovered)
//                                                      or not (LOST). Lost steps are reported but don't fail the run.
import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, region, loadProject, watchFlips, followRing } from '../tests/browser/helpers.mjs';
import { parseLesson, solutionRef, tutorialSections, TUTORIAL_LIST, LESSON_BASE } from '../src/edu/tutorial.js';

const args = process.argv.slice(2);
const content = args.includes('--content') ? args[args.indexOf('--content') + 1] : null;
const videos = args.includes('--video') ? args[args.indexOf('--video') + 1] : null;
const reportFile = args.includes('--report') ? args[args.indexOf('--report') + 1] : null;
const slips = args.includes('--slips');
const tableFile = args.includes('--table') ? args[args.indexOf('--table') + 1] : null;
const table = []; // [lesson title, step title, setting, what the student gets, flag]
const SLIPS = ['typo', 'wander', 'undo'];
const filter = args.filter((a, i) => !a.startsWith('--') && !['--content', '--video', '--report', '--table'].includes(args[i - 1]))[0] || '';
if (videos) mkdirSync(videos, { recursive: true });
const tidy = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

async function lessons() {
  if (content) {
    const out = {};
    for (const course of ['code/apps', 'code/data-apps', 'code/apps-features']) {
      const dir = join(content, course);
      if (!existsSync(dir)) continue;
      // in course order (each lesson's order: line), as the published Tutorials list has them
      const orderOf = (l) => Number(readFileSync(join(dir, l, 'lesson.md'), 'utf8').match(/^order:\s*([\d.]+)/m)?.[1] ?? 999);
      for (const l of readdirSync(dir).filter((l) => existsSync(join(dir, l, 'lesson.md'))).sort((a, b) => orderOf(a) - orderOf(b))) {
        const d = join(dir, l);
        if (!existsSync(join(d, 'lesson.md'))) continue;
        const files = {};
        for (const n of readdirSync(d)) if (statSync(join(d, n)).isFile() && /\.(md|json|txt|csv|yml)$/.test(n)) files[n] = readFileSync(join(d, n), 'utf8').replace(/\r\n/g, '\n');
        // as the published source.json has it: teacher notes folded into the lesson (their solutions: name the apps
        // Guide me works out an open step's clicks from)
        if (files['teacher.yml']) files['lesson.md'] += '\n```teacher\n' + files['teacher.yml'] + '\n```\n';
        out[`${course}/${l}`] = files;
      }
    }
    return out;
  }
  const list = tutorialSections(await (await fetch(TUTORIAL_LIST)).json());
  const out = {};
  for (const sec of list) for (const g of sec.groups) for (const l of g.lessons) {
    const r = await fetch(LESSON_BASE + l.slug + '/source.json');
    if (r.ok) out[l.slug] = (await r.json()).files;
  }
  return out;
}

// Did following Guide me spoil the student's app? Every object they had must still be there under its name (unless the
// solution app drops it too), and no event may hold the same action twice when it didn't before (2.8.6: a spare name was
// found by renaming an object in use, then renamed back, adding the same action each time).
const solutionApp = (files, tut, s) => {
  const [file, name] = solutionRef(tut, s).split('#');
  try { return JSON.parse(files[file].split('// region: ' + name + '\n')[1].split('\n// endregion')[0]); } catch { return null; }
};
const objNames = (pr) => new Set((pr?.screens || []).flatMap((sc) => (sc.objects || []).map((o) => o.name)));
function harmed(before, after, solution) {
  const now = objNames(after), sol = solution ? objNames(solution) : null;
  const gone = [...objNames(before)].filter((n) => !now.has(n) && (!sol || sol.has(n)));
  const twice = (pr) => {
    const out = new Set();
    const walk = (evs) => { for (const e of evs || []) {
      const said = (e.actions || []).map((a) => JSON.stringify({ ...a, id: undefined }));
      said.forEach((a, k) => { if (said.indexOf(a) !== k) out.add(a); });
      walk(e.children);
    } };
    for (const sc of pr?.screens || []) walk(sc.events);
    walk(pr?.allScreens?.events);
    return out;
  };
  const was = twice(before), again = [...twice(after)].filter((a) => !was.has(a));
  return [gone.length ? 'lost ' + gone.join(', ') : '', again.length ? 'the same action twice' : ''].filter(Boolean).join('; ');
}

const all = await lessons();
let bad = 0, total = 0, built = 0, handed = 0, slipRuns = 0, lost = 0;
let gmTotal = 0, gmBuilt = 0, gmNone = 0, gmBad = 0, gmBack = 0; // Guide me through this step, on open steps (issue log 18)
const report = []; // { slug, title, steps: [{ title, outcome, moves, problem, video }] }
for (const [slug, files] of Object.entries(all)) {
  if (filter && !slug.includes(filter)) continue;
  let steps, tut;
  try { tut = parseLesson(files['lesson.md']); steps = tut.steps; } catch { continue; } // no guided steps (e.g. Your own app)
  const lines = [], rsteps = [];
  const ltitle = files['lesson.md'].match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, '') || slug;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.check && !s.targets.length) table.push([ltitle, s.title, s.guide || '(not set)', s.guide === 'locked' ? 'no clip to lead it: your turn' : 'your turn (no clip)', s.guide === 'locked' ? 'locked without a clip' : '']);
    // an open step (or one with no clip): a student who presses Guide me through this step and follows the ring
    if (s.check && (s.guide === 'open' || !s.targets.length)) {
      gmTotal++;
      const p = await page({ lessons: { [slug]: files }, view: [1366, 768] });
      let line;
      try {
        await openApp(p, '?lesson=' + slug);
        const [file, name] = s.start.split('#');
        await loadProject(p, JSON.parse(files[file].split('// region: ' + name + '\n')[1].split('\n// endregion')[0]));
        await p.click(`[data-ab='tutorial-step:${i + 1}']`);
        await p.waitForTimeout(600);
        if (!(await p.locator("[data-ab='tutorial-guide-me']").count())) { gmNone++; line = `  · ${s.title}: Guide me: no button (no solution app, or nothing it can add)`; }
        else {
          const starter = await p.evaluate(() => JSON.parse(JSON.stringify(window.__app.S.project)));
          await p.click("[data-ab='tutorial-guide-me']");
          const r = await followRing(p, { maxMoves: 200, pause: 250 });
          // built: led all the way. Handed back: the ring stopped and the card gives the student's turn (Guide me only
          // adds events, conditions and actions; anything else is theirs). A loop or an error is a problem.
          // So is letting go with a box open that's ready to press Add (2.8.5: it did, on the last letter typed).
          const early = !r.built && await p.evaluate(() => [...document.querySelectorAll("dialog[open] [data-ab='done']")].some((b) => !b.disabled));
          const harm = harmed(starter, await p.evaluate(() => JSON.parse(JSON.stringify(window.__app.S.project))), solutionApp(files, tut, s));
          const loop = /^repeats|^too many/.test(r.stop), problem = loop || early || harm || p.errors.length;
          if (r.built && !problem) gmBuilt++; else if (problem) gmBad++; else gmBack++;
          line = `  ${problem ? '✗' : r.built ? '✓' : '·'} ${s.title}: Guide me ${r.built && !harm ? 'built it' : loop ? 'LOOPS ' + r.stop : early ? 'LET GO with Add ready (' + r.stop + ')' : harm ? 'HARMED THE APP: ' + harm : 'handed back (' + r.stop + ')'} (${r.moves} moves)${p.errors.length ? ' errors: ' + p.errors.slice(0, 2).join(' | ') : ''}`;
        }
      } catch (e) { gmBad++; line = `  ✗ ${s.title}: Guide me: the audit couldn't run it (${String(e.message).split('\n')[0]})`; }
      finally { await p.context().close(); }
      lines.push(line);
    }
    if (!s.check || !s.targets.length) continue; // build steps with a clip and a code check
    total++;
    if (s.guide === 'open') { // no ring unless asked: nothing to follow
      rsteps.push({ title: s.title, outcome: 'open', moves: 0, problem: false, video: null });
      lines.push(`  · ${s.title}: open`);
      table.push([ltitle, s.title, 'open', 'open: one instruction at a time, Show me on request', '']);
      continue;
    }
    let clean = null;
    const p = await page({ lessons: { [slug]: files }, view: [1366, 768], video: videos ? join(videos, '.raw') : null });
    try {
      await openApp(p, '?lesson=' + slug);
      const [file, name] = s.start.split('#');
      await loadProject(p, JSON.parse(files[file].split('// region: ' + name + '\n')[1].split('\n// endregion')[0]));
      await p.click(`[data-ab='tutorial-step:${i + 1}']`);
      await p.waitForTimeout(300);
      const flips = await watchFlips(p);
      const r = await followRing(p, videos ? { pause: 900 } : {}); // slower on video, so it can be watched
      const during = await flips.count();
      await p.waitForTimeout(2000);
      const idle = (await flips.count()) - during;
      const outcome = r.built ? 'built' : r.stop === 'checklist' ? 'checklist' : 'STUCK ' + r.stop;
      clean = { outcome, moves: r.moves };
      const unkept = s.guide === 'locked' && outcome === 'checklist'; // locked, but the clip doesn't finish the step
      const couldLock = s.guide === 'guided' && outcome === 'built'; // guided, but the clip does it all: could be locked
      const problem = outcome.startsWith('STUCK') || idle > 0 || p.errors.length || unkept;
      table.push([ltitle, s.title, s.guide || '(not set)', outcome === 'built' ? 'locked all the way' : outcome === 'checklist' ? 'locked, then your turn' : outcome,
        unkept ? 'says locked, but the clip stops early' : couldLock ? 'the clip does it all: could be locked' : outcome.startsWith('STUCK') ? 'stuck' : '']);
      if (outcome === 'built') built++; else if (outcome === 'checklist') handed++;
      if (problem) bad++;
      rsteps.push({ title: s.title, outcome, moves: r.moves, problem: !!problem, video: videos ? `${tidy(slug.replace(/^code\//, ''))}--${tidy(s.title)}.webm` : null });
      lines.push(`  ${problem ? '✗' : '✓'} ${s.title}: ${outcome}${unkept ? ' (BUT guide: locked)' : couldLock ? ' (note: guided, could be locked)' : ''} (${r.moves} moves${during ? `, card moved ${during}×` : ''}${idle ? `, FLIPS WHILE IDLE ${idle}×` : ''})${p.errors.length ? ' errors: ' + p.errors.join(' / ') : ''}`);
    } catch (e) {
      rsteps.push({ title: s.title, outcome: 'error: ' + String(e.message).split('\n')[0], moves: 0, problem: true, video: null });
      bad++; lines.push(`  ✗ ${s.title}: the audit couldn't run it (${String(e.message).split('\n')[0]})`);
      table.push([ltitle, s.title, s.guide || '(not set)', 'audit error', 'error']);
    } finally {
      await p.context().close();
      if (videos) { try { await p.video().saveAs(join(videos, `${tidy(slug.replace(/^code\//, ''))}--${tidy(s.title)}.webm`)); await p.video().delete(); } catch { /* no video */ } }
    }
  }
  // the same steps again, each with one slip (only steps that ran cleanly: built or handed over)
  if (slips) for (let i = 0, k = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!s.check || !s.targets.length) continue;
    const rs = rsteps[k++];
    if (!rs || !/^(built|checklist)$/.test(rs.outcome)) continue;
    rs.slips = [];
    for (const kind of SLIPS) {
      const p = await page({ lessons: { [slug]: files }, view: [1366, 768] });
      let out;
      try {
        await openApp(p, '?lesson=' + slug);
        const [file, name] = s.start.split('#');
        await loadProject(p, JSON.parse(files[file].split('// region: ' + name + '\n')[1].split('\n// endregion')[0]));
        await p.click(`[data-ab='tutorial-step:${i + 1}']`);
        await p.waitForTimeout(300);
        const r = await followRing(p, { slip: { kind, at: Math.floor(rs.moves / 2) }, maxMoves: rs.moves + 25 });
        const outcome = r.built ? 'built' : r.stop === 'checklist' ? 'checklist' : r.stop;
        if (!r.slipped) out = { kind, slipped: null, outcome: 'n/a', recovered: null, moves: r.moves };
        else out = { kind, slipped: r.slipped, outcome, recovered: outcome === rs.outcome && !p.errors.length, moves: r.moves, errors: p.errors.slice(0, 2) };
      } catch (e) { out = { kind, slipped: '?', outcome: 'error: ' + String(e.message).split('\n')[0], recovered: false, moves: 0 }; }
      finally { await p.context().close(); }
      rs.slips.push(out);
      if (out.recovered !== null) { slipRuns++; if (!out.recovered) lost++; }
      if (kind === SLIPS[0]) lines.push(`    slips in ${s.title}:`);
      lines.push(`      ${out.recovered === null ? '·' : out.recovered ? '✓' : '✗ LOST'} ${kind}: ${out.slipped || 'no suitable move'}${out.recovered === false ? ` → ${out.outcome} after ${out.moves} moves` : ''}${out.errors?.length ? ' errors: ' + out.errors.join(' / ') : ''}`);
    }
  }
  if (lines.length) console.log(slug + '\n' + lines.join('\n'));
  if (rsteps.length) report.push({ slug, title: files['lesson.md'].match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, '') || slug, steps: rsteps });
}
await close();
if (videos) { rmSync(join(videos, '.raw'), { recursive: true, force: true }); console.log(`\nVideos: ${videos}/ (one per guided build step)`); }
if (tableFile) {
  const esc = (x) => String(x).replace(/\|/g, '\\|');
  writeFileSync(tableFile, ['| Lesson | Step | guide: | What the student gets | Flag |', '|---|---|---|---|---|', ...table.map((r) => '| ' + r.map(esc).join(' | ') + ' |')].join('\n') + '\n');
}
if (reportFile) writeFileSync(reportFile, JSON.stringify({ when: new Date().toISOString(), version: readFileSync(new URL('../src/version.js', import.meta.url), 'utf8').match(/'([\d.]+)'/)?.[1] || '', total, built, handed, problems: bad, ...(slips ? { slipRuns, lost } : {}), lessons: report }, null, 1));
console.log(`\n${total} guided build steps: ${built} built by the ring, ${handed} handed to the checklist, ${bad} with problems.`);
if (gmTotal) console.log(`Guide me on ${gmTotal} open or clipless steps: ${gmBuilt} built by following the ring, ${gmBack} handed back part-way, ${gmNone} with no button, ${gmBad} with problems.`);
if (slips) console.log(`Slips: ${slipRuns} tried, ${slipRuns - lost} recovered, ${lost} lost.`);
process.exit(bad || gmBad ? 1 : 0);
