# Plan 0001: Revival roadmap

- Status: proposed
- Date: 2026-12-02

## Order

Each item is one or more slices. Do not skip ahead to hosting or to God.

1. **Docs baseline.** `STATE.md`, `AGENTS.md`, ADRs, plans. Includes the decisions that God decides and that power grows by use.
2. **Author pass.** Confirm speech bases, outlook poles, and the skill caps in [plan 0007](0007-use-based-skills.md). Edit the plan files so the next session sees the numbers.
3. **Boot the legacy game locally.** Follow `CONTRIBUTING.md` only as far as it still works. Write into `STATE.md` what started, what failed, and which env vars are required. No feature changes except a fix that blocks boot, called out separately.
4. **Playwright smoke.** App serves a page. Assert the shell the boot slice actually shows. Cypress stays.
5. **Use-based skills.** Pure module and Jest tests from [plan 0007](0007-use-based-skills.md). No UI. This comes before live speech so hearing has something real to read.
6. **Spatial speech.** `hear()` from [plan 0002](0002-spatial-speech.md), including skill factors. Tests may pass skill 50. Do not hook it to the tick until step 5 is in the same game state.
7. **Outlook.** Named fields and friction from [plan 0003](0003-outlook.md), on the existing `Outlook` type. Leave the tuple in place until the character screen changes in that slice.
8. **Message log.** Fallout-like log in the client, fed first by local echoes, then by speech events.
9. **One interior.** A single OSM footprint becomes a hex room with a door. See [plan 0004](0004-interiors-and-rendering.md).
10. **God.** Snapshot, envelope, journal, then one model call, then the priest page. [plan 0006](0006-god.md). Inventory laws are inside this step, before the call.
11. **Demo hosting.** [plan 0005](0005-demo-hosting.md), only when there is something to show.

## Done when

The author can read this list and point at the next slice without reconstructing the conversation.
