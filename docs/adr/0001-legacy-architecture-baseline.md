# ADR 0001: Legacy architecture is the baseline

- Status: accepted
- Date: 2026-12-02

## Context

The game was written before this revival. It already has a world tick, Cognito identity, an OSM outdoor map, and a partial building lookup. Replacing that on day one would throw away the only playable loop.

## Decision

The running architecture below is the baseline. Later ADRs may replace a part of it. Until then, new work extends these pieces.

- TypeScript monorepo: `common`, `core`, `encounter`, `ui`, plus CDK stacks.
- Yarn workspaces. Lerna still drives the root scripts.
- React client. Leaflet shows the outdoor map. Socket.IO talks to core.
- Core owns the 4 Hz tick and in-memory character, world, and encounter stores.
- The encounter process is a separate Socket.IO client that queries Overpass for building footprints.
- Cognito is the identity provider. The character id is the Cognito username. The visible name is `nickname`.
- Domain `newordergame.com` is already on Route 53. Historical targets: `play.newordergame.com` for the UI, `core.newordergame.com` for the game server.

## Consequences

- Feature slices should fit this shape until a newer ADR says otherwise.
- In-memory state is an accepted limitation of the baseline. Persistence is a future decision, not an implied task.
- The expensive Fargate/ALB stack and the Citadel SSH deploy are historical paths. ADR 0001 does not require them to be used again. Hosting is [plan 0005](../plans/0005-demo-hosting.md).
