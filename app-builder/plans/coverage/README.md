# Can App Builder handle everyday work?

## Where it's up to

2 January 2027. Matthew asked for an audit that several chats can share. The [100 briefs](briefs.md) and method are proposed. Current assignments, evidence checkpoints and next actions are in [COORDINATION.md](COORDINATION.md). This is research only. Feature priorities will follow the evidence.

Use App Builder 2.105.0 at `9ebe76ce06775a575f237faa774c516439c24d63` for round one, including companion tools at that commit. Assess that checkout separately from the current branch used for writing reports. This keeps results comparable while development continues. Record newer features separately for a later retest.

## Who does what

One coordinator at a time. Follow [ORCHESTRATING.md](../../../ORCHESTRATING.md). Each worker owns one letter, ten briefs and one report. A chat can take another letter after finishing. Suggested first wave A, B and G covers a range of difficulty. Compare A05 and B01 before sending C–F and H–J in manageable waves. Compare H06 against both later.

| Batch | Domains | Report under this folder |
|---|---|---|
| A | Café, retail | A.md |
| B | Personal services, equipment hire | B.md |
| C | Trades, property | C.md |
| D | Professional services, events | D.md |
| E | Agriculture, manufacturing | E.md |
| F | Volunteers, creative services | F.md |
| G | Teacher assessment, independent practice | G.md |
| H | Classroom organisation, school coordination | H.md |
| I | STEM, humanities and languages | I.md |
| J | Project learning, tutoring | J.md |

### Claiming and resuming

1. Check the report on main, all PR states and branches named `coverage-a` through `coverage-j`. Check recent handoffs too. If the plan PR is still open, use `app-builder-coverage-plan` as the base and PR target. Otherwise use main once it contains the plan. Stop if neither has it.
2. The coordinator assigns a letter once. The worker claims it by creating its unique branch remotely before scoring. If it exists, check the owner and last handoff before resuming. Never reset it or assume inactivity means abandonment.
3. Push the report header immediately and open a draft PR. Start with “Where it's up to”, batch, AI if known, date, baseline SHA, IDs completed, next ID and any blocker. Update it after each group of five and before pausing. Mark ready for review after ten. Save any synthetic fixture needed to reproduce a result in the report itself (or record exact commands and inputs). Do not leave essential evidence only in a chat or temporary checkout. Keep the shared index and AGENTS updates with the coordinator to avoid ten competing edits. Keep all private information out of this public repo.
4. The coordinator maintains COORDINATION.md after assignments, reviews, changes of plan and pauses. A new coordinator reads it and checks current report branches and PRs before acting. Include completed but unmerged work. Flag an assignment without a branch as unconfirmed. If the plan merges mid-round, check PR targets and retarget outstanding reports to main as needed. Don't merge or publish as part of this audit.

## How to score one brief

Preserve its ID and wording. Score twice. The **prototype** must demonstrate the core action and visible result using fictional data. A clearly labelled simulation is acceptable. **Everyday use** must also pass the stated check with the intended people, persistence and devices. Assume one user on one device unless the brief implies otherwise. Check saving and reopening for records. A screen that hides information cannot establish access control.

Use one verdict per column. **Yes** means the whole requirement is supported by evidence. **Partial** means a named part works and a known gap remains. **No** means the core task is blocked. **Unknown** means evidence is insufficient. Keep untested real-world behaviour unknown when it is decisive.

Record the simplest demonstrated route for each verdict. **Visual** includes properties and built-in behaviours. **Events** includes blocks and Event Text. **Code** means custom code. **Missing** means a new capability is required. Use **?** when unresolved. Record dependencies separately, such as a companion tool, Supabase, an external API, hardware or none. A service doing the whole job through a link doesn't count as App Builder coverage.

Copy this table into the report. Add numbered evidence notes below it.

| ID | Prototype / route | Everyday / route | Dependencies | Evidence | Blockers | Smallest useful change |
|---|---|---|---|---|---|---|
| Example only | Yes / Events | Unknown / ? | Two devices | E1 | Concurrent save unverified | Test simultaneous saves |

For each evidence note give the file path and symbol or test name at the baseline, sample inputs, expected result, observed result and what remains untried. Label source inspection, existing test read, test run, browser trial and real-device trial separately. A read test is not a pass. Search source, templates and tests before calling a feature missing. Distinguish a missing feature, an awkward workaround, an unclear instruction and a missing test. Record all independent blockers.

Use local fixtures and synthetic records. No real student or customer data, external messages, paid AI evaluations or changes to live services. Follow repo rules for tests and approvals. Do not implement fixes.

## Coordinator review and final report

- Check ten unique IDs per batch and all 100 exactly once. Resolve inconsistent scores, especially equivalent tasks. Spot-check one Yes and one gap per batch where available.
- Write SUMMARY.md here with the baseline, report PRs and SHAs, assessment date and unresolved checks. Count Yes, Partial, No and Unknown separately for each column. Show Yes out of 60 business/community briefs and 40 education briefs separately, plus each domain out of five. Keep unfinished rows visible. Show how many Yes results require code or external services.
- Group gaps by reusable capability. List IDs that would become fully supported by one change separately from those with other blockers. Count each ID once per proposed change. Rank by briefs unlocked, domains reached, evidence strength and estimated effort. Put unknowns into a test queue. Check current main before recommending work.
- These deliberately varied scenarios measure this sample. They cannot establish market share or demand. Keep scope changes for a new round. Bring the top three choices to Matthew with trade-offs.

## Messages to paste

### Coordinator

> Coordinate the App Builder coverage audit in edu-matthew-pham/waypoints-tools. Read AGENTS.md, ORCHESTRATING.md and app-builder/plans/coverage/README.md on main or, if absent, app-builder-coverage-plan. Check existing reports, branches, PRs and available chat handoffs. Show the current batch table, then give me one complete prompt per available worker in the next wave. Follow the plan for review, handover and synthesis. No feature work, merging or publishing.

### Worker

Replace LETTER with one assigned capital letter before sending.

> Audit batch LETTER only in edu-matthew-pham/waypoints-tools. Read AGENTS.md and app-builder/plans/coverage/README.md on main or, if absent, app-builder-coverage-plan. Follow its claim process, baseline, briefs.md and scoring rules. Own only app-builder/plans/coverage/LETTER.md on the assigned branch. Push checkpoints, open a report PR and finish with its link, evidence gaps and next handoff. Do not change the tools, merge or publish.
