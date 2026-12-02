# ADR 0006: Power grows by use

- Status: accepted
- Date: 2026-12-02

## Context

Fallout lets you spend points on skills you have not practiced. The author does not want that. The reference is Ultima Online: doing a thing is what raises it. Killing rats does not raise explosives.

`Outlook` is a different system. It is who the character is, chosen at creation, not a skill you train by repeating an action. This ADR does not replace it.

## Decision

- Attributes and skills start without a point pool and without a level-up spend.
- An action can raise only the attributes and skills that action uses. A test for this rule is: resolving a melee hit does not change a demolition skill.
- Hearing, sight, speed, and similar checks read the trained values. They do not keep a single constant once the skill module exists.
- The gain curve, the caps, and the starting floor are specified in [plan 0007](../plans/0007-use-based-skills.md). Those numbers stay proposals until that plan is accepted. The principle in this ADR does not.

## Consequences

- The first hearing module takes speaker and listener stats as inputs, even before the live game is awarding gains. Passing a fixed "average person" is allowed in tests. Hooking speech to the tick waits until gains are real.
- Character creation does not grow a point allocator. Any starting difference has to be a fixed background, decided later, and still not a pool of points.
