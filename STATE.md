# State

Living snapshot of New Order Game. Update this file when a slice changes behavior, architecture, or the next step. Decisions live in `docs/adr/`. Open design lives in `docs/plans/`.

Last updated: 2026-12-03.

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

## Local boot (2026-12-03)

The legacy stack starts on the machine that did this check. The world behind the login does not.

What started:

- Node `22.18.0` via nodenv. `.nvmrc` still says `16.20.2`, and that version is not installed. Node 22 compiled the CRA client and ran core. `CONTRIBUTING.md` still says Node 16 and a global `yarn`. Both are stale.
- Yarn is not on `PATH`. `corepack yarn@1.22.22` matches `yarn.lock` v1.
- `yarn install` completes. Peer warnings (Amplify UI wants React 16/17, we have 18) do not stop the install.
- `yarn workspace @newordergame/common build` emits `packages/common/dist`. Core and the client import that build. The dev script does not build it first.
- Core listens on port 5010. A Socket.IO polling handshake returns a session id.
- The encounter process connects to the `/game` namespace. Core logs `Encounter service connected`.
- The client compiles and serves http://localhost:3000. The page title is "New Order Game". The visible screen is the Amplify sign-in form (Sign In / Create Account) over the cover image.

What did not start:

- The Cognito pool is still in `eu-central-1`. The pool id and the one public app client id are in the gitignored UI env. The default AWS profile has no credentials; profile `devlysh` can read that account. The client id `boottestclient` was a placeholder and Cognito rejects it.
- The UI refuses to boot when the pool id, client id, or region is empty (`packages/ui/src/index.tsx`). The gitignored env now has the live pool and its app client. Sign-in was not completed in this check. The map, character form, and world tick were not reached.
- Core creates its Cognito client against `eu-central-1` and calls `getUser` only after a socket presents an access token. That call also needs AWS credentials on this machine. They are not configured.

Env files created for this boot, all gitignored:

| File | Required to boot |
| --- | --- |
| `packages/ui/environment/.env.development` | `REACT_APP_NOG_USER_POOL_ID`, `REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID`, `REACT_APP_NOG_USER_POOL_REGION`. `REACT_APP_NOG_CORE_URL=http://localhost:5010`. |
| `packages/core/environment/.env.development` | `NOG_UI_ORIGIN` (core throws if it is missing), `NOG_PORT=5010`, `NOG_ENCOUNTER_SERVICE_SECRET`. |
| `packages/encounter/environment/.env.development` | `NOG_CORE_URL=ws://localhost:5010`, the same `NOG_ENCOUNTER_SERVICE_SECRET`. |

Repeat the boot:

```text
corepack yarn@1.22.22 install
corepack yarn@1.22.22 workspace @newordergame/common build
corepack yarn@1.22.22 workspace @newordergame/core dev
corepack yarn@1.22.22 workspace @newordergame/encounter dev
corepack yarn@1.22.22 workspace @newordergame/ui dev
```

Warnings seen and left alone: AWS SDK v2 maintenance notice, webpack-dev-server middleware deprecations, outdated browserslist.

## Next step

A Playwright smoke that http://localhost:3000 shows the Amplify sign-in shell. That is the screen this boot actually reaches. Cypress stays.

The world stays blocked until real Cognito values replace the placeholders and AWS credentials exist for `getUser`. That is a separate slice. Do not deploy, do not add a model client, and do not replace CRA in the smoke slice.

Open numbers still waiting on the author: speech bases, outlook poles, skill caps. They do not block the smoke test.
