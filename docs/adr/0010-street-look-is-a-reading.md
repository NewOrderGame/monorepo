# ADR 0010: A street look is a reading

- Status: accepted
- Date: 2026-12-03

## Context

Look around inside a footprint draws the room. On the street the same button only said you were not inside. The map already draws roads, buildings, fences, and rails. Drawing them again as hexes would make the city a second grid. [ADR 0009](0009-hexes-inside-meters-outside.md) keeps the street in meters.

The author wants the button to say what is nearby, taken from OSM. Later, God may say how that lands in the body. [ADR 0005](0005-god-decides.md) still forbids a model that invents what the laws do not allow, and forbids a model call before the God slice.

## Decision

- On the street, Look around returns a short list of facts from OSM. It does not draw a hex or square map.
- The list may contain a named building, a building known by its street number, a named road, a tram rail (`railway=tram`), a fence, and a wall. Untagged buildings, trees, and benches stay out.
- The same fact is said once. Nearer facts come first. The radius is 40 m. The list stops at 12 lines. Both numbers are stand-ins.
- Place names stay as mapped. `name:en` wins when OSM has it. The sentences around them are English ([ADR 0007](0007-game-text-is-english.md)).
- Inside a footprint, Look around still opens the hex room.
- These lines are the envelope of what is nearby. A later slice may let God phrase them as what the character sees and how the body feels. God does not add a road, a tram, a fence, or a building the list does not contain. This slice does not call a model.

## Consequences

- A reload does not remember the reading. The server does not store it.
- A tram line is the rail, not the route number.
- 40 m and 12 lines can change without leaving this decision.

## Alternatives considered

- Draw the street as hexes: roads, buildings, fences, tram lines. Rejected. It duplicates the map and breaks the meter street in ADR 0009.
- List every OSM object in sight. Rejected. A hundred meters of Odesa is too long to read, and most of it has no name.
