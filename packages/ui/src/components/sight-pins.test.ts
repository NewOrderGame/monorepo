import { GeoCoordinates } from '@newordergame/common';
import {
  bindPinWalk,
  forgetSightPins,
  syncSightPins,
  WalkPin
} from './sight-pins';

type Person = { id: string; coordinates: GeoCoordinates };

const pin = (
  coordinates: GeoCoordinates
): WalkPin & { removed: boolean; press: () => void; click: () => void } => {
  const handlers = new Map<string, () => void>();
  const state = { coordinates, removed: false };
  return {
    get removed() {
      return state.removed;
    },
    setLatLng: (next) => {
      state.coordinates = next;
    },
    getLatLng: () => state.coordinates,
    remove: () => {
      state.removed = true;
    },
    on: (event, handler) => {
      handlers.set(event, handler);
    },
    press: () => handlers.get('mousedown')?.(),
    click: () => handlers.get('click')?.()
  } as WalkPin & { removed: boolean; press: () => void; click: () => void };
};

describe('a pin stays under the cursor', () => {
  it('keeps the same pin when the same person is seen again', () => {
    const first = pin({ lat: 1, lng: 2 });
    const current = [
      { id: 'bot', coordinates: { lat: 1, lng: 2 }, pin: first }
    ];

    const next = syncSightPins(
      current,
      [{ id: 'bot', coordinates: { lat: 3, lng: 4 } }],
      (person) => person.id,
      (person) => person.coordinates,
      () => pin({ lat: 0, lng: 0 })
    );

    expect(next[0].pin).toBe(first);
    expect(first.getLatLng()).toEqual({ lat: 3, lng: 4 });
    expect(first.removed).toBe(false);
  });

  it('removes a pin that left sight and creates one that arrived', () => {
    const gone = pin({ lat: 1, lng: 1 });
    const arrived = pin({ lat: 5, lng: 6 });
    const current = [
      { id: 'gone', coordinates: { lat: 1, lng: 1 }, pin: gone }
    ];

    const next = syncSightPins(
      current,
      [{ id: 'arrived', coordinates: { lat: 5, lng: 6 } }],
      (person: Person) => person.id,
      (person) => person.coordinates,
      () => arrived
    );

    expect(gone.removed).toBe(true);
    expect(next.map((person) => person.id)).toEqual(['arrived']);
    expect(next[0].pin).toBe(arrived);
  });

  it('draws a person again after the map goes away', () => {
    const stale = pin({ lat: 1, lng: 2 });
    const current = [
      { id: 'raptorok', coordinates: { lat: 1, lng: 2 }, pin: stale }
    ];
    const fresh = pin({ lat: 1, lng: 2 });

    const forgotten = forgetSightPins(current);
    const next = syncSightPins(
      forgotten,
      [{ id: 'raptorok', coordinates: { lat: 1, lng: 2 } }],
      (person) => person.id,
      (person) => person.coordinates,
      () => fresh
    );

    expect(stale.removed).toBe(true);
    expect(next[0].pin).toBe(fresh);
  });
});

describe('a press on a pin walks to that pin', () => {
  const walked: GeoCoordinates[] = [];
  let spot: ReturnType<typeof pin>;

  beforeEach(() => {
    walked.length = 0;
    spot = pin({ lat: 46.1, lng: 30.2 });
    bindPinWalk(spot, (coordinates) => {
      walked.push(coordinates);
    });
  });

  it('uses the coordinates the pin has now, not where it was drawn', () => {
    spot.setLatLng({ lat: 46.5, lng: 30.7 });
    spot.press();

    expect(walked).toEqual([{ lat: 46.5, lng: 30.7 }]);
  });

  it('does not walk a second time when the click follows the press', () => {
    spot.press();
    spot.click();

    expect(walked).toHaveLength(1);
  });

  it('still walks when a click arrives without a press', () => {
    spot.click();

    expect(walked).toEqual([{ lat: 46.1, lng: 30.2 }]);
  });
});
