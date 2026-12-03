# Plan 0005: Demo hosting

- Status: proposed
- Date: 2026-12-02

## Goal

Put a build on `newordergame.com` that other people can open. Cost should stay in the range of one small machine plus a static site, not a load balancer and a multi-AZ cluster.

The showing that was built is the Citadel path, accepted in [ADR 0019](../adr/0019-the-demo-runs-on-citadel.md). The public name is `https://nog.casa.devly.sh`. This plan still does not authorize the Fargate stack.

## What is already in the account shape

- Route 53 zone for `newordergame.com` (the CDK stacks look it up).
- UI stack sketch: private S3, CloudFront, name `play.newordergame.com`.
- Core stack sketch: VPC in two AZs, Fargate, application load balancer, HTTPS on `core.newordergame.com`.
- Cognito user pool in Frankfurt (`eu-central-1`).
- A second, non-AWS path: Docker started over SSH on Citadel.

The Fargate stack is the wrong bill for a demo. An ALB is a standing monthly cost, and a CDK VPC with two AZs often adds NAT gateways on top. Leave that stack undeployed for the showing.

## Proposed shape

- **Static client.** S3 and CloudFront, which the UI stack already sketches. Point the name we actually want (`play` or the apex) at it when we deploy. Pennies at demo traffic.
- **Game process.** One small always-on instance in `eu-central-1`, because Socket.IO wants a long-lived process. Lightsail, or one `t4g` EC2, with Caddy or nginx terminating TLS. No ALB, no NAT, no second task.
- **Identity.** Keep Cognito if the pool still exists. Its free tier covers showing the game to a few people. If the pool is gone, the boot slice should say so, and a nickname-only door can stand in until Cognito is recreated. That stand-in is its own decision.
- **State.** In-memory is acceptable for a demo if the page says the world resets when the process restarts. A database is not part of the cheap showing.
- **Overpass and map tiles.** The demo needs the footprint API and a map style to be reachable from that instance and from browsers. The committed Mapbox token should be rotated before a public URL exists, in its own slice, without pasting the token into the repo docs.

## Out of scope

ECS, Fargate, Aurora, ElastiCache, and multi-region. WebSocket API Gateway would mean rewriting the socket layer to save a small instance. Not worth it for a showing.
