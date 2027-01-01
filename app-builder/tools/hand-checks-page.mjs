// The hand checks as a web page: a video of each, what was done and what should happen, and what's still left for a person.
// Published at tools.learningwaypoints.com/app-builder/audit/checks/ by .github/workflows/pages.yml (unlisted: noindex).
//
//   node tools/hand-checks-page.mjs <the --out folder of tools/hand-checks.mjs> <page folder>
//
// With ffmpeg, videos become .mp4 with a still frame; without it the .webm files are used as they are.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { BY_HAND } from '../device-tests/checks.mjs';

const [from, out] = process.argv.slice(2);
if (!from || !out) { console.error('usage: node tools/hand-checks-page.mjs <results> <page>'); process.exit(2); }
const ORDER = ['iphone', 'ipad', 'android', 'laptop', 'supabase', 'internet'];
const NAMES = { iphone: 'iPhone size, Safari’s engine', ipad: 'iPad size, Safari’s engine', android: 'Android size, Chrome’s engine', laptop: 'Laptop, Chrome’s engine', supabase: 'Supabase’s own software', internet: 'The real websites' };
const runs = readdirSync(from).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(from, f), 'utf8'))).sort((a, b) => ORDER.indexOf(a.device) - ORDER.indexOf(b.device));
const missing = ORDER.filter((d) => !runs.some((r) => r.device === d)); // a run that broke before it wrote anything mustn't look like a pass
let ffmpeg = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { ffmpeg = false; }
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
mkdirSync(join(out, 'videos'), { recursive: true });

for (const run of runs) for (const r of run.results) {
  r.shown = r.videos.map((v, i) => {
    const src = join(from, r.folder, v), base = `${r.folder}-${i + 1}`;
    if (!ffmpeg) { copyFileSync(src, join(out, 'videos', base + '.webm')); return { src: `videos/${base}.webm` }; }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', "scale='min(900,iw)':-2", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(out, 'videos', base + '.mp4')]);
    const long = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(out, 'videos', base + '.mp4')]).toString()) || 0;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, long - 1)), '-i', join(out, 'videos', base + '.mp4'), '-frames:v', '1', '-q:v', '6', join(out, 'videos', base + '.jpg')]);
    return { src: `videos/${base}.mp4`, poster: existsSync(join(out, 'videos', base + '.jpg')) ? `videos/${base}.jpg` : '' };
  });
  r.kept = r.files.map((f) => { const to = `videos/${r.folder}-${f}`; copyFileSync(join(from, r.folder, f), join(out, to)); return { name: f, src: to }; });
}

const all = runs.flatMap((r) => r.results), n = (o) => all.filter((r) => r.outcome === o).length, WORD = { passed: 'Passed', failed: 'Failed', none: 'No test yet' };
const date = runs[0] ? new Date(runs[0].when).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' }) : '', version = [...new Set(runs.map((r) => r.version))].join(', ');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const FILE = { 'invoice.pdf': 'The invoice as a PDF', 'failed.png': 'The screen when it failed' };
const card = (r) => `
    <article class="check ${r.outcome}">
      <h3><b>${esc(r.id)}</b> ${esc(r.title)}</h3><p class="tag">${WORD[r.outcome]}</p>
      ${r.why ? `<pre>${esc(r.why)}</pre>` : ''}
      ${r.shown.length ? `<div class="films${r.shown.length > 1 ? ' two' : ''}">${r.shown.map((v, i) => `<video controls muted playsinline preload="none"${v.poster ? ` poster="${esc(v.poster)}"` : ''} src="${esc(v.src)}" aria-label="${esc(r.title)}${r.shown.length > 1 ? `, video ${i + 1}` : ''}"></video>`).join('')}</div>` : r.outcome === 'none' ? '' : '<p class="small">No video for this one.</p>'}
      ${r.steps.length ? `<ol>${r.steps.map((s) => `<li class="${s.ok ? 'ok' : 'bad'}"><button type="button" data-at="${s.at.toFixed(1)}" aria-label="Play from ${clock(s.at)}">${clock(s.at)}</button><span>${esc(s.did)}.<em>${s.ok ? '✓' : '✗'} ${esc(s.expect)}</em></span></li>`).join('')}</ol>` : ''}
      ${r.ran?.length ? `<p class="small">Done by the test “${r.ran.map(esc).join('”, “')}”.</p>` : ''}
      ${r.kept.map((f) => (/\.(mp4|webm)$/.test(f.name) ? `<p class="small">What it made:</p><video controls playsinline preload="none" src="${esc(f.src)}"></video>` : `<p class="small"><a href="${esc(f.src)}">${esc(FILE[f.name] || f.name)}</a></p>`)).join('')}
      ${r.standsIn ? `<p class="small"><strong>Pretended:</strong> ${esc(r.standsIn)}</p>` : ''}${r.left ? `<p class="small"><strong>Not shown by this:</strong> ${esc(r.left)}</p>` : ''}
    </article>`;
const rank = { failed: 0, passed: 1, none: 2 };

writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>App Builder: the hand checks, filmed</title>
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#070f26);--ink:light-dark(#10223a,#e8edf7);--muted:light-dark(#55627a,#9aa7c0);--line:light-dark(#dfe4ee,#1f2c4d);--card:light-dark(#f6f8fc,#0d1a3a);--ok:light-dark(#0b7a43,#4ade80);--bad:light-dark(#c2184b,#ff6b9a)}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
h1,h2,h3{line-height:1.2;text-wrap:balance;margin:0}header,main{padding:clamp(20px,4vw,44px) max(5vw,16px)}header{background:#0b1f4b;color:#fff}header p{max-width:70ch;color:#c9d4ee;margin:10px 0 0}h1{font-size:clamp(26px,4vw,38px)}
.figs{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}.figs div{background:rgba(255,255,255,.08);border-radius:12px;padding:10px 16px}.figs b{font-size:28px;display:block;line-height:1.1}.figs span{font-size:14px;color:#c9d4ee}
nav{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:8px max(5vw,16px);display:flex;gap:8px;overflow-x:auto}nav a{flex:none;color:var(--ink);text-decoration:none;font-size:14px;padding:8px 14px;border-radius:999px;background:var(--card)}
main{max-width:1320px;margin:auto}section{scroll-margin-top:60px;margin-bottom:36px}h2{font-size:24px;margin-bottom:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,350px),1fr));gap:16px;align-items:start}.check{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}.check.failed{border:2px solid var(--bad)}
h3{font-size:17px}.tag{margin:2px 0 8px;font-size:14px;font-weight:600;color:var(--muted)}.passed .tag{color:var(--ok)}.failed .tag{color:var(--bad)}
video{width:100%;max-height:480px;background:#000;border-radius:8px;display:block}.films.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}pre{white-space:pre-wrap;font-size:13px;background:var(--bg);padding:10px;border-radius:8px}
ol{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:8px;font-size:15px}li{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start}li button{font:inherit;font-size:13px;min-width:46px;min-height:32px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;cursor:pointer}em{display:block;font-style:normal;color:var(--ok)}.bad em{color:var(--bad)}
.small{font-size:14px;color:var(--muted);margin:8px 0 0}.small a{color:inherit}table{border-collapse:collapse;max-width:900px}td,th{text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}:focus-visible{outline:3px solid var(--ok);outline-offset:2px}
</style></head><body>
<header><h1>App Builder: the hand checks, filmed</h1>
  <p>The steps in the real-device checklist, done by a script on ${esc(date)}, App Builder ${esc(version)}. Each pink spot is a tap. Press a time to play from that step. These are real browser engines at phone and laptop sizes, on a computer: not real phones.</p>
  <div class="figs"><div><b>${n('passed')}</b><span>passed</span></div><div><b>${n('failed')}</b><span>failed</span></div>${n('none') ? `<div><b>${n('none')}</b><span>with no test yet</span></div>` : ''}<div><b>${BY_HAND.length}</b><span>only a person can do</span></div></div>
  ${missing.length ? `<p><strong>Not in this run:</strong> ${missing.map((d) => esc(NAMES[d])).join('; ')}.</p>` : ''}</header>
<nav aria-label="Devices">${runs.map((r) => `<a href="#${r.device}">${esc(NAMES[r.device])}</a>`).join('')}<a href="#person">For a person</a></nav>
<main>${runs.map((r) => `
  <section id="${r.device}"><h2>${esc(NAMES[r.device])}</h2><div class="grid">${[...r.results].sort((a, b) => rank[a.outcome] - rank[b.outcome]).map(card).join('')}</div></section>`).join('')}
  <section id="person"><h2>For a person</h2><table><tr><th>Check</th><th>What</th><th>Why a script can’t</th></tr>${BY_HAND.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></section>
</main>
<script>
const films = [...document.querySelectorAll('video')];
for (const v of films) v.addEventListener('play', () => { for (const o of films) if (o !== v && o.closest('.films') !== v.closest('.films')) o.pause(); });
for (const b of document.querySelectorAll('[data-at]')) b.addEventListener('click', () => { const v = b.closest('.check').querySelector('video'); if (!v) return; const go = () => { v.currentTime = +b.dataset.at; v.play(); }; if (v.readyState) go(); else { v.addEventListener('loadedmetadata', go, { once: true }); v.load(); } });
</script></body></html>
`);
console.log(`${out}/index.html: ${n('passed')} passed, ${n('failed')} failed, ${n('none')} with no test yet${missing.length ? '; not in this run: ' + missing.join(', ') : ''}`);
