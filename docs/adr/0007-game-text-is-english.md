# ADR 0007: Game text is English

- Status: accepted
- Date: 2026-12-03

## Context

ADR 0003 said the author talks in Ukrainian and the game speaks Ukrainian. The author corrected the second half. The game on screen is English. Chat with the author stays Ukrainian.

## Decision

- Conversation with the author is Ukrainian.
- Code, tests, commit messages, ADRs, plans, and `STATE.md` are English.
- Player-facing text is English: labels, the message log, lines above a character, and item names. Narration paragraphs are Ukrainian, second person, present. [ADR 0021](0021-the-narrator-phrases.md).

## Consequences

- This supersedes the player-facing language in [ADR 0003](0003-language-and-docs.md) and the Ukrainian prose lines in [ADR 0005](0005-god-decides.md).
- [Plan 0006](../plans/0006-god.md) asks for English prose, not Ukrainian.
