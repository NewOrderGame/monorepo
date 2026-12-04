# State

Living snapshot of New Order Game. Update this file when a slice changes behavior, architecture, or the next step. Decisions live in `docs/adr/`. Open design lives in `docs/plans/`.

Last updated: 2026-12-04.

## What the game is

A multiplayer walk through a real city. The outdoor map is OpenStreetMap. Buildings are footprints from OSM, not hand-drawn levels. The intended tone is the remains of a previous world: you move through a bank, a yard, a street, and the game tells you what that feels like in your body and your inventory.

Today you can create a character, walk the map, and see other characters and encounters nearby. Entering a building is only sketched. There is no interior you can walk, no inventory, and no skills. Chat is in the world: a shout on the street, and whisper, talk, and shout inside an encounter. Nothing in the running game decides outcomes except the tick.

Default spawn is Odesa: latitude 46.4853, longitude 30.7406 (`DEFAULT_COORDINATES` in `@newordergame/common`).

## What works in code

- **Identity.** Cognito user pool, email sign-in, required `nickname`. Region in the old docs: `eu-central-1`. CDK: `infrastructure/auth`.
- **Client.** React 18 app in `packages/ui`. Routes: `/`, `/character`, `/world`, `/encounter`. Outdoor view is Leaflet with pan and zoom locked. Tiles come from a Mapbox style. A click on the map walks to that point. A click on another person or on a meeting walks to that marker's coordinates. The marker stays put between sight updates, so the press is not lost. Leaving the map forgets those markers, so a person is drawn again when the street opens.
- **Realtime.** Socket.IO namespace `/game` on `@newordergame/core`. Browser clients and the encounter process both connect there.
- **World tick.** 4 ticks per second. Each tick checks who can see whom, resolves encounters, moves characters, and pushes sight updates. Sight and encounters are in meters.
- **Character.** Created after Cognito login. Stored in memory. Stats today: `speed` (set to 30 m/s at creation), `sightRange` (set to 100 m), and `outlook`, a 3-number tuple.
- **Outlook axes in the current UI.** `0` Good/Bad, `1` New/Old, `2` Order/Chaos. The form submits integers. The Yup schema allows -100..100; the form inputs are -10..10. Hostility is "any axis has opposite signs". Zero does not count as opposite. See `areEnemies` in `packages/core/src/lib/character.ts`.
- **Buildings.** The encounter process calls Overpass, finds building ways in a box around the character, and tests whether the character stands inside a footprint. On a hit it emits `look-around-commit` and logs the building id. `convertWayToAxialHex` and `IndoorHexMap` can turn that outline into wall and floor cells. The same outline always makes the same floor. One passable door (`GATEWAY`) is cut into the wall. An OSM node tagged `entrance=main`, `yes`, or `staircase` within 4 m of the footprint wins, in that order; among one rank the node closest to the longest wall wins. With no such node, the door is the middle cell of the longest wall. [ADR 0011](docs/adr/0011-door-comes-from-osm.md). A step and a path may cross that door and the floor. They stop at a wall. Stand inside a footprint and press Look around: the room is drawn as hexes, in the same axial layout the old location site used, and a click steps onto a neighboring floor cell. Enter closes the preview and walks you to the door. The room opens when you are within 2 m of that pavement point: the dot is gone, no meeting starts, and the screen is the room at the door. [ADR 0017](docs/adr/0017-walk-to-the-door.md). Leave is shown and accepted only on the door or a neighboring cell, and it puts you a few meters outside that door. [ADR 0016](docs/adr/0016-leave-from-the-door.md). A reload while inside opens the room again. Inside, every building uses the same hex size and the walker stays in the center; the room moves with the step. A click on any floor or door cell walks there one hex per world tick, through passable cells. A wall is not a destination. A new click replaces the path. One tick advances every indoor walk. There is not an engine per building. [ADR 0014](docs/adr/0014-one-tick-walks-indoors.md). Look around still shrinks a large outline so the whole room fits. [ADR 0012](docs/adr/0012-entering-leaves-the-street.md). [ADR 0013](docs/adr/0013-the-walker-stays-centered.md). A room larger than the window shrinks so the whole outline stays on screen. A small room stays at 18 px per cell. Pixi is not back. Other people in the same building stand on their cells. Whisper and talk stay inside and stop at a wall. A shout fills the floor and reaches someone on the street whose sight reaches the building. On the street the words sit above that building. A shout on the street reaches someone inside whose own sight reaches the shouter. That line says they shout from the street. [ADR 0015](docs/adr/0015-speech-inside-a-building.md).
- **Street look.** Outside a footprint, Look around lists up to 12 nearby facts from OSM within 40 m: a named or numbered building, a named road, a tram rail, a fence, a wall. The same fact once, nearer first. The map still draws the street. God may later phrase the list as what the body sees and feels, and may not add a fact the list does not contain. This slice does not call a model. [ADR 0010](docs/adr/0010-street-look-is-a-reading.md).
- **Interior vocabulary.** `CellElement` and `CellActionPermission` exist in `@newordergame/common`. The hex grid is back as a library, and Look around draws it inside a footprint. Cube coordinates and distance follow the guide named in [ADR 0009](docs/adr/0009-hexes-inside-meters-outside.md).
- **Encounter distance.** 10 m. Cooldown 5 s. Anyone in that range falls in, a later arrival and a bot included. Nobody is asked. [ADR 0018](docs/adr/0018-a-meeting-is-a-collision.md). Leaving puts you back on the street at the meeting point. The next tick, everyone standing within sight is told about everyone else.

## How the repo is laid out

Yarn workspaces plus Lerna. Node version pinned in `.nvmrc` to 16.20.2.

| Package                       | Role                                                                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/common`             | Shared types, enums, Yup schemas, Overpass helpers. Published in the past as `@newordergame/common` 1.0.62. |
| `packages/core`               | Game server: Express, Socket.IO, in-memory stores, tick.                                                    |
| `packages/encounter`          | Separate process. Socket.IO client of core. Look-around and create-encounter.                               |
| `packages/ui`                 | CRA (`react-scripts` 5 via `react-app-rewired`), Amplify UI 4, Leaflet, styled-components, Formik.          |
| `packages/core/aws`           | CDK: Fargate service, ALB, VPC across 2 AZs, HTTPS on `core.newordergame.com`.                              |
| `packages/ui/aws`             | CDK: private S3, CloudFront, `play.newordergame.com`.                                                       |
| `infrastructure/auth`         | Cognito user pool.                                                                                          |
| `infrastructure/landing-page` | Separate landing stack.                                                                                     |
| `.nogrc`                      | Which workspaces `yarn dev` starts: common, ui, core, encounter.                                            |

Core also has a second deploy path: Docker image pushed and started over SSH on a host the scripts call Citadel. AWS and Citadel are both historical. Neither is the target for a cheap demo until `docs/plans/0005-demo-hosting.md` is accepted.

World state is process memory (`InMemoryCharacterStore` and the sibling stores). A restart empties the world. There is no database.

## Tests that already exist

- Jest around world ticks, encounter flow, stats reader, and `cleanNegativeZero`.
- One React connection test in the UI package.
- CDK tests in the AWS packages.

Playwright is the only browser runner. It covers the signed-out shell: a sign-in smoke, account creation, an empty submit, and deep links back to that shell. It does not sign in. [ADR 0020](docs/adr/0020-playwright-is-the-only-browser-runner.md).

## Known sharp edges

- `coordinatesSchema` types `lat` as a string and `lng` as a number.
- Creation `speed` of 30 m/s is about 108 km/h. Walking needs a different number when movement is touched.
- `SIGHT_RANGE` in common is 24. Character creation writes `sightRange: 100`. Callers do not all use the same one.
- The Mapbox URL in `packages/ui/src/lib/constants.ts` contains a client token committed in source. Do not copy that token into docs or new files. Rotating it is its own slice.
- Overpass is a container on `citadel` (`/home/devlysh/Docker/overpass`), published at `https://overpass.hochburg.devlysh.com`. The database is an Odesa clip, not the whole planet, and it does not download map updates.
- UI toolchain is CRA. Node 16 is end of life. `aws-sdk` v2 and Amplify v4 are the old clients.
- Fargate plus an ALB plus a two-AZ VPC is a real bill. Do not deploy that stack to "just show the game".

## Product direction (not built)

Accepted direction lives in the ADRs. Numbers and library choices stay in `docs/plans/` until that plan is accepted.

- Laws decide the next moment inside an envelope of legal outcomes. A narrator phrases that moment in Ukrainian, second person, present tense, and does not change the world. No model is called yet. Admins watch the journal as priests. [ADR 0005](docs/adr/0005-god-decides.md). [ADR 0021](docs/adr/0021-the-narrator-phrases.md).
- Attributes and skills rise because you used them. Spending points is not the model. Outlook stays a separate, chosen stance. [ADR 0006](docs/adr/0006-power-grows-by-use.md).
- Hearing, sight, and similar checks will read those trained values. The base whisper, talk, and shout distances are for skill 50.
- Outlook keeps its name. The open question is the axes and the hostility rule, not a new type.
- Walk inside a building generated from its OSM footprint. The interior and a future encounter are hexes. The city map stays in meters. [ADR 0009](docs/adr/0009-hexes-inside-meters-outside.md). Fallout 2-like chrome around the view.
- A cheap public demo on `newordergame.com` when the game is worth showing. The stack grows only when a slice needs a tool it does not have.

## Local boot (2026-12-03)

The legacy stack starts on the machine that did this check. The world behind the login does not.

What started:

- Node `22.18.0` via nodenv. `.nvmrc` still says `16.20.2`, and that version is not installed. Node 22 compiled the CRA client and ran core. `CONTRIBUTING.md` still says Node 16 and a global `yarn`. Both are stale.
- Yarn is not on `PATH`. `corepack yarn@1.22.22` matches `yarn.lock` v1.
- `yarn install` completes. Peer warnings (Amplify UI wants React 16/17, we have 18) do not stop the install.
- `yarn workspace @newordergame/common build` emits `packages/common/dist`. Core and the client import that build. The dev script does not build it first.
- Core listens on port 5010. A Socket.IO polling handshake returns a session id.
- The encounter process connects to the `/game` namespace. Core logs `Encounter service connected`.
- The client compiles and serves http://localhost:3000. A clean browser sees the Amplify sign-in form over the cover image. The title is "New Order Game".
- The live Cognito pool is wired through the gitignored UI env. Core reads `AWS_PROFILE=devlysh` from its gitignored env. A signed-in character was redirected to the world page, and core logged movement.
- Playwright: `packages/ui/e2e/sign-in.spec.ts` and `packages/ui/e2e/shell.spec.ts`. Run `corepack yarn@1.22.22 workspace @newordergame/ui e2e` while the client is up. The first time on a machine, run `e2e:install`.

What did not start:

- The UI throws if the pool id, client id, or region is empty (`packages/ui/src/index.tsx`).
- The default AWS profile still has no credentials. Profile `devlysh` does.
- A placeholder client id (`boottestclient`) is rejected by Cognito. The env no longer uses it.

Env files created for this boot, all gitignored:

| File                                              | Required to boot                                                                                                                                         |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/environment/.env.development`        | `REACT_APP_NOG_USER_POOL_ID`, `REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID`, `REACT_APP_NOG_USER_POOL_REGION`. `REACT_APP_NOG_CORE_URL=http://localhost:5010`. |
| `packages/core/environment/.env.development`      | `NOG_UI_ORIGIN` (core throws if it is missing), `NOG_PORT=5010`, `NOG_ENCOUNTER_SERVICE_SECRET`.                                                         |
| `packages/encounter/environment/.env.development` | `NOG_CORE_URL=ws://localhost:5010`, the same `NOG_ENCOUNTER_SERVICE_SECRET`.                                                                             |

Repeat the boot:

```text
corepack yarn@1.22.22 install
corepack yarn@1.22.22 workspace @newordergame/common build
corepack yarn@1.22.22 workspace @newordergame/core dev
corepack yarn@1.22.22 workspace @newordergame/encounter dev
corepack yarn@1.22.22 workspace @newordergame/ui dev
```

Warnings seen and left alone: AWS SDK v2 maintenance notice, webpack-dev-server middleware deprecations, outdated browserslist.

## Known, left for later

- A meeting starts only when both people are within 10 m and 5 s past their last meeting. If a link is written and the person is still on the map, farther than 10 m from that spot, the link drops so the next meeting can start.
- One bot at a time appears at the middle of a building wall inside the player's sight, walks to another wall within its own sight, and disappears. God still chooses later when a bot appears, where, and who they are.
- Street speech is shout only. A shout reaches people who can see the speaker.
- Inside an encounter, whisper, talk, and shout reach everyone in that meeting, including someone who walks in after it opened. The meeting keeps those lines until the last person leaves, and opening the encounter page again shows them. A shout also reaches people on the street who can see the meeting. Whisper is not measured in cells yet. The log lives in the core process: a server restart clears it.

## Demo

The playable build is `https://nog.casa.devly.sh`, a Docker Compose project on Citadel. The web container serves the client and forwards the socket. Encounter and the bot sit on the private network. TLS is the existing nginx-proxy. The world is still in memory, so a restart of core clears it. [ADR 0019](docs/adr/0019-the-demo-runs-on-citadel.md).

## Next step

The narrator contract is in `@newordergame/common` (`narrator.ts`). Street look still shows the OSM list. Do not add a model client until an ADR names the vendor and where the key lives. [ADR 0021](docs/adr/0021-the-narrator-phrases.md).
