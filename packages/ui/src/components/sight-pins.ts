import { GeoCoordinates } from '@newordergame/common';

export type WalkPin = {
  setLatLng: (coordinates: GeoCoordinates) => void;
  getLatLng: () => GeoCoordinates;
  remove: () => void;
  on: (event: 'mousedown' | 'click', handler: () => void) => void;
};

// Sight arrives several times a second. Replacing the pin drops a press that
// started on the old icon, so the same pin stays and only moves.
export const syncSightPins = <T, P extends WalkPin>(
  current: (T & { pin: P })[],
  next: T[],
  key: (item: T) => string,
  coordinates: (item: T) => GeoCoordinates,
  create: (item: T) => P,
  keep?: (item: T, pin: P) => void
): (T & { pin: P })[] => {
  const seen = new Set<string>();
  const kept: (T & { pin: P })[] = [];
  next.forEach((item) => {
    const id = key(item);
    seen.add(id);
    const existing = current.find((known) => key(known) === id);
    if (existing) {
      existing.pin.setLatLng(coordinates(item));
      keep?.(item, existing.pin);
      kept.push({ ...item, pin: existing.pin });
      return;
    }
    kept.push({ ...item, pin: create(item) });
  });
  current.forEach((known) => {
    if (!seen.has(key(known))) {
      known.pin.remove();
    }
  });
  return kept;
};

// The map is destroyed when a meeting opens. Pins from that map must be
// forgotten, or the same person comes back as a marker that is no longer drawn.
export const forgetSightPins = <T, P extends WalkPin>(
  current: (T & { pin: P })[]
) => {
  current.forEach((known) => {
    known.pin.remove();
  });
  return [] as (T & { pin: P })[];
};

// The press itself chooses the pin's coordinates. A later click from that
// same press must not ask for a second walk.
export const bindPinWalk = (
  pin: WalkPin,
  walk: (coordinates: GeoCoordinates) => void
) => {
  let pressed = false;
  const go = () => {
    walk(pin.getLatLng());
  };
  pin.on('mousedown', () => {
    pressed = true;
    go();
  });
  pin.on('click', () => {
    if (pressed) {
      pressed = false;
      return;
    }
    go();
  });
};
