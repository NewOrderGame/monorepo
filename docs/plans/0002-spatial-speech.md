# Plan 0002: Spatial speech

- Status: proposed
- Date: 2026-12-02
- Implemented by `packages/common/src/lib/speech.ts`. The live street check uses distance only.
- Where each mode is allowed is revised in [plan 0009](0009-places-and-speech.md). On the world map only a shout is heard. Whisper and talk belong to an encounter or a building.

## Intent

The first version let all three modes work everywhere:

| Mode | Who hears it | Across a wall |
| --- | --- | --- |
| Whisper | Someone next to you | No |
| Talk | A normal outdoor conversation | No |
| Shout | Farther, including the other side of one building shell | Yes, one shell, muffled |

There is no global chat channel. A message has a speaker, a mode, and a delivery: `clear`, `muffled`, or not delivered.

The meters below are the law for an uninjured listener and speaker at skill 50. Real range is those meters times the factors in [plan 0007](0007-use-based-skills.md). Outlook does not scale them. God ([ADR 0005](../adr/0005-god-decides.md)) may decide what a heard line does to the listener. God does not mark a line heard when this law returns `none`.

## When the stats join

The contract is part of this plan now, so the first function is not a table of constants with a multiplier bolted on later.

- The first hearing slice takes `hearing`, `voice`, and a condition factor as inputs and applies the factors from plan 0007. Tests may pass skill 50.
- The skill-gain module (plan 0007) lands before speech is connected to the live tick. The first whisper in the running game already uses the character's skills.
- Body conditions beyond "factor is 1" wait for the body model. The parameter exists from the first function.

## Spaces

- **Outdoor.** Meters, same haversine the tick already uses. A building footprint blocks whisper and talk when the segment crosses it.
- **Indoor.** Hex grid, 1 meter from center to center. Walls and closed doors block whisper and talk. An open door is a passable hex. Distance is the shortest path through passable hexes, so a wall corner blocks even when the straight line looks short.
- **Shell.** The outdoor/indoor boundary of one footprint. Shout crosses one shell. It does not pass into a second building behind the first.

One floor for now. A shout does not fill other floors. Stairs can wait.

## Base ranges at skill 50

Whisper outdoors is 1.5 m rather than a strict 1.0 m. Positions on the street are coarse and the tick is 4 Hz, so 1.0 m flickers. 1.5 m is still arm's length. A trained ear (`hearing` 100) hears that whisper at 2.25 m. An untrained ear (`hearing` 0) hears it at 0.75 m. Voice does not stretch a whisper past 1.1×.

Whisper indoors is a base path of 2 hexes: the six neighbors and the next ring. The hearing factor scales that path, then the result is rounded to the nearest hex. Two hexes is a corner of a room.

| Mode | Outdoor base | Indoor base | Shell |
| --- | --- | --- | --- |
| Whisper | 1.5 m, clear, footprint blocks | Path of 2 hexes, clear | Does not cross |
| Talk | 12 m, clear, footprint blocks | Path of 8 hexes, clear, same floor | Does not cross |
| Shout | 60 m clear if the segment stays outdoors | Whole current floor, clear, doors ignored | See below |

Shout across the shell, distances still after the skill factors:

- Speaker outdoors, listener indoors: muffled if that listener's footprint is within the shout range of the speaker. Listeners in any other building hear nothing.
- Speaker indoors, listener outdoors: muffled if the listener is within 40 m, times the same factors, of the speaker's footprint.
- Speaker indoors, listener in another building: not delivered.

12 m talk is a quiet street, not a square. 60 m shout is a short block. The 40 m spill is the street in front of this building.

Muffled is a flag on the delivered message. The log can render it quieter later. The rule module only returns the flag.

A trained shout at skill 100 is `60 * 1.5 * 1.3 = 117` m outdoors before weather. That is the cap of a powerful voice and a sharp ear, not the everyday case.

## Weather

Rain or wind can multiply talk and shout range later. Whisper stays. The factor is an input, default 1, so God and the hearing law read the same weather.

Party radio, open windows, and floor-to-floor shouts are out of the first module.

## Tests to write when this plan is accepted

Pure function `hear({ speaker, listener, mode })` returns `clear`, `muffled`, or `none`. Speaker and listener carry `hearing`, `voice`, and `condition`.

Cases at skill 50 and condition 1:

- Outdoor talk at 12 m is clear; at 13 m is none.
- Outdoor talk with a footprint on the segment is none.
- Outdoor whisper at 1.5 m is clear; at 2 m is none.
- Indoor whisper at hex distance 2 is clear; at 3 is none; at distance 1 around a wall is none.
- Shout on the street is muffled inside the nearest footprint and none inside the building behind it.
- Shout inside is clear in another room of the same floor behind a closed door, and muffled on the pavement within 40 m.
- Shout inside is none in the building across the street.

Cases that exist so stats cannot be forgotten:

- Skill 50 at 12 m talk is clear. The same pair with listener `hearing` 0 is none, because 12 m is past `12 * 0.5`.
- Listener `hearing` 100 hears talk at 18 m (`12 * 1.5`) and does not hear it at 19 m.
- Speaker `voice` 100 and listener `hearing` 100 hear a whisper at 2 m and do not hear it at 3 m. Whisper caps the voice factor at 1.1, so the range is `1.5 * 1.1 * 1.5 = 2.475` m. The full talk factor of 1.3 does not apply.
- Outlook is not an input.

No socket event and no UI in that slice.
