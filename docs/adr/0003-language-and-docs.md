# ADR 0003: Ukrainian with the author, English in the repo

- Status: accepted
- Date: 2026-12-02
- Player-facing language superseded by [ADR 0007](0007-game-text-is-english.md). Chat with the author stays Ukrainian.

## Context

The author and the game's voice are Ukrainian. The existing code, types, and events are English. Agents and future contributors need one language in the repository.

## Decision

- Conversation with the author is Ukrainian.
- Code, tests, commit messages, `STATE.md`, ADRs, and plans are English.
- Player-facing sentences (chat, God's prose, item names shown in the UI) are Ukrainian content. They live in content or UI copy, not in function names.

## Consequences

- God's reply to the player is Ukrainian. The prompt template, the envelope, and the priest journal stay English in code. See [plan 0006](../plans/0006-god.md).
