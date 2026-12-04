# ADR 0020: Playwright is the only browser runner

- Status: accepted
- Date: 2026-12-04

## Context

The client had two browser runners. Playwright covers the signed-out shell. Cypress 9 walked two signed-in users against a private LAN address and kept account passwords in the specs. [ADR 0002](0002-incremental-revival.md) left Cypress in place until a later record retired it. The author wants one runner.

## Decision

- Playwright is the only browser test runner.
- Cypress, its scripts, and those two signed-in specs are removed.
- The signed-in walks are not ported in this slice. A later slice may add them in Playwright. Passwords stay out of the repo.
- Jest stays the runner for game rules.

## Consequences

- A screen change gets a Playwright test. Nothing in the suite signs in yet.
- `concurrently` left with Cypress. It only started the two Cypress specs together.

## Alternatives considered

- Keep Cypress until Playwright signs in two users. Rejected. The author chose one runner now. The old specs do not boot the game as it runs today.
- Port the two specs, then delete Cypress. Rejected for this slice. A port would copy the passwords and the dead address into the new suite.
