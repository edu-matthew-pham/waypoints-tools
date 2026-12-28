import { fields, form, ideaFields, ideaForm, report, cloudLink, historyOfPresses } from './model.js';

function browserFamily() {
  const ua = navigator.userAgent;
  for (const [pattern, name] of [[/Edg/, 'Edge'], [/Firefox|FxiOS/, 'Firefox'], [/Chrom|CriOS/, 'Chromium'], [/Safari/, 'Safari']]) {
    if (pattern.test(ua)) return name;
  }
  return '';
}

// What each window says and sends. The rest is shared, so both follow the same rules.
const PROBLEM = {
  title: 'Report a problem', names: fields, form, second: 'result', copy: 'Copy report', copied: 'Report',
  intro: 'In class? Ask your teacher to send it. Leave out names and email addresses.',
  end: 'Opening the form shares these details with Google. Press Submit there to send the report. If it’s blocked, use Copy report.',
};
const IDEA = {
  title: 'Suggest an idea', names: ideaFields, form: ideaForm, second: 'now', copy: 'Copy idea', copied: 'Idea',
  intro: 'In class? Ask your teacher to send it. Leave out names, email addresses and your school.',
  end: 'Opening the form shares these details with Google. Press Submit there to send your idea. We don’t ask who you are, so we can’t reply, and not every idea can be built. If the form is blocked, use Copy idea.',
};

// Nothing is recorded for an idea: it sends what's typed, the tool and its version.
export function suggester({ tool, version }) {
  return ideaForm && (() => review(IDEA, { tool, version }));
}

// No listeners or recording until the form is configured.
export function reporter({ tool, version, attribute, lesson, share }) {
  if (!form) return null;
  const commands = historyOfPresses();
  let error = '';
  window.addEventListener('error', () => { error = 'SCRIPT_ERROR'; });
  window.addEventListener('unhandledrejection', () => { error = 'UNHANDLED_PROMISE'; });
  document.addEventListener('click', e => {
    const button = e.target.closest?.('button');
    if (button && !button.disabled) commands.press(button.getAttribute(attribute));
  }, true);
  return () => {
    const context = lesson();
    review(PROBLEM, { tool, version, browser: browserFamily(), size: innerWidth + ' × ' + innerHeight,
      lesson: context?.title, step: context?.step, error }, commands.list(), share);
  };
}

// Without share, there's no offer to include a link to their work.
function review(kind, details, recent = [], share = null) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', kind.title);
  dialog.className = 'problem-report';
  // Static markup only. All variable content is set through textContent or value.
  dialog.innerHTML = `
    <style>
      dialog.problem-report { box-sizing:border-box; width:min(94vw,620px); max-height:94dvh; padding:0; border:none;
        background:white; color:#19314a; border-radius:14px; font:inherit; overflow:auto; line-height:1.35 }
      .problem-report::backdrop { background:#10244080 }
      .problem-report section { display:grid; gap:9px; padding:16px 20px 4px }
      .problem-report h2, .problem-report p { color:inherit; margin:0 }
      .problem-report label { display:block; font-weight:600 }
      .problem-report textarea,.problem-report input[type=url] { display:block; box-sizing:border-box; width:100%; padding:6px;
        font:inherit; font-weight:400; color:inherit; background:white; border:1px solid #93a9bc; border-radius:6px; resize:vertical }
      .problem-report button { border:1px solid #93a9bc; border-radius:7px; padding:6px 9px; font:inherit;
        background:white; color:#134e86; cursor:pointer; white-space:normal; height:auto; overflow-wrap:anywhere }
      .problem-report button:disabled { opacity:.55; cursor:default }
      .problem-report .tags button { margin:3px 5px 0 0; background:#edf5fc; padding:3px 6px }
      .problem-report .work { padding:8px; background:#fff4dc; color:#623e08; border-radius:6px }
      .problem-report footer { position:sticky; bottom:0; display:flex; flex-wrap:wrap; gap:8px; background:white; padding:12px 20px }
      .problem-report footer button:first-child { margin-right:auto }
      .problem-report footer button:last-child { background:#145897; color:white }
      .problem-report [hidden] { display:none!important }
      .problem-report :focus-visible { outline:3px solid #2775bf; outline-offset:2px }
    </style>
    <section>
      <h2>${kind.title}</h2>
      <p>${kind.intro}</p>
      <label>${kind.names.goal}<textarea rows="2" name="goal" autofocus></textarea></label>
      <label>${kind.names[kind.second]}<textarea rows="2" name="${kind.second}"></textarea></label>
      <div class="tags"><strong>Details to include</strong> · Press × to leave anything out.<br></div>
      <div class="tags" hidden><strong>Last few things pressed</strong><br></div>
      <div class="work">
        <label><input type="checkbox" name="include"> Include a link to my work</label>
        Anyone with access can open a copy. Check for names or photos first.
        <div hidden>
          <label><input type="checkbox" name="paste"> Use a Drive or OneDrive link instead</label>
          <label hidden>Link to your work<input type="url" autocomplete="off"></label>
          <details hidden><summary>See the full link</summary><textarea aria-label="Full link" readonly rows="3"></textarea></details>
        </div>
      </div>
      <p>${kind.end}</p>
      <p role="status"></p>
      <textarea aria-label="${kind.copied} to copy" rows="5" readonly hidden></textarea>
    </section>
    <footer><button>Cancel</button><button>${kind.copy}</button><button>Open Google Form</button></footer>`;
  const find = selector => dialog.querySelector(selector);
  const [cancel, copy, open] = dialog.querySelectorAll('footer button');
  const [tags, presses] = dialog.querySelectorAll('.tags');
  const [goal, second, full, backup] = dialog.querySelectorAll('textarea');
  const [include, paste, url] = dialog.querySelectorAll('input');
  const status = find('[role=status]');
  if (!share) find('.work').remove(); // its boxes stay unticked
  let generated = '', request = 0, pending = false;

  function removable(parent, key, value, remove) {
    if (!value) return;
    const button = document.createElement('button');
    button.textContent = (key === 'step' ? 'Step ' : '') + value + ' ×';
    button.setAttribute('aria-label', 'Remove ' + kind.names[key] + ' ' + value);
    button.onclick = () => {
      remove();
      button.remove();
      parent.hidden = !parent.querySelector('button');
      refresh();
    };
    parent.hidden = false;
    parent.append(button);
  }
  for (const [key, value] of Object.entries(details)) removable(tags, key, value, () => delete details[key]);
  recent.forEach((value, i) => removable(presses, 'recent', value, () => { recent[i] = ''; }));

  function snapshot() {
    const work = include.checked ? (paste.checked ? url.value.trim() : generated) : '';
    return report(kind.form, { ...details, goal: goal.value, [kind.second]: second.value, recent: recent.filter(Boolean).join(' → '), work }, kind.names);
  }
  function refresh() {
    backup.hidden = true;
    backup.value = '';
    const { text, href } = snapshot();
    const invalid = include.checked && paste.checked && !cloudLink(url.value.trim());
    open.disabled = pending || invalid || !text || !href || !navigator.onLine;
    status.textContent = pending ? 'Making a link…'
      : invalid ? 'Paste a Drive or OneDrive link, or untick Include a link to my work.'
      : !navigator.onLine ? 'You’re offline. Copy it and save it to send later.'
      : !href ? 'Too long for the form link. Copy it all, or remove a detail.'
      : !text ? 'Add a detail to send.' : '';
  }
  async function chooseWork() {
    const id = ++request;
    generated = full.value = '';
    find('details').hidden = true;
    find('.work div').hidden = !include.checked;
    url.parentElement.hidden = !paste.checked;
    pending = include.checked && !paste.checked;
    refresh();
    if (!pending) return;
    let link;
    try { link = await share(); } catch { /* file-only project or compression failed */ }
    if (id !== request || !dialog.open) return;
    pending = false;
    if (link) {
      generated = full.value = link;
      find('details').hidden = false;
      refresh();
    } else {
      paste.checked = true;
      url.parentElement.hidden = false;
      refresh();
      status.textContent = 'This project needs a file. Paste a Drive or OneDrive link, or untick Include a link to my work.';
    }
  }
  include.onchange = paste.onchange = chooseWork;
  dialog.oninput = refresh;
  dialog.onkeydown = e => e.stopPropagation(); // typing and Undo belong to the report
  cancel.onclick = () => dialog.close();
  copy.onclick = async () => {
    const { text } = snapshot();
    if (!text) return refresh();
    try {
      await navigator.clipboard.writeText(text);
      if (text === snapshot().text) status.textContent = pending ? 'Copied without the link. Copy again when it’s ready.' : kind.copied + ' copied.';
    } catch {
      backup.value = snapshot().text;
      backup.hidden = false;
      backup.focus();
      backup.select();
      status.textContent = 'Press Ctrl+C or Command+C to copy the selected text.';
    }
  };
  open.onclick = () => {
    refresh();
    if (!open.disabled) window.open(snapshot().href, '_blank', 'noopener,noreferrer');
  };
  dialog.onclose = () => {
    window.removeEventListener('online', refresh);
    window.removeEventListener('offline', refresh);
    dialog.remove();
  };
  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);
  document.body.append(dialog);
  refresh();
  dialog.showModal();
}
