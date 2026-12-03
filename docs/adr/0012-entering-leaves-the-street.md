# ADR 0012: Entering a building leaves the street

- Status: accepted
- Date: 2026-12-03

## Context

Look around draws a room while the character is still on the map. The author wants Enter to hide them: no dot, no encounter marker, and no street full of other people behind the room. Leave should put them back on the pavement beside the door. A reload must not throw them out. An encounter stays a meeting. Entering a building is not one. [ADR 0009](0009-hexes-inside-meters-outside.md).

## Decision

- Enter is a presence change. The character leaves the world store, so the street tick no longer sees them and no meeting starts from it.
- The screen is the room. The stored cell is the door. A click inside the picture still moves only on the screen.
- Leave puts them a few meters outside that door and returns them to the world page. The world entry is created again when that page starts, the same way a meeting already does.
- A reload while inside opens the room again at the door.
- Whisper, talk, shout, and other people in the room are later slices. Speech from this page does not go out yet.

## Consequences

- The exit point is measured from the door, away from the middle of the footprint, until it stands outside the polygon. 3 m is the first step, and it may step farther if the polygon is concave.
- God still does not choose the room. The footprint and the door are the law.

## Alternatives considered

- Stay on the map and cover it with the room. Rejected. The people and meetings underneath would still be the street.
- Make the building an encounter. Rejected. A meeting and a place are not the same word.
- Remember every clicked step in this slice. Rejected. The server records that you are inside, at the door. The step is the next slice.
