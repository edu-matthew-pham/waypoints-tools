// Unit tests for src/core/ai-prompt.js (ROADMAP §17)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSyntaxReference, buildCreatePrompt, extractEmbedBlocks, formatErrorsForAi, attachEmbedPages, hasNoApp } from '../src/core/ai-prompt.js';
import { IDEA_QUESTIONS } from '../src/core/idea-check.js';
import { readEventText } from '../src/core/event-text-read.js';

test('buildSyntaxReference includes Container/Tabs layout syntax, Event Text prop names, and respects extensions + allowEmbed', () => {
  const coreOnly = buildSyntaxReference({ extensions: [], allowEmbed: false });
  assert.match(coreOnly, /container:/i);
  assert.match(coreOnly, /in: ParentName/);
  assert.match(coreOnly, /tab: "TabName"/);
  assert.match(coreOnly, /value: "Submit"/);
  assert.match(coreOnly, /props:.*\bshows\b/);
  assert.doesNotMatch(coreOnly, /props:.*\bsource\b/);
  assert.doesNotMatch(coreOnly, /props:.*\bgridStyle\b/);
  assert.doesNotMatch(coreOnly, /^- chart:/m);
  assert.doesNotMatch(coreOnly, /^- embed:/m);
  assert.doesNotMatch(coreOnly, /playNote|Play note/i);

  const withExt = buildSyntaxReference({ extensions: ['charts', 'music'], allowEmbed: true });
  assert.match(withExt, /^- chart:/m);
  assert.match(withExt, /^- embed:/m);
  assert.match(withExt, /sends/i);
});

test('built-in prompt example parses cleanly with 0 errors and 0 notes', () => {
  const prompt = buildCreatePrompt({ goal: 'Test' });
  const m = prompt.match(/```markdown\n([\s\S]*?)```/);
  assert.ok(m, 'prompt should include a markdown example');
  const read = readEventText(m[1]);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.notes, []);
});

test('the copied prompt asks for its version back, so a reply shows which prompt it answers', () => {
  assert.match(buildCreatePrompt({ goal: 'x', version: '9.9.9' }), /Prompt: App Builder 9\.9\.9/); assert.doesNotMatch(buildCreatePrompt({ goal: 'x' }), /Prompt: App Builder/);
});

test('the prompt shows the right way for each slip ChatGPT made (23 Dec 2026), in its example and in its rules', () => {
  const prompt = buildCreatePrompt({ goal: 'Test' }), example = prompt.match(/```markdown\n([\s\S]*?)```/)[1];
  for (const line of ['label: "Minutes"; takes: "number"', 'minutes = MinutesInput.value', 'Summary.text = "{count(tasks)} tasks', 'Filter TaskCards by "priority" == PriorityFilter.value', 'Add TaskCards.clickedItem.title to todayTasks', '\n### For each row in tasks\n', 'Filter TaskCards by "title" contains FindInput.text', 'tasks[indexOf(tasks, TaskCards.clickedItem)]']) assert.ok(example.includes(line), line);
  const rules = buildSyntaxReference(); // an edit prompt has no example, so the rules say it too
  for (const said of [/What people type in any other box is text/, /`takes: "number"`/, /Give every text input a `label`|Always give it a `label`/, /`\+` only adds numbers/, /is the whole row/, /are headings/, /use one table and Filter/, /Filter \{target\} by "column" == \{value\}/]) assert.match(rules, said);
});

test('buildCreatePrompt enforces Core -> Extensions -> Embed rule and supports New vs Edit modes', () => {
  const noEmbed = buildCreatePrompt({ goal: 'Track habits', device: 'phone', theme: 'dark', extensions: ['charts'], allowEmbed: false });
  assert.match(noEmbed, /Track habits/);
  assert.match(noEmbed, /size: `phone`/);
  assert.match(noEmbed, /theme: `dark`/i);
  assert.match(noEmbed, /Do NOT use `embed`/);
  assert.match(noEmbed, /`charts`/);
  assert.match(noEmbed, /Logic overview.*3–5 bullets/);

  const withEmbed = buildCreatePrompt({ goal: 'Pendulum sim', allowEmbed: true });
  assert.match(withEmbed, /3-layer priority \(Core -> Extensions -> Embed\)/);
  assert.match(withEmbed, /#play=/);
  assert.match(withEmbed, /<!-- embed: MyWidget -->/);

  const parsed = readEventText('# App Counter\n\n- variable n = 0\n\n# Screen Home\n\n- GoBtn: button "Go"\n\n## GoBtn clicked\n- n += 1\n');
  assert.equal(parsed.errors.length, 0);
  const editPrompt = buildCreatePrompt({ goal: 'Add a Reset button', currentProject: parsed.project });
  assert.match(editPrompt, /update an existing App Builder app/i);
  assert.match(editPrompt, /Add a Reset button/);
  assert.match(editPrompt, /# App Counter/);
  assert.match(editPrompt, /Logic overview.*3–5 bullets/);
});

test('a logic overview above Event Text can be pasted with the whole reply', () => {
  const reply = [
    '**Logic overview**',
    '- Pressing Go adds one to the counter.',
    '',
    '```markdown',
    '# App Counter',
    '- variable n = 0',
    '# Screen Home',
    '- GoBtn: button "Go"',
    '// Keep the ``` marker in this note.',
    '## GoBtn clicked',
    '- n += 1',
    '```',
  ].join('\n');
  const { text, embeds } = extractEmbedBlocks(reply);
  assert.doesNotMatch(text, /Logic overview/);
  assert.match(text, /Keep the ``` marker/);
  assert.deepEqual(embeds, []);
  assert.deepEqual(readEventText(text).errors, []);
});

test('extractEmbedBlocks separates named HTML fences and attachEmbedPages wires project.pages', () => {
  const llmReply = [
    '**Logic overview**',
    '- The Home screen shows a gauge from an embedded page.',
    '',
    '```markdown',
    '# App Gauge Demo',
    '',
    '- uploaded page Gauge',
    '',
    '# Screen Home',
    '',
    '- Dial: embed; x: 20; y: 20; width: 300; height: 200; page: "Gauge"',
    '```',
    '',
    '```html',
    '<!-- embed: Gauge -->',
    '<!doctype html><html><body><svg id="g"></svg></body></html>',
    '```',
  ].join('\n');

  const { text, embeds } = extractEmbedBlocks(llmReply);
  assert.equal(embeds.length, 1);
  assert.equal(embeds[0].name, 'Gauge');
  assert.match(embeds[0].html, /<svg id="g">/);
  assert.match(text, /# App Gauge Demo/);

  const read = readEventText(text);
  assert.equal(read.errors.length, 0);
  attachEmbedPages(read.project, embeds);
  assert.equal(read.project.pages.length, 1);
  assert.equal(read.project.pages[0].name, 'Gauge');
  assert.ok(read.project.pages[0].data.startsWith('data:text/html;charset=utf-8,'));
});

test('formatErrorsForAi lists line numbers, offending lines and messages', () => {
  const msg = formatErrorsForAi(
    [{ line: 7, text: '- FooBar', message: 'I cannot read this action.' }],
    [{ line: 9, text: 'Set Total text to "Hi"', fix: 'Total.text = "Hi"' }],
  );
  assert.match(msg, /Line 7: `- FooBar` — I cannot read this action\./);
  assert.match(msg, /Line 9: `Set Total text to "Hi"` → `Total\.text = "Hi"`/);
});

test('agent testing instructions are opt-in and cover browser, checker, and chat-only fallback', () => {
  const off = buildCreatePrompt({ goal: 'Counter' });
  assert.doesNotMatch(off, /agent=1|checker\.mjs|Agent testing \(/);
  const on = buildCreatePrompt({ goal: 'Counter', agentTesting: true });
  assert.match(on, /https:\/\/tools\.learningwaypoints\.com\/app-builder\/\?agent=1/);
  assert.match(on, /AppBuilder\.agent\.validate\(reply\)/);
  assert.match(on, /AppBuilder\.agent\.test\(/);
  assert.match(on, /https:\/\/tools\.learningwaypoints\.com\/app-builder\/checker\.mjs/);
  assert.match(on, /node checker\.mjs app\.md --json/);
  assert.match(on, /never click Apply changes/);
  assert.match(on, /Never claim tests you did not execute/);
  assert.match(on, /complete paste-ready Event Text/);
  const currentProject = readEventText('# App My App\n# Screen Home').project;
  assert.match(buildCreatePrompt({ currentProject, agentTesting: true }), /AppBuilder\.agent\.getProject\(\)/);
});

test('the answers about the idea go into a new app’s prompt, and never into an edit', () => {
  for (const q of IDEA_QUESTIONS) for (const a of q.answers) {
    const prompt = buildCreatePrompt({ goal: 'Track jobs', answers: { [q.id]: a.id } });
    assert.ok(prompt.includes(`## How it will be used\n- ${a.forAi}\n`), `${q.id}: ${a.id}`);
  }
  const none = buildCreatePrompt({ goal: 'Track jobs' });
  assert.doesNotMatch(none, /How it will be used/); assert.match(none, /## If part of the idea won't work/); assert.match(none, /Don't ask questions first/);
  const { project } = readEventText('# App Counter\n\n- variable n = 0\n\n# Screen Home\n\n- GoBtn: button "Go"\n\n## GoBtn clicked\n- n += 1\n');
  assert.doesNotMatch(buildCreatePrompt({ goal: 'x', currentProject: project, answers: { who: 'people' } }), /How it will be used|If part of the idea/);
});

test('a reply that is only questions has no app in it', () => {
  for (const t of ['Before I build it:\n\n1. Who will use it?\n2. Phone or computer?', '## A few questions\n- Does your app need sharing?']) assert.ok(hasNoApp(t), t);
  for (const t of ['# App Jobs', 'Here it is\n\n#App Jobs', '# Screen Home\n- A: button', '# All screens\n', '# Function Go()']) assert.ok(!hasNoApp(t), t);
});
