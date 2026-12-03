# ADR 0011: The door comes from OSM

- Status: accepted
- Date: 2026-12-03

## Context

The room cuts one door into the middle of the longest wall. That wall is only a stand-in for the street edge ([ADR 0009](0009-hexes-inside-meters-outside.md)). On the buildings the author walks into, the red cell is not the door they know. OSM often records the door as a node tagged `entrance`, and the Odesa clip contains those nodes. Many footprints, including the hotel on Rishelievska, have none on their own wall.

## Decision

- A door is an OSM node with `entrance=main`, `entrance=yes`, or `entrance=staircase` that lies within 4 m of this footprint. Other entrance values are ignored.
- `main` wins over `yes`. `yes` wins over `staircase`. Among one rank, the node closest to the longest wall wins. That wall remains the stand-in for the street.
- The winning node opens the nearest wall cell, and only that cell. The middle of the longest wall stays the door when no node qualifies.
- 4 m is a stand-in. A neighbor's entrance must not open this building.

## Consequences

- The room is still rotated so the longest wall lies on the x axis. The door is on the right wall of the footprint, and that wall is not necessarily the bottom of the screen.
- A footprint with no entrance node looks the same as it did before this decision.

## Alternatives considered

- Keep the longest-wall middle always. Rejected. The author can see that it is the wrong door.
- Use any `entrance` value, including service and emergency. Rejected. Those are not the way in.
- Take the nearest entrance in the neighborhood even when it sits on another building. Rejected. The two nodes beside the hotel belong to the next building.
