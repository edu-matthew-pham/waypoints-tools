import { readFileSync, readdirSync, existsSync } from 'fs';
import { parseLesson, hintsOf } from './src/edu/tutorial.js';
const which = process.argv[2];
for (const c of ['apps', 'data-apps']) {
  const base = `/home/claude/waypoints-tutorials/content/code/${c}`;
  for (const d of readdirSync(base)) {
    if (!existsSync(`${base}/${d}/lesson.md`) || (which && !d.startsWith(which))) continue;
    let st = []; try { st = parseLesson(readFileSync(`${base}/${d}/lesson.md`, 'utf8')).steps; } catch { continue; }
    for (const s of st.filter((s) => s.guide !== 'open' && s.targets.length)) {
      console.log(`\n### ${c}/${d} › ${s.title} [${s.guide}]`);
      console.log('TEXT: ' + s.body.replace(/\n+/g, ' ¶ ').slice(0, 700));
      console.log('CAPS: ' + hintsOf(s).join(' | '));
    }
  }
}
