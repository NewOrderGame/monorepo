import { CellElement } from './enums';
import { findIndoorPath, standsBesideDoor, stepInside } from './indoor-hex-map';
import { RoomSight } from './indoor-hex-map';

const room: RoomSight = {
  buildingId: 1,
  width: 3,
  height: 2,
  door: { x: 1, y: 0 },
  cells: [
    { x: 0, y: 0, element: CellElement.WALL },
    { x: 1, y: 0, element: CellElement.GATEWAY },
    { x: 2, y: 0, element: CellElement.WALL },
    { x: 1, y: 1, element: CellElement.FLOOR },
    { x: 2, y: 1, element: CellElement.FLOOR },
    { x: 2, y: 2, element: CellElement.FLOOR }
  ]
};

describe('the door', () => {
  it('is beside the exit on the door and on a neighbor', () => {
    expect(standsBesideDoor({ x: 1, y: 0 }, room.door)).toBe(true);
    expect(standsBesideDoor({ x: 1, y: 1 }, room.door)).toBe(true);
    expect(standsBesideDoor({ x: 2, y: 2 }, room.door)).toBe(false);
    expect(standsBesideDoor(null, room.door)).toBe(false);
  });
});

describe('a step inside', () => {
  it('steps from the door onto the neighboring floor', () => {
    expect(stepInside(room, { x: 1, y: 0 }, { x: 1, y: 1 })).toEqual({
      x: 1,
      y: 1
    });
    expect(stepInside(room, { x: 1, y: 0 }, { x: 2, y: 1 })).toEqual({
      x: 2,
      y: 1
    });
  });

  it('refuses a wall and a cell that is not there', () => {
    expect(stepInside(room, { x: 1, y: 0 }, { x: 0, y: 0 })).toBeNull();
    expect(stepInside(room, { x: 1, y: 0 }, { x: 5, y: 5 })).toBeNull();
    expect(stepInside(room, null, { x: 1, y: 1 })).toBeNull();
  });

  it('walks a path of floor cells and stops at a wall', () => {
    expect(findIndoorPath(room, { x: 1, y: 0 }, { x: 2, y: 2 })).toEqual([
      { x: 2, y: 1 },
      { x: 2, y: 2 }
    ]);
    expect(findIndoorPath(room, { x: 1, y: 0 }, { x: 0, y: 0 })).toEqual([]);
    expect(findIndoorPath(room, { x: 1, y: 0 }, { x: 1, y: 0 })).toEqual([]);
  });
});
