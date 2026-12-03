# ADR 0009: Hexes inside, meters outside

- Status: accepted
- Date: 2026-12-03

## Context

The city is a real map. Characters walk it in meters, on OpenStreetMap tiles. A building interior and, later, an encounter are places you cross cell by cell. The cells have to come from a footprint or from the ground around a meeting, not from a hand-drawn level.

Two grids were on the table.

Hexes have six equal neighbors. A wall at an angle, a step around a corner, and a whisper of a couple of cells all use the same distance. The library restored from before commit `41535f2` already measures steps that way, on the cube coordinates from Amit Patel's [Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/). The old location site drew that grid.

Squares are easier to draw and match the look of Fallout. On a square grid an orthogonal step is shorter than a diagonal one. A footprint from OSM rarely sits on the square axes, so walls become stairs or the distances lie.

The street does not need either grid. Sight, encounters, and shouts there are already meters.

## Decision

- The city map stays in meters. It does not become a hex field or a square field.
- A building interior is hexes. One cell is one meter. Six neighbors are the same length.
- Cube coordinates, the six neighbors, and distance follow [Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/). A cube is `x + y + z = 0`. Distance is the largest of the three absolute differences. Axial `y` in this code is the negated cube `y`, not the guide's axial `r`.
- An encounter, when it becomes a scene you walk, is hexes under the same rule. It is not a building. [Plan 0009](../plans/0009-places-and-speech.md) keeps that distinction.
- The screen may draw the cells. It does not decide which step is legal. That rule stays in TypeScript, as `AGENTS.md` already requires.
- Squares are not the interior grid. A later ADR can supersede this if a slice shows that hexes cannot express a rule the game needs.

## Consequences

- Whisper and talk inside a place are counted in hexes. On the street they stay off; a shout there stays in meters.
- The longest wall is only a stand-in for the street edge of a door. Which wall faces the street can change without leaving hexes.
- Pixi is not required to keep this decision. The current room is drawn in the page. A renderer may replace that drawing.
