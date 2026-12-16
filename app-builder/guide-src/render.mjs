// "Blocks and event text" (guide/index.html, built by tools/build.mjs): every App Builder block in both its forms, the
// block as the editor draws it (its English wording, values in code type) and its event text (the short, code-shaped
// line the Text view prints), with a Try it app each. Organised by what you want to do (sections, each with a short
// intro and a real small app), a Start here, a plain sentence per block and a Watch out where students slip, a side menu
// and one Show: Blocks · Text · Both setting.
// Blocks and apps: guide-src/data.mjs, from App Builder's own catalog and examples, so the page can't say something
// App Builder doesn't print. Words: guide-src/guide.yml (the guide's own, editable). Pictures: guide/<section>.png,
// drawn by tools/guide-pictures.mjs.
// History: drafted 13–14 Dec 2026 on the tutorials site (/code/apps/event-text/), moved here on 14 Dec 2026 so the guide
// stands on its own beside App Builder (as robotsim does) and changes when App Builder changes; the tutorials link here.

// Try it opens the example's small app in App Builder (the one beside this page, whose Text view prints these lines) as
// the student's own copy; the whole app is in the link (App Builder's share link), so nothing is sent anywhere.
export const TRY_BASE = '../';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** One block as the editor draws it: amber for a condition (⚡ when it's a trigger), blue with an arrow for an action. */
export function blockHtml(kind, trigger, parts) {
  const words = parts.map((p) => (p.value ? `<code>${esc(p.text)}</code>` : esc(p.text))).join('');
  return `<div class="wpt-blk wpt-blk-${kind === 'cond' ? 'cond' : 'act'}${trigger ? ' wpt-trig' : ''}">${kind === 'act' ? '<span class="wpt-arrow" aria-hidden="true">→</span> ' : trigger ? '<span aria-hidden="true">⚡</span> ' : ''}${words}</div>`;
}

// Small line icons for the side menu and section headings (14 Dec 2026): one colour (currentColor, so they follow
// light and dark mode), drawn on a 24-unit grid like the "How coding ideas build" drawings, not emoji. Keyed by
// section id in guide-src/guide.yml (start and read are the page's own); a section without one gets none.
const ICON_PATHS = {
  start: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
  ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15v5M16.5 17.5h5"/>',
  read: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  happen: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
  screen: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/><path d="M9 7h6M9 10.5h4"/>',
  remember: '<path d="M4 8h16v12H4z"/><path d="M3 4.5h18V8H3z"/><path d="M10 12h4"/>',
  decide: '<path d="M12 21v-7"/><path d="M12 14 6 6.5"/><path d="M12 14l6-7.5"/><path d="M5 11V5.5h5.5"/><path d="M19 11V5.5h-5.5"/>',
  lists: '<circle cx="5" cy="6" r="1.2" fill="currentColor"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="5" cy="18" r="1.2" fill="currentColor"/><path d="M9 6h11M9 12h11M9 18h11"/>',
  tables: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 15h18M10 4v16"/>',
  repeat: '<path d="M4 11a8 8 0 0 1 14-4.5L20 9"/><path d="M20 4v5h-5"/><path d="M20 13a8 8 0 0 1-14 4.5L4 15"/><path d="M4 20v-5h5"/>',
  media: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.8"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
  functions: '<path d="M8.5 3C5 3 6.5 10 3.5 12c3 2 1.5 9 5 9"/><path d="M15.5 3c3.5 0 2 7 5 9-3 2-1.5 9-5 9"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  screens: '<rect x="2.5" y="5" width="11" height="14" rx="2"/><rect x="10.5" y="3" width="11" height="14" rx="2"/><path d="M15 21h5m-2-2 2 2-2 2"/>',
  features: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
};
const icon = (id) => (ICON_PATHS[id] ? `<svg class="wpt-et-ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[id]}</svg>` : '');

const textOf = (b, w = {}) => [b.label, b.template, b.help, w.what, w.watch, ...b.examples.flatMap((x) => [x.text, x.english.map((p) => p.text).join('')])].join(' ').toLowerCase();

function blockRow(b, w = {}) {
  const draw = (x) => (x.nest === 'sub' ? `<div class="wpt-et-subdraw">${blockHtml(b.kind, false, x.english)}</div>`
    : x.nest === 'always' ? '<div class="wpt-blk wpt-blk-else wpt-et-always">(always)</div>'
    : x.else ? `<div class="wpt-et-elsepair wpt-et-elsebar"><div class="wpt-blk wpt-blk-else">Else</div>${x.english.length ? blockHtml(b.kind, false, x.english) : ''}</div>` : blockHtml(b.kind, b.trigger, x.english));
  const rows = b.examples.map((x) => `<div class="wpt-et-pair"><div class="wpt-et-b">${draw(x)}</div><div class="wpt-et-t"><code>${esc(x.text)}</code></div>` +
    (x.open ? `<a class="wpt-et-try" href="${TRY_BASE}#open=${esc(x.open)}" target="_blank" rel="noopener" aria-label="Try it: ${esc(x.text)}">Try it ›</a>` : '<span></span>') + `</div>`).join('');
  const kindWord = b.examples[0]?.nest ? 'Event' : b.examples[0]?.else ? 'Else' : b.trigger ? '⚡ Trigger' : b.kind === 'cond' ? (['repeat', 'forEach', 'forEachRow'].includes(b.type) ? 'Loop' : 'Check') : 'Action';
  const meta = [kindWord, `From Level ${b.level}`].join(' · ');
  return `<article class="ref-item wpt-et-item" id="${esc(b.type)}" data-text="${esc(textOf(b, w))}">` +
    (w.what ? `<p class="wpt-et-what">${esc(w.what)}</p>` : '') + rows +
    (w.watch ? `<p class="wpt-et-watch"><b>Watch out:</b> ${esc(w.watch)}</p>` : '') +
    `<p class="wpt-et-meta">${meta}</p>` +
    (b.help ? `<details class="wpt-et-more"><summary>More</summary><p>${esc(b.help)}</p></details>` : '') + `</article>`;
}

// The same small app both ways (as App Builder prints it).
const EXAMPLE_BLOCKS = [
  ['', [blockHtml('cond', true, [{ text: 'AddBtn', value: 'target' }, { text: ' is clicked' }])], [blockHtml('act', false, [{ text: 'Add ' }, { text: '10', value: 'value' }, { text: ' to variable ' }, { text: 'minutes', value: 'var' }])]],
  ['wpt-sub', [blockHtml('cond', false, [{ text: 'Variable ' }, { text: 'minutes', value: 'var' }, { text: ' ' }, { text: '≥', value: 'op' }, { text: ' ' }, { text: 'goal', value: 'value' }])],
    [blockHtml('act', false, [{ text: 'Set ' }, { text: 'Msg', value: 'target' }, { text: ' text to ' }, { text: '"Goal reached!"', value: 'value' }]), blockHtml('act', false, [{ text: 'Show', value: 'visible' }, { text: ' ' }, { text: 'Star', value: 'target' }])]],
  ['wpt-sub wpt-else', ['<div class="wpt-blk wpt-blk-else">Else</div>'], [blockHtml('act', false, [{ text: 'Set ' }, { text: 'Msg', value: 'target' }, { text: ' text to ' }, { text: '"{goal - minutes} minutes to go"', value: 'value' }])]],
];
const EXAMPLE_TEXT = `## AddBtn clicked
- minutes += 10
### minutes >= goal
- Msg.text = "Goal reached!"
- Show Star
### Else
- Msg.text = "{goal - minutes} minutes to go"`;

const RULES = [
  ['A heading is an event', '<code>## SaveButton clicked</code>. A sub-event has one more <code>#</code>: <code>### minutes &gt;= goal</code>. <code>### Else</code> runs when the event above didn\'t; <code>### Else if Minutes &gt;= 20</code> is an Else with its own check.'],
  ['A line starting <code>- </code> is an action', 'Actions run top to bottom, like the blocks on the right of an event.'],
  ['<code>=</code> changes a value', '<code>Dark = true</code>. <code>+=</code> adds and <code>-=</code> takes away: <code>minutes += 10</code>.'],
  ['<code>==</code> checks a value', '<code>Msg.text == ""</code>. Also <code>!=</code> (not equal), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>. One <code>=</code> changes; two check.'],
  ['A dot reads or sets a property', '<code>Msg.text</code>, <code>Card.width</code>, <code>Chore.done</code>, <code>Screen.background</code>.'],
  ['Positions in brackets start at 0', '<code>Journal[0]</code> is the first item, <code>Songs[2].title</code> the third song\'s title. The last is <code>Journal[count(Journal) - 1]</code>.'],
  ['Triggers say what happened', '⚡ <code>SaveButton clicked</code>, <code>Cheer finished</code>, <code>Key Space pressed</code>: no comparison. Every other condition is a check with one, so it reads like a question: <code>BedJob.on == true</code>.'],
  ['Words go in quotes, values in curly brackets', '<code>"{minutes} minutes"</code> shows the number inside the words. <code>true</code> and <code>false</code> are written in small letters.'],
  ['Pictures and sounds by name', '<code>Pictures.heart</code>, <code>Sounds.win</code>; a name with a space or from a variable goes in brackets: <code>Sounds[Choice]</code>.'],
];

// The page's own frame (the tools site's colours, App Builder's blue): no other site's styles are needed.
const PAGE_CSS = `:root{--bg:#f6f7f9;--ink:#1c2430;--muted:#5b6676;--card:#fff;--line:#dde2e8;--accent:#3563e9;--on-accent:#fff;--code:#141a22;--codeink:#e6edf3;color-scheme:light dark}
@media(prefers-color-scheme:dark){:root{--bg:#111418;--ink:#e7ebf0;--muted:#9aa5b3;--card:#1a1f26;--line:#2c333d;--accent:#6c9cf0;--on-accent:#0f141a;--code:#0b0f14}}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
.wrap{max-width:820px;margin:0 auto;padding:0 20px 80px}
header.top{padding:36px 0 18px}header.top .crumb{font-size:14px;color:var(--muted);text-decoration:none}header.top .crumb:hover{color:var(--accent)}
h1{font-size:2.1rem;line-height:1.2;margin:.3em 0 .2em}.lede{color:var(--muted);font-size:1.1rem;margin:0 0 1em}
.ref-group{margin:28px 0 8px;font-size:1.15rem}.ref-item p{margin:0;color:var(--muted);font-size:15px}.ref-item b{display:block;color:var(--ink);font-size:15px;margin-bottom:2px}
.ref-search{width:100%;margin:18px 0 0;padding:10px 14px;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}.ref-search:focus{outline:2px solid var(--accent);outline-offset:1px}.ref-item[hidden],.ref-section[hidden]{display:none}
@media print{body{background:#fff;color:#000}.ref-search,.wpt-et-nav,.wpt-et-bar,.wpt-et-try{display:none}.ref-item{break-inside:avoid}}
`;

export const EVENT_TEXT_GUIDE_CSS = `.wpt-et-rules{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin:14px 0 22px;padding:0;list-style:none}
.wpt-et-rules li{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}.wpt-et-rules b{display:block;margin-bottom:3px}
.wpt-et-ex{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start;margin:10px 0 26px}
.wpt-et-sheet{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}.wpt-et-ev{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:8px;padding:6px 0;border-top:1px dashed var(--line)}.wpt-et-ev:first-child{border-top:0}.wpt-et-ev.wpt-sub{margin-left:28px;padding-left:12px;border-left:2px solid var(--line)}.wpt-et-ev.wpt-else{box-shadow:inset 3px 0 #7c3aed}.wpt-et-ev>div{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.wpt-et-md{margin:0;background:var(--code);color:var(--codeink);border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.wpt-blk{display:inline-block;font-size:14px;line-height:1.45;padding:4px 10px;border-radius:6px;border-left:3px solid;max-width:100%;overflow-wrap:anywhere}
.wpt-blk code,.wpt-et-t code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;font-weight:600}
.wpt-blk code{background:rgba(255,255,255,.7);border-radius:4px;padding:0 4px;color:#1d2430}
.wpt-blk-cond{background:#f4f6fa;border-color:#c3cad8;color:#1d2430}.wpt-blk-cond.wpt-trig{background:#fff3d6;border-color:#e0a100}
.wpt-blk-act{background:#e8f0fe;border-color:#2f6fdd;color:#1d2430}.wpt-blk-act .wpt-arrow{color:#2f6fdd;font-weight:700}
.wpt-blk-else{background:#f1eafe;border:0;color:#7c3aed;font-weight:700;font-size:12px;padding:2px 10px;border-radius:99px;align-self:center}
.wpt-et-item.ref-item{display:block;padding:12px 0;border-top:1px solid var(--line)}.wpt-et-item.ref-item[hidden]{display:none}
.wpt-et-sub{font-size:1rem;margin:18px 0 0;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.wpt-et-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 5.5em;gap:16px;align-items:center;margin:4px 0}
.wpt-et-try{justify-self:end;white-space:nowrap;font-size:14px;font-weight:600;padding:4px 12px;border-radius:999px;background:var(--accent);color:var(--on-accent);text-decoration:none}.wpt-et-try:hover{filter:brightness(1.1)}
.wpt-et-t code{display:inline-block;background:var(--code);color:var(--codeink);border-radius:6px;padding:4px 10px;overflow-wrap:anywhere}
.wpt-et-help{margin:6px 0 0;font-size:.95em}.wpt-et-meta{margin:4px 0 0;font-size:.85em;color:var(--muted)}
.wpt-et-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 5.5em;gap:16px;font-size:.85em;color:var(--muted);font-weight:600;margin-top:6px}
.wpt-et-foot{margin-top:28px;font-size:.85em;color:var(--muted)}
.wpt-et-wrap{display:grid;grid-template-columns:200px minmax(0,1fr);gap:32px;align-items:start}@media(min-width:1240px){.wpt-et-wrap{margin-left:-232px}}
.wpt-et-nav{position:sticky;top:calc(var(--nav,56px) + 16px);display:flex;flex-direction:column;gap:2px;font-size:14px;max-height:calc(100vh - var(--nav,56px) - 32px);overflow:auto}
.wpt-et-nav b{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin-bottom:6px}
.wpt-et-nav a{color:var(--ink);text-decoration:none;padding:4px 8px;border-left:2px solid var(--line);display:flex;gap:8px;align-items:flex-start}.wpt-et-nav .wpt-et-ic{flex:none;margin-top:1px;color:var(--muted)}.wpt-et-nav a:hover .wpt-et-ic,.wpt-et-nav a.wpt-on .wpt-et-ic{color:var(--accent)}
.wpt-et-h{display:flex;align-items:center;gap:10px}.wpt-et-h .wpt-et-ic{width:24px;height:24px;color:var(--accent);flex:none}.wpt-et-nav a:hover,.wpt-et-nav a.wpt-on{border-left-color:var(--accent);color:var(--accent)}
.wpt-et-top,.wpt-et-sec{scroll-margin-top:calc(var(--nav,56px) + 12px)}.wpt-et-item{scroll-margin-top:calc(var(--nav,56px) + 12px)}
.wpt-et-sec{margin-top:34px}.wpt-et-sec>h2{margin-bottom:4px}
.wpt-et-intro{margin:0 0 12px}.wpt-et-intro>p{margin:0 0 12px}
.wpt-et-app{display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);gap:18px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}
.wpt-et-app figure{margin:0}.wpt-et-app img{width:100%;height:auto;display:block;border:1px solid var(--line);border-radius:10px}.wpt-et-app figcaption{font-size:13px;color:var(--muted);margin-top:6px}
.wpt-et-app pre{margin:0 0 10px}.wpt-et-app .wpt-et-sheet{margin:0 0 10px;padding:8px}
.wpt-et-mode{display:flex;flex-wrap:wrap;gap:3px;align-items:center;font-size:12.5px;margin:0 0 14px}.wpt-et-mode span{color:var(--muted);margin-right:2px}
.wpt-et-mode button{font:inherit;padding:3px 9px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.wpt-et-mode button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.wpt-et-wrap[data-mode=b] .wpt-et-vt,.wpt-et-wrap[data-mode=t] .wpt-et-vb{display:none}
.wpt-et-wrap[data-mode=b] .wpt-et-t>*,.wpt-et-wrap[data-mode=t] .wpt-et-b>*{visibility:hidden}.wpt-et-wrap[data-mode=b] .wpt-et-t,.wpt-et-wrap[data-mode=t] .wpt-et-b{background:repeating-linear-gradient(45deg,transparent 0 6px,var(--line) 6px 7px);border-radius:6px;min-height:28px;cursor:pointer}
.wpt-et-wrap .wpt-et-shown>*{visibility:visible!important}.wpt-et-wrap .wpt-et-shown{background:none!important}
.wpt-et-bar{display:none}
.wpt-et-kids{margin-left:28px;padding-left:12px;border-left:2px solid var(--line)}
.wpt-et-fn{font-size:13px;color:var(--muted);margin:10px 0 2px;padding-top:8px;border-top:1px dashed var(--line)}.wpt-et-fn b{color:var(--ink)}.wpt-et-app .wpt-et-try{display:inline-block}
.wpt-et-small{font-size:13px;padding:8px 12px}
.ref-item p.wpt-et-what{margin:0 0 6px;color:var(--ink);font-size:16px}
.ref-item p.wpt-et-watch{margin:6px 0 0;color:var(--ink);background:color-mix(in srgb,#e0a100 14%,transparent);border-radius:6px;padding:4px 10px}.ref-item .wpt-et-watch b{display:inline;margin:0}
.wpt-et-meta a{color:var(--accent)}.wpt-et-subdraw{margin-left:20px;padding-left:12px;border-left:2px solid var(--line)}.wpt-et-elsebar{padding-left:10px;box-shadow:inset 3px 0 #7c3aed}.wpt-blk-else.wpt-et-always{background:#f4f6fa;color:#5b6474;font-weight:400;font-style:italic;font-size:14px;padding:4px 10px;border-radius:6px}.wpt-et-elsepair{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.wpt-et-more{margin-top:4px;font-size:.9em;color:var(--muted)}.wpt-et-more summary{cursor:pointer}.wpt-et-more p{margin:4px 0 0}
.wpt-et-list{list-style:none;padding:0;margin:10px 0 18px;display:flex;flex-direction:column;gap:10px}.wpt-et-list li b{margin-right:4px}.wpt-et-list li{padding-left:12px;border-left:3px solid var(--accent)}
#wpt-et-list.wpt-et-searching .wpt-et-intro{display:none}
@media(max-width:900px){.wpt-et-wrap{grid-template-columns:1fr}.wpt-et-nav{display:none}.wpt-et-bar{display:flex;flex-direction:column;gap:6px;position:sticky;top:var(--nav,56px);z-index:5;background:var(--bg);padding:6px 0 8px;margin:0 0 8px}.wpt-et-bar .wpt-et-mode{margin:0}.wpt-et-jump{width:100%;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink)}}
.wpt-et-ev .wpt-blk-else{align-self:flex-start}
@media(max-width:700px){.wpt-et-ev>div+div{padding-left:18px}.wpt-et-app{grid-template-columns:1fr}.wpt-et-app figure{max-width:280px}.wpt-et-intro,.wpt-et-ex,.wpt-et-pair,.wpt-et-ev{grid-template-columns:1fr}.wpt-et-try{justify-self:start}.wpt-et-head{display:none}.wpt-et-pair{gap:4px;margin:8px 0}}`;

const SCRIPT = `<script>(function(){
var q=document.getElementById('ref-search'),none=document.getElementById('ref-none'),root=document.getElementById('wpt-et-list');
q.addEventListener('input',function(){var w=q.value.toLowerCase().split(/\\s+/).filter(Boolean),n=0;root.querySelectorAll('.ref-section').forEach(function(sec){var any=false;sec.querySelectorAll('.ref-item').forEach(function(it){var t=it.dataset.text,hit=w.every(function(x){return t.indexOf(x)>=0});it.hidden=!hit;if(hit){any=true;n++}});sec.hidden=!any});none.hidden=n>0;none.textContent=n?'':'Nothing matches "'+q.value.trim()+'".';root.classList.toggle('wpt-et-searching',w.length>0)});
var j=document.querySelector('.wpt-et-jump');j.addEventListener('change',function(){if(j.value){location.hash=j.value;j.value=''}});
var links=[].slice.call(document.querySelectorAll('.wpt-et-nav a'));if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.toggle('wpt-on',a.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-30% 0px -60% 0px'});document.querySelectorAll('.wpt-et-top,.wpt-et-sec').forEach(function(x){io.observe(x)})}
var wrap=document.querySelector('.wpt-et-wrap');
function setMode(v){wrap.dataset.mode=v;document.querySelectorAll('.wpt-et-mode button').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.m===v))});document.querySelectorAll('.wpt-et-shown').forEach(function(c){c.classList.remove('wpt-et-shown')});try{localStorage.setItem('wpt-et-mode',v)}catch(e){}}
document.querySelectorAll('.wpt-et-mode button').forEach(function(x){x.addEventListener('click',function(){setMode(x.dataset.m)})});
try{var m=localStorage.getItem('wpt-et-mode');if(m==='b'||m==='t')setMode(m)}catch(e){}
root.addEventListener('click',function(e){var c=e.target.closest(wrap.dataset.mode==='b'?'.wpt-et-t':wrap.dataset.mode==='t'?'.wpt-et-b':'.wpt-et-none');if(c)c.classList.add('wpt-et-shown')});
})();</script>`;

// A section's example: a real small app (App Builder's src/core/guide-apps.js), as a picture taken after its button
// was pressed, beside its events as blocks and as event text (the page's Show setting picks: Blocks, Text or Both,
// blocks first). Then Try this app. Pictures sit beside the page (build-site
// copies them). Blocks are drawn as the editor draws them: sub-events stepped in with a joining line, Else in purple.
function sheetHtml(events, inFunction = false) {
  return events.map((e) => {
    const conds = e.conds.map((c) => blockHtml('cond', c.trigger, c.english)).join('');
    const left = (e.else ? '<div class="wpt-blk wpt-blk-else">Else</div>' : '') + conds +
      (!e.else && !e.conds.length && !inFunction ? '<div class="wpt-blk wpt-blk-else wpt-et-always">(always)</div>' : '');
    const row = `<div class="wpt-et-ev${e.else ? ' wpt-else' : ''}"><div>${left}</div><div>${e.acts.map((a) => blockHtml('act', false, a)).join('')}</div></div>`;
    return row + (e.children ? `<div class="wpt-et-kids">${sheetHtml(e.children)}</div>` : '');
  }).join('');
}
function exampleHtml(a) {
  if (!a) return '';
  const fns = (a.blocks?.functions || []).map((f) => `<div class="wpt-et-fn">Function <b>${esc(f.name)}</b>(${esc(f.params.join(', '))})</div>${sheetHtml(f.events, true)}`).join('');
  const blocks = a.blocks ? `<div class="wpt-et-sheet wpt-et-v wpt-et-vb">${sheetHtml(a.blocks.events)}${fns}</div>` : '';
  return `<div class="wpt-et-app"><figure><img src="${esc(a.picture)}" alt="The app ${esc(a.after.toLowerCase())}" loading="lazy"><figcaption>${esc(a.after)}</figcaption></figure>` +
    `<div class="wpt-et-exv">` +
    blocks + `<pre class="wpt-et-md wpt-et-small wpt-et-v wpt-et-vt" aria-label="Its events, as event text">${esc(a.text)}</pre>` +
    `<a class="wpt-et-try" href="${TRY_BASE}#open=${esc(a.open)}" target="_blank" rel="noopener">Try this app ›</a></div></div>`;
}

/**
 * Every block in exactly one section of the guide's words, or the build stops (a new App Builder block needs a home).
 * Returns the problems as text, [] when all is well.
 */
export function guideProblems(data, guide) {
  const seen = new Map();
  for (const sec of guide.sections || []) for (const w of sec.blocks || []) seen.set(w.type, (seen.get(w.type) || 0) + 1);
  const known = new Set(data.blocks.map((b) => b.type));
  return [
    ...data.blocks.filter((b) => !seen.has(b.type)).map((b) => `${b.type}: in no section of guide-src/guide.yml`),
    ...[...seen].filter(([t, n]) => n > 1).map(([t]) => `${t}: in more than one section`),
    ...[...seen.keys()].filter((t) => !known.has(t)).map((t) => `${t}: not an App Builder block`),
    ...(guide.sections || []).filter((x) => !(data.sections || []).some((a) => a.id === x.id)).map((x) => `${x.id}: no section app in src/core/guide-apps.js`),
  ];
}

/** "Design & app features": non-block features (guide-src/guide.yml `features:`), each with an optional template link. */
function featuresHtml(feat) {
  if (!feat) return '';
  return `<section id="features" class="wpt-et-top"><h2 class="wpt-et-h">${icon('features')}${esc(feat.title)}</h2><p>${esc(feat.intro)}</p>` +
    `<ul class="wpt-et-list">${(feat.items || []).map((x) => `<li><b>${esc(x.title)}.</b> ${esc(x.text)}${x.template ? ` <a href="${TRY_BASE}?template=${esc(x.template)}" target="_blank" rel="noopener">Open template ›</a>` : ''}</li>`).join('')}</ul></section>`;
}

/** "Make an app with AI": the workflow page section (guide-src/guide.yml `ai:`), numbered steps then tips. */
function aiHtml(ai) {
  if (!ai) return '';
  return `<section id="ai" class="wpt-et-top"><h2 class="wpt-et-h">${icon('ai')}${esc(ai.title)}</h2>${ai.warning ? `<p class="wpt-et-warn" style="border-left:4px solid #d9822b;padding:8px 12px;background:rgba(217,130,43,.12);border-radius:6px"><b>Not for learning.</b> ${esc(ai.warning)}</p>` : ''}<p>${esc(ai.intro)}</p>` +
    `<ul class="wpt-et-list">${ai.steps.map((x, i) => `<li><b>${i + 1}. ${esc(x.title)}.</b> ${esc(x.text)}</li>`).join('')}</ul>` +
    `<h3>Good to know</h3><ul class="wpt-et-list">${ai.tips.map((x) => `<li><b>${esc(x.title)}.</b> ${esc(x.text)}</li>`).join('')}</ul></section>`;
}

/** The whole page. data: guideData() (guide-src/data.mjs); guide: guide-src/guide.yml. */
export function guidePage(data, guide) {
  const byType = new Map(data.blocks.map((b) => [b.type, b]));
  const sections = guide.sections.map((sec) => {
    const items = sec.blocks.map((w) => byType.get(w.type) && blockRow(byType.get(w.type), w)).filter(Boolean).join('');
    return `<section class="ref-section wpt-et-sec" id="s-${esc(sec.id)}"><h2 class="ref-group wpt-et-h">${icon(sec.id)}${esc(sec.title)}</h2>` +
      `<div class="wpt-et-intro"><p>${esc(sec.intro)}</p>${exampleHtml((data.sections || []).find((a) => a.id === sec.id))}</div>` +
      `<div class="wpt-et-head"><span>Block</span><span>Event text</span><span></span></div>${items}</section>`;
  }).join('');
  const ex = EXAMPLE_BLOCKS.map(([cls, c, a]) => `<div class="wpt-et-ev ${cls}"><div>${c.join('')}</div><div>${a.join('')}</div></div>`).join('');
  const menu = [['start', 'Start here', 'start'], ['read', 'Reading event text', 'read'], ...guide.sections.map((x) => [`s-${x.id}`, x.title, x.id]), ...(guide.features ? [['features', guide.features.title, 'features']] : []), ...(guide.ai ? [['ai', guide.ai.title, 'ai']] : [])];
  // Show: Blocks · Text · Both, one setting for the whole page (remembered in this browser), in the side menu and,
  // on phones, in the sticky bar with Jump to.
  const mode = `<div class="wpt-et-mode" role="group" aria-label="Show"><span>Show</span>${[['b', 'Blocks'], ['t', 'Text'], ['both', 'Both']].map(([v, t]) => `<button type="button" data-m="${v}" aria-pressed="${v === 'both'}">${t}</button>`).join('')}</div>`;
  const nav = `<nav class="wpt-et-nav" aria-label="On this page">${mode}<b>On this page</b>${menu.map(([id, t, ic]) => `<a href="#${esc(id)}">${icon(ic)}<span>${esc(t)}</span></a>`).join('')}</nav>`;
  const bar = `<div class="wpt-et-bar"><select class="wpt-et-jump" aria-label="Jump to"><option value="">Jump to…</option>${menu.map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join('')}</select>${mode}</div>`;
  const start = `<section id="start" class="wpt-et-top"><h2 class="wpt-et-h">${icon('start')}Start here</h2><ul class="wpt-et-list">${guide.start.map((x) => `<li><b>${esc(x.title)}.</b> ${esc(x.text)}</li>`).join('')}</ul>` +
    `<h3>The same app, two ways</h3><p>On the Events tab, <b>Blocks / Text</b> shows the same app as text (at Level 4). It's how your app would look written as code. You build with blocks; the text is for reading, and to get used to code.</p>` +
    `<div class="wpt-et-ex"><div class="wpt-et-sheet" aria-label="As blocks">${ex}</div><pre class="wpt-et-md" aria-label="As event text">${esc(EXAMPLE_TEXT)}</pre></div></section>` +
    `<section id="read" class="wpt-et-top"><h2 class="wpt-et-h">${icon('read')}Reading event text</h2><ul class="wpt-et-list">${RULES.map(([t, d]) => `<li><b>${t}.</b> ${d}</li>`).join('')}</ul></section>`;
  const main = `<header class="top"><a class="crumb" href="../">← Open App Builder</a><h1>Blocks and event text</h1>` +
    `<p class="lede">Every App Builder block: what it does, how it looks as a block and as event text, and a <b>Try it</b> app to play with. Event text is how the Text view shows your app: a step closer to code.</p></header>` +
    `<div class="wpt-et-wrap" data-mode="both">${nav}<div class="wpt-et-main">${bar}${start}` +
    `<h2 class="wpt-et-all">Every block</h2><p>Grouped by what you want to do. <b>Try it</b> opens a small working app that uses the block in App Builder, as your own copy to run and change. To test yourself, choose <b>Show: Blocks</b> or <b>Text</b>, say what the hidden side should be, then click it to check.</p>` +
    `<input type="search" id="ref-search" class="ref-search" placeholder="Search: a block, a word or a sign, such as clicked, list or +=" aria-label="Search the blocks">` +
    `<p id="ref-none" class="lede" hidden></p><div id="wpt-et-list">${sections}</div>${featuresHtml(guide.features)}${aiHtml(guide.ai)}` +
    `<p class="wpt-et-foot">The blocks, their event text and the Try it apps come from App Builder ${esc(data.appBuilder)} itself (event text "${esc(data.eventText)}"), so they show exactly what App Builder does.</p></div></div>` +
    `${SCRIPT}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Blocks and event text · App Builder</title>
<meta name="description" content="Every App Builder block: what it does, as a block and as event text, with a Try it app.">
<style>${PAGE_CSS}${EVENT_TEXT_GUIDE_CSS}</style>
</head>
<body>
<div class="wrap">${main}</div>
</body>
</html>
`;
}

