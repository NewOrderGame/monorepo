# ADR 0019: The demo runs on Citadel

- Status: accepted
- Date: 2026-12-03

## Context

The game can be shown to someone who is not on this machine. [Plan 0005](../plans/0005-demo-hosting.md) rejected the Fargate load balancer as the bill for a demo and named Docker on Citadel as the other path. The author now wants that path, at `nog.casa.devly.sh`.

Citadel already terminates TLS with nginx-proxy and the Let's Encrypt companion. Other sites on `*.casa.devly.sh` join the `proxy` network and publish one HTTP port.

## Decision

- The demo is a Docker Compose project on Citadel, started over SSH.
- The public name is `https://nog.casa.devly.sh`. The web container is the only one on the proxy network.
- That container serves the built client and forwards `/socket.io/` to the game container. Core, encounter, and the bot run together there.
- Secrets stay in an env file on the server. They are not copied into the image, the repo, or this record.
- The world is still in memory. A restart of the core container clears it.

## Consequences

- A player opens one name. The socket uses that same name.
- Cognito stays the door. The core container needs AWS credentials to ask Cognito who the token belongs to.
- The Fargate stack stays undeployed.

## Alternatives considered

- S3, CloudFront, and a small EC2 instance, as plan 0005 proposed. Rejected for this showing. The author asked for Citadel.
- The old Docker Hub images `devlysh/newordergame-core` and `devlysh/newordergame-encounter`. Rejected. Those Dockerfiles still expect Node 16, npm, and a webpack build that does not build the current workspaces.
- One process image pushed through a registry. Rejected. The server can build the compose project from the synced tree.
