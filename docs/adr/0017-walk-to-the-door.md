# ADR 0017: Walk to the door, then enter

- Status: accepted
- Date: 2026-12-03

## Context

Enter opened the room at once. The preview stayed up until the server answered, and the body on the street never moved to the door. The author wants the preview to close, the walker to go to the entrance, and the room to open only when they get there. [ADR 0012](0012-entering-leaves-the-street.md) still says that entering leaves the street and is not a meeting. This record changes only the moment that happens. [ADR 0016](0016-leave-from-the-door.md) still sends them back to the pavement beside that door.

## Decision

- Enter closes the preview at once. The street is visible while they walk.
- The server sets the same street walk it uses for a click, aimed at the pavement point beside the door.
- The room opens when that walk is within 2 m of the pavement point. Until then the character stays on the street, and a meeting can still start.
- A click somewhere else, a meeting, or a disconnect drops the walk to the door. The room does not open later by accident.
- Already standing within 2 m opens the room without a walk.

## Consequences

- 2 m is a stand-in, like the 3 m step that places the pavement point. The tick still does the walking.
- The door they walk to is the one door the room already has.

## Alternatives considered

- Open the room immediately and hide the walk. Rejected. The author wants to see the body reach the entrance.
- Keep the preview up until they arrive. Rejected. Enter should put the street back on screen.
- Enter from the middle of the footprint with no walk. Rejected. The entrance is the threshold.
