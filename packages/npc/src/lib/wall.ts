import { getCenter, getDistance } from 'geolib';
import { GeoCoordinates } from '@newordergame/common';

type WallPoint = { lat: number; lon: number };

// The middle of one edge of a building footprint. Closed rings repeat
// the first point at the end, so that duplicate is not its own edge.
export const pickWallMidpoint = (
  ways: { geometry?: WallPoint[] }[],
  random: () => number = Math.random
): GeoCoordinates | null => {
  const usable = ways.filter((way) => (way.geometry?.length ?? 0) >= 2);
  if (!usable.length) {
    return null;
  }

  const way = usable[Math.floor(random() * usable.length)];
  const geometry = way.geometry ?? [];
  const first = geometry[0];
  const last = geometry[geometry.length - 1];
  const closed = first.lat === last.lat && first.lon === last.lon;
  const edges = closed ? geometry.length - 1 : geometry.length;
  if (edges < 1) {
    return null;
  }

  const index = Math.floor(random() * edges);
  const start = geometry[index];
  const end = geometry[(index + 1) % geometry.length];
  const center = getCenter([
    { latitude: start.lat, longitude: start.lon },
    { latitude: end.lat, longitude: end.lon }
  ]);
  if (!center) {
    return null;
  }

  return { lat: center.latitude, lng: center.longitude };
};

const WALL_ATTEMPTS = 30;

// A building that merely touches the search box can have its wall far
// outside sight. Keep rolling until the midpoint is close enough.
export const pickWallWithin = (
  ways: { geometry?: WallPoint[] }[],
  origin: GeoCoordinates,
  maxMeters: number,
  random: () => number = Math.random
): GeoCoordinates | null => {
  for (let attempt = 0; attempt < WALL_ATTEMPTS; attempt += 1) {
    const point = pickWallMidpoint(ways, random);
    if (!point) {
      return null;
    }
    if (getDistance(origin, point) <= maxMeters) {
      return point;
    }
  }
  return null;
};
