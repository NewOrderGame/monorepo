import {
  CellActionPermission,
  CellElement,
  IndoorHexMap,
  Utils,
  WayOverpassElement,
  describeRoom,
  openFacadeDoor
} from '..';
import { HexMap } from './hex-map';

// OSM way 160116255, a hotel on Rishelievska in Odesa.
const hotel: WayOverpassElement = {
  type: 'way',
  id: 160116255,
  bounds: [],
  nodes: [],
  geometry: [
    { lat: 46.4850659, lon: 30.740311 },
    { lat: 46.4851569, lon: 30.7403212 },
    { lat: 46.4851674, lon: 30.7401561 },
    { lat: 46.4850807, lon: 30.7401436 },
    { lat: 46.4850659, lon: 30.740311 }
  ]
};

const count = (map: IndoorHexMap, element: CellElement) => {
  return map.map.flat().filter((cell) => cell.element === element).length;
};

const emptyWay = {
  ...hotel,
  id: 0,
  geometry: [] as WayOverpassElement['geometry']
};

describe('a building footprint', () => {
  it('does not read a wall from an outline that is too short', () => {
    expect(Utils.Overpass.convertWayToAxialHex(emptyWay)).toEqual([]);
    expect(
      Utils.Overpass.convertWayToAxialHex({
        ...emptyWay,
        geometry: [{ lat: 46.485, lon: 30.74 }]
      })
    ).toEqual([]);
    expect(Utils.Overpass.determineLongestWallIndex(emptyWay)).toBe(-1);
  });

  it('builds no cells when the outline is empty', () => {
    const interior = new IndoorHexMap('empty', '0', 0, []);

    expect(interior.maxX).toBe(-1);
    expect(interior.maxY).toBe(-1);
    expect(interior.map).toEqual([]);
  });

  it('turns an Odesa hotel outline into walls and a floor', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const interior = new IndoorHexMap('hotel', '160116255', 0, outline);

    expect(outline.length).toBe(hotel.geometry.length);
    expect(count(interior, CellElement.WALL)).toBeGreaterThan(0);
    expect(count(interior, CellElement.FLOOR)).toBeGreaterThan(0);
  });

  it('lays the longest wall flat', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const longest = Utils.Overpass.determineLongestWallIndex(hotel);

    expect(outline[longest].y).toBe(outline[longest + 1].y);
    expect(outline[longest].x).not.toBe(outline[longest + 1].x);
  });

  it('fills every cell with void, wall, floor, or a rock', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const interior = new IndoorHexMap('hotel', '160116255', 0, outline);
    const cells = interior.map.flat();
    const filled =
      count(interior, CellElement.VOID) +
      count(interior, CellElement.WALL) +
      count(interior, CellElement.FLOOR) +
      count(interior, CellElement.ROCK);

    expect(count(interior, CellElement.VOID)).toBeGreaterThan(0);
    expect(count(interior, CellElement.WALL)).toBeGreaterThan(0);
    expect(count(interior, CellElement.ROCK)).toBe(0);
    expect(filled).toBe(cells.length);

    const again = new IndoorHexMap('hotel-again', '160116255', 0, outline);
    expect(count(again, CellElement.FLOOR)).toBe(
      count(interior, CellElement.FLOOR)
    );
  });

  it('treats the closing edge as a real wall', () => {
    const closing: WayOverpassElement = {
      ...hotel,
      id: 1,
      geometry: [
        { lat: 0, lon: 0 },
        { lat: 0, lon: 0.0001 },
        { lat: 0.5, lon: 0.0001 },
        { lat: 1, lon: 0.0001 },
        { lat: 0, lon: 0 }
      ]
    };
    const outline = Utils.Overpass.convertWayToAxialHex(closing);
    const longest = Utils.Overpass.determineLongestWallIndex(closing);

    expect(longest).toBe(3);
    expect(outline[longest].y).toBe(outline[longest + 1].y);
  });

  it('cuts one door into the longest wall', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const longest = Utils.Overpass.determineLongestWallIndex(hotel);
    const interior = new IndoorHexMap('hotel', '160116255', 0, outline);
    const wallsBefore = count(interior, CellElement.WALL);

    const door = openFacadeDoor(interior, outline, longest);

    expect(door).not.toBeNull();
    expect(door?.y).toBe(outline[longest].y);
    expect(count(interior, CellElement.GATEWAY)).toBe(1);
    expect(count(interior, CellElement.WALL)).toBe(wallsBefore - 1);
    expect(interior.map[door!.x][door!.y].actionPermission).toBe(
      CellActionPermission.PASS
    );
  });

  it('describes the hotel as a room with one door', () => {
    const room = describeRoom(hotel);

    expect(room?.buildingId).toBe(160116255);
    expect(
      room?.cells.some((cell) => cell.element === CellElement.GATEWAY)
    ).toBe(true);
    expect(room?.cells.some((cell) => cell.element === CellElement.FLOOR)).toBe(
      true
    );
    expect(room?.cells.some((cell) => cell.element === CellElement.VOID)).toBe(
      false
    );
  });

  it('walks in through the door and not through a wall', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const longest = Utils.Overpass.determineLongestWallIndex(hotel);
    const interior = new IndoorHexMap('hotel', '160116255', 0, outline);
    const doorAt = openFacadeDoor(interior, outline, longest);
    const door = interior.map[doorAt!.x][doorAt!.y];

    let floor = null;
    for (let direction = 0; direction < 6; direction += 1) {
      const next = HexMap.step(interior, door, direction);
      if (next?.element === CellElement.FLOOR) {
        floor = next;
        break;
      }
    }

    expect(floor).not.toBeNull();
    const path = HexMap.findPath(interior, door, floor!);
    expect(path[0]).toBe(door);
    expect(path[path.length - 1]).toBe(floor);
    expect(path.some((cell) => cell.element === CellElement.WALL)).toBe(false);

    const wall = interior.map.flat().find((cell) => {
      return cell.element === CellElement.WALL;
    });
    expect(HexMap.findPath(interior, door, wall!)).toEqual([]);
  });

  it('keeps the last edge of an open outline', () => {
    const open: WayOverpassElement = {
      ...hotel,
      id: 2,
      geometry: [
        { lat: 0, lon: 0 },
        { lat: 0, lon: 0.0001 },
        { lat: 1, lon: 0.0001 }
      ]
    };

    expect(Utils.Overpass.determineLongestWallIndex(open)).toBe(1);
  });
});
