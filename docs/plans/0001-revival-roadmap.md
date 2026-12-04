# Plan 0001: Revival roadmap

- Status: proposed
- Date: 2026-12-02

## Order

Each item is one or more slices. Do not skip ahead to hosting or to God.

1. **Docs baseline.** `STATE.md`, `AGENTS.md`, ADRs, plans. Includes the decisions that God decides and that power grows by use.
2. **Author pass.** Confirm speech bases, outlook poles, and the skill caps in [plan 0007](0007-use-based-skills.md). Edit the plan files so the next session sees the numbers.
3. **Boot the legacy game locally.** Done 2026-12-03. Result is in `STATE.md` under "Local boot". Core, encounter, and the sign-in screen start on Node 22. With the live Cognito pool, a character reaches the world and can move.
4. **Playwright smoke.** Done 2026-12-03. `packages/ui/e2e/sign-in.spec.ts` and `shell.spec.ts` check the signed-out shell. Cypress is gone. [ADR 0020](../adr/0020-playwright-is-the-only-browser-runner.md). Signed-in browser coverage is still later.
5. **Use-based skills.** Done as `packages/common/src/lib/training.ts`. A check compares a skill to an opposition a law computed from the target. The player does not choose a difficulty. Not hooked to the tick yet.
6. **Spatial speech.** Done as `packages/common/src/lib/speech.ts`. `hear()` returns `clear`, `muffled`, or `none`. Not hooked to the tick.
7. **Outlook.** Friction and hostility are in `packages/common/src/lib/outlook.ts`. The character screen and `areEnemies` still use the tuple.
8. **Message log.** The world screen echoes the speaker's own line. Other players do not hear it yet.
9. **One interior.** A single OSM footprint becomes a hex room with a door. See [plan 0004](0004-interiors-and-rendering.md).
10. **God.** Snapshot, envelope, journal, then one model call, then the priest page. [plan 0006](0006-god.md). Inventory laws are inside this step, before the call.
11. **Places.** Follow [plan 0009](0009-places-and-speech.md). World map is shout only. An encounter is a meeting with street hexes. A building is a place with footprint hexes. Same local speech in both.
12. **Demo hosting.** [plan 0005](0005-demo-hosting.md), only when there is something to show.

## Done when

The author can read this list and point at the next slice without reconstructing the conversation.
