# Plan 0007: Use-based attributes and skills

- Status: proposed
- Date: 2026-12-02

The principle is accepted in [ADR 0006](../adr/0006-power-grows-by-use.md). The numbers below are the part to confirm.

## Two layers

Ultima Online is the reference for how power moves, not a list of skills to copy.

| Layer | Examples | What it feeds |
| --- | --- | --- |
| Attributes | `strength`, `dexterity`, `intelligence` | Carry, melee force, speed, precision, whether a knowledge check is even plausible |
| Skills | `hearing`, `voice`, `marksmanship`, `melee`, `lockpicking`, … | The specific act |

`Outlook` is neither. It is not trained by grinding an action.

A skill exists only if some law reads it. The first set is the one hearing and a single weapon need: `hearing`, `voice`, `marksmanship`. More skills arrive with the action that uses them.

## How a gain happens

You attempt an act with a difficulty from 0 to 100.

- The success chance comes from your skill against that difficulty. A master almost always opens an easy lock. A novice almost never opens a hard one.
- A gain roll happens because you used the skill, success or failure.
- The gain chance is high when your skill is below the difficulty, small when the act is trivial for you, and small when the act is far beyond you. You learn from work at the edge of your ability.
- The act lists the skills and attributes it may raise. Those are the only numbers that move.
- Melee combat does not raise `marksmanship` or a demolition skill. That case is a required test, because it is the failure this system exists to prevent.

Attributes move the same way, from the strain the act actually puts on the body or the mind. A long walk can touch `dexterity`. Reading a mechanism can touch `intelligence`. Shooting does not raise `strength` just because a fight happened.

## Caps and the start

Everyone begins at the same floor. There is no pool of points to assign.

| Value | Proposal |
| --- | --- |
| Skill range | 0.0 .. 100.0 |
| Starting skills | 20.0 |
| Attribute range | 10 .. 100 |
| Starting attributes | 30 / 30 / 30 |
| Attribute sum cap | 200 |

At the attribute cap, a gain in one attribute requires another attribute to give a point back. The point comes from the attribute this act did not use. That is how a specialist appears without a menu.

Skills do not all sit at 100. While the character is at a proposed skill-total cap of 500, a gain in a practiced skill lowers a skill this act did not use, the least recently used one. Below the cap, unused skills stay where they are. This is the Ultima-style atrophy, and only at the cap, so a new character is not punished for ignoring lockpicking.

Fixed backgrounds ("was a clerk") can seed a skill above 20 later. They are a named package, not points to distribute. They are outside the first module.

## Where the numbers go

Laws take the current skill. They do not keep a parallel constant.

Hearing is the first consumer, in [plan 0002](../plans/0002-spatial-speech.md):

```text
listenerHearing = 0.5 + hearing / 100
  skill 0 → 0.5×, skill 20 → 0.7×, skill 50 → 1.0×, skill 100 → 1.5×

voiceProjection = 0.7 + voice / 100 * 0.6
  skill 0 → 0.7×, skill 50 → 1.0×, skill 100 → 1.3×
```

The base meters in the speech plan are an uninjured person at skill 50, where both factors are 1.

Whisper uses `listenerHearing` and caps `voiceProjection` at 1.1. A strong voice does not turn a whisper into a conversation across the street. Talk and shout use the full voice factor. Pain, deafness, or a sealed helm multiply the listener by a condition factor of 1 or less. Those conditions arrive with the body model. Until then the factor is 1.

The same pattern later replaces the flat `sightRange` and the creation `speed` of 30 m/s. Not in the first skill slice.

## Tests for the first module

- Using `melee` at a difficulty near the current skill can raise `melee`. It leaves `marksmanship` unchanged.
- An easy act (difficulty 10, skill 90) has a lower gain chance than an act at the skill's edge.
- An act far above the skill (difficulty 95, skill 10) can succeed only rarely and gains slowly.
- At attribute sum 200, a strength gain lowers an attribute the act did not use.
- Below the skill-total cap, a hearing gain does not lower `voice`.
- `hearingRangeFactor(0) === 0.5`, `hearingRangeFactor(50) === 1`, `hearingRangeFactor(100) === 1.5`.

No UI and no model call in that slice.
