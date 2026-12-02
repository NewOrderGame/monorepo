# Plan 0003: Outlook

- Status: proposed
- Date: 2026-12-02
- Friction and hostility are in `packages/common/src/lib/outlook.ts`. The character screen and `areEnemies` still use the tuple.

## Same system

`Outlook` already exists. It is the character's stance, stored on `CharacterStats`, and `areEnemies` already reads it. The revival keeps that name and that object. `Worldview` was a rename of the same idea, and we are not introducing a second model beside it.

What changes, when this plan is accepted, is the shape of the axes and the hostility rule. Skills do not move into outlook. Outlook is chosen. Skills are trained by use ([ADR 0006](../adr/0006-power-grows-by-use.md)).

## What the code does today

`Outlook` is a tuple:

| Index | Current label | Schema | Character form |
| --- | --- | --- | --- |
| 0 | Good / Bad | -100..100 | -10..10 |
| 1 | New / Old | -100..100 | -10..10 |
| 2 | Order / Chaos | -100..100 | -10..10 |

`areEnemies` is true when any axis has opposite strict signs. `+1` and `-1` on one axis are enemies. Zero is not opposite. Nothing else reads outlook.

## Proposed axes

Named fields on `Outlook`, integers from -100 to 100. Zero means uncommitted.

| Field | -100 | +100 |
| --- | --- | --- |
| `continuity` | Old. Keep what is left. | New. Break it and build. |
| `order` | Chaos. | Order. |
| `reason` | Faith. | Reason. |

Good/Bad leaves character creation. It only fed the enemy check. Harm and care can become reputation from acts later. They are not a fourth slider in this plan.

The form uses -100..100, with the pole names on the slider. The -10..10 inputs are a placeholder.

Outlook does not change hearing distance. A faithful character does not hear farther than a rational one. God may later weigh outlook when it judges a social outcome. The meters come from skills and the speech law.

## Hostility

Friction replaces "any sign differs".

```text
gap(axis) = abs(a - b)          // 0..200
friction  = (gap(continuity) + gap(order) + gap(reason)) / 6   // 0..100
```

Hostile when both are true:

- `friction >= 50`
- at least one axis has opposite signs, and both absolute values on that axis are `>= 25`

`+10` against `-10` is a small disagreement. One fully polarized axis alone is about 33 friction, so it is not enough. Two strong opposites are. A zero outlook is not hostile to a polarized one.

Personal grudges stay out of `Outlook`. They belong with acts and memory, later.

## Migration

Keep the tuple and `areEnemies` until the slice that changes the character screen and the sight flag together. That slice replaces the tuple with the named fields on the same `Outlook` type. Nothing is persisted today, so there is no save to convert. There is no parallel `Worldview` type.

The sign of each old index was never labeled in the form. The table above is the meaning going forward: negative is the left-hand pole.

## Tests to write when accepted

- Friction of identical outlooks is 0. Friction of opposite poles on all three axes is 100.
- `+10` / `-10` on one axis, zeros elsewhere, is not hostile.
- `+80` / `-80` on two axes is hostile.
- `+80` / `-80` on one axis only is not hostile.
- A zero outlook is not hostile to a fully polarized one.
