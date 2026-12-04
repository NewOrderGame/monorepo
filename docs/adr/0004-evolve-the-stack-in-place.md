# ADR 0004: Evolve the stack in place

- Status: proposed
- Date: 2026-12-02

## Context

The toolchain is old: Node 16, CRA, Cypress 9, Lerna on top of Yarn workspaces, Amplify 4, AWS SDK v2. It is also the toolchain the game already runs on. A framework migration before the game has a new loop would spend the revival on build config.

The outdoor map has to stay geographic. Interiors have to be generated from footprints. Those two views do not fit a single off-the-shelf RPG maker. Rendering choices are in [plan 0004](../plans/0004-interiors-and-rendering.md).

## Decision

If accepted:

- Keep TypeScript, Yarn workspaces, React for UI chrome, Socket.IO, and Leaflet for the outdoor map.
- Keep game rules in framework-free TypeScript modules.
- Replace a toolchain only in a slice whose purpose is that replacement, after the legacy game boots.
- Preferred later replacements, each its own slice: Node 22 LTS, Vite instead of CRA, Playwright instead of Cypress, root scripts that call workspaces directly so Lerna can go. Playwright replacing Cypress is accepted in [ADR 0020](0020-playwright-is-the-only-browser-runner.md). The rest of this list is still open.
- Do not adopt Phaser, RPG Maker, or a tileset game engine as the simulation. Pixi is a renderer candidate for interiors only.
- Do not merge the encounter process back into core until a slice is explicitly about that process boundary.
- Extend the stack only when a slice has a job the current tools cannot do. The expected additions, and the slice that earns them:

| Addition | Slice that earns it |
| --- | --- |
| Playwright | The first UI smoke test |
| Pixi | The first interior |
| A language-model client | God's first decision |
| An append-only journal (SQLite or Postgres) | The priest log. Not before |
| Node 22, Vite, dropping Lerna | A toolchain slice after the legacy game boots |

Hearing, outlook, and skill gain stay in the TypeScript already here. They do not add a library.

## Consequences

- The first code slices can ignore Vite, Node upgrades, and new services.
- `proposed` means the author has not accepted this yet. Agents must not start a toolchain migration, or add Pixi, a database, or an LLM client, on the strength of this file alone.

## Alternatives considered

- Rewrite the client in a game engine and drop React. The account UI, routing, and Fallout-like chrome are ordinary web UI. Leaflet already draws the city. A second full engine would own input, scenes, and the React tree at once.
- Stay on CRA forever. `react-scripts` 5 is the fragile part of the UI package. Leaving it is a planned slice, not a weekend rewrite.
