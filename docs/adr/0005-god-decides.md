# ADR 0005: God decides, priests observe

- Status: accepted
- Date: 2026-12-02

## Context

The first draft of the revival called the language model a narrator: it would describe a step the server had already resolved. That makes the model a caption. The author wants the opposite. The model is the god of this world. It decides. People do not play that role. Admins watch the decisions the way priests watch a rite, with their own instruments.

The game also has laws that must stay testable: walls, distance, ammo, and skills that rise because you used them. A god that can ignore those laws makes the stats meaningless. A god that only writes flavor text does not decide anything.

## Decision

- The language model is God. It chooses what happens next.
- Laws are ordinary TypeScript. They return an envelope of legal outcomes. God chooses inside that envelope. A whisper does not become audible at 100 m because the prose said so. A shot does not invent rounds the inventory does not have.
- If a later slice allows a choice outside the envelope, the priest journal records it as a break of the law. The default interface offers only legal choices.
- Players receive the decision as the world: Ukrainian prose, and the state change the decision required.
- Priests are admins, not a player class. They do not steer the story in the normal loop. They can read the journal: the snapshot that went in, the envelope, and the choice that came out. Cognito already has an `isAdmin` attribute. The tools that use it arrive with the God slice, in [plan 0006](../plans/0006-god.md).
- No model call is added before that plan's prerequisites exist: laws for the action, a snapshot, and a journal a priest can read.
- The narrator phrases the moment after the ruling. It does not choose the outcome. [ADR 0021](0021-the-narrator-phrases.md).

## Consequences

- Hearing, skills, and inventory are laws God consumes. They are built before the first model call. See [plan 0007](../plans/0007-use-based-skills.md) and [plan 0002](../plans/0002-spatial-speech.md).
- The provider, the prompt, and the priest screens are still undesigned details in plan 0006. This ADR fixes the role, not the vendor.
- Player-facing sentences stay Ukrainian content. The prompt and the journal stay English in code, with the model's reply stored as the player heard it.

## Alternatives considered

- Narrator only. The server would decide every outcome and the model would describe it. Rejected by the author: the model decides.
- God without laws. Stats would not actually change hearing or a shot. Rejected because the author also wants character stats to change what the world allows.
