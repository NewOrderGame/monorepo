import { closestMeters } from './entrance';
import { findIndoorPath, RoomSight } from './indoor-hex-map';
import { SpeechMode } from './speech';
import { AxialHex } from './types';

export const WHISPER_REACH_HEXES = 2;
export const TALK_FLOOR_METERS = 40;
export const TALK_REACH_HEXES = 12;

const sameCell = (a: AxialHex, b: AxialHex) => a.x === b.x && a.y === b.y;

// Whisper is two steps. Talk fills a small floor and stops at 12 steps in a
// large one. Both stop at a wall. A shout fills the floor.
export const hearsInside = (
  room: RoomSight,
  from: AxialHex,
  to: AxialHex,
  mode: SpeechMode
) => {
  if (sameCell(from, to) || mode === 'shout') {
    return true;
  }
  const path = findIndoorPath(room, from, to);
  if (!path.length) {
    return false;
  }
  if (mode === 'whisper') {
    return path.length <= WHISPER_REACH_HEXES;
  }
  const span = Math.max(room.width, room.height);
  if (span <= TALK_FLOOR_METERS) {
    return true;
  }
  return path.length <= TALK_REACH_HEXES;
};

// The middle of the footprint. A street shout from inside is drawn here.
export const pointOnBuilding = (ring: { lat: number; lon: number }[]) => {
  if (!ring.length) {
    return null;
  }
  const lat = ring.reduce((sum, point) => sum + point.lat, 0) / ring.length;
  const lng = ring.reduce((sum, point) => sum + point.lon, 0) / ring.length;
  return { lat, lng };
};

export const buildingInSight = (
  ring: { lat: number; lon: number }[],
  at: { lat: number; lng: number },
  sightRange: number
) => {
  return closestMeters({ lat: at.lat, lon: at.lng }, ring) <= sightRange;
};
