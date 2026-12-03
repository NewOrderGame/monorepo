import { GeoCoordinates, WayOverpassElement } from './types';

export const STREET_LOOK_RADIUS_M = 40;
export const STREET_LOOK_LINE_CAP = 12;

const EARTH_RADIUS_M = 6371000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const nameOf = (tags: Record<string, string>) => {
  return tags['name:en'] || tags.name || '';
};

export const streetLine = (tags?: Record<string, string>) => {
  if (!tags) {
    return null;
  }
  const name = nameOf(tags);
  if (tags.building) {
    if (name) {
      return name;
    }
    const number = tags['addr:housenumber'];
    if (!number) {
      return null;
    }
    const street = tags['addr:street:en'] || tags['addr:street'];
    return street ? `${number} ${street}` : `building ${number}`;
  }
  if (tags.highway) {
    return name || null;
  }
  if (tags.railway === 'tram') {
    return name ? `a tram line, ${name}` : 'a tram line';
  }
  if (tags.barrier === 'fence') {
    return name ? `a fence, ${name}` : 'a fence';
  }
  if (tags.barrier === 'wall') {
    return name ? `a wall, ${name}` : 'a wall';
  }
  return null;
};

// Distance to the nearest point on the way, so a long straight road still counts.
const metersToWay = (origin: GeoCoordinates, way: WayOverpassElement) => {
  const points = way.geometry ?? [];
  if (points.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const lat0 = toRadians(origin.lat);
  const x = (lon: number) =>
    toRadians(lon - origin.lng) * Math.cos(lat0) * EARTH_RADIUS_M;
  const y = (lat: number) => toRadians(lat - origin.lat) * EARTH_RADIUS_M;
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < points.length; index += 1) {
    const ax = x(points[index].lon);
    const ay = y(points[index].lat);
    best = Math.min(best, Math.hypot(ax, ay));
    const next = points[index + 1];
    if (!next) {
      continue;
    }
    const bx = x(next.lon);
    const by = y(next.lat);
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) {
      continue;
    }
    const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
};

export const describeStreet = (
  coordinates: GeoCoordinates,
  elements: WayOverpassElement[] | undefined
) => {
  const ranked = (elements ?? [])
    .map((way) => ({
      meters: metersToWay(coordinates, way),
      line: streetLine(way.tags)
    }))
    .filter(
      (item): item is { meters: number; line: string } =>
        item.line !== null && item.meters <= STREET_LOOK_RADIUS_M
    )
    .sort((a, b) => a.meters - b.meters || a.line.localeCompare(b.line));
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const item of ranked) {
    if (seen.has(item.line)) {
      continue;
    }
    seen.add(item.line);
    lines.push(item.line);
    if (lines.length >= STREET_LOOK_LINE_CAP) {
      break;
    }
  }
  return lines;
};
