import {
  computeDestinationPoint,
  getDistance,
  getGreatCircleBearing,
  isPointInPolygon
} from 'geolib';
import {
  AxialHex,
  GeoCoordinates,
  OsmEntrance,
  WayOverpassElement
} from './types';
import OverpassUtils from './utils/overpass-utils';

export const ENTRANCE_ON_WALL_M = 4;
export const DOORSTEP_M = 3;

const RANK: Record<string, number> = {
  main: 0,
  yes: 1,
  staircase: 2
};

const metersToSegment = (
  point: { lat: number; lon: number },
  start: { lat: number; lon: number },
  end: { lat: number; lon: number }
) => {
  const span = getDistance(start, end);
  const fromStart = getDistance(start, point);
  if (span === 0 || fromStart === 0) {
    return fromStart;
  }
  const delta =
    ((getGreatCircleBearing(start, point) - getGreatCircleBearing(start, end)) *
      Math.PI) /
    180;
  const along = fromStart * Math.cos(delta);
  if (along <= 0) {
    return fromStart;
  }
  if (along >= span) {
    return getDistance(point, end);
  }
  return Math.abs(fromStart * Math.sin(delta));
};

export const closestMeters = (
  point: { lat: number; lon: number },
  ring: { lat: number; lon: number }[]
) => {
  if (ring.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  if (ring.length === 1) {
    return getDistance(point, ring[0]);
  }
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < ring.length - 1; index += 1) {
    best = Math.min(best, metersToSegment(point, ring[index], ring[index + 1]));
  }
  return best;
};

const metersToOutline = (
  way: WayOverpassElement,
  point: { lat: number; lon: number }
) => {
  return closestMeters(point, way.geometry);
};

// main, then yes, then staircase. Among one rank, the node closest to the
// longest wall wins. That wall is still only a stand-in for the street.
export const chooseEntrance = (
  way: WayOverpassElement,
  entrances: OsmEntrance[]
) => {
  const wall = OverpassUtils.determineLongestWallIndex(way);
  if (wall < 0 || !way.geometry[wall + 1]) {
    return null;
  }
  const streetStart = way.geometry[wall];
  const streetEnd = way.geometry[wall + 1];
  const eligible = entrances
    .map((entrance) => ({
      entrance,
      rank: RANK[entrance.entrance],
      onWall: metersToOutline(way, entrance),
      toStreet: metersToSegment(entrance, streetStart, streetEnd)
    }))
    .filter(
      (item) => item.rank !== undefined && item.onWall <= ENTRANCE_ON_WALL_M
    )
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.toStreet - b.toStreet ||
        a.onWall - b.onWall ||
        a.entrance.lat - b.entrance.lat ||
        a.entrance.lon - b.entrance.lon
    );
  return eligible[0]?.entrance ?? null;
};

const ringPoints = (way: WayOverpassElement) => {
  const ring = way.geometry;
  if (ring.length > 1) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first.lat === last.lat && first.lon === last.lon) {
      return ring.slice(0, -1);
    }
  }
  return ring;
};

// A few meters outside the door, on the side away from the building's middle.
export const streetBesideDoor = (
  way: WayOverpassElement,
  door: AxialHex
): GeoCoordinates | null => {
  const onWall = OverpassUtils.unprojectFromFacade(way, door);
  const points = ringPoints(way);
  if (!onWall || points.length === 0) {
    return null;
  }
  const centroid = {
    latitude: points.reduce((sum, point) => sum + point.lat, 0) / points.length,
    longitude: points.reduce((sum, point) => sum + point.lon, 0) / points.length
  };
  const wall = { latitude: onWall.lat, longitude: onWall.lon };
  const bearing = getGreatCircleBearing(centroid, wall);
  const fromMiddle = getDistance(centroid, wall);
  for (let step = 1; step <= 6; step += 1) {
    const destination = computeDestinationPoint(
      centroid,
      fromMiddle + DOORSTEP_M * step,
      bearing
    );
    const outside = {
      lat: destination.latitude,
      lng: destination.longitude
    };
    if (!isPointInPolygon(outside, way.geometry)) {
      return outside;
    }
  }
  return null;
};
