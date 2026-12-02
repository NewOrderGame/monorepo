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

The player chooses an act and a target. They do not choose a difficulty.

A law reads the target and computes one number from 0 to 100. For a skill that number is the opposition. For an attribute it is the strain. The training module only compares the character's current value with that number. It does not know what a lock or a sword is.

| Law | Where the number comes from |
| --- | --- |
| Melee hit | The defender's `melee`. A rat at 15, a person at 70. |
| Lock | `rating` stored on the lock. A latch and a vault are different objects. |
| Marksmanship | Distance and cover, computed by the shot law. A point-blank shot is low. A long shot is high. The formula arrives with combat. |
| Hearing, voice | `rangeEdge(distance, range)`. 0 against your ear, 100 at the edge of the range the spatial law already gave you. Beyond the range the sound did not arrive, so there is no check and no gain. |
| Strength | How hard the load is relative to what that strength can already carry. An empty hand is near 0. |
| Dexterity | How much of the body's speed the act used: a long walk, a rushed shot. |
| Intelligence | How hard the text or the mechanism is. That hardness is a property of the thing. |

Success is your value against that opposition. A master almost always beats a weak target. A novice almost never beats a strong one.

A gain roll happens because the skill or attribute was used, on a success or a failure. The chance peaks when the opposition is about equal to the current value: the act can go either way. A trivial target barely teaches. A hopeless one barely teaches. That is what stops a high `melee` from growing by killing rats, and what stops a whisper in someone's ear from training a master.

A check names one skill or one attribute. A melee law may call `melee` and then `dexterity`. It does not call `demolition`. Killing something does not raise explosives, because no explosives law ran.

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

- A `melee` check against a defender of the same skill can raise `melee`. It leaves `marksmanship`, `demolition`, and `strength` unchanged.
- Opposition 10 against skill 90 has a lower gain chance than opposition 90. Opposition 95 against skill 10 succeeds only rarely and gains slowly.
- `rangeEdge` is 0 at distance 0, 100 at the range, and no check past the range.
- At attribute sum 200, a strength strain at that strength lowers an attribute the strain did not use.
- A trivial strain (0) against strength 80 almost never gains.
- Below the skill-total cap, a hearing check does not lower `voice`.
- `hearingRangeFactor(0) === 0.5`, `hearingRangeFactor(50) === 1`, `hearingRangeFactor(100) === 1.5`.

No UI and no model call in that slice.
