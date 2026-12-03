import { getDistance, isPointInPolygon } from 'geolib';
import { streetBesideDoor } from './entrance';
import { describeRoom } from './indoor-hex-map';
import { WayOverpassElement } from './types';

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

const mid = (
  start: { lat: number; lon: number },
  end: { lat: number; lon: number }
) => ({
  lat: (start.lat + end.lat) / 2,
  lon: (start.lon + end.lon) / 2
});

const north = mid(hotel.geometry[0], hotel.geometry[1]);
const street = mid(hotel.geometry[3], hotel.geometry[4]);

const at = (point: { lat: number; lon: number }, entrance: string) => ({
  ...point,
  entrance
});

describe('an OSM entrance', () => {
  it('cuts the door at the entrance instead of the longest wall', () => {
    const plain = describeRoom(hotel);
    const marked = describeRoom(hotel, [at(north, 'yes')]);

    expect(marked?.door).not.toEqual(plain?.door);
    expect(
      marked?.cells.filter((cell) => cell.element === 'gateway')
    ).toHaveLength(1);
  });

  it('prefers a main entrance over a plain one', () => {
    const main = describeRoom(hotel, [at(north, 'main')]);
    const both = describeRoom(hotel, [at(street, 'yes'), at(north, 'main')]);

    expect(both?.door).toEqual(main?.door);
  });

  it('prefers a plain entrance over a staircase', () => {
    const plain = describeRoom(hotel, [at(north, 'yes')]);
    const both = describeRoom(hotel, [
      at(street, 'staircase'),
      at(north, 'yes')
    ]);

    expect(both?.door).toEqual(plain?.door);
  });

  it('keeps the staircase closest to the longest wall', () => {
    const onStreet = describeRoom(hotel, [at(street, 'staircase')]);
    const both = describeRoom(hotel, [
      at(north, 'staircase'),
      at(street, 'staircase')
    ]);

    expect(both?.door).toEqual(onStreet?.door);
  });

  it('ignores an entrance that is not on this footprint', () => {
    const plain = describeRoom(hotel);
    const far = describeRoom(hotel, [
      at({ lat: north.lat + 0.001, lon: north.lon }, 'main')
    ]);
    const service = describeRoom(hotel, [at(north, 'service')]);

    expect(far?.door).toEqual(plain?.door);
    expect(service?.door).toEqual(plain?.door);
  });

  it('steps outside beside the door', () => {
    const door = describeRoom(hotel)?.door;
    const outside = door && streetBesideDoor(hotel, door);

    expect(outside).not.toBeNull();
    expect(isPointInPolygon(outside!, hotel.geometry)).toBe(false);
    expect(
      getDistance(
        { latitude: outside!.lat, longitude: outside!.lng },
        { latitude: hotel.geometry[0].lat, longitude: hotel.geometry[0].lon }
      )
    ).toBeLessThan(40);
  });
});
