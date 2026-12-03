# Plan 0009: Places and where speech works

- Status: proposed
- Date: 2026-12-03

The grid is accepted in [ADR 0009](../adr/0009-hexes-inside-meters-outside.md): meters on the city map, hexes inside a building and inside an encounter. This plan still holds the speech numbers.

The street code in [plan 0002](0002-spatial-speech.md) still lets a whisper and a talk travel outdoors. This plan replaces that idea. Do not change `hear()` until a slice says so.

## Three places

| Place     | What it is                                                                                 | How you arrive                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| World     | The city map. Meters, OSM tiles, no hexes.                                                 | You are already there.                                                                                                                                                                                          |
| Encounter | A meeting on the street or in a yard. A hex scene built from the OSM around that spot.     | You walk within the encounter distance, you click an encounter you can see, or you reach a meeting that is already open. Someone who arrives later falls in too. That fall-in is already the join path in core. |
| Building  | A place with a footprint. A hex scene built from that silhouette. It stays when you leave. | You step through a door.                                                                                                                                                                                        |

An encounter is a meeting. A building is a place. They both use hexes, and they both use the same local speech rules below. They are not the same word. A meeting can happen in front of a bank without anyone entering the bank. Entering the bank is not a meeting. Nobody is asked yes or no. Standing within 10 m is the collision, and a later arrival falls in too. [ADR 0018](../adr/0018-a-meeting-is-a-collision.md).

Look around on the street is a reading, not a scene. [ADR 0010](../adr/0010-street-look-is-a-reading.md). The encounter hex scene is still later. God may later phrase that reading. This plan does not call a model.

Enter closes the preview, walks you to the door, and leaves the street only when you arrive. It does not open a meeting. [ADR 0012](../adr/0012-entering-leaves-the-street.md). [ADR 0017](../adr/0017-walk-to-the-door.md). Leave is only from the door or the cell beside it. [ADR 0016](../adr/0016-leave-from-the-door.md).

## Speech

There is still no global channel. The world accepts a request to speak, then decides who hears it.

| Mode    | World map                              | Encounter or building                                                                                                |
| ------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Whisper | No                                     | A couple of hexes. Walls block.                                                                                      |
| Talk    | No                                     | The place, with the size rule below.                                                                                 |
| Shout   | Yes. Everyone who can see the speaker. | The whole place, and everyone outside who can see the building. [ADR 0015](../adr/0015-speech-inside-a-building.md). |

On the world map the only button that does anything is Shout. Whisper and Say wait until you are in an encounter or a building.

## Giant buildings

Talk does not fill a factory or a station. If the footprint's longest side is 40 m or less, talk fills that floor and walls still block. If it is longer, talk reaches 12 hexes through passable hexes, and walls block. Shout ignores interior walls, fills the floor, and reaches people outside who can see the building ([ADR 0015](../adr/0015-speech-inside-a-building.md)).

40 m and 12 hexes are the numbers to confirm. Room splitting can replace the cap later. Until a floor is split, the cap is the whole rule.

## Bots, known and left

The stand-in appears at the middle of a building wall, walks to another wall, and disappears. One at a time. God chooses later when a bot appears, where, and who they are.

## Not this plan

Radio, emotes, and out-of-character lines from FOnline 2238. Skills stay with Ultima Online ([ADR 0006](../adr/0006-power-grows-by-use.md)). The chat box stays with FOnline 2238 ([ADR 0008](../adr/0008-fonline-2238-chat.md)). Speech stays in the world tick.
