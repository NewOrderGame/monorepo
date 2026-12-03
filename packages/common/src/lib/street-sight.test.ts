import { computeDestinationPoint } from 'geolib';
import { GeoCoordinates, WayOverpassElement } from './types';
import { describeStreet, STREET_LOOK_LINE_CAP } from './street-sight';

const here: GeoCoordinates = { lat: 46.4853, lng: 30.7406 };

const at = (meters: number, bearing: number) => {
  const point = computeDestinationPoint(
    { latitude: here.lat, longitude: here.lng },
    meters,
    bearing
  );
  return { lat: point.latitude, lon: point.longitude };
};

const way = (
  id: number,
  tags: Record<string, string>,
  points: { lat: number; lon: number }[]
): WayOverpassElement => ({
  type: 'way',
  id,
  bounds: [],
  nodes: [],
  geometry: points,
  tags
});

describe('describeStreet', () => {
  it('names a building, a numbered door, a road, a tram, a fence, and a wall', () => {
    const lines = describeStreet(here, [
      way(1, { building: 'yes' }, [at(30, 0)]),
      way(2, { building: 'hotel', name: 'Hotel' }, [at(12, 0)]),
      way(
        3,
        {
          building: 'yes',
          'addr:housenumber': '10',
          'addr:street': 'Rishelievska Street'
        },
        [at(16, 90)]
      ),
      way(4, { highway: 'residential', name: 'Rishelievska Street' }, [
        at(8, 180)
      ]),
      way(5, { highway: 'service' }, [at(6, 0)]),
      way(6, { railway: 'tram' }, [at(20, 270)]),
      way(7, { barrier: 'fence' }, [at(18, 45)]),
      way(8, { barrier: 'wall', name: 'Garden wall' }, [at(22, 10)])
    ]);

    expect(lines).toEqual([
      'Rishelievska Street',
      'Hotel',
      '10 Rishelievska Street',
      'a fence',
      'a tram line',
      'a wall, Garden wall'
    ]);
  });

  it('prefers the English name and keeps one line for repeated segments', () => {
    const lines = describeStreet(here, [
      way(
        1,
        {
          highway: 'residential',
          name: 'Рішельєвська вулиця',
          'name:en': 'Rishelievska Street'
        },
        [at(30, 0)]
      ),
      way(
        2,
        {
          highway: 'residential',
          name: 'Рішельєвська вулиця',
          'name:en': 'Rishelievska Street'
        },
        [at(10, 0)]
      ),
      way(3, { building: 'bank', 'name:en': 'Bank', name: 'Банк' }, [
        at(15, 90)
      ])
    ]);

    expect(lines).toEqual(['Rishelievska Street', 'Bank']);
  });

  it('counts a road that passes by, even when its vertices are far', () => {
    const lines = describeStreet(here, [
      way(1, { highway: 'primary', name: 'Cross Street' }, [
        at(100, 90),
        at(100, 270)
      ])
    ]);

    expect(lines).toEqual(['Cross Street']);
  });

  it('drops anything farther than 40 m and stops at 12 lines', () => {
    const near = Array.from({ length: STREET_LOOK_LINE_CAP + 1 }, (_, index) =>
      way(index + 1, { building: 'yes', name: `House ${index + 1}` }, [
        at(index + 1, 0)
      ])
    );
    const far = way(100, { building: 'yes', name: 'Far House' }, [at(50, 0)]);

    const lines = describeStreet(here, [...near, far]);

    expect(lines).toHaveLength(STREET_LOOK_LINE_CAP);
    expect(lines[0]).toBe('House 1');
    expect(lines).not.toContain('Far House');
    expect(lines).not.toContain(`House ${STREET_LOOK_LINE_CAP + 1}`);
  });

  it('says nothing when the street has no nameable facts', () => {
    expect(describeStreet(here, undefined)).toEqual([]);
    expect(
      describeStreet(here, [way(1, { building: 'yes' }, [at(5, 0)])])
    ).toEqual([]);
  });
});
