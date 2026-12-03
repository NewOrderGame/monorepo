import {
  AxialHex,
  GeoCoordinates,
  OsmEntrance,
  WayOverpassElement
} from '../types';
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

  // Same rotation as the outline: longest wall on x, then the same shift.
  // The result is not rounded, so a door can land between vertices.
  static projectOnFacade(
    wayOverpassBuilding: WayOverpassElement,
    point: { lat: number; lon: number }
  ): { x: number; y: number } | null {
    if (wayOverpassBuilding.geometry.length < 2) {
      return null;
    }
    const longestWallNodeIndex =
      this.determineLongestWallIndex(wayOverpassBuilding);
    if (longestWallNodeIndex < 0) {
      return null;
    }
    const origin = wayOverpassBuilding.geometry[longestWallNodeIndex];
    const next = wayOverpassBuilding.geometry[longestWallNodeIndex + 1];
    const bearing = getGreatCircleBearing(origin, next);
    const place = (node: { lat: number; lon: number }) => {
      const distance = getDistance(origin, node, 0.00001);
      if (distance === 0) {
        return { x: 0, y: 0 };
      }
      const bearingDelta = subtract(
        getGreatCircleBearing(origin, node),
        bearing
      );
      return {
        x: Number(evaluate(`${distance} * cos(${bearingDelta} deg)`)),
        y: Number(evaluate(`${distance} * sin(${bearingDelta} deg)`))
      };
    };
    const rounded = wayOverpassBuilding.geometry.map((node) => {
      const local = place(node);
      return { x: Number(round(local.x)), y: Number(round(local.y)) };
    });
    const shiftX = Number(abs(min(...rounded.map((node) => node.x))));
    const shiftY = Number(abs(min(...rounded.map((node) => node.y))));
    const local = place(point);
    return { x: local.x + shiftX, y: local.y + shiftY };
  }

  static unprojectFromFacade(
    wayOverpassBuilding: WayOverpassElement,
    point: { x: number; y: number }
  ): { lat: number; lon: number } | null {
    if (wayOverpassBuilding.geometry.length < 2) {
      return null;
    }
    const longestWallNodeIndex =
      this.determineLongestWallIndex(wayOverpassBuilding);
    if (longestWallNodeIndex < 0) {
      return null;
    }
    const origin = wayOverpassBuilding.geometry[longestWallNodeIndex];
    const next = wayOverpassBuilding.geometry[longestWallNodeIndex + 1];
    const bearing = getGreatCircleBearing(origin, next);
    const place = (node: { lat: number; lon: number }) => {
      const distance = getDistance(origin, node, 0.00001);
      if (distance === 0) {
        return { x: 0, y: 0 };
      }
      const bearingDelta = subtract(
        getGreatCircleBearing(origin, node),
        bearing
      );
      return {
        x: Number(evaluate(`${distance} * cos(${bearingDelta} deg)`)),
        y: Number(evaluate(`${distance} * sin(${bearingDelta} deg)`))
      };
    };
    const rounded = wayOverpassBuilding.geometry.map((node) => {
      const local = place(node);
      return { x: Number(round(local.x)), y: Number(round(local.y)) };
    });
    const shiftX = Number(abs(min(...rounded.map((node) => node.x))));
    const shiftY = Number(abs(min(...rounded.map((node) => node.y))));
    const localX = point.x - shiftX;
    const localY = point.y - shiftY;
    const distance = Math.hypot(localX, localY);
    if (distance === 0) {
      return { lat: origin.lat, lon: origin.lon };
    }
    const bearingDelta = (Math.atan2(localY, localX) * 180) / Math.PI;
    const absolute = (Number(bearing) + bearingDelta + 360) % 360;
    const destination = computeDestinationPoint(
      { latitude: origin.lat, longitude: origin.lon },
      distance,
      absolute
    );
    return { lat: destination.latitude, lon: destination.longitude };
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

  static getWay(id: number) {
    const query = `[out:json][timeout:12];way(${id});out geom;`;
    const uri = `${OVERPASS_API_URL}${OVERPASS_API_INTERPRETER_PATH}?data=${encodeURIComponent(
      query
    )}`;

    return axios.get(uri).then((response) => {
      const way = (response.data?.elements ?? []).find(
        (element: WayOverpassElement) =>
          element.type === 'way' && element.id === id && element.geometry
      );
      return (way as WayOverpassElement | undefined) ?? null;
    });
  }

  static getEntrancesNear(way: WayOverpassElement) {
    const lats = way.geometry.map((point) => point.lat);
    const lons = way.geometry.map((point) => point.lon);
    if (!lats.length || !lons.length) {
      return Promise.resolve([]);
    }
    const pad = 0.00008;
    const south = Math.min(...lats) - pad;
    const west = Math.min(...lons) - pad;
    const north = Math.max(...lats) + pad;
    const east = Math.max(...lons) + pad;
    const query = `[out:json][timeout:12];
node["entrance"](${south},${west},${north},${east});
out;`;
    const uri = `${OVERPASS_API_URL}${OVERPASS_API_INTERPRETER_PATH}?data=${encodeURIComponent(
      query
    )}`;

    return axios.get(uri).then((response) => {
      const elements = response.data?.elements ?? [];
      return elements
        .filter(
          (element: { type?: string; tags?: { entrance?: string } }) =>
            element.type === 'node' && element.tags?.entrance
        )
        .map(
          (element: {
            id: number;
            lat: number;
            lon: number;
            tags: { entrance: string };
          }): OsmEntrance => ({
            id: element.id,
            lat: element.lat,
            lon: element.lon,
            entrance: element.tags.entrance
          })
        );
    });
  }
}
