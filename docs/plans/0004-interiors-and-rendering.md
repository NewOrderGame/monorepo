# Plan 0004: Interiors and rendering

- Status: proposed
- Date: 2026-12-02

The interior grid is hexes, accepted in [ADR 0009](../adr/0009-hexes-inside-meters-outside.md). This plan still holds how the room is drawn and what the first interior contains.

## Two views, one chrome

The outdoor view stays Leaflet on real OSM tiles. The camera lock already matches a game viewport better than a free map.

The indoor view is a hex map of one building. The player enters from a door on the footprint and walks cell to cell.

Both views sit in the same Fallout 2-like frame, drawn as web UI around the viewport:

- A message log for speech, combat, and later God's prose.
- A portrait and a short condition line.
- Text actions (Look, Talk, Use, Inventory), not a virtual joystick.

The frame is CSS. The city is Leaflet. The interior is a canvas. Rules for movement and hearing do not live in either renderer.

## What already existed

The encounter package was the location-site builder. On 2024-03-15 commit `2242358` renamed `location-site-builder` to `encounter` and kept `indoor-hex-map-store`.

Entering a building did this:

- Overpass returned the OSM way.
- `OverpassUtils.convertWayToAxialHex` rotated the footprint so the longest wall lay on the x axis, projected the nodes into meters, and rounded them to axial coordinates.
- `IndoorHexMap` built two bool layers from that outline: exterior walls along the edges, and the interior fill.
- `LocationSitePage` drew the grid with Pixi. A click marked reachable cells and a path (`HexMap.findReachable`, `HexMap.findPath`).

The hex library lived in `@newordergame/common`: `hexagon.ts`, `hex-map.ts`, `indoor-hex-map.ts`, plus about a thousand lines of tests. It was written in August 2023 (`4646636` and the commits around it). Its cube coordinates follow [Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/), as [ADR 0009](../adr/0009-hexes-inside-meters-outside.md) records.

On 2024-12-01 commit `41535f2` (`WIP`) deleted that library, the Pixi page, and the indoor store. About 3200 lines left. The same day `6183526` removed `enter-building` and the npc package. What remained of encounter is look-around: find the footprint and log its id.

The code is still in git at `41535f2^`. A new interior should start by reading that, not by inventing a second hex grid. The character-meeting encounter in core is a different system. It has existed since 2022 and was not the hex map.

## Why Pixi, and not a full RPG kit

Buildings are generated from silhouettes. A tileset maker assumes a person painted the rooms. We do not have that person, and the maps would not match OSM.

Pixi draws sprites. It does not own the tick, the inventory, or pathfinding. Hex coordinates stay in our TypeScript (axial coords, 1 m per hex, matching [plan 0002](0002-spatial-speech.md)). That keeps interiors testable without a browser.

Art without a designer: one permissive top-down tileset (Kenney CC0, or a similarly licensed roguelike set), nearest-neighbor scaled so the pixels stay chunky. Placeholder character. Walls, floor, door, and a few props are enough for the first interior.

Phaser, Excalibur, and RPG Maker were considered. They want to be the game. We already have a server tick and a React chrome. A second game framework would split input and tests. Tiled can still be used later to look at a tileset; it is not the source of building layouts.

## First interior, when we get there

1. Take the footprint the encounter process already finds.
2. Rasterize it to hexes. Boundary hexes are walls. One hex is a door. When OSM has an entrance node on that wall, the door is there ([ADR 0011](../adr/0011-door-comes-from-osm.md)). Otherwise the door stays in the middle of the longest wall.
3. The inside is a single room. Props come from OSM tags when present (`amenity=bank` can place a counter). Missing tags mean an empty room with a floor.
4. Walking is server-authoritative, same as the street. A click walks a path one hex per tick ([ADR 0014](../adr/0014-one-tick-walks-indoors.md)). The client shows the result. Inside, the hexes stay one size and the walker stays centered ([ADR 0013](../adr/0013-the-walker-stays-centered.md)). Enter walks to that door on the street and opens the room on arrival ([ADR 0017](../adr/0017-walk-to-the-door.md)). Leave is only from the door or the cell beside it ([ADR 0016](../adr/0016-leave-from-the-door.md)).

Several rooms, stairs, and furniture you can use come after one room is honest.

`CellElement` in common is the existing vocabulary. Reuse it where the names fit. Do not invent a second enum for the same floors and walls.

## UI slice order

The message log is on the world screen as a local echo: whisper, talk, or shout, shown only to the speaker. It does not call `hear()` and it does not send the line. Other ears come after this.
