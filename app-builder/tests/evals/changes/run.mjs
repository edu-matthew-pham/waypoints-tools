// Which is easier to keep changing: an app made in App Builder, or a plain web page? Five changes in a row (changes.mjs), each from what
// the last one left. Nothing here calls an AI, and it isn't part of `npm test`.
//
//   node tests/evals/changes/run.mjs ask <chain> <n> [go]     writes the request for change n (1 to 5), or for another go at it
//   node tests/evals/changes/run.mjs check <chain> <n> [go]   tries the reply in a real browser: what's new, what was there, what was typed in
//
// A chain is a folder: replies/<model>-<app|html>. 0.md is the app it starts from; the reply to change 2 is 2.md, then 2.go2.md, 2.go3.md.
// owner.<n>.json is what the owner's browser remembers after change n, so what they typed in goes from one version to the next.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { readEventText } from '../../../src/core/event-text-read.js';
import { buildCreatePrompt, extractEmbedBlocks, formatErrorsForAi } from '../../../src/core/ai-prompt.js';
import { buildStandaloneHtml } from '../../../src/standalone-export.js';
import { VERSION } from '../../../src/version.js';
import { helpers, follow } from '../plans/follow.mjs';
import { CHANGES, JOBS, OWNER, newJobs } from './changes.mjs';

const [cmd, dir, nText = '0', goText = '1'] = process.argv.slice(2), n = Number(nText), go = Number(goText);
if (!['ask', 'check'].includes(cmd) || !dir) { console.log('node tests/evals/changes/run.mjs ask|check <chain> <n> [go]'); process.exit(1); }
const [model, kind] = path.basename(path.resolve(dir)).split('-');
const file = (at, g = 1) => path.join(dir, g > 1 ? `${at}.go${g}.md` : `${at}.md`);
const last = (at) => { for (let g = 3; g > 1; g--) if (fs.existsSync(file(at, g))) return file(at, g); return file(at); };
const text = (f) => fs.readFileSync(f, 'utf8');
const pageIn = (reply) => /```html\s*\n([\s\S]*?)\n```/.exec(reply)?.[1] || '';
const readApp = (reply) => readEventText(extractEmbedBlocks(reply).text);

function request() {
  const want = `${CHANGES[n - 1].ask}\n\nKeep everything else working as it does now.`, was = text(last(n - 1));
  if (kind === 'app') return buildCreatePrompt({ goal: want, currentProject: readApp(was).project, version: VERSION });
  return `Here is my web page. Please change it.\n\n## Requested changes\n${want}\n\n- It's one file of plain HTML, CSS and JavaScript, with no libraries and nothing from the internet. Keep it that way.\n- Reply with the whole changed file in one \`\`\`html code block. Don't leave anything out or for later.\n- If something can't be done this way, say so in a sentence or two after the code.\n\n## Current page\n\`\`\`html\n${pageIn(was)}\n\`\`\`\n`;
}
// Another go, as the owner would ask in the same chat: what they did, and what they expected and didn't get
function again() {
  const before = go > 2 ? file(n, go - 1) : file(n), tried = JSON.parse(text(path.join(dir, `${n}.check${go - 1}.json`)));
  const said = tried.unread ? tried.unread : `It isn't right yet. Please fix it, and reply with the whole thing again.\n\n${tried.wrong.map((w) => `- ${w.about}. I did this: ${w.did.join(', ') || 'opened it'}. Then I expected to ${w.step[0].toLowerCase() + w.step.slice(1)}, but ${w.why}.`).join('\n')}`;
  return `${request()}\n\n---\n\n# Your last reply\n\n${text(before)}\n\n---\n\n# What I say next\n\n${said}\n`;
}

async function check() {
  const reply = text(file(n, go)), result = { n, go, unread: '', wrong: [], passed: 0 };
  let html = '';
  if (kind === 'app') {
    const r = readApp(reply);
    if (r.errors.length) result.unread = formatErrorsForAi(r.errors, r.notes); else html = buildStandaloneHtml(r.project, text(new URL('../../../player-shell.html', import.meta.url)));
  } else if (!(html = pageIn(reply))) result.unread = 'There was no whole page in your reply. Please send the whole file.';
  if (result.unread) return result;
  const server = http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(q.url === '/' ? html : ''); }).listen(8391);
  const b = await chromium.launch(), log = [];
  const run = async (about, steps, storageState) => {
    const cx = await b.newContext({ viewport: { width: 1280, height: 900 }, ...(storageState ? { storageState } : {}) }), p = await cx.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => { log.push(`   (it asked: ${d.message().slice(0, 80)})`); d.accept(); });
    await p.addInitScript(helpers); await p.goto('http://localhost:8391/'); await p.waitForTimeout(500);
    const got = await follow(p, steps, { pause: kind === 'app' ? 250 : 80 });
    log.push(`${got.bad ? '✗' : '✓'} ${about}${errs.length ? ' ERROR ' + errs[0] : ''}`, ...got.log);
    if (got.bad) {
      await p.screenshot({ path: path.join('/tmp', `change-${model}-${kind}-${n}-${go}-${result.wrong.length}.png`), fullPage: true });
      const at = got.log.findIndex((l) => l.startsWith('  ✗')), why = got.log[at].slice(4 + steps[at].length + 1).trim();
      result.wrong.push({ about, did: steps.slice(0, at), step: steps[at], why: errs.length ? `the page had an error: ${errs[0]}` : /^beside it: \S/.test(why) ? `I saw “${why.slice(11, 130)}”` : why === 'on' || !why || /^(beside|at)/.test(why) ? 'I didn\'t' : `it was ${why}` });
    } else result.passed++;
    const kept = await cx.storageState(); await cx.close(); return { ...got, kept };
  };
  for (const [name, steps] of newJobs(model, n).reverse()) await run(name === CHANGES[n - 1].id ? `New: ${name}` : `Earlier change: ${name}`, steps);
  for (const [name, steps] of JOBS[model](n)) await run(`From the start: ${name}`, steps);
  const had = n ? JSON.parse(text(path.join(dir, `owner.${n - 1}.json`))) : undefined;
  const mine = await run('With the things I had already typed in', OWNER[model][n], had);
  await b.close(); server.close();
  if (!result.wrong.length || !n) fs.writeFileSync(path.join(dir, `owner.${n}.json`), JSON.stringify(mine.kept));
  console.log(log.join('\n'));
  return result;
}

if (cmd === 'ask') console.log(go > 1 ? again() : request());
else {
  const r = await check();
  if (n) fs.writeFileSync(path.join(dir, `${n}.check${go}.json`), JSON.stringify(r, null, 1) + '\n');
  console.log(r.unread ? `✗ It can't be opened: ${r.unread.slice(0, 600)}` : `${r.wrong.length ? '✗' : '✓'} ${r.passed} of ${r.passed + r.wrong.length} right`);
}
