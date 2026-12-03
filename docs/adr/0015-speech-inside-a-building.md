# ADR 0015: Speech inside a building

- Status: accepted
- Date: 2026-12-03

## Context

Two people can be inside the same building and neither sees the other. The dot is gone from the street, so the old shout rule, "people who can see the speaker," has nobody to see. The author wants the other person in the room, and chat with them: whisper, talk, and a shout that also reaches the street when the building itself is in sight.

Whisper and talk distances stay the numbers in [plan 0009](../plans/0009-places-and-speech.md) until a slice confirms them. This record fixes who is present and who a shout can reach.

## Decision

- People in the same building see each other, each at their cell. People in another building do not. People on the street do not see anyone inside.
- Whisper and talk stay inside that building. Walls block them.
- A shout ignores interior walls and fills the floor. It also reaches a person on the street when that person's sight reaches the building. The hidden body is not the target. The footprint is.
- A shout on the street reaches a person inside when that person's own sight reaches the shouter, measured from the same footprint.

## Consequences

- The next slice draws the other walker and wires the three modes.
- A shout from a meeting still uses the meeting point. This rule is for a building.

## Alternatives considered

- A shout indoors reaches nobody outside, because the speaker has no dot. Rejected. The author wants the street to hear it when the building is visible.
- Show everyone who is inside on the street map. Rejected. Entering hides you.
