import { AxialHex, GeoCoordinates, WayOverpassElement } from '../types';
import { getDistance, getGreatCircleBearing, isPointInPolygon } from 'geolib';
import axios from 'axios';
import { computeDestinationPoint } from 'geolib';
import {
  abs,
  add,
  evaluate,
  min,
  multiply,
  round,
  sqrt,
  subtract
} from 'mathjs';
import {
  OVERPASS_API_BUILDINGS_SKELS_QUERY,
  OVERPASS_API_INTERPRETER_PATH,
  OVERPASS_API_URL
} from '../..';

export default class OverpassUtils {
  // Lay the longest wall on the x axis and round the outline to 1 m cells.
  static convertWayToAxialHex(
    wayOverpassBuilding: WayOverpassElement
  ): AxialHex[] {
    if (wayOverpassBuilding.geometry.length < 2) {
      return [];
    }
    const longestWallNodeIndex =
      this.determineLongestWallIndex(wayOverpassBuilding);
    if (longestWallNodeIndex < 0) {
      return [];
    }
    const longestWallNode = wayOverpassBuilding.geometry[longestWallNodeIndex];
    const secondWallNode =
      wayOverpassBuilding.geometry[longestWallNodeIndex + 1];

    const longestWallBearing = getGreatCircleBearing(
      longestWallNode,
      secondWallNode
    );
    const rawPlainBuilding = wayOverpassBuilding.geometry.map((node) => {
      const distance = getDistance(longestWallNode, node, 0.00001);
      const bearing = getGreatCircleBearing(longestWallNode, node);
      const bearingDelta = subtract(bearing, longestWallBearing);

      return {
        x: round(evaluate(`${distance} * cos(${bearingDelta} deg)`)),
        y: round(evaluate(`${distance} * sin(${bearingDelta} deg)`))
      };
    });

    const minX = min(...rawPlainBuilding.map((node) => node.x));
    const minY = min(...rawPlainBuilding.map((node) => node.y));

    return rawPlainBuilding.map((node) => ({
      x: add(node.x, abs(minX)),
      y: add(node.y, abs(minY))
    }));
  }

  static determineLongestWallIndex(
    wayOverpassBuilding: WayOverpassElement
  ): number {
    const points = wayOverpassBuilding.geometry;
    if (points.length < 2) {
      return -1;
    }
    let longest = 0;
    let longestDistance = -1;
    for (let index = 0; index < points.length - 1; index += 1) {
      const next = points[index + 1];
      const xDiff = points[index].lon - next.lon;
      const yDiff = points[index].lat - next.lat;
      const distance = Number(sqrt(xDiff * xDiff + yDiff * yDiff));
      if (distance > longestDistance) {
        longestDistance = distance;
        longest = index;
      }
    }
    return longest;
  }

  static determineBuilding(
    coordinates: GeoCoordinates,
    elements: WayOverpassElement[]
  ): WayOverpassElement | null {
    return (
      elements.find((way: WayOverpassElement) => {
        return isPointInPolygon(coordinates, way.geometry);
      }) || null
    );
  }

  static getBuildingsInSight(coordinates: GeoCoordinates, sightRange: number) {
    const min = computeDestinationPoint(
      coordinates,
      multiply(sightRange, 2),
      225 // bottom left
    );
    const max = computeDestinationPoint(
      coordinates,
      multiply(sightRange, 2),
      45 // top right
    );

    if (!min.longitude || !min.latitude || !max.longitude || !max.latitude) {
      throw new Error('Error during getting min and max boundary points');
    }

    const uri = `${OVERPASS_API_URL}${OVERPASS_API_INTERPRETER_PATH}?data=${OVERPASS_API_BUILDINGS_SKELS_QUERY}&bbox=${min.longitude},${min.latitude},${max.longitude},${max.latitude}`;

    return axios.get(uri).then((response) => response.data);
  }

  static getStreetInSight(coordinates: GeoCoordinates, radiusMeters: number) {
    const around = `(around:${radiusMeters},${coordinates.lat},${coordinates.lng})`;
    const query = `[out:json][timeout:12];
(
  way["building"]["name"]${around};
  way["building"]["addr:housenumber"]${around};
  way["highway"]["name"]${around};
  way["railway"="tram"]${around};
  way["barrier"~"^(fence|wall)$"]${around};
);
out geom;`;
    const uri = `${OVERPASS_API_URL}${OVERPASS_API_INTERPRETER_PATH}?data=${encodeURIComponent(
      query
    )}`;

    return axios.get(uri).then((response) => response.data);
  }
}
