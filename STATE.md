# State

Living snapshot of New Order Game. Update this file when a slice changes behavior, architecture, or the next step. Decisions live in `docs/adr/`. Open design lives in `docs/plans/`.

Last updated: 2026-12-02.

## What the game is

A multiplayer walk through a real city. The outdoor map is OpenStreetMap. Buildings are footprints from OSM, not hand-drawn levels. The intended tone is the remains of a previous world: you move through a bank, a yard, a street, and the game tells you what that feels like in your body and your inventory.

Today you can create a character, walk the map, and see other characters and encounters nearby. Entering a building is only sketched. There is no interior you can walk, no inventory, no skills, and no chat. Nothing in the running game decides outcomes except the tick.

Default spawn is Odesa: latitude 46.4853, longitude 30.7406 (`DEFAULT_COORDINATES` in `@newordergame/common`).

## What works in code

- **Identity.** Cognito user pool, email sign-in, required `nickname`. Region in the old docs: `eu-central-1`. CDK: `infrastructure/auth`.
- **Client.** React 18 app in `packages/ui`. Routes: `/`, `/character`, `/world`, `/encounter`. Outdoor view is Leaflet with pan and zoom locked. Tiles come from a Mapbox style.
- **Realtime.** Socket.IO namespace `/game` on `@newordergame/core`. Browser clients and the encounter process both connect there.
- **World tick.** 4 ticks per second. Each tick checks who can see whom, resolves encounters, moves characters, and pushes sight updates. Sight and encounters are in meters.
- **Character.** Created after Cognito login. Stored in memory. Stats today: `speed` (set to 30 m/s at creation), `sightRange` (set to 100 m), and `outlook`, a 3-number tuple.
- **Outlook axes in the current UI.** `0` Good/Bad, `1` New/Old, `2` Order/Chaos. The form submits integers. The Yup schema allows -100..100; the form inputs are -10..10. Hostility is "any axis has opposite signs". Zero does not count as opposite. See `areEnemies` in `packages/core/src/lib/character.ts`.
- **Buildings.** The encounter process calls a private Overpass endpoint, finds building ways in a box around the character, and tests whether the character stands inside a footprint. On a hit it emits `look-around-commit` and logs the building id. It does not generate an interior. The enter-building handlers in that package are commented out. The miss path has a comment `go to llama`.
- **Interior vocabulary.** `CellElement` and `CellActionPermission` exist in `@newordergame/common`. Nothing simulates a grid yet.
- **Encounter distance.** 10 m. Cooldown 5 s.

## How the repo is laid out

Yarn workspaces plus Lerna. Node version pinned in `.nvmrc` to 16.20.2.

| Package | Role |
| --- | --- |
| `packages/common` | Shared types, enums, Yup schemas, Overpass helpers. Published in the past as `@newordergame/common` 1.0.62. |
| `packages/core` | Game server: Express, Socket.IO, in-memory stores, tick. |
| `packages/encounter` | Separate process. Socket.IO client of core. Look-around and create-encounter. |
| `packages/ui` | CRA (`react-scripts` 5 via `react-app-rewired`), Amplify UI 4, Leaflet, styled-components, Formik. |
| `packages/core/aws` | CDK: Fargate service, ALB, VPC across 2 AZs, HTTPS on `core.newordergame.com`. |
| `packages/ui/aws` | CDK: private S3, CloudFront, `play.newordergame.com`. |
| `infrastructure/auth` | Cognito user pool. |
| `infrastructure/landing-page` | Separate landing stack. |
| `.nogrc` | Which workspaces `yarn dev` starts: common, ui, core, encounter. |

Core also has a second deploy path: Docker image pushed and started over SSH on a host the scripts call Citadel. AWS and Citadel are both historical. Neither is the target for a cheap demo until `docs/plans/0005-demo-hosting.md` is accepted.

World state is process memory (`InMemoryCharacterStore` and the sibling stores). A restart empties the world. There is no database.

## Tests that already exist

- Jest around world ticks, encounter flow, stats reader, and `cleanNegativeZero`.
- One React connection test in the UI package.
- Cypress 9, two-user specs under `packages/ui/cypress`.
- CDK tests in the AWS packages.

Playwright is not set up. The next test slice should add it beside Cypress, then retire Cypress only after the same flows exist in Playwright.

## Known sharp edges

- `coordinatesSchema` types `lat` as a string and `lng` as a number.
- Creation `speed` of 30 m/s is about 108 km/h. Walking needs a different number when movement is touched.
- `SIGHT_RANGE` in common is 24. Character creation writes `sightRange: 100`. Callers do not all use the same one.
- The Mapbox URL in `packages/ui/src/lib/constants.ts` contains a client token committed in source. Do not copy that token into docs or new files. Rotating it is its own slice.
- Overpass is a custom host (`overpass.hochburg.devlysh.com`), not the public Overpass API.
- UI toolchain is CRA. Node 16 is end of life. `aws-sdk` v2 and Amplify v4 are the old clients.
- Fargate plus an ALB plus a two-AZ VPC is a real bill. Do not deploy that stack to "just show the game".

## Product direction (not built)

Accepted direction lives in the ADRs. Numbers and library choices stay in `docs/plans/` until that plan is accepted.

- God decides the next moment inside an envelope of legal outcomes. Admins watch those decisions as priests. They do not play God's turn. [ADR 0005](docs/adr/0005-god-decides.md).
- Attributes and skills rise because you used them. Spending points is not the model. Outlook stays a separate, chosen stance. [ADR 0006](docs/adr/0006-power-grows-by-use.md).
- Hearing, sight, and similar checks will read those trained values. The base whisper, talk, and shout distances are for skill 50.
- Outlook keeps its name. The open question is the axes and the hostility rule, not a new type.
- Walk inside a building generated from its OSM footprint. Fallout 2-like chrome around the view.
- A cheap public demo on `newordergame.com` when the game is worth showing. The stack grows only when a slice needs a tool it does not have.

## Next step

Confirm the open numbers: speech bases, outlook poles, skill caps. The first code slice after that is a local boot of the legacy game, with the result written back into this file.

Do not deploy, do not add a model client, and do not replace the UI toolchain in the same slice as the boot.
