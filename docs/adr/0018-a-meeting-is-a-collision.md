# ADR 0018: A meeting is a collision

- Status: accepted
- Date: 2026-12-03

## Context

Two people within 10 m are pulled into a meeting, and anyone who later comes within 10 m of that meeting falls in too. A bot does the same. The author considered asking Encounter or No first, letting a refusal step aside, and asking again when a third or fourth person approaches. That question grew a queue, a timeout, and a separate rule for bots.

The author wants no question.

## Decision

- A meeting is a collision. Nobody is asked yes or no.
- Two people within 10 m, both 5 s past their last meeting, open it and both fall in.
- A third person, a fourth, and a bot fall in when they come within 10 m of a meeting that is already open.
- Refusal is leaving. The 5 s cooldown is what keeps the meeting from grabbing you again at once.

## Consequences

- The street stays sticky. Standing in range is the choice.
- A bot never needs a button.

## Alternatives considered

- Ask both people before the meeting opens. One Encounter pulls the other in. No steps aside. Rejected. The author does not want a question.
- Ask only the pair, and let later arrivals fall in. Rejected with the question itself.
- Ask each newcomer, and let a bot fall in only after the meeting exists. Rejected for the same reason.
- Let the people inside approve who may enter. Rejected. A meeting is not a door.
