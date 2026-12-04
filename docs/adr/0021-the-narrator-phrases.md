# ADR 0021: The narrator phrases

- Status: accepted
- Date: 2026-12-04

## Context

Look around on the street returns a list of OSM facts. The author wants that moment, and later moments, to read as a book written as it happens. The model writes the paragraph. It does not decide what the world does.

[ADR 0005](0005-god-decides.md) made the model the one who chooses a legal outcome. [ADR 0007](0007-game-text-is-english.md) made player-facing prose English. The author now wants a narrator who only phrases, in Ukrainian, second person, present tense.

## Decision

- Laws build the snapshot and the ruling. The narrator writes 1–2 paragraphs, about 70–110 words, after the ruling. Prose does not move the character, spend an item, or start a fight.
- The voice is Ukrainian, second person, present tense. Code, identifiers, the journal, labels, and the message log stay English.
- What the character can notice is a list of facts: id, name, kind, distance, and a side only when the geometry computed one. A missing body, empty hands, or missing weather is omitted. The narrator does not invent pain, gear, or "to the right" from a name.
- One model, two calls, when a provider exists. The first call returns only an intent from a closed list: `look`, `say`, `attack`, `unsupported`, plus a target id taken from the snapshot. The second call writes the paragraph. This slice does not call a provider.
- "I fly to space" and "I attack the merchant" use the same gate. An action the laws do not have is a refusal. The narrator may phrase the refusal. The body stays where it is.
- Attack is allowed only when the target is a person in the snapshot and a combat law exists. There is no combat law yet, so an attack is a refusal.

## Consequences

- Street look still shows the OSM list. The contract lives in `@newordergame/common` and is covered by tests.
- The vendor and the key are their own ADR, written when the first real call is added. Until then a missing model does not change the world.
- [ADR 0005](0005-god-decides.md) still keeps laws as the envelope. The narrator no longer chooses inside it.
- [ADR 0007](0007-game-text-is-english.md) still covers chrome and the log. Narration paragraphs are the exception.

## Alternatives considered

- The model both understands the sentence and writes the scene in one call. Rejected. The paragraph would apply a fight the server never started.
- First person, past tense. Rejected. The sample the author liked is "Ти йдеш", and a book written in the moment is present tense.
- Perceived as draft sentences ("a wall runs to the right"). Rejected. The model would repeat a direction nobody measured.
- Two products, two memories. Rejected. One model, two prompts, is enough. They must not share a single free-text reply.
