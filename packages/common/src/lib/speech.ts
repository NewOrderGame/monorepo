import {
  hearingRangeFactor,
  voiceProjectionFactor,
  whisperVoiceFactor
} from './training';

// Meters are a local flat frame. The tick turns lat/lng into meters
// before it calls this. Outlook is not an input.

export const WHISPER_METERS = 1.5;
export const TALK_METERS = 12;
export const SHOUT_METERS = 60;
export const SHOUT_SPILL_METERS = 40;
export const WHISPER_HEXES = 2;
export const TALK_HEXES = 8;

export type SpeechMode = 'whisper' | 'talk' | 'shout';
export type Delivery = 'clear' | 'muffled' | 'none';

export type Meters = { x: number; y: number };
export type Hex = { q: number; r: number };

export type Voice = {
  hearing: number;
  voice: number;
  // 1 is uninjured. Pain or a sealed helm is below 1 and shortens hearing.
  condition: number;
};

export type Spot =
  | { kind: 'outdoor'; at: Meters }
  | {
      kind: 'indoor';
      buildingId: string;
      floor: number;
      hex: Hex;
      at: Meters;
    };

export type Mouth = Voice & { spot: Spot };

export type Footprint = {
  id: string;
  ring: Meters[];
};

export type BlockedEdge = { a: Hex; b: Hex };

export type SpeechFloor = {
  buildingId: string;
  floor: number;
  blocked: BlockedEdge[];
};

export type HearInput = {
  speaker: Mouth;
  listener: Mouth;
  mode: SpeechMode;
  footprints: Footprint[];
  floors: SpeechFloor[];
  // Talk and shout only. Whisper ignores weather. Default 1.
  weather?: number;
};

const HEX_DIRS: Hex[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 }
];

export const hear = ({
  speaker,
  listener,
  mode,
  footprints,
  floors,
  weather = 1
}: HearInput): Delivery => {
  const speakerIn = speaker.spot.kind === 'indoor';
  const listenerIn = listener.spot.kind === 'indoor';

  if (!speakerIn && !listenerIn) {
    return hearOutdoors(speaker, listener, mode, footprints, weather);
  }
  if (speakerIn && listenerIn) {
    return hearIndoors(speaker, listener, mode, floors, weather);
  }
  if (mode !== 'shout') {
    return 'none';
  }
  return hearAcrossShell(speaker, listener, footprints, weather);
};

const hearOutdoors = (
  speaker: Mouth,
  listener: Mouth,
  mode: SpeechMode,
  footprints: Footprint[],
  weather: number
): Delivery => {
  const distance = metersBetween(speaker.spot.at, listener.spot.at);
  if (distance > metersRange(mode, speaker, listener, weather)) {
    return 'none';
  }
  // A building between two people on the street stops every mode.
  // Shout enters a building; it does not come out the far side.
  if (crossesAnother(speaker.spot.at, listener.spot.at, footprints, null)) {
    return 'none';
  }
  return 'clear';
};

const hearIndoors = (
  speaker: Mouth,
  listener: Mouth,
  mode: SpeechMode,
  floors: SpeechFloor[],
  weather: number
): Delivery => {
  const from = speaker.spot;
  const to = listener.spot;
  if (from.kind !== 'indoor' || to.kind !== 'indoor') {
    return 'none';
  }
  if (from.buildingId !== to.buildingId || from.floor !== to.floor) {
    return 'none';
  }
  // A shout fills the floor. Doors do not muffle it.
  if (mode === 'shout') {
    return 'clear';
  }

  const floor = floors.find(
    (plan) => plan.buildingId === from.buildingId && plan.floor === from.floor
  );
  const steps = hexPathLength(
    from.hex,
    to.hex,
    floor?.blocked ?? [],
    hexRange(mode, speaker, listener, weather)
  );
  return steps === null ? 'none' : 'clear';
};

const hearAcrossShell = (
  speaker: Mouth,
  listener: Mouth,
  footprints: Footprint[],
  weather: number
): Delivery => {
  const from = speaker.spot;
  const to = listener.spot;
  const reach = metersRange('shout', speaker, listener, weather);
  const spill = SHOUT_SPILL_METERS * scale('shout', speaker, listener, weather);

  if (from.kind === 'outdoor' && to.kind === 'indoor') {
    const building = footprintById(footprints, to.buildingId);
    if (!building) {
      return 'none';
    }
    // One shell: the building in front, not the one behind it.
    if (distanceToRing(from.at, building.ring) > reach) {
      return 'none';
    }
    if (crossesAnother(from.at, to.at, footprints, building.id)) {
      return 'none';
    }
    return 'muffled';
  }

  if (from.kind === 'indoor' && to.kind === 'outdoor') {
    const building = footprintById(footprints, from.buildingId);
    if (!building) {
      return 'none';
    }
    if (distanceToRing(to.at, building.ring) > spill) {
      return 'none';
    }
    if (crossesAnother(from.at, to.at, footprints, building.id)) {
      return 'none';
    }
    return 'muffled';
  }

  return 'none';
};

const scale = (
  mode: SpeechMode,
  speaker: Voice,
  listener: Voice,
  weather: number
): number => {
  const ear = hearingRangeFactor(listener.hearing) * listener.condition;
  const mouth =
    mode === 'whisper'
      ? whisperVoiceFactor(speaker.voice)
      : voiceProjectionFactor(speaker.voice);
  const sky = mode === 'whisper' ? 1 : weather;
  return ear * mouth * sky;
};

const metersRange = (
  mode: SpeechMode,
  speaker: Voice,
  listener: Voice,
  weather: number
): number => {
  const base =
    mode === 'whisper'
      ? WHISPER_METERS
      : mode === 'talk'
      ? TALK_METERS
      : SHOUT_METERS;
  return base * scale(mode, speaker, listener, weather);
};

const hexRange = (
  mode: 'whisper' | 'talk',
  speaker: Voice,
  listener: Voice,
  weather: number
): number => {
  const base = mode === 'whisper' ? WHISPER_HEXES : TALK_HEXES;
  return Math.round(base * scale(mode, speaker, listener, weather));
};

const hexPathLength = (
  from: Hex,
  to: Hex,
  blocked: BlockedEdge[],
  limit: number
): number | null => {
  const walls = new Set(blocked.map((edge) => edgeKey(edge.a, edge.b)));
  const start = hexKey(from);
  const goal = hexKey(to);
  const seen = new Set([start]);
  let ring: { hex: Hex; steps: number }[] = [{ hex: from, steps: 0 }];

  while (ring.length > 0) {
    const next: { hex: Hex; steps: number }[] = [];
    for (const current of ring) {
      if (hexKey(current.hex) === goal) {
        return current.steps;
      }
      if (current.steps === limit) {
        continue;
      }
      HEX_DIRS.forEach((dir) => {
        const neighbor = {
          q: current.hex.q + dir.q,
          r: current.hex.r + dir.r
        };
        const key = hexKey(neighbor);
        if (seen.has(key) || walls.has(edgeKey(current.hex, neighbor))) {
          return;
        }
        seen.add(key);
        next.push({ hex: neighbor, steps: current.steps + 1 });
      });
    }
    ring = next;
  }

  return null;
};

const crossesAnother = (
  from: Meters,
  to: Meters,
  footprints: Footprint[],
  ownId: string | null
): boolean => {
  return footprints.some(
    (footprint) =>
      footprint.id !== ownId && segmentHitsRing(from, to, footprint.ring)
  );
};

const footprintById = (
  footprints: Footprint[],
  id: string
): Footprint | undefined => {
  return footprints.find((footprint) => footprint.id === id);
};

const metersBetween = (a: Meters, b: Meters): number => {
  return Math.hypot(a.x - b.x, a.y - b.y);
};

const distanceToRing = (point: Meters, ring: Meters[]): number => {
  const edges = closedRing(ring);
  if (pointInRing(point, edges)) {
    return 0;
  }
  let best = Infinity;
  for (let i = 0; i < edges.length - 1; i += 1) {
    best = Math.min(best, distanceToSegment(point, edges[i], edges[i + 1]));
  }
  return best;
};

const segmentHitsRing = (from: Meters, to: Meters, ring: Meters[]): boolean => {
  const edges = closedRing(ring);
  for (let i = 0; i < edges.length - 1; i += 1) {
    if (segmentsCross(from, to, edges[i], edges[i + 1])) {
      return true;
    }
  }
  return false;
};

const closedRing = (ring: Meters[]): Meters[] => {
  if (ring.length === 0) {
    return ring;
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first.x === last.x && first.y === last.y) {
    return ring;
  }
  return [...ring, first];
};

const pointInRing = (point: Meters, ring: Meters[]): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    const crosses =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside;
};

const distanceToSegment = (point: Meters, a: Meters, b: Meters): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  if (length === 0) {
    return metersBetween(point, a);
  }
  const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / length, 0, 1);
  return metersBetween(point, { x: a.x + t * dx, y: a.y + t * dy });
};

const segmentsCross = (a: Meters, b: Meters, c: Meters, d: Meters): boolean => {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  if (o1 !== o2 && o3 !== o4) {
    return true;
  }
  if (o1 === 0 && onSegment(a, c, b)) return true;
  if (o2 === 0 && onSegment(a, d, b)) return true;
  if (o3 === 0 && onSegment(c, a, d)) return true;
  if (o4 === 0 && onSegment(c, b, d)) return true;
  return false;
};

const orientation = (a: Meters, b: Meters, c: Meters): number => {
  const value = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(value) < 1e-9) {
    return 0;
  }
  return value > 0 ? 1 : -1;
};

const onSegment = (a: Meters, point: Meters, b: Meters): boolean => {
  return (
    point.x <= Math.max(a.x, b.x) + 1e-9 &&
    point.x >= Math.min(a.x, b.x) - 1e-9 &&
    point.y <= Math.max(a.y, b.y) + 1e-9 &&
    point.y >= Math.min(a.y, b.y) - 1e-9
  );
};

const hexKey = (hex: Hex): string => `${hex.q},${hex.r}`;

const edgeKey = (a: Hex, b: Hex): string => {
  const left = hexKey(a);
  const right = hexKey(b);
  return left < right ? `${left}|${right}` : `${right}|${left}`;
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};
