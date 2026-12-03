import { computeDestinationPoint } from 'geolib';
import {
  buildingInSight,
  hearsInside,
  pointOnBuilding
} from './building-speech';
import { CellElement } from './enums';
import { RoomSight } from './indoor-hex-map';

const line = (length: number, span: number): RoomSight => ({
  buildingId: 1,
  width: span,
  height: span,
  door: { x: 0, y: 0 },
  cells: Array.from({ length }, (_, index) => ({
    x: 0,
    y: index,
    element: index === 0 ? CellElement.GATEWAY : CellElement.FLOOR
  }))
});

describe('hearing inside a building', () => {
  it('lets a whisper cross two steps and stop at the third', () => {
    const room = line(4, 4);

    expect(hearsInside(room, { x: 0, y: 0 }, { x: 0, y: 2 }, 'whisper')).toBe(
      true
    );
    expect(hearsInside(room, { x: 0, y: 0 }, { x: 0, y: 3 }, 'whisper')).toBe(
      false
    );
  });

  it('lets talk cross a small floor and stop at 12 steps in a large one', () => {
    const small = line(6, 10);
    const large = line(15, 50);

    expect(hearsInside(small, { x: 0, y: 0 }, { x: 0, y: 5 }, 'talk')).toBe(
      true
    );
    expect(hearsInside(large, { x: 0, y: 0 }, { x: 0, y: 12 }, 'talk')).toBe(
      true
    );
    expect(hearsInside(large, { x: 0, y: 0 }, { x: 0, y: 13 }, 'talk')).toBe(
      false
    );
  });

  it('lets a shout cross the floor and stops talk at a wall', () => {
    const room = line(6, 10);
    room.cells[2].element = CellElement.WALL;

    expect(hearsInside(room, { x: 0, y: 0 }, { x: 0, y: 4 }, 'talk')).toBe(
      false
    );
    expect(hearsInside(room, { x: 0, y: 0 }, { x: 0, y: 4 }, 'shout')).toBe(
      true
    );
  });

  it('puts a street shout on the middle of the footprint', () => {
    expect(
      pointOnBuilding([
        { lat: 46, lon: 30 },
        { lat: 48, lon: 32 }
      ])
    ).toEqual({ lat: 47, lng: 31 });
    expect(pointOnBuilding([])).toBeNull();
  });

  it('hears a shout on the street when the building is in sight', () => {
    const origin = { lat: 46.4853, lon: 30.7406 };
    const away = computeDestinationPoint(
      { latitude: origin.lat, longitude: origin.lon },
      30,
      0
    );
    const ring = [origin, { lat: origin.lat, lon: origin.lon + 0.0001 }];
    const listener = { lat: away.latitude, lng: away.longitude };

    expect(buildingInSight(ring, listener, 40)).toBe(true);
    expect(buildingInSight(ring, listener, 10)).toBe(false);
  });
});
