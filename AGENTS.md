# AGENTS.md

How to work in this repository. Read `STATE.md` before changing behavior. Read the accepted ADRs in `docs/adr/` before changing structure. Read the matching plan in `docs/plans/` before designing a system that already has one.

## Language

Talk to the author in Ukrainian.

Write English in code, identifiers, tests, commit messages, ADRs, plans, `STATE.md`, and player-facing game text. See [ADR 0007](docs/adr/0007-game-text-is-english.md).

## Cadence

One slice at a time. A slice is something the author can run or read in a single sitting.

After a slice, tell the author:

1. What changed.
2. How to verify it.
3. A suggested commit message in Conventional Commits form. The repo runs commitlint on `@commitlint/config-conventional`. Use `type: subject` or `type(scope): subject`. The subject is imperative, lowercase, and has no final period. Example: `docs: record how god decides outcomes`.

Do not create the commit unless the author asks. Do not push. Do not deploy.

When a slice changes behavior or architecture, update `STATE.md` in the same slice. When the author accepts a choice, add an ADR in that same slice and point the plan at it. A choice is which grid, which name, which key, which system owns a rule. Do not leave it only in the chat. Leave rejected alternatives in the ADR so the history stays readable.

A proposed ADR is a recommendation. Only an accepted ADR is binding.

## Scope

Stay inside the slice. A bug found nearby can be noted in `STATE.md`; fixing it is a later slice unless the current change cannot be verified without it.

Do not rewrite the stack, add a database, add an LLM, or deploy to AWS unless the current slice says so and an accepted ADR allows it.

Game rules (hearing, hostility, movement, inventory) live in plain TypeScript with unit tests. A renderer or a model may call those rules. It does not own them.

## Tests

Add or update Jest tests for rule changes.

When play finds a bug, add a regression test that fails if that bug comes back. Name the test after the failure the player saw.

When a slice changes a screen, add a Playwright test for that flow once Playwright exists. Until then, say what you could not click through.

Keep the existing Jest and Cypress suites running. Remove Cypress only after Playwright covers the same flows and an ADR says so.

## Code

Match the style of the package you touch. Prefer existing modules over new frameworks. Names follow the domain already in the code (`outlook`, `whisper`, `building footprint`), not a synonym and not the ticket. Add a library only when the slice's accepted ADR or plan names it.

Do not copy secrets, Mapbox tokens, or `.env` values into docs, tests, or commits.

## Docs map

| Path             | Purpose                                    |
| ---------------- | ------------------------------------------ |
| `STATE.md`       | What is true right now, and the next step. |
| `docs/adr/`      | Decisions, in order.                       |
| `docs/plans/`    | Designs not yet accepted, and the roadmap. |
| `docs/README.md` | Index.                                     |
