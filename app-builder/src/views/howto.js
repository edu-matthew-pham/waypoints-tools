// Create › How-to: show people how to use your app (edu/howto.js says what a script is). The maker writes the script,
// gets it from using the app once, or from their own AI chat; it's tried in the app as they type; Play shows it in the
// app; and the written steps can be copied. Saved in the app as project.howto, so it goes wherever the app goes.
import { h } from '../ui/dom.js';
import { S, hooks } from '../state.js';
import { modal } from '../ui/sheet-dialogs.js';
import { copyText } from '../ui/event-text-view.js';
import { createHowtoPlayer } from '../ui/howto-player.js';
import { recordHowto, whyNoRecording, fileName } from '../ui/howto-record.js';
import { createVoice, VOICES } from '../ui/howto-voice.js';
import { listenForSteps, addStep } from '../edu/test-recorder.js';
import { checkHowto, problemsForAi, writtenSteps, writtenText, draftScript, worthKeeping, howtoPrompt } from '../edu/howto.js';

const WAIT = 400; // ms after the last edit before the script is tried (and saved)
const EXAMPLE = 'Video: Add some minutes\n\nSay: Type how long you practised.\n- Type "25" in MinutesInput\nSay: Click Save.\n- Click SaveButton\n- Point to TotalText\n\nExpect:\n- The screen shows "25"';

export function initHowto(root) {
  let active = false, timer = null, checked = { videos: [], problems: [] }, key = null, which = 0, recording = null, filming = false, making = false, quit = false, url = null; // recording: using the app once; filming: making the video; making: the AI voice
  const box = h('textarea', { class: 'howto-script', spellcheck: 'false', 'aria-label': 'How-to script', 'data-ab': 'howto-script', placeholder: EXAMPLE });
  const status = h('div', { class: 'howto-check', role: 'status', 'data-ab': 'howto-check' });
  const player = createHowtoPlayer({ onState: (on) => { playBtn.textContent = on ? '■ Stop' : '▶ Play'; } });
  const btn = (ab, label, title, onclick, cls = 'btn') => h('button', { class: cls, type: 'button', 'data-ab': 'howto-' + ab, title, onclick }, label);
  const useBtn = btn('use', '● Use the app once', 'Use your app as you would show someone: what you do becomes the steps', () => (recording ? useEnd() : useStart()));
  const askBtn = btn('ask', 'Ask an AI chat', 'Copy a prompt for an AI chat you’re allowed to use', askAi);
  const pasteBtn = btn('paste', 'Paste the reply', 'Paste the script an AI chat wrote', pasteReply);
  const playBtn = btn('play', '▶ Play', 'Play the script in your app', () => (player.playing ? player.stop() : playIt()), 'btn primary');
  const tip = h('p', { class: 'howto-tip' }), stopBtn = btn('record-stop', '■ Stop recording', 'Stop, and save nothing', () => { quit = true; player.stop(); });
  // while it records, the app is alone on a layer over the page, so nothing covers it; Stop is outside the picture
  const layer = h('div', { class: 'howto-layer' }, player.el, tip, stopBtn);
  const cannot = whyNoRecording();
  const filmBtn = btn('record', '● Record a video', cannot || 'Play it and save it as a video. It’s made on this computer and not sent anywhere', film);
  const ai = createVoice();
  const voice = h('select', { class: 'ctl', 'data-ab': 'howto-voice', onchange: () => { player.stop(); note.textContent = ''; drawResults(); } },
    h('option', { value: '' }, 'Captions only'), cannot ? null : h('option', { value: 'mic' }, 'My own voice'),
    h('optgroup', { label: 'An AI voice' }, VOICES.map(([id, name]) => h('option', { value: id }, name))));
  const voiceRow = h('label', { class: 'howto-voice' }, h('span', {}, 'Voice'), voice);
  const makeBtn = btn('voice-make', '', 'Make every line first. Then play it or record it', () => (making ? ai.stop() : makeVoice()));
  const voiceTip = h('p', { class: 'hint', 'data-ab': 'howto-voice-tip' }, 'Make the voice first, then play or record. The first time, it downloads about 115 MB from huggingface.co and cdn.jsdelivr.net, and your browser keeps it. Your words stay on this computer.');
  const result = h('div', { class: 'howto-card', hidden: true, 'data-ab': 'howto-result' });
  const pick = h('select', { class: 'ctl', 'aria-label': 'Which how-to', 'data-ab': 'howto-pick', onchange: () => { which = +pick.value; player.stop(); drawResults(); } });
  const note = h('p', { class: 'muted small', 'data-ab': 'howto-note', role: 'status' });
  const steps = h('ol', { class: 'howto-steps', 'data-ab': 'howto-steps' });
  const copyBtn = btn('copy', 'Copy the steps', 'Copy the written steps, for a help page or a handout', async () => { said(copyBtn, await copyText(writtenText(S.project, checked.videos[which]))); });
  const written = h('div', { class: 'howto-card' }, h('h3', {}, 'Written steps'), h('p', { class: 'hint' }, 'The same how-to in words, for a help page or a handout.'), steps, copyBtn);
  root.append(
    h('p', { class: 'hint' }, 'Show people how to use your app. Say: lines are captions, and the steps are the ones your tests use. It plays in a fresh copy of your app, so it never changes what your app remembers.'),
    h('div', { class: 'howto-cols' },
      h('div', { class: 'howto-write' }, h('div', { class: 'tests-tools' }, useBtn, askBtn, pasteBtn), box, status, written),
      h('div', { class: 'howto-show' }, layer, h('div', { class: 'tests-tools' }, playBtn, pick, filmBtn, voiceRow, makeBtn), voiceTip, cannot ? h('p', { class: 'muted small', 'data-ab': 'howto-cannot' }, cannot) : '', note, result)));

  function said(b, ok) { const was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = ok ? 'Copied' : 'Couldn’t copy here'; setTimeout(() => { b.textContent = was; }, 1800); }
  function save() {
    clearTimeout(timer); timer = null;
    const text = box.value.replace(/\s+$/, '');
    if ((S.project.howto || '') !== text) { if (text) S.project.howto = text; else delete S.project.howto; hooks.commit('howto'); } // commit draws this tab again
    else check();
  }
  const setText = (text) => { box.value = text; which = 0; save(); };
  box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, WAIT); });
  box.addEventListener('blur', () => { if (timer) save(); });

  function check() {
    const now = JSON.stringify(S.project);
    if (now === key) return;
    key = now;
    player.stop();
    checked = checkHowto(S.project);
    if (which >= checked.videos.length) which = 0;
    if (!recording) showStart();
    drawResults();
  }
  function showStart() { player.start(S.project); player.say(checked.videos[which]?.title || ''); }
  function drawResults() {
    const { videos, problems } = checked, ready = videos.length > 0 && !problems.length;
    status.className = 'howto-check' + (problems.length ? ' bad' : ready ? ' ok' : '');
    if (problems.length) {
      const fix = btn('fix', 'Copy the problems for the AI chat', 'Paste them into the chat that wrote the script', async () => { said(fix, await copyText(problemsForAi(problems))); });
      status.replaceChildren('Fix these before you play it:', h('ul', {}, problems.map((p) => h('li', {}, `Line ${p.line}: ${p.message}.`))), ...(aiOn() ? [fix] : []));
    } else status.replaceChildren(ready ? '✓ Works in your app. Every step was tried just now.' : 'Nothing to play yet. Use the app once to get a first script, or write one.');
    const need = ready && aiVoice() ? ai.missing(captions(), voice.value).length : 0;
    playBtn.disabled = !recordingOff() || !ready || making;
    filmBtn.disabled = !!cannot || playBtn.disabled || filming || need > 0;
    makeBtn.hidden = !need && !making;
    makeBtn.disabled = !recordingOff() || filming;
    makeBtn.textContent = making ? '■ Stop' : 'Make the voice';
    voiceTip.hidden = makeBtn.hidden || making;
    pick.hidden = videos.length < 2;
    pick.replaceChildren(...videos.map((v, i) => h('option', { value: String(i), selected: i === which }, v.title)));
    const v = videos[which];
    written.hidden = !v?.items.length;
    steps.replaceChildren(...(v ? writtenSteps(S.project, v) : []).map((x) => h('li', {}, x)));
    askBtn.hidden = pasteBtn.hidden = !aiOn();
  }
  const aiOn = () => (S.rf?.level ?? 4) >= 4; // where Create with text / AI is offered
  const recordingOff = () => !recording;
  const aiVoice = () => (voice.value && voice.value !== 'mic' ? voice.value : '');
  const captions = () => (checked.videos[which]?.items || []).filter((s) => s.op === 'say').map((s) => s.text);

  // ---------- an AI voice ----------
  async function makeVoice() {
    if (timer) save();
    if (!checked.videos[which] || checked.problems.length) return;
    player.stop();
    making = true; lockWhile(true); drawResults();
    try {
      const all = await ai.make(captions(), aiVoice(), (news) => { note.textContent = news; });
      note.textContent = all ? 'The voice is ready. Play it to hear it.' : 'Stopped. The lines already made are kept.';
    } catch (e) { note.textContent = e.said ? e.message : `The voice couldn’t be made: ${e.message}.`; } finally { making = false; lockWhile(false); if (active) drawResults(); }
  }

  async function playIt() {
    note.textContent = '';
    if (timer) save();
    const video = checked.videos[which];
    let audio = null;
    try {
      if (aiVoice() && !ai.missing(captions(), aiVoice()).length) audio = new AudioContext(); // made on the click, or it stays silent
      const sounds = audio && await ai.sounds(captions(), aiVoice());
      await player.play(S.project, video, sounds ? { sounds, audio, out: audio.destination } : null);
    } catch (e) { note.textContent = `It stopped: ${e.message}.`; } finally { audio?.close(); }
  }

  // ---------- record a video ----------
  const lockWhile = (on) => { for (const b of [useBtn, askBtn, pasteBtn, box, pick, voice]) b.disabled = on; };
  async function film() {
    if (timer) save();
    const video = checked.videos[which];
    if (filming || !video || checked.problems.length) return;
    filming = true; quit = false;
    clearResult();
    lockWhile(true); drawResults();
    player.stop(); layer.classList.add('on'); showStart();
    note.textContent = '';
    const mine = voice.value === 'mic', id = aiVoice();
    tip.textContent = mine ? 'Choose This tab, then read the captions aloud as they come up.' : id ? 'Choose This tab when the browser asks. The voice goes into the video, so you won’t hear it now.' : 'Choose This tab when the browser asks.';
    stopBtn.focus();
    try {
      const sounds = id ? ai.sounds(captions(), id) : null; // not waited for yet: the browser only asks straight after a click
      const made = await recordHowto({ el: player.el, mic: mine, speech: !!id, play: async (way) => {
        const lines = await sounds;
        if (id && !lines) throw Object.assign(new Error('The voice needs making again.'), { said: true });
        return quit || !active ? false : player.play(S.project, video, way && lines ? { ...way, sounds: lines } : null);
      }, halt: () => player.stop() });
      if (!active) return;
      note.textContent = made ? '' : 'Stopped, so nothing was saved.';
      if (made) showResult(made, video.title);
    } catch (e) { note.textContent = e.said ? e.message : `It couldn’t record: ${e.message}.`; } finally { filming = false; layer.classList.remove('on'); lockWhile(false); if (active) drawResults(); }
  }
  function showResult({ blob, type }, title) {
    url = URL.createObjectURL(blob);
    const name = fileName(title, type);
    result.replaceChildren(h('h3', {}, 'Your video'), h('video', { src: url, controls: '', playsinline: '', 'aria-label': title, 'data-ab': 'howto-video' }),
      h('p', { class: 'hint' }, `${(blob.size / 1e6).toFixed(1)} MB. It isn’t kept in your app: download it before you leave this tab or record again.`),
      h('a', { class: 'btn primary', href: url, download: name, 'data-ab': 'howto-download' }, 'Download the video'));
    result.hidden = false;
    result.scrollIntoView({ block: 'nearest' });
  }
  function clearResult() { if (url) URL.revokeObjectURL(url); url = null; result.hidden = true; result.replaceChildren(); }

  // ---------- use the app once ----------
  function useStart() {
    if (timer) save();
    player.stop();
    recording = { steps: [], skipped: new Set() };
    const rt = player.start(S.project);
    player.say('Use your app as you would show someone');
    useBtn.textContent = '■ Done';
    askBtn.disabled = pasteBtn.disabled = box.disabled = true;
    drawResults();
    const show = () => {
      note.textContent = [recording.steps.length ? `Written down: ${recording.steps.length} ${recording.steps.length === 1 ? 'step' : 'steps'}. Press Done when you’ve finished.` : 'Click and type in your app. What you do is written down.',
        recording.skipped.size ? `Not written down (no step says these yet): ${[...recording.skipped].join(', ')}.` : ''].filter(Boolean).join(' ');
    };
    listenForSteps(rt, {
      onStep: (line, inst) => { if (recording && worthKeeping(S.project, line, inst)) { addStep(recording.steps, line); show(); } },
      onSkip: (what) => { if (recording) { recording.skipped.add(what); show(); } },
    });
    show();
    player.focus();
  }
  function useEnd() {
    const done = recording.steps;
    recording = null;
    useBtn.textContent = '● Use the app once';
    askBtn.disabled = pasteBtn.disabled = box.disabled = false;
    note.textContent = '';
    if (done.length) {
      // a how-to that's already there is kept: the new one goes under it
      const was = box.value.replace(/\s+$/, ''), n = was ? checked.videos.length : 0;
      box.value = (was ? was + '\n\n' : '') + draftScript(S.project, done, n ? `My how-to ${n + 1}` : 'My how-to');
      save();
      which = Math.max(0, checked.videos.length - 1);
      note.textContent = `Now reword the captions${aiOn() ? ', or ask an AI chat to' : ''}.`;
    }
    showStart();
    drawResults();
  }

  // ---------- the maker's own AI chat: copy out, paste back ----------
  function askAi() {
    if (timer) save();
    const goal = h('input', { type: 'text', class: 'ctl', 'data-ab': 'howto-goal', placeholder: 'e.g. how to record a delivery' });
    const out = h('textarea', { class: 'ai-preview', rows: 10, readonly: '', 'aria-label': 'The prompt', 'data-ab': 'howto-prompt' });
    const fill = () => { out.value = howtoPrompt(S.project, { goal: goal.value, script: box.value }); };
    goal.addEventListener('input', fill); fill();
    const copy = btn('prompt-copy', 'Copy prompt', '', async () => { said(copy, await copyText(out.value)); }, 'btn primary');
    modal('Ask an AI chat for a script', h('div', {},
      h('p', { class: 'muted small' }, 'Copy this into an AI chat you’re allowed to use, then paste its reply here with Paste the reply. The prompt has your whole app in it, with its starting data, so check for anything private first.'),
      h('label', { class: 'ai-lbl' }, 'What should it show?', goal), out), copy);
    goal.focus();
  }
  function pasteReply() {
    const reply = h('textarea', { class: 'ai-preview', rows: 12, 'aria-label': 'The reply', 'data-ab': 'howto-reply', placeholder: 'Video: …' });
    const use = btn('reply-use', 'Use this script', '', () => {
      const m = reply.value.match(/```[^\n]*\n([\s\S]*?)```/), text = (m ? m[1] : reply.value).trim(); // just the code block, if it has one
      if (!text) { reply.focus(); return; }
      close(); setText(text);
    }, 'btn primary');
    const { close } = modal('Paste the reply', h('div', {}, h('p', { class: 'muted small' }, `The script is tried in your app straight away.${box.value.trim() ? ' It takes the place of the one you have (Undo brings that back).' : ''}`), reply), use);
    reply.focus();
  }

  return {
    render(source) {
      if (!active) return;
      if (source !== 'howto' && document.activeElement !== box && !timer && !recording) box.value = S.project.howto || '';
      if (!recording) check();
    },
    activate() { active = true; key = null; this.render(); },
    deactivate() { if (recording) { recording = null; useBtn.textContent = '● Use the app once'; askBtn.disabled = pasteBtn.disabled = box.disabled = false; note.textContent = ''; } if (timer) save(); active = false; ai.stop(); player.end(); clearResult(); },
  };
}
