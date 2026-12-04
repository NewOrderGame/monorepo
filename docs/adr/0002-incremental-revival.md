# ADR 0002: Revive the game in small slices

- Status: accepted
- Date: 2026-12-02

## Context

The backlog is large: interiors, Fallout-like UI, spatial chat, outlook, use-based skills, God and the priests, tests, and a cheap demo. Doing them together would be impossible to review.

The author wants to check every slice, then commit it with a message the agent suggests.

## Decision

- Each slice changes one coherent thing and leaves the repo in a state the author can verify.
- The agent does not commit or push unless asked.
- The agent ends the slice with what changed, how to verify it, and a suggested commit message.
- Commit messages follow Conventional Commits, which this repo already checks with commitlint. A suggestion is `type: subject`, optional scope, imperative subject, no trailing period. Example: `docs: record the revival baseline`.
- `STATE.md` is updated in the same slice when behavior or architecture changes.
- Open design goes to `docs/plans/`. Accepted decisions go to `docs/adr/` and stay there when superseded, with a pointer to the newer record.
- Playwright is the intended end-to-end runner. It arrives in its own slice. Existing Jest and Cypress tests stay until a later ADR retires them. Cypress is retired by [ADR 0020](0020-playwright-is-the-only-browser-runner.md). Jest stays.

## Consequences

- A slice that "also" upgrades CRA, adds Postgres, and calls an LLM is out of bounds.
- The author can stop after any slice and still have an accurate `STATE.md`.
