# ADR 0008: Speech chrome follows FOnline 2238

- Status: accepted
- Date: 2026-12-03

## Context

FOnline 2238 is a multiplayer Fallout client. Its chat is the reference for how a line is sent. Sources: the [shortcuts page](https://fo2238.fodev.net/wiki/Shortcuts), the [in-game chat page](https://fo2238.fodev.net/wiki/In-game_chat), and the Vault-Tec manual (February 2077 edition in the community PDF).

In that game you type into one box. The line floats over your head and is also kept in a message window. How long it floats depends on its length.

| Send | Key | Also |
| --- | --- | --- |
| Say | Enter | |
| Shout | Ctrl+Enter | `/s` or `.s`. Heard much farther. A distant shout shows `?` instead of a name. |
| Whisper | Alt+Enter | `/w` or `.w`. Heard within about 2 hexes, not aimed at one name. |
| Radio | Shift+Enter | `/r`. Needs a radio on a channel. The sender's name is not shown. |
| Emote | | `/e`, or asterisks, shown in pink. |
| Out of character | | `/o`, brown, readable even while down. |

A dead or unconscious character can only whisper. F5 expands the message window.

## Decision

- FOnline 2238 has more than chat: combat, radios, death, the interface. This ADR takes only how a line is sent. Attributes and skills stay with Ultima Online, in [ADR 0006](0006-power-grows-by-use.md). Anything else from 2238 needs its own ADR.
- One text box. Three buttons send it: Whisper, Say, Shout. The labels are English, per [ADR 0007](0007-game-text-is-english.md).
- Enter says. Alt+Enter whispers, as in 2238.
- Shift+Enter shouts. In 2238 that key is the radio. This game has no radio yet, and the author asked for shout on that key. Ctrl+Enter is left free so a later radio can take the 2238 shout key, or shout can move back to Ctrl+Enter when the radio arrives.
- The latest line is drawn above the character: plain for say, faint for whisper, red and bold for shout.
- `/s` and `/w` prefixes are not in this slice.

## Consequences

- Radio, emotes, out-of-character speech, and the `?` name on a distant shout are later slices.
- A spoken line is a request. The world runs `hear()` and sends the result to the ears that heard it. On the street that is distance only: building shells are not in the world yet, and hearing skill is still the base value of 50.
- Speech stays inside the world tick. It is one decision next to movement, not a service of its own. A service appears when something has its own life, the way bots do.
- The line above a head leaves after a few seconds. A longer line stays longer, up to eight seconds. The log keeps it.
