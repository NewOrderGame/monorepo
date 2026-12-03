# ADR 0016: Leave from the door

- Status: accepted
- Date: 2026-12-03

## Context

Leave is always on the screen, and the server puts the character on the pavement beside the door no matter which cell they occupy. The author wants the button only when they stand by the exit, and wants the server to use that same cell. [ADR 0012](0012-entering-leaves-the-street.md) still chooses the pavement point. [ADR 0014](0014-one-tick-walks-indoors.md) is what moves the cell.

## Decision

- The exit is the door cell.
- Leave is offered only on that cell or a neighbor, axial distance 1. Farther in, the button is gone.
- The server reads the stored cell. It refuses the leave when that cell is not beside the door. The client does not send a coordinate.
- The pavement point stays the one stored at enter, a few meters outside that door.
- Look around still shows Leave. That button only closes the picture.

## Consequences

- A reload while inside still opens the room. It does not put them on the street.
- One door means one pavement point. A second door would need its own point.

## Alternatives considered

- Leave from any cell and appear at the door. Rejected. The body has to be at the exit.
- Only the door cell itself, so a neighbor must step onto it first. Rejected. Standing beside the exit is enough, and entering already stands on the door.
- Trust the client to hide the button. Rejected. The server owns the cell.
