# ADR 0013: The walker stays centered

- Status: accepted
- Date: 2026-12-03

## Context

Look around shrinks a large room so the whole outline fits the window. That is a glance. Once you have entered, the same shrink makes a big building too small to walk, and a small one a different size from a large one. The author wants one hex size, the walker kept in the center, and the room to move as they step.

The clicked step was only on the screen. A reload put you back on the door.

## Decision

- Inside a building every hex is the same size. A large building is not scaled down.
- The walker is drawn at the center of the room view. Cells outside that view are not drawn.
- The server records a step onto a neighboring floor or door cell. A wall does not take the step. A reload opens on the stored cell.
- Look around still fits the whole outline in the window.

## Consequences

- Other people in the room, and whisper, talk, and shout, are still later.
- The glance and the walk are two drawings of the same cells.

## Alternatives considered

- Keep shrinking the entered room. Rejected. The author wants to walk a large building at the same size as a small one.
- Leave the step on the screen only. Rejected. The server already remembers that you are inside, and the step is the same fact.
