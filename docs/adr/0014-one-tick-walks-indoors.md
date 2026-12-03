# ADR 0014: One tick walks indoors

- Status: accepted
- Date: 2026-12-03

## Context

A click inside a building moved one neighboring cell. The author wants a click on any floor cell to walk there, one hex at a time. The street already has one tick, four times a second, that advances everyone who is walking. A new process for each building would repeat that loop once per footprint.

## Decision

- A click on a passable cell asks for a path through floor and door cells. A wall is not a destination.
- The same world tick takes the next cell of every indoor walk. One hex per tick. A new click replaces the path that was left.
- There is not a process or an engine instance per building. The room for a footprint is remembered and reused for the path.
- Leaving the building drops the path.

## Consequences

- At four ticks a second the walk is visible and the same in a small room and a large one.
- Other people in the room still do not appear. Speech inside is still later.

## Alternatives considered

- One engine instance per building, like a private world. Rejected. The walk is a path on a character, and one loop can advance every path.
- Jump to the clicked cell. Rejected. The author wants the steps to show.
