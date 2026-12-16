// Unit tests for tools/check-app.mjs and the portable single-file checker.mjs bundle (ROADMAP §9 step 3, §17)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TOOL = fileURLToPath(new URL('../tools/check-app.mjs', import.meta.url));
const PORTABLE = fileURLToPath(new URL('../checker.mjs', import.meta.url));

const VALID_APP = `# App Clicker

- variable score = 0

# Screen Home

- Out: text "Score: 0"; x: 20; y: 20; width: 200; height: 32
- AddBtn: button "+5"; x: 20; y: 70; width: 120; height: 44

## AddBtn clicked
- score += 5
- Out.text = "Score: {score}"
`;

const BAD_APP = `# App Broken

# Screen Home

## Home clicked
- NotARealAction
`;

for (const [label, script] of [['tools/check-app.mjs', TOOL], ['portable checker.mjs', PORTABLE]]) {
  test(`${label}: validates and simulates --click with --json`, () => {
    const out = execFileSync(process.execPath, [script, '-', '--click', 'AddBtn', '--click', 'AddBtn', '--json'], {
      input: VALID_APP, encoding: 'utf8',
    });
    const r = JSON.parse(out);
    assert.equal(r.ok, true);
    assert.equal(r.app, 'Clicker');
    assert.equal(r.variables.score, 10);
    assert.equal(r.texts.Out, 'Score: 10');
  });

  test(`${label}: exits non-zero and reports line errors on invalid Event Text`, () => {
    let err = null;
    try {
      execFileSync(process.execPath, [script, '-', '--json'], { input: BAD_APP, encoding: 'utf8' });
    } catch (e) { err = e; }
    assert.ok(err, 'expected non-zero exit');
    assert.equal(err.status, 1);
    const r = JSON.parse(err.stdout);
    assert.equal(r.ok, false);
    assert.ok(r.errors.length >= 1);
    assert.ok(r.errors.some((e) => /NotARealAction/.test(e.text) && e.line === 6), 'the bad action is reported with its line number');
  });
}
