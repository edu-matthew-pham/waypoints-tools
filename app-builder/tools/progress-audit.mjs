#!/usr/bin/env node
// Progress audit (21 Dec 2026, Matthew: "not always clear how you go next"): for every step of every guided App
// Builder lesson, put the app where a student would be once the step is done (its solution app, or its starter for a
// step with nothing to build), do what the step asks to try (click the buttons it names, then every button once), and
// see what the student is shown. A step is fine when something says "move on": Next turned blue, the "Step done!"
// banner, or a Next in the ring's bubble. It's flagged when the ring or bubble still points somewhere else (a Watch
// that never offers Next, a Try it that stays) or nothing at all points the way on.
//
//   node tools/progress-audit.mjs --content <waypoints-tutorials>/content [filter] [--report out.json]
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { page, openApp, close, loadProject } from '../tests/browser/helpers.mjs';
import { parseLesson } from '../src/edu/tutorial.js';

const args = process.argv.slice(2);
const content = args.includes('--content') ? args[args.indexOf('--content') + 1] : null;
const reportFile = args.includes('--report') ? args[args.indexOf('--report') + 1] : null;
const filter = args.filter((a, i) => !a.startsWith('--') && !['--content', '--report'].includes(args[i - 1]))[0] || '';
if (!content) { console.log('Usage: node tools/progress-audit.mjs --content <tutorials>/content [filter] [--report out.json]'); process.exit(2); }

const regionOf = (text, name) => { const m = text.split('// region: ' + name + '\n')[1]; return m ? JSON.parse(m.split('\n// endregion')[0]) : null; };
const report = [];
const counts = { fine: 0, plain: 0, flagged: 0, failed: 0 };
for (const course of ['code/apps', 'code/data-apps', 'code/apps-features']) {
  const dir = join(content, course);
  if (!existsSync(dir)) continue;
  const orderOf = (l) => Number(readFileSync(join(dir, l, 'lesson.md'), 'utf8').match(/^order:\s*([\d.]+)/m)?.[1] ?? 999);
  for (const l of readdirSync(dir).filter((x) => existsSync(join(dir, x, 'lesson.md'))).sort((a, b) => orderOf(a) - orderOf(b))) {
    const slug = `${course}/${l}`;
    if (filter && !slug.includes(filter)) continue;
    const d = join(dir, l);
    const files = {};
    for (const n of readdirSync(d)) if (statSync(join(d, n)).isFile() && /\.(md|json|txt|csv|yml)$/.test(n)) files[n] = readFileSync(join(d, n), 'utf8').replace(/\r\n/g, '\n');
    let solutions = {};
    if (files['teacher.yml']) { try { solutions = yaml.load(files['teacher.yml'])?.solutions || {}; } catch { /* none */ } files['lesson.md'] += '\n```teacher\n' + files['teacher.yml'] + '\n```\n'; }
    let steps;
    try { steps = parseLesson(files['lesson.md']).steps; } catch { continue; }
    console.log(slug);
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      if (s.guide === 'open') continue; // no ring unless asked: the card's own Next
      const ref = s.check ? (solutions[s.key] || 'app.json#sol-' + s.key.replace('#', '-')) : (steps[i + 1]?.start || s.start);
      const [f, name] = String(ref || '').split('#');
      const app = f && files[f] ? regionOf(files[f], name) : null;
      const p = await page({ lessons: { [slug]: files }, view: [1366, 768] });
      let row;
      try {
        await openApp(p, '?lesson=' + slug);
        await p.click(`[data-ab='tutorial-step:${i + 1}']`);
        if (app) await loadProject(p, app);
        await p.waitForTimeout(700);
        // a step that opens the finished app: open it, play, and close it the way a student might (Esc)
        if (await p.locator("[data-ab='tutorial-play']").count()) {
          await p.click("[data-ab='tutorial-play']"); await p.waitForTimeout(600);
          for (const b of (await p.locator('dialog[open] button[data-ab^=\'widget:\'], dialog[open] [data-ab^=\'widget:\'] button').all()).slice(0, 3)) await b.click({ timeout: 500 }).catch(() => {});
          await p.keyboard.press('Escape'); await p.waitForTimeout(400);
        }
        // do what it asks to try, then every button once (what a student poking around would do)
        const prev = '.view-events .preview-col, .view-run';
        if (!(await p.locator(`:is(${prev}) [data-ab^='widget:']`).count())) { await p.click("[data-ab='tab:events']").catch(() => {}); await p.waitForTimeout(400); }
        for (const t of s.tries) if (t.after) await p.click(`:is(${prev}) [data-ab='widget:${t.after}']`, { timeout: 800 }).catch(() => {});
        for (const inp of await p.locator(`:is(${prev}) [data-ab^='widget:'] input[type=text], :is(${prev}) [data-ab^='widget:'] input:not([type])`).all()) await inp.fill('5').catch(() => {});
        // buttons are widgets themselves (a button element with data-ab='widget:Name'), or hold one
        for (const b of (await p.locator(`:is(${prev}) button[data-ab^='widget:'], :is(${prev}) [data-ab^='widget:'] button`).all()).slice(0, 8)) await b.click({ timeout: 500 }).catch(() => {});
        await p.waitForTimeout(s.tries.some((t) => !t.after) ? 6500 : 800); // a try that waits (After 2 + random(4) seconds)
        const sample = () => p.evaluate(() => {
          const vis = (e) => e && !e.hidden && e.getClientRects().length > 0; // (the bubble is position: fixed, so no offsetParent)
          const bubble = document.querySelector('.tut-bubble');
          const next = document.querySelector("[data-ab='tutorial-next'], [data-ab='tutorial-finish']");
          return {
            bubble: vis(bubble) ? bubble.textContent.trim() : '',
            bubbleNext: !!document.querySelector("[data-ab='tutorial-bubble-next']"),
            nextBlue: !!next && next.classList.contains('primary'),
            cheer: !!document.querySelector('.tut-cheer'),
            ring: !!document.querySelector('.tut-ring:not([hidden])'),
            plain: /choose Next/.test(document.querySelector('.tut-main')?.textContent || ''),
          };
        });
        let st = await sample();
        if (/^Watch /.test(st.bubble) && !st.bubbleNext) { await p.waitForTimeout(4500); st = await sample(); } // Next comes after a few seconds of watching
        // the ring's bubble is where the student is looking: one still pointing somewhere with no Next in it is a
        // non-progression moment even when the card's Next is blue (Matthew's Watch Minutes case)
        const onward = st.nextBlue || st.cheer || st.bubbleNext;
        const kind = st.bubble && !st.bubbleNext && !st.cheer ? 'flagged' : onward ? 'fine' : st.plain ? 'plain' : 'flagged'; // the green "Step done! Next" banner is clear enough
        counts[kind]++;
        const why = kind === 'flagged' ? (st.bubble ? `the bubble still says "${st.bubble.slice(0, 70)}"${st.nextBlue ? ' (the card\'s Next is blue, out of the way)' : ''}` : 'nothing points the way on (Next not blue, no banner, no bubble)') : kind === 'plain' ? 'nothing to check: the card says "choose Next" (Next not blue)' : '';
        row = { slug, step: i + 1, title: s.title, kind, why, ...st };
        console.log(`  ${kind === 'fine' ? '✓' : kind === 'plain' ? '·' : '✗'} ${i + 1}. ${s.title}${why ? ': ' + why : ''}`);
      } catch (e) {
        counts.failed++;
        row = { slug, step: i + 1, title: s.title, kind: 'failed', why: String(e.message).split('\n')[0] };
        console.log(`  ? ${i + 1}. ${s.title}: the audit couldn't run it (${row.why})`);
      } finally { await p.context().close(); }
      report.push(row);
    }
  }
}
await close();
console.log(`\n${counts.fine} fine, ${counts.plain} plain Next, ${counts.flagged} flagged, ${counts.failed} not run`);
if (reportFile) writeFileSync(reportFile, JSON.stringify(report, null, 2));
