# Site Builder lesson audit, 23 December 2026

## Where it's up to

**Finished.** The fixes are live in the tool (0.40.2) and the lessons.

Original audit: both routes completed. Matthew approved the fixes; see the follow-up below. No clips, merge or publish.

All six lessons reached All done, including all 31 in-tool steps. No named control on the tested routes was unreachable. The biggest risks are a file learners cannot find and an experiment they can pass without performing.

## Findings in severity order

### High

1. **Lesson 6 accepts a name that breaks the later file task.** In *Change the colours*, name the new page Trips instead of About. Add the Hero, change the colours and answer the question. Site Builder marks the step done. Share → Export website produces `index.html` and `trips.html`. The later task *Change it by hand* tells the learner to open `about.html`, which does not exist. With About, both files exist and both buttons turn purple after changing the exported CSS in memory.

2. **Lesson 3 can award “Spell it wrong” without the experiment.** In *What's inside a component?*, wrap the heading and sentence in a plain section. At *Give it a class*, press Next before adding the class. Press Back, add `class="hero"`, answer and continue. *Spell it wrong* now says “2 of 3 done”. Selecting “The words stayed, the look went” completes it without ever typing `heroo`. On the straight route the guide correctly asks for the typo and then the repair. The ordered check remembers the plain section seen on the early visit.

### Medium

3. **Lesson 3's feedback assumes a coloured banner.** Follow Lesson 2's instruction to choose Editorial. In *Give it a class*, the feedback for “Nothing changed” tells learners to look at the colour behind the words. Chromium reports a transparent background. The spacing changes, but the colour cue cannot help them. The later example uses light blue and the feedback again refers to the box's colour.
4. **Lesson 2 accepts the wrong tab name.** Name the new page Trips. *Start a new page* ticks with only Home and Trips present. *Look underneath* and *Make it yours* ask learners to select Built. They can use Trips if they realise it is the same page.
5. **Lesson 2 ticks the picture too soon.** In *Add the first three parts*, type the heading and sentence, then press Image. Done appears before choosing the picture on the right. The test deliberately pauses here before choosing the matching forest picture.

### Lower severity

6. **Instructions extend below the panel on 18 of 31 steps.** At 1366 × 650, the largest overflow was 328 pixels in *Spell it wrong*. The table counts a step once if the words or an inline question extended below the panel in any sampled state on the straight route. It includes text below the current instruction. The next action was never completely hidden in the sampled numbered lists.

| Lesson | Steps with overflow | Largest overflow |
| --- | --- | --- |
| Type your first page | 3 of 6 | Lose a closing tag, 89 px |
| Same page, two ways | 1 of 7 | Choose a look, 81 px |
| What's inside a component? | 5 of 6 | Spell it wrong, 328 px |
| Improve a page | 4 of 6 | Add a list, 111 px |
| Improve your own site | 2 of 3 | Answer another question, 159 px |
| One change, whole site | 3 of 3 | Change the colours, 153 px |

7. **“Try Editorial” falls below the screen.** Open Style in *Choose a look*. The orange outline around the styles reaches the bottom edge. The label is off screen, although Editorial is visible and clickable.

Two other guide warnings cleared when following the instructions. In Lesson 3, opening Code reveals the section marker. In Lesson 4, scrolling down to the cards reveals the marker on Grow. Neither stopped the walkthrough.

## Evidence and limits

- Site Builder 0.40.0 from tools main `6b8d669`, audit `c9c89c6`, tutorials `c2f5446`. Local Chromium, 1366 × 650. The [plan](lesson-audit.md) includes reproduction commands.
- The straight route produced 23 observations. The skip route produced 27. Both include repeated layout warnings and guide observations. The seven findings above group related observations across the two runs.
- Both routes used the same saved project across lessons 1, 2, 3 and 5. File → Open restored the downloaded first project in a fresh session. Lessons 4 and 6 used Bush Club.
- Skipped ahead and returned before each of the 25 non-final steps. Fresh starts checked 10 prerequisite links and 24 unfinished-step links. Each opened its intended step. All three lessons expecting previous work offered an example when none was present.
- Of the eight steps outside Site Builder, the export exercise was checked by reading the ZIP, changing the CSS in memory and rendering both files. The other seven involve choosing a topic, three predictions, planning on paper and two independent checks. The audit inventories these without grading them. The visitor question uses a simulated answer. This was not a trial with students.
- The audit uses a representative path and selected alternatives. It does not test every possible page, order or browser. Guide checks sample settled states. An initial absence is reported for review. The self-test detected a changed label, an invisible guide and a broken return control.

## Fixes (23 December, Matthew approved)

- 1 and 4: exact About and Built names in the lesson checks and guides; wrong names stay incomplete.
- 2: require the actual `heroo` class on a closed section, not merely the absence of `hero`.
- 3: refer to spacing around the words, including on Editorial; the CSS example is explicitly illustrative.
- 5: adding Image is not enough. Selecting a picture (even the default) completes the picture action.
- 6 and 7: widen the lesson panel on larger screens, scroll to the current instruction when needed, and keep the guide label within the viewport. Long instructions may still need scrolling; the panel retains its status and navigation.

The three updated lesson files need the compatible builder before publishing. Copies are included here as browser test fixtures. No clips or publish in this batch.

Verification on top of 0.40.1: 200 unit tests and 17 lesson browser tests passed. The two alternate-name probes reported no findings. Tutorial validation and build passed, and the three pages opened in Chromium. A stand-alone Lesson 3 run finished all six steps with no tick or feedback issues; its longest instruction overflow was 157px, so long steps still need scrolling.

After bringing in 0.40.1, the full skip walkthrough completed all 31 tool steps and accounted for all eight outside steps. No false ticks, misleading colour feedback, off-screen label or blocked steps were reported. Nine steps still scroll (maximum 85px on the carry-over route); no next instruction was completely hidden. Two initial guide warnings clear when opening Code or scrolling to Grow, as in the original audit. The full straight run before 0.40.1 timed out opening Lesson 3 after 22 steps; standalone Lesson 3 and the full skip run succeeded. Safari, iPad and real students remain untested.
