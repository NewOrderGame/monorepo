import { getDistance, getGreatCircleBearing } from 'geolib';
import { OsmEntrance, WayOverpassElement } from './types';
import OverpassUtils from './utils/overpass-utils';

export const ENTRANCE_ON_WALL_M = 4;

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

const metersToOutline = (
  way: WayOverpassElement,
  point: { lat: number; lon: number }
) => {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < way.geometry.length - 1; index += 1) {
    best = Math.min(
      best,
      metersToSegment(point, way.geometry[index], way.geometry[index + 1])
    );
  }
  return best;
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
