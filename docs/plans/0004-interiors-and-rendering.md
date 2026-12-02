# Plan 0004: Interiors and rendering

- Status: proposed
- Date: 2026-12-02

## Two views, one chrome

The outdoor view stays Leaflet on real OSM tiles. The camera lock already matches a game viewport better than a free map.

The indoor view is a hex map of one building. The player enters from a door on the footprint and walks cell to cell.

Both views sit in the same Fallout 2-like frame, drawn as web UI around the viewport:

- A message log for speech, combat, and later God's prose.
- A portrait and a short condition line.
- Text actions (Look, Talk, Use, Inventory), not a virtual joystick.

The frame is CSS. The city is Leaflet. The interior is a canvas. Rules for movement and hearing do not live in either renderer.

## Why Pixi, and not a full RPG kit

Buildings are generated from silhouettes. A tileset maker assumes a person painted the rooms. We do not have that person, and the maps would not match OSM.

Pixi draws sprites. It does not own the tick, the inventory, or pathfinding. Hex coordinates stay in our TypeScript (axial coords, 1 m per hex, matching [plan 0002](0002-spatial-speech.md)). That keeps interiors testable without a browser.

Art without a designer: one permissive top-down tileset (Kenney CC0, or a similarly licensed roguelike set), nearest-neighbor scaled so the pixels stay chunky. Placeholder character. Walls, floor, door, and a few props are enough for the first interior.

Phaser, Excalibur, and RPG Maker were considered. They want to be the game. We already have a server tick and a React chrome. A second game framework would split input and tests. Tiled can still be used later to look at a tileset; it is not the source of building layouts.

## First interior, when we get there

1. Take the footprint the encounter process already finds.
2. Rasterize it to hexes. Boundary hexes are walls. One hex on the street edge is a door.
3. The inside is a single room. Props come from OSM tags when present (`amenity=bank` can place a counter). Missing tags mean an empty room with a floor.
4. Walking is server-authoritative, same as the street. The client shows the result.

Several rooms, stairs, and furniture you can use come after one room is honest.

`CellElement` in common is the existing vocabulary. Reuse it where the names fit. Do not invent a second enum for the same floors and walls.

## UI slice order

The message log can land before Pixi. It is the place shout, talk, and God's prose will appear. A log under the Leaflet map already starts to feel like the target UI, and it does not wait on interior generation.
